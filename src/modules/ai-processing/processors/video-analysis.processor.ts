import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { AiProcessingService } from '../services/ai-processing.service';
import { FfmpegService } from '../services/ffmpeg.service';
import { OcrService } from '../services/ocr.service';
import { PrismaService } from '../../../config/prisma.module';
import * as path from 'path';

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
      let scenes: any[] = [];
      if (options.enableSceneDetection) {
        this.logger.log('Running scene detection...');
        await job.updateProgress(10);

        scenes = await this.ffmpegService.detectScenes(videoPath, 0.3);
        totalScenes = scenes.length;

        await this.aiProcessingService.updatePipelineStage(
          processingId,
          'sceneDetectionDone',
          true,
        );

        this.logger.log(`Detected ${totalScenes} scenes`);
        await job.updateProgress(30);
      }

      // 3. OCR DETECTION with SCENE-BASED DENSE SAMPLING
      if (options.enableOCR) {
        this.logger.log('Preparing scene-based frame extraction...');
        await job.updateProgress(35);

        const frameDir = this.ffmpegService.getFrameDirectory(videoId);
        
        // Calculate smart timestamps based on scenes
        const framesToExtract: number[] = [];

        if (scenes.length > 0) {
          // STRATEGY: Dense sampling after scene changes
          // Scoreboards typically appear in first 10-15 seconds of each scene
          this.logger.log(`Using scene-based dense sampling for ${scenes.length} scenes`);

          for (const scene of scenes) {
            const sceneStart = scene.startTime;
            const sceneEnd = scene.endTime;
            const sceneDuration = sceneEnd - sceneStart;

            // Skip very short scenes (< 3 seconds) - likely transitions
            if (sceneDuration < 3) {
              continue;
            }

            // DENSE SAMPLING: First 15 seconds of each scene (every 1 second)
            // This captures match presentations where scoreboards appear
            const denseWindow = Math.min(15, sceneDuration);
            for (let t = 0; t < denseWindow; t += 1) {
              const timestamp = sceneStart + t;
              framesToExtract.push(timestamp);
            }

            // SPARSE SAMPLING: Rest of scene (every 5 seconds)
            // Monitor for any scoreboards that appear during match
            if (sceneDuration > 15) {
              for (let t = 15; t < sceneDuration; t += 5) {
                const timestamp = sceneStart + t;
                framesToExtract.push(timestamp);
              }
            }
          }

          this.logger.log(
            `Calculated ${framesToExtract.length} strategic frame positions`,
          );
        } else {
          // Fallback: If no scenes detected, use uniform sampling every 2 seconds
          this.logger.log('No scenes detected, using uniform sampling every 2s');
          const metadata = await this.ffmpegService.getVideoMetadata(videoPath);
          const duration = metadata.duration;
          
          for (let t = 0; t < duration; t += 2) {
            framesToExtract.push(t);
          }
        }

        // Create frame directory
        const fs = require('fs/promises');
        await fs.mkdir(frameDir, { recursive: true });

        // Extract frames at calculated timestamps
        this.logger.log(`Extracting ${framesToExtract.length} frames...`);
        const framePaths: string[] = [];

        for (let i = 0; i < framesToExtract.length; i++) {
          const timestamp = framesToExtract[i];
          const framePath = path.join(
            frameDir,
            `frame_${timestamp.toFixed(1)}.jpg`,
          );

          try {
            const extractedPath = await this.ffmpegService.extractFrame(
              videoPath,
              timestamp,
              framePath,
            );
            framePaths.push(extractedPath);
          } catch (error) {
            this.logger.warn(`Failed to extract frame at ${timestamp}s:`, error);
          }

          // Update progress during extraction (35% → 50%)
          if (i % 20 === 0) {
            const extractProgress = 35 + Math.floor((i / framesToExtract.length) * 15);
            await job.updateProgress(extractProgress);
          }
        }

        this.logger.log(`Extracted ${framePaths.length} frames successfully`);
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
          const timestamp = framesToExtract[i];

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
                // Check if we already detected this athlete recently (within 30 seconds)
                const recentDetection = detections.find(
                  (d) =>
                    d.athleteId === match.athleteId &&
                    Math.abs(d.timestamp - timestamp) < 30,
                );

                if (!recentDetection) {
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
                      sceneIndex: this.findSceneIndex(scenes, timestamp),
                    },
                  });

                  this.logger.debug(
                    `Detected ${match.athleteName} at ${timestamp.toFixed(1)}s (confidence: ${match.confidence.toFixed(2)})`,
                  );
                }
              }
            }
          } catch (error) {
            this.logger.warn(`Failed to process frame ${framePath}:`, error);
          }

          // Update progress (50% → 90%)
          if (i % 10 === 0) {
            const ocrProgress = 50 + Math.floor((i / framePaths.length) * 40);
            await job.updateProgress(ocrProgress);
          }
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
        } else {
          this.logger.warn('No athlete detections found in video');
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

  /**
   * Helper: Find which scene a timestamp belongs to
   */
  private findSceneIndex(scenes: any[], timestamp: number): number | null {
    for (let i = 0; i < scenes.length; i++) {
      if (timestamp >= scenes[i].startTime && timestamp <= scenes[i].endTime) {
        return i;
      }
    }
    return null;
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