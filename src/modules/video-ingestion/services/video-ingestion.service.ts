import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../../config/prisma.module';
import { YoutubeDownloaderService } from '../services/youtube-downloader.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  IngestYoutubeVideoDto,
  IngestionStatusDto,
} from '../dto/video-ingestion.dto';

@Injectable()
export class VideoIngestionService {
  private readonly logger = new Logger(VideoIngestionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly youtubeDownloader: YoutubeDownloaderService,
    @InjectQueue('video-download') private readonly downloadQueue: Queue,
  ) {}

  /**
   * Ingest a YouTube video (create video and enqueue download)
   */
  async ingestYoutubeVideo(
    dto: IngestYoutubeVideoDto,
    userId: string,
  ): Promise<{
    video: any;
    ingestion: IngestionStatusDto;
  }> {
    try {
      // 1. Extract YouTube ID
      const youtubeId = this.youtubeDownloader.extractYoutubeId(dto.youtubeUrl);
      this.logger.log(`Ingesting YouTube video: ${youtubeId}`);

      // 2. Check if already exists
      const existing = await this.prisma.video.findFirst({
        where: {
          source: 'youtube',
          sourceId: youtubeId,
        },
        include: {
          ingestion: true,
        },
      });

      if (existing) {
        throw new ConflictException(
          `Video already exists with ID: ${existing.id}`,
        );
      }

      // 3. Validate YouTube URL and get metadata
      const metadata = await this.youtubeDownloader.getMetadata(dto.youtubeUrl);

      // 4. Create Video record
      const video = await this.prisma.video.create({
        data: {
          source: 'youtube',
          sourceId: youtubeId,
          title: dto.title || metadata.title,
          description: dto.description || metadata.description,
          duration: metadata.duration,
          thumbnailUrl: metadata.thumbnail,
          status: 'pending',
          metadata: {
            youtubeId,
            channel: metadata.channel,
            uploadDate: metadata.uploadDate,
            viewCount: metadata.viewCount,
          },
        },
      });

      this.logger.log(`Created video record: ${video.id}`);

      // 5. Create VideoIngestion record
      const ingestion = await this.prisma.videoIngestion.create({
        data: {
          videoId: video.id,
          youtubeUrl: dto.youtubeUrl,
          youtubeId,
          status: 'PENDING',
          progress: 0,
        },
      });

      this.logger.log(`Created ingestion record: ${ingestion.id}`);

      // 6. Associate with event if provided
      if (dto.eventId) {
        const event = await this.prisma.event.findUnique({
          where: { id: dto.eventId },
        });

        if (!event) {
          throw new NotFoundException(`Event not found: ${dto.eventId}`);
        }

        await this.prisma.eventVideo.create({
          data: {
            eventId: dto.eventId,
            videoId: video.id,
          },
        });

        this.logger.log(`Associated video with event: ${dto.eventId}`);
      }

      // 7. Enqueue download job
      await this.downloadQueue.add(
        'download-youtube-video',
        {
          videoId: video.id,
          ingestionId: ingestion.id,
          youtubeUrl: dto.youtubeUrl,
          youtubeId,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: false,
          removeOnFail: false,
        },
      );

      this.logger.log(`Enqueued download job for video: ${video.id}`);

      return {
        video,
        ingestion: this.mapToIngestionStatusDto(ingestion),
      };
    } catch (error) {
      this.logger.error('Failed to ingest YouTube video:', error);
      throw error;
    }
  }

