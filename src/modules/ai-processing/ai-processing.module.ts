import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AiProcessingController } from './ai-processing.controller';
import { AiProcessingService } from './services/ai-processing.service';
import { FfmpegService } from './services/ffmpeg.service';
import { OcrService } from './services/ocr.service';
import { VideoAnalysisProcessor } from './processors/video-analysis.processor';
import { PrismaModule } from '../../config/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: 'video-analysis',
      defaultJobOptions: {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 10000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 50,
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
          count: 100,
        },
      },
    }),
    BullModule.registerQueue({
      name: 'clip-generation',
      defaultJobOptions: {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: {
          age: 3600,
          count: 50,
        },
        removeOnFail: {
          age: 86400,
          count: 100,
        },
      },
    }),
  ],
  controllers: [AiProcessingController],
  providers: [
    AiProcessingService,
    FfmpegService,
    OcrService,
    VideoAnalysisProcessor,
  ],
  exports: [
    AiProcessingService,
    FfmpegService,
    OcrService,
  ],
})
export class AiProcessingModule {}