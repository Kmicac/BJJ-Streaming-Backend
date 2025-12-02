import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { VideoIngestionService } from './services/video-ingestion.service';
import { YoutubeDownloaderService } from './services/youtube-downloader.service';

interface DownloadJobData {
  videoId: string;
  ingestionId: string;
  youtubeUrl: string;
  youtubeId: string;
}

@Processor('video-download', {
  concurrency: 2, // Process 2 downloads at a time
})
export class VideoDownloadProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoDownloadProcessor.name);

  constructor(
    private readonly videoIngestionService: VideoIngestionService,
    private readonly youtubeDownloader: YoutubeDownloaderService,
  ) {
    super();
  }

  async process(job: Job<DownloadJobData>): Promise<any> {
    const { videoId, ingestionId, youtubeUrl, youtubeId } = job.data;

    this.logger.log(
      `Starting download job for video ${videoId} (YouTube: ${youtubeId})`,
    );

    try {
      // 1. Update status to DOWNLOADING
      await this.videoIngestionService.updateIngestionStatus(
        ingestionId,
        'DOWNLOADING',
      );

      // 2. Download video with progress tracking
      const result = await this.youtubeDownloader.downloadVideo(
        youtubeUrl,
        videoId,
        async (progress: number) => {
          // Update progress in database
          await this.videoIngestionService.updateIngestionProgress(
            ingestionId,
            progress,
          );

          // Update job progress
          await job.updateProgress(progress);

          this.logger.debug(`Download progress for ${videoId}: ${progress}%`);
        },
      );

      this.logger.log(`Download completed for video ${videoId}`);
      this.logger.log(`File path: ${result.filePath}`);
      this.logger.log(`File size: ${result.fileSize} bytes`);

      // 3. Update status to DOWNLOADED
      await this.videoIngestionService.updateIngestionStatus(
        ingestionId,
        'DOWNLOADED',
        {
          originalPath: result.filePath,
          fileSize: BigInt(result.fileSize),
        },
      );

      // TODO: In future, here we would:
      // - Upload to S3/MinIO
      // - Enqueue video processing job (OCR, audio transcription, etc.)
      // - Generate thumbnails
      // - Extract video metadata

      return {
        success: true,
        videoId,
        filePath: result.filePath,
        fileSize: result.fileSize,
        duration: result.duration,
      };
    } catch (error) {
      this.logger.error(
        `Download failed for video ${videoId}:`,
        error.stack,
      );

      // Update status to FAILED
      await this.videoIngestionService.updateIngestionStatus(
        ingestionId,
        'FAILED',
        {
          errorMessage: error.message || 'Unknown error during download',
        },
      );

      throw error; // Re-throw to mark job as failed
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<DownloadJobData>) {
    const { videoId } = job.data;
    this.logger.log(
      `Job ${job.id} completed successfully for video ${videoId}`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<DownloadJobData>, error: Error) {
    const { videoId } = job.data;
    this.logger.error(
      `Job ${job.id} failed for video ${videoId}: ${error.message}`,
      error.stack,
    );
  }

  @OnWorkerEvent('active')
  onActive(job: Job<DownloadJobData>) {
    const { videoId, youtubeId } = job.data;
    this.logger.log(
      `Job ${job.id} is now active - downloading video ${videoId} (YouTube: ${youtubeId})`,
    );
  }

  @OnWorkerEvent('progress')
  onProgress(job: Job<DownloadJobData>, progress: number) {
    const { videoId } = job.data;
    this.logger.debug(`Video ${videoId} download progress: ${progress}%`);
  }
}