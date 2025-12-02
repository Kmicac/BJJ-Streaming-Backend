import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { AiProcessingService } from '../services/ai-processing.service';
import { FfmpegService } from '../services/ffmpeg.service';
import { OcrService } from '../services/ocr.service';
import { PrismaService } from '../../../config/prisma.module';

interface AnalysisJobData {
  videoId: string;
  processingId: string;
  videoPath: string;
  options: {
    enableOCR: boolean;
    enableAudioTranscription: boolean;
    enableSceneDetection: boolean;
    minConfidence: number;
  };
}

@Processor('video-analysis', {
  concurrency: 1, // Process one video at a time (resource intensive)
})
export class VideoAnalysisProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoAnalysisProcessor.name);

  constructor(
    private readonly aiProcessingService: AiProcessingService,
    private readonly ffmpegService: FfmpegService,
    private readonly ocrService: OcrService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: Job<AnalysisJobData>): Promise<any> {
    const { videoId, processingId, videoPath, options } = job.data;

    this.logger.log(`Starting video analysis for video ${videoId}`);

    try {
      // 1. Update status to ANALYZING
      await this.aiProcessingService.updateProcessingStatus(
        processingId,
        'ANALYZING',
      );

      let totalScenes = 0;
      let totalDetections = 0;

      // 2. SCENE DETECTION (if enabled)
      if (options.enableSceneDetection) {
        this.logger.log('Running scene detection...');
        await job.updateProgress(10);

        const scenes = await this.ffmpegService.detectScenes(videoPath, 0.3);
        totalScenes = scenes.length;

        await this.aiProcessingService.updatePipelineStage(
          processingId,
          'sceneDetectionDone',
          true,
        );

        this.logger.log(`Detected ${totalScenes} scenes`);
        await job.updateProgress(30);
      }

      // 3. OCR DETECTION (if enabled)
      if (options.enableOCR) {
        this.logger.log('Extracting frames for OCR...');
        await job.updateProgress(35);

        // Extract frames every 5 seconds
        const framePaths = await this.ffmpegService.extractFrames(
          videoPath,
          videoId,
          5,
        );

        this.logger.log(`Extracted ${framePaths.length} frames`);
        await job.updateProgress(50);

        // Initialize OCR
        await this.ocrService.initialize();

        this.logger.log('Running OCR on frames...');

        // Get all athletes for matching
        const athletes = await this.prisma.athlete.findMany({
          select: {
            id: true,
            name: true,
            aliases: true,
          },
        });

        const detections: any[] = [];

        // Process each frame
        for (let i = 0; i < framePaths.length; i++) {
          const framePath = framePaths[i];
          
          try {
            // Run OCR
            const ocrResult = await this.ocrService.extractText(framePath);

            // Skip if confidence too low
            if (ocrResult.confidence < 0.5) {
              continue;
            }

            // Extract potential names
            const names = this.ocrService.extractNames(ocrResult.text);

            // Try to match each name with athletes
            for (const name of names) {
              const match = this.ocrService.matchAthlete(name, athletes, 3);

              if (match && match.confidence >= options.minConfidence) {
                // Calculate timestamp based on frame index
                const timestamp = i * 5; // 5 seconds per frame

                detections.push({
                  detectedName: match.detectedText,
                  athleteId: match.athleteId,
                  timestamp,
                  confidence: match.confidence,
                  method: 'OCR',
                  metadata: {
                    originalText: ocrResult.text,
                    ocrConfidence: ocrResult.confidence,
                    matchScore: match.matchScore,
                    framePath,
                  },
                });

                this.logger.debug(
                  `Detected ${match.athleteName} at ${timestamp}s (confidence: ${match.confidence.toFixed(2)})`,
                );
              }
            }
          } catch (error) {
            this.logger.warn(`Failed to process frame ${framePath}:`, error);
          }

          // Update progress
          const progress = 50 + Math.floor((i / framePaths.length) * 40);
          await job.updateProgress(progress);
        }

        // Save detections to database
        if (detections.length > 0) {
          await this.prisma.athleteDetection.createMany({
            data: detections.map((d) => ({
              videoProcessingId: processingId,
              athleteId: d.athleteId,
              detectedName: d.detectedName,
              timestamp: d.timestamp,
              confidence: d.confidence,
              method: d.method,
              status: d.confidence >= 0.85 ? 'APPROVED' : 'PENDING',
              metadata: d.metadata,
            })),
          });

          totalDetections = detections.length;
          this.logger.log(`Saved ${totalDetections} detections to database`);
        }

        await this.aiProcessingService.updatePipelineStage(
          processingId,
          'ocrDone',
          true,
        );

        // Cleanup frames
        await this.ffmpegService.cleanupFrames(videoId);

        await job.updateProgress(90);
      }

      // 4. AUDIO TRANSCRIPTION (if enabled) - TODO: Future implementation
      if (options.enableAudioTranscription) {
        this.logger.log('Audio transcription not yet implemented');
        // TODO: Implement Whisper transcription
        await this.aiProcessingService.updatePipelineStage(
          processingId,
          'audioTranscriptDone',
          true,
        );
      }

      // 5. Mark as completed
      await this.aiProcessingService.updateProcessingStatus(
        processingId,
        'COMPLETED',
        {
          totalScenes,
          totalDetections,
        },
      );

      await job.updateProgress(100);

      this.logger.log(
        `Video analysis completed for ${videoId}: ${totalDetections} detections, ${totalScenes} scenes`,
      );

      return {
        success: true,
        videoId,
        totalScenes,
        totalDetections,
      };
    } catch (error) {
      this.logger.error(`Video analysis failed for ${videoId}:`, error.stack);

      // Update status to FAILED
      await this.aiProcessingService.updateProcessingStatus(
        processingId,
        'FAILED',
        {
          errorMessage: error.message || 'Unknown error during analysis',
        },
      );

      throw error;
    } finally {
      // Cleanup OCR worker
      await this.ocrService.terminate();
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<AnalysisJobData>) {
    const { videoId } = job.data;
    this.logger.log(`Job ${job.id} completed successfully for video ${videoId}`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<AnalysisJobData>, error: Error) {
    const { videoId } = job.data;
    this.logger.error(
      `Job ${job.id} failed for video ${videoId}: ${error.message}`,
      error.stack,
    );
  }

  @OnWorkerEvent('active')
  onActive(job: Job<AnalysisJobData>) {
    const { videoId } = job.data;
    this.logger.log(
      `Job ${job.id} is now active - analyzing video ${videoId}`,
    );
  }

  @OnWorkerEvent('progress')
  onProgress(job: Job<AnalysisJobData>, progress: number) {
    const { videoId } = job.data;
    this.logger.debug(`Video ${videoId} analysis progress: ${progress}%`);
  }
}