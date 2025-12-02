import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import YTDlpWrap from 'yt-dlp-wrap';
import * as path from 'path';
import * as fs from 'fs/promises';
import { YoutubeMetadataDto } from '../dto/video-ingestion.dto';

@Injectable()
export class YoutubeDownloaderService {
  private readonly logger = new Logger(YoutubeDownloaderService.name);
  private readonly ytDlp: YTDlpWrap;
  private readonly downloadDir = path.join(process.cwd(), 'temp', 'downloads');

  constructor() {
    // Initialize yt-dlp wrapper
    this.ytDlp = new YTDlpWrap();
    this.ensureDownloadDirectory();
  }

  /**
   * Ensure download directory exists
   */
  private async ensureDownloadDirectory() {
    try {
      await fs.mkdir(this.downloadDir, { recursive: true });
      this.logger.log(`Download directory ready: ${this.downloadDir}`);
    } catch (error) {
      this.logger.error('Failed to create download directory:', error);
    }
  }

  /**
   * Extract YouTube video ID from URL
   */
  extractYoutubeId(url: string): string {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/,
      /youtube\.com\/v\/([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    throw new BadRequestException('Invalid YouTube URL format');
  }

  /**
   * Validate YouTube URL
   */
  async validateYoutubeUrl(url: string): Promise<boolean> {
    try {
      const videoId = this.extractYoutubeId(url);
      
      // Try to get metadata (this will fail if video doesn't exist)
      await this.getMetadata(url);
      
      return true;
    } catch (error) {
      this.logger.error(`Invalid YouTube URL: ${url}`, error);
      return false;
    }
  }

  /**
   * Get video metadata from YouTube without downloading
   */
  async getMetadata(url: string): Promise<YoutubeMetadataDto> {
    try {
      this.logger.log(`Fetching metadata for: ${url}`);

      const metadata = await this.ytDlp.getVideoInfo(url);

      return {
        id: metadata.id,
        title: metadata.title,
        description: metadata.description,
        duration: metadata.duration,
        thumbnail: metadata.thumbnail,
        uploadDate: metadata.upload_date,
        channel: metadata.uploader || metadata.channel,
        viewCount: metadata.view_count,
      };
    } catch (error) {
      this.logger.error('Failed to fetch metadata:', error);
      throw new BadRequestException(
        'Could not fetch video metadata. Video may be private, deleted, or restricted.',
      );
    }
  }

  /**
   * Download video from YouTube
   */
  async downloadVideo(
    url: string,
    videoId: string,
    onProgress?: (progress: number) => void,
  ): Promise<{
    filePath: string;
    fileSize: number;
    duration: number;
    thumbnailUrl: string;
  }> {
    try {
      const youtubeId = this.extractYoutubeId(url);
      const outputDir = path.join(this.downloadDir, videoId);
      const outputTemplate = path.join(outputDir, 'video.%(ext)s');

      // Create video-specific directory
      await fs.mkdir(outputDir, { recursive: true });

      this.logger.log(`Starting download for video ${videoId}`);
      this.logger.log(`YouTube ID: ${youtubeId}`);
      this.logger.log(`Output: ${outputDir}`);

      // Download options
      const options = [
        '--format', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        '--merge-output-format', 'mp4',
        '--output', outputTemplate,
        '--no-playlist',
        '--write-thumbnail',
        '--convert-thumbnails', 'jpg',
      ];

      let lastProgress = 0;

      // Execute download with progress tracking
      const downloadProcess = this.ytDlp.exec([url, ...options]);

      // Listen to ytDlp events for progress
      downloadProcess.on('progress', (progress) => {
        if (progress.percent !== undefined) {
          const currentProgress = Math.floor(progress.percent);
          if (currentProgress !== lastProgress && onProgress) {
            lastProgress = currentProgress;
            onProgress(currentProgress);
          }
          this.logger.debug(`Download progress: ${currentProgress}%`);
        }
      });

      downloadProcess.on('ytDlpEvent', (eventType, eventData) => {
        this.logger.debug(`yt-dlp event: ${eventType}`, eventData);
      });

      downloadProcess.on('error', (error) => {
        this.logger.error('Download error:', error);
      });

      // Wait for download to complete
      await new Promise<void>((resolve, reject) => {
        downloadProcess.once('close', () => resolve());
        downloadProcess.once('error', (error) => reject(error));
      });

      this.logger.log(`Download completed for video ${videoId}`);

      // Find the downloaded video file
      const files = await fs.readdir(outputDir);
      const videoFile = files.find(f => f.endsWith('.mp4'));
      
      if (!videoFile) {
        throw new Error('Downloaded video file not found');
      }

      const filePath = path.join(outputDir, videoFile);
      const stats = await fs.stat(filePath);
      const fileSize = stats.size;

      // Get metadata for duration and thumbnail
      const metadata = await this.getMetadata(url);

      // Find thumbnail
      const thumbnailFile = files.find(f => f.endsWith('.jpg'));
      const thumbnailPath = thumbnailFile 
        ? path.join(outputDir, thumbnailFile)
        : metadata.thumbnail || '';

      return {
        filePath,
        fileSize,
        duration: metadata.duration,
        thumbnailUrl: thumbnailPath,
      };
    } catch (error) {
      this.logger.error(`Download failed for video ${videoId}:`, error);
      throw new BadRequestException(
        `Failed to download video: ${error.message}`,
      );
    }
  }

  /**
   * Cancel ongoing download (if possible)
   */
  async cancelDownload(videoId: string): Promise<void> {
    // Note: yt-dlp-wrap doesn't provide built-in cancellation
    // You would need to track the process and kill it
    this.logger.warn(`Cancel download requested for ${videoId} (not yet implemented)`);
  }

  /**
   * Clean up downloaded files
   */
  async cleanupDownload(videoId: string): Promise<void> {
    try {
      const outputDir = path.join(this.downloadDir, videoId);
      await fs.rm(outputDir, { recursive: true, force: true });
      this.logger.log(`Cleaned up download directory for video ${videoId}`);
    } catch (error) {
      this.logger.error(`Failed to cleanup video ${videoId}:`, error);
    }
  }

  /**
   * Get download directory path for a video
   */
  getDownloadPath(videoId: string): string {
    return path.join(this.downloadDir, videoId);
  }
}