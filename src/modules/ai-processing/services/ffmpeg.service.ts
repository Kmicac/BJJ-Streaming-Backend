import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs/promises';
import { SceneDto } from '../dto/ai-processing.dto';

@Injectable()
export class FfmpegService {
  private readonly logger = new Logger(FfmpegService.name);
  private readonly framesDir = path.join(process.cwd(), 'temp', 'frames');

  constructor() {
    this.ensureFramesDirectory();
  }

  /**
   * Ensure frames directory exists
   */
  private async ensureFramesDirectory() {
    try {
      await fs.mkdir(this.framesDir, { recursive: true });
      this.logger.log(`Frames directory ready: ${this.framesDir}`);
    } catch (error) {
      this.logger.error('Failed to create frames directory:', error);
    }
  }

  /**
   * Get video metadata (duration, resolution, etc.)
   */
  async getVideoMetadata(videoPath: string): Promise<{
    duration: number;
    width: number;
    height: number;
    fps: number;
  }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          this.logger.error('Failed to get video metadata:', err);
          reject(err);
          return;
        }

        const videoStream = metadata.streams.find(
          (s) => s.codec_type === 'video',
        );

        if (!videoStream) {
          reject(new Error('No video stream found'));
          return;
        }

        resolve({
          duration: metadata.format.duration || 0,
          width: videoStream.width || 0,
          height: videoStream.height || 0,
          fps: this.parseFps(videoStream.r_frame_rate || '0/1'),
        });
      });
    });
  }

  /**
   * Parse FPS from fractional format (e.g., "30000/1001" -> 29.97)
   */
  private parseFps(fpsString: string): number {
    const [num, den] = fpsString.split('/').map(Number);
    return den ? num / den : 0;
  }

  /**
   * Extract a single frame at specific timestamp
   */
  async extractFrame(
    videoPath: string,
    timestamp: number,
    outputPath: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .seekInput(timestamp)
        .frames(1)
        .output(outputPath)
        .on('end', () => {
          this.logger.debug(`Frame extracted at ${timestamp}s: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          this.logger.error('Failed to extract frame:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Extract multiple frames at regular intervals
   */
  async extractFrames(
    videoPath: string,
    videoId: string,
    intervalSeconds: number = 5,
  ): Promise<string[]> {
    try {
      const metadata = await this.getVideoMetadata(videoPath);
      const duration = metadata.duration;
      const frameDir = path.join(this.framesDir, videoId);

      // Create directory for this video's frames
      await fs.mkdir(frameDir, { recursive: true });

      const framePaths: string[] = [];
      const timestamps: number[] = [];

      // Calculate timestamps for frame extraction
      for (let t = 0; t < duration; t += intervalSeconds) {
        timestamps.push(t);
      }

      this.logger.log(
        `Extracting ${timestamps.length} frames from video ${videoId}`,
      );

      // Extract frames
      for (const timestamp of timestamps) {
        const framePath = path.join(
          frameDir,
          `frame_${Math.floor(timestamp)}.jpg`,
        );
        await this.extractFrame(videoPath, timestamp, framePath);
        framePaths.push(framePath);
      }

      return framePaths;
    } catch (error) {
      this.logger.error('Failed to extract frames:', error);
      throw error;
    }
  }

  /**
   * Detect scene changes in video
   * Uses FFmpeg's scene detection filter
   */
  async detectScenes(
    videoPath: string,
    threshold: number = 0.3,
  ): Promise<SceneDto[]> {
    return new Promise((resolve, reject) => {
      const scenes: SceneDto[] = [];
      let lastTimestamp = 0;

      ffmpeg(videoPath)
        .outputOptions([
          '-vf',
          `select='gt(scene,${threshold})',showinfo`,
          '-f',
          'null',
        ])
        .output('-')
        .on('stderr', (stderrLine: string) => {
          // Parse scene detection from stderr
          // Format: pts_time:125.542
          const match = stderrLine.match(/pts_time:([\d.]+)/);
          if (match) {
            const timestamp = parseFloat(match[1]);

            if (lastTimestamp > 0) {
              scenes.push({
                startTime: lastTimestamp,
                endTime: timestamp,
                duration: timestamp - lastTimestamp,
                confidence: threshold,
              });
            }

            lastTimestamp = timestamp;
          }
        })
        .on('end', () => {
          this.logger.log(`Detected ${scenes.length} scenes in video`);
          resolve(scenes);
        })
        .on('error', (err) => {
          this.logger.error('Scene detection failed:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Extract audio from video
   */
  async extractAudio(
    videoPath: string,
    outputPath: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .noVideo()
        .audioCodec('pcm_s16le')
        .audioChannels(1)
        .audioFrequency(16000)
        .output(outputPath)
        .on('end', () => {
          this.logger.log(`Audio extracted: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          this.logger.error('Audio extraction failed:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Create a clip from video
   */
  async createClip(
    videoPath: string,
    startTime: number,
    endTime: number,
    outputPath: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const duration = endTime - startTime;

      ffmpeg(videoPath)
        .setStartTime(startTime)
        .setDuration(duration)
        .output(outputPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .on('end', () => {
          this.logger.log(
            `Clip created: ${startTime}s-${endTime}s -> ${outputPath}`,
          );
          resolve(outputPath);
        })
        .on('error', (err) => {
          this.logger.error('Clip creation failed:', err);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Clean up frames for a video
   */
  async cleanupFrames(videoId: string): Promise<void> {
    try {
      const frameDir = path.join(this.framesDir, videoId);
      await fs.rm(frameDir, { recursive: true, force: true });
      this.logger.log(`Cleaned up frames for video ${videoId}`);
    } catch (error) {
      this.logger.error(`Failed to cleanup frames for ${videoId}:`, error);
    }
  }

  /**
   * Get frame directory path for a video
   */
  getFrameDirectory(videoId: string): string {
    return path.join(this.framesDir, videoId);
  }
}