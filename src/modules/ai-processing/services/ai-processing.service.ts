import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../config/prisma.module';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  StartProcessingDto,
  ProcessingStatusDto,
  DetectionResultDto,
  ReviewDetectionDto,
  GenerateClipsDto,
} from '../dto/ai-processing.dto';

@Injectable()
export class AiProcessingService {
  private readonly logger = new Logger(AiProcessingService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('video-analysis') private readonly analysisQueue: Queue,
    @InjectQueue('clip-generation') private readonly clipQueue: Queue,
  ) {}

  /**
   * Start AI processing for a video
   */
  async startProcessing(dto: StartProcessingDto): Promise<{
    processing: ProcessingStatusDto;
  }> {
    try {
      // 1. Verify video exists and is downloaded
      const video = await this.prisma.video.findUnique({
        where: { id: dto.videoId },
        include: {
          ingestion: true,
          processing: true,
        },
      });

      if (!video) {
        throw new NotFoundException(`Video not found: ${dto.videoId}`);
      }

      if (!video.ingestion || video.ingestion.status !== 'DOWNLOADED') {
        throw new BadRequestException(
          'Video must be downloaded before processing',
        );
      }

      if (
        video.processing &&
        ['PENDING', 'ANALYZING', 'GENERATING_CLIPS'].includes(
          video.processing.status,
        )
      ) {
        throw new ConflictException(
          'Video is already being processed',
        );
      }

      // 2. Create or reset processing record
      const processing = await this.prisma.videoProcessing.upsert({
        where: { videoId: dto.videoId },
        create: {
          videoId: dto.videoId,
          status: 'PENDING',
          progress: 0,
        },
        update: {
          status: 'PENDING',
          progress: 0,
          sceneDetectionDone: false,
          ocrDone: false,
          audioTranscriptDone: false,
          clipGenerationDone: false,
          totalScenes: null,
          totalDetections: null,
          totalClipsGenerated: null,
          errorMessage: null,
          failedAt: null,
        },
      });

      this.logger.log(`Created processing record: ${processing.id}`);

      // 3. Enqueue analysis job
      await this.analysisQueue.add(
        'analyze-video',
        {
          videoId: dto.videoId,
          processingId: processing.id,
          videoPath: video.ingestion.originalPath,
          options: {
            enableOCR: dto.enableOCR ?? true,
            enableAudioTranscription: dto.enableAudioTranscription ?? true,
            enableSceneDetection: dto.enableSceneDetection ?? true,
            minConfidence: dto.minConfidence ?? 0.7,
          },
        },
        {
          attempts: 2,
          backoff: {
            type: 'exponential',
            delay: 10000,
          },
          removeOnComplete: false,
          removeOnFail: false,
        },
      );

      this.logger.log(`Enqueued analysis job for video ${dto.videoId}`);

      return {
        processing: this.mapToProcessingStatusDto(processing),
      };
    } catch (error) {
      this.logger.error('Failed to start processing:', error);
      throw error;
    }
  }

  /**
   * Get processing status
   */
  async getProcessingStatus(id: string): Promise<ProcessingStatusDto> {
    const processing = await this.prisma.videoProcessing.findUnique({
      where: { id },
    });

    if (!processing) {
      throw new NotFoundException(`Processing not found: ${id}`);
    }

    return this.mapToProcessingStatusDto(processing);
  }

  /**
   * Get processing status by video ID
   */
  async getProcessingStatusByVideoId(
    videoId: string,
  ): Promise<ProcessingStatusDto> {
    const processing = await this.prisma.videoProcessing.findUnique({
      where: { videoId },
    });

    if (!processing) {
      throw new NotFoundException(
        `Processing not found for video: ${videoId}`,
      );
    }

    return this.mapToProcessingStatusDto(processing);
  }

