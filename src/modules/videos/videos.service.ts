import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../config/prisma.module';
import { PaginationDto, PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { CreateVideoDto, UpdateVideoDto } from './dto/video.dto';

@Injectable()
export class VideosService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('video-processing') private readonly videoQueue: Queue,
  ) {}

  async create(createVideoDto: CreateVideoDto) {
    try {
      return await this.prisma.video.create({
        data: {
          source: createVideoDto.source,
          sourceId: createVideoDto.sourceId,
          title: createVideoDto.title,
          description: createVideoDto.description,
          duration: createVideoDto.duration,
          thumbnailUrl: createVideoDto.thumbnailUrl,
          metadata: createVideoDto.metadata,
          status: createVideoDto.status ?? 'pending',
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Video already exists with this source and sourceId');
      }
      throw error;
    }
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 10;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.video.count(),
      this.prisma.video.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return new PaginatedResponseDto(items, total, page, limit);
  }

  async findOne(id: string) {
    const video = await this.prisma.video.findUnique({
      where: { id },
      include: {
        clips: true,
        eventVideos: true,
      },
    });

    if (!video) {
      throw new NotFoundException('Video not found');
    }

    return video;
  }

  async update(id: string, updateVideoDto: UpdateVideoDto) {
    try {
      return await this.prisma.video.update({
        where: { id },
        data: updateVideoDto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Video not found');
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.video.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Video not found');
      }
      throw error;
    }
  }

  async enqueueProcessing(id: string) {
    const video = await this.prisma.video.findUnique({ where: { id } });
    if (!video) {
      throw new NotFoundException('Video not found');
    }

    await this.videoQueue.add('process-video', { videoId: id });
    return { message: 'Video processing enqueued', videoId: id };
  }
}