  /**
   * Get ingestion status by ID
   */
  async getIngestionStatus(id: string): Promise<IngestionStatusDto> {
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { id },
    });

    if (!ingestion) {
      throw new NotFoundException(`Ingestion not found: ${id}`);
    }

    return this.mapToIngestionStatusDto(ingestion);
  }

  /**
   * Get ingestion status by video ID
   */
  async getIngestionStatusByVideoId(
    videoId: string,
  ): Promise<IngestionStatusDto> {
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { videoId },
    });

    if (!ingestion) {
      throw new NotFoundException(
        `Ingestion not found for video: ${videoId}`,
      );
    }

    return this.mapToIngestionStatusDto(ingestion);
  }

  /**
   * Get all ingestions with filters
   */
  async getAllIngestions(filters?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: IngestionStatusDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const where = filters?.status
      ? { status: filters.status as any }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.videoIngestion.count({ where }),
      this.prisma.videoIngestion.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          video: {
            select: {
              id: true,
              title: true,
              thumbnailUrl: true,
            },
          },
        },
      }),
    ]);

    return {
      data: items.map((item) => this.mapToIngestionStatusDto(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Update ingestion progress (called by worker)
   */
  async updateIngestionProgress(
    id: string,
    progress: number,
  ): Promise<void> {
    await this.prisma.videoIngestion.update({
      where: { id },
      data: {
        progress: Math.min(100, Math.max(0, progress)),
      },
    });

    this.logger.debug(`Updated ingestion ${id} progress: ${progress}%`);
  }

  /**
   * Update ingestion status (called by worker)
   */
  async updateIngestionStatus(
    id: string,
    status: 'PENDING' | 'DOWNLOADING' | 'DOWNLOADED' | 'FAILED' | 'CANCELLED',
    data?: {
      originalPath?: string;
      fileSize?: bigint;
      errorMessage?: string;
    },
  ): Promise<void> {
    const updateData: any = {
      status,
    };

    if (status === 'DOWNLOADING' && !data) {
      updateData.startedAt = new Date();
    }

    if (status === 'DOWNLOADED') {
      updateData.completedAt = new Date();
      updateData.progress = 100;
      if (data?.originalPath) updateData.originalPath = data.originalPath;
      if (data?.fileSize) updateData.fileSize = data.fileSize;
    }

    if (status === 'FAILED') {
      updateData.failedAt = new Date();
      if (data?.errorMessage) updateData.errorMessage = data.errorMessage;
    }

    await this.prisma.videoIngestion.update({
      where: { id },
      data: updateData,
    });

    this.logger.log(`Updated ingestion ${id} status: ${status}`);

    // Also update video status
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { id },
    });

    if (ingestion) {
      const videoStatus =
        status === 'DOWNLOADED'
          ? 'completed'
          : status === 'FAILED'
            ? 'failed'
            : 'pending';

      await this.prisma.video.update({
        where: { id: ingestion.videoId },
        data: { status: videoStatus },
      });
    }
  }

  /**
   * Cancel an ingestion
   */
  async cancelIngestion(id: string, reason?: string): Promise<void> {
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { id },
    });

    if (!ingestion) {
      throw new NotFoundException(`Ingestion not found: ${id}`);
    }

    if (
      ingestion.status === 'DOWNLOADED' ||
      ingestion.status === 'FAILED' ||
      ingestion.status === 'CANCELLED'
    ) {
      throw new BadRequestException(
        `Cannot cancel ingestion with status: ${ingestion.status}`,
      );
    }

    // Update status
    await this.updateIngestionStatus(id, 'CANCELLED', {
      errorMessage: reason || 'Cancelled by user',
    });

    // Try to cancel download if in progress
    await this.youtubeDownloader.cancelDownload(ingestion.videoId);

    this.logger.log(`Cancelled ingestion: ${id}`);
  }

  /**
   * Delete an ingestion (and optionally the video)
   */
  async deleteIngestion(
    id: string,
    deleteVideo: boolean = false,
  ): Promise<void> {
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { id },
      include: { video: true },
    });

    if (!ingestion) {
      throw new NotFoundException(`Ingestion not found: ${id}`);
    }

    // Clean up downloaded files
    await this.youtubeDownloader.cleanupDownload(ingestion.videoId);

    if (deleteVideo) {
      // Delete video (cascade will delete ingestion)
      await this.prisma.video.delete({
        where: { id: ingestion.videoId },
      });

      this.logger.log(
        `Deleted ingestion ${id} and video ${ingestion.videoId}`,
      );
    } else {
      // Just delete ingestion
      await this.prisma.videoIngestion.delete({
        where: { id },
      });

      this.logger.log(`Deleted ingestion: ${id}`);
    }
  }

  /**
   * Retry a failed ingestion
   */
  async retryIngestion(id: string): Promise<void> {
    const ingestion = await this.prisma.videoIngestion.findUnique({
      where: { id },
    });

    if (!ingestion) {
      throw new NotFoundException(`Ingestion not found: ${id}`);
    }

    if (ingestion.status !== 'FAILED') {
      throw new BadRequestException(
        `Can only retry failed ingestions. Current status: ${ingestion.status}`,
      );
    }

    // Reset status
    await this.prisma.videoIngestion.update({
      where: { id },
      data: {
        status: 'PENDING',
        progress: 0,
        errorMessage: null,
        failedAt: null,
      },
    });

    // Re-enqueue download job
    await this.downloadQueue.add(
      'download-youtube-video',
      {
        videoId: ingestion.videoId,
        ingestionId: ingestion.id,
        youtubeUrl: ingestion.youtubeUrl,
        youtubeId: ingestion.youtubeId,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    this.logger.log(`Retrying ingestion: ${id}`);
  }

  /**
   * Map Prisma model to DTO
   */
  private mapToIngestionStatusDto(ingestion: any): IngestionStatusDto {
    return {
      id: ingestion.id,
      videoId: ingestion.videoId,
      youtubeUrl: ingestion.youtubeUrl,
      youtubeId: ingestion.youtubeId,
      status: ingestion.status,
      progress: ingestion.progress,
      originalPath: ingestion.originalPath,
      fileSize: ingestion.fileSize,
      startedAt: ingestion.startedAt,
      completedAt: ingestion.completedAt,
      failedAt: ingestion.failedAt,
      errorMessage: ingestion.errorMessage,
      createdAt: ingestion.createdAt,
      updatedAt: ingestion.updatedAt,
    };
  }
}