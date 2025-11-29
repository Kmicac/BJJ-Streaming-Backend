import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../config/prisma.module';
import { PaginationDto, PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { CreateClipDto, UpdateClipDto } from './dto/clip.dto';

@Injectable()
export class ClipsService {
  constructor(private readonly prisma: PrismaService) {}

  private validateTimeRange(startTime: number, endTime: number) {
    if (startTime >= endTime) {
      throw new BadRequestException('Invalid time range: startTime must be less than endTime');
    }
  }

  async create(createClipDto: CreateClipDto) {
    const video = await this.prisma.video.findUnique({
      where: { id: createClipDto.videoId },
      select: { duration: true },
    });

    if (!video) {
      throw new NotFoundException('Video not found');
    }

    this.validateTimeRange(createClipDto.startTime, createClipDto.endTime);

    if (typeof video.duration === 'number' && createClipDto.endTime > video.duration) {
      throw new BadRequestException('endTime exceeds video duration');
    }

    const duration =
      typeof createClipDto.duration === 'number'
        ? createClipDto.duration
        : createClipDto.endTime - createClipDto.startTime;

    return this.prisma.clip.create({
      data: {
        videoId: createClipDto.videoId,
        startTime: createClipDto.startTime,
        endTime: createClipDto.endTime,
        duration,
        title: createClipDto.title,
        description: createClipDto.description,
        metadata: createClipDto.metadata as Prisma.InputJsonValue,
      },
    });
  }

  async findOne(id: string) {
    const clip = await this.prisma.clip.findUnique({
      where: { id },
      include: {
        video: true,
        athleteAppearances: true,
      },
    });

    if (!clip) {
      throw new NotFoundException('Clip not found');
    }

    return clip;
  }

  async update(id: string, updateClipDto: UpdateClipDto) {
    const existing = await this.prisma.clip.findUnique({
      where: { id },
      select: { id: true, videoId: true },
    });

    if (!existing) {
      throw new NotFoundException('Clip not found');
    }

    const start = updateClipDto.startTime;
    const end = updateClipDto.endTime;
    if (typeof start === 'number' && typeof end === 'number') {
      this.validateTimeRange(start, end);
    }

    // If end is provided and start is not, fetch current start; vice-versa
    const resolvedStart =
      typeof start === 'number'
        ? start
        : (await this.prisma.clip.findUnique({ where: { id }, select: { startTime: true } }))
            ?.startTime;
    const resolvedEnd =
      typeof end === 'number'
        ? end
        : (await this.prisma.clip.findUnique({ where: { id }, select: { endTime: true } }))
            ?.endTime;

    if (
      typeof resolvedStart === 'number' &&
      typeof resolvedEnd === 'number' &&
      resolvedStart >= resolvedEnd
    ) {
      throw new BadRequestException('Invalid time range: startTime must be less than endTime');
    }

    if (typeof updateClipDto.videoId === 'string') {
      const video = await this.prisma.video.findUnique({
        where: { id: updateClipDto.videoId },
        select: { id: true, duration: true },
      });
      if (!video) {
        throw new NotFoundException('Video not found');
      }
      if (typeof resolvedEnd === 'number' && typeof video.duration === 'number') {
        if (resolvedEnd > video.duration) {
          throw new BadRequestException('endTime exceeds video duration');
        }
      }
    }

    const { metadata, ...rest } = updateClipDto;
    const data: Prisma.ClipUpdateInput = {
      ...rest,
    };

    if (metadata !== undefined) {
      data.metadata = metadata as Prisma.InputJsonValue;
    }

    // Recompute duration if both times present or updated
    if (typeof resolvedStart === 'number' && typeof resolvedEnd === 'number') {
      data.duration =
        typeof updateClipDto.duration === 'number'
          ? updateClipDto.duration
          : resolvedEnd - resolvedStart;
    }

    try {
      return await this.prisma.clip.update({
        where: { id },
        data,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Clip not found');
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.clip.delete({ where: { id } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Clip not found');
      }
      throw error;
    }
  }

  async findByVideo(videoId: string, pagination: PaginationDto) {
    const video = await this.prisma.video.findUnique({ where: { id: videoId } });
    if (!video) {
      throw new NotFoundException('Video not found');
    }

    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 10;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.clip.count({ where: { videoId } }),
      this.prisma.clip.findMany({
        where: { videoId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startTime: 'asc' },
      }),
    ]);

    return new PaginatedResponseDto(items, total, page, limit);
  }

  async findByAthlete(athleteId: string, pagination: PaginationDto) {
    const athlete = await this.prisma.athlete.findUnique({ where: { id: athleteId } });
    if (!athlete) {
      throw new NotFoundException('Athlete not found');
    }

    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 10;

    const [total, items] = await this.prisma.$transaction([
      this.prisma.clip.count({
        where: {
          athleteAppearances: {
            some: { athleteId },
          },
        },
      }),
      this.prisma.clip.findMany({
        where: {
          athleteAppearances: {
            some: { athleteId },
          },
        },
        include: {
          video: true,
          athleteAppearances: {
            where: { athleteId },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return new PaginatedResponseDto(items, total, page, limit);
  }
}
