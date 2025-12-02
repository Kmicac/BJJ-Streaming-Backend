import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { VideoIngestionController } from './video-ingestion.controller';
import { VideoIngestionService } from './services/video-ingestion.service';
import { YoutubeDownloaderService } from './services/youtube-downloader.service';
import { VideoDownloadProcessor } from './video-download.processor';
import { PrismaModule } from '../../config/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: 'video-download',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 100, // Keep last 100 completed jobs
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
          count: 500, // Keep last 500 failed jobs
        },
      },
    }),
  ],
  controllers: [VideoIngestionController],
  providers: [
    VideoIngestionService,
    YoutubeDownloaderService,
    VideoDownloadProcessor,
  ],
  exports: [VideoIngestionService, YoutubeDownloaderService],
})
export class VideoIngestionModule {}