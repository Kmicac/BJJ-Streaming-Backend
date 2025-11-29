import { Module } from '@nestjs/common';
import { AthleteClipsController, ClipsController, VideoClipsController } from './clips.controller';
import { ClipsService } from './clips.service';

@Module({
  controllers: [ClipsController, VideoClipsController, AthleteClipsController],
  providers: [ClipsService],
  exports: [ClipsService],
})
export class ClipsModule {}