  /**
   * Get all detections for a video processing
   */
  async getDetections(
    videoProcessingId: string,
    filters?: {
      status?: string;
      minConfidence?: number;
    },
  ): Promise<DetectionResultDto[]> {
    const where: any = {
      videoProcessingId,
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.minConfidence) {
      where.confidence = {
        gte: filters.minConfidence,
      };
    }

    const detections = await this.prisma.athleteDetection.findMany({
      where,
      include: {
        athlete: {
          select: {
            id: true,
            name: true,
            nickname: true,
          },
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    return detections.map((d) => this.mapToDetectionResultDto(d));
  }

  /**
   * Review a detection (approve, reject, uncertain)
   */
  async reviewDetection(
    detectionId: string,
    dto: ReviewDetectionDto,
    userId: string,
  ): Promise<DetectionResultDto> {
    const detection = await this.prisma.athleteDetection.findUnique({
      where: { id: detectionId },
    });

    if (!detection) {
      throw new NotFoundException(`Detection not found: ${detectionId}`);
    }

    const updated = await this.prisma.athleteDetection.update({
      where: { id: detectionId },
      data: {
        status: dto.action,
        athleteId: dto.correctAthleteId || detection.athleteId,
        reviewedBy: userId,
        reviewedAt: new Date(),
        metadata: dto.notes
          ? {
              ...(detection.metadata as any),
              reviewNotes: dto.notes,
            }
          : detection.metadata,
      },
      include: {
        athlete: {
          select: {
            id: true,
            name: true,
            nickname: true,
          },
        },
      },
    });

    this.logger.log(
      `Detection ${detectionId} reviewed as ${dto.action} by user ${userId}`,
    );

    return this.mapToDetectionResultDto(updated);
  }

  /**
   * Generate clips from approved detections
   */
  async generateClips(dto: GenerateClipsDto): Promise<void> {
    const processing = await this.prisma.videoProcessing.findUnique({
      where: { id: dto.videoProcessingId },
      include: {
        video: {
          include: {
            ingestion: true,
          },
        },
      },
    });

    if (!processing) {
      throw new NotFoundException(
        `Processing not found: ${dto.videoProcessingId}`,
      );
    }

    if (processing.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Processing must be completed before generating clips',
      );
    }

    // Enqueue clip generation job
    await this.clipQueue.add(
      'generate-clips',
      {
        videoId: processing.videoId,
        processingId: processing.id,
        videoPath: processing.video.ingestion?.originalPath,
        options: {
          minConfidence: dto.minConfidence ?? 0.85,
          onlyApproved: dto.onlyApproved ?? false,
          paddingBefore: dto.paddingBefore ?? 10,
          paddingAfter: dto.paddingAfter ?? 10,
        },
      },
      {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    this.logger.log(
      `Enqueued clip generation for processing ${dto.videoProcessingId}`,
    );
  }

  /**
   * Cancel processing
   */
  async cancelProcessing(id: string): Promise<void> {
    const processing = await this.prisma.videoProcessing.findUnique({
      where: { id },
    });

    if (!processing) {
      throw new NotFoundException(`Processing not found: ${id}`);
    }

    if (
      !['PENDING', 'ANALYZING', 'GENERATING_CLIPS'].includes(
        processing.status,
      )
    ) {
      throw new BadRequestException(
        `Cannot cancel processing with status: ${processing.status}`,
      );
    }

    await this.prisma.videoProcessing.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        errorMessage: 'Cancelled by user',
      },
    });

    this.logger.log(`Cancelled processing: ${id}`);
  }

  /**
   * Update processing progress (called by worker)
   */
  async updateProcessingProgress(
    id: string,
    progress: number,
  ): Promise<void> {
    await this.prisma.videoProcessing.update({
      where: { id },
      data: {
        progress: Math.min(100, Math.max(0, progress)),
      },
    });
  }

  /**
   * Update processing status (called by worker)
   */
  async updateProcessingStatus(
    id: string,
    status: 'PENDING' | 'ANALYZING' | 'GENERATING_CLIPS' | 'COMPLETED' | 'FAILED' | 'CANCELLED',
    data?: {
      errorMessage?: string;
      totalScenes?: number;
      totalDetections?: number;
      totalClipsGenerated?: number;
    },
  ): Promise<void> {
    const updateData: any = {
      status,
    };

    if (status === 'ANALYZING' && !data) {
      updateData.startedAt = new Date();
    }

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
      updateData.progress = 100;
    }

    if (status === 'FAILED') {
      updateData.failedAt = new Date();
      if (data?.errorMessage) updateData.errorMessage = data.errorMessage;
    }

    if (data?.totalScenes) updateData.totalScenes = data.totalScenes;
    if (data?.totalDetections) updateData.totalDetections = data.totalDetections;
    if (data?.totalClipsGenerated) updateData.totalClipsGenerated = data.totalClipsGenerated;

    await this.prisma.videoProcessing.update({
      where: { id },
      data: updateData,
    });

    this.logger.log(`Updated processing ${id} status: ${status}`);
  }

  /**
   * Update processing pipeline stage
   */
  async updatePipelineStage(
    id: string,
    stage: 'sceneDetectionDone' | 'ocrDone' | 'audioTranscriptDone' | 'clipGenerationDone',
    value: boolean,
  ): Promise<void> {
    await this.prisma.videoProcessing.update({
      where: { id },
      data: {
        [stage]: value,
      },
    });
  }

  /**
   * Map Prisma model to DTO
   */
  private mapToProcessingStatusDto(processing: any): ProcessingStatusDto {
    return {
      id: processing.id,
      videoId: processing.videoId,
      status: processing.status,
      progress: processing.progress,
      sceneDetectionDone: processing.sceneDetectionDone,
      ocrDone: processing.ocrDone,
      audioTranscriptDone: processing.audioTranscriptDone,
      clipGenerationDone: processing.clipGenerationDone,
      totalScenes: processing.totalScenes,
      totalDetections: processing.totalDetections,
      totalClipsGenerated: processing.totalClipsGenerated,
      startedAt: processing.startedAt,
      completedAt: processing.completedAt,
      errorMessage: processing.errorMessage,
      createdAt: processing.createdAt,
      updatedAt: processing.updatedAt,
    };
  }

  /**
   * Map detection to DTO
   */
  private mapToDetectionResultDto(detection: any): DetectionResultDto {
    return {
      id: detection.id,
      videoProcessingId: detection.videoProcessingId,
      athleteId: detection.athleteId,
      athlete: detection.athlete
        ? {
            id: detection.athlete.id,
            name: detection.athlete.name,
            nickname: detection.athlete.nickname,
          }
        : undefined,
      detectedName: detection.detectedName,
      timestamp: detection.timestamp,
      duration: detection.duration,
      method: detection.method,
      confidence: detection.confidence,
      status: detection.status,
      metadata: detection.metadata,
      createdAt: detection.createdAt,
    };
  }
}