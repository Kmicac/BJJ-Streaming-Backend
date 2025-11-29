import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.module';
import { RedisService } from '../../config/redis.module';
import { KafkaService } from '../kafka/kafka.module';
import {
  CreateEventDto,
  UpdateEventDto,
  AddVideoToEventDto,
  EventFilterDto,
  EventStatsDto,
} from './dto/event.dto';
import { PaginationDto, PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { CACHE_TTL, CACHE_KEYS, KAFKA_TOPICS } from '../../common/constants';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly kafka: KafkaService,
  ) {}

  async create(createEventDto: CreateEventDto) {
    try {
      // Validate dates
      const startDate = new Date(createEventDto.date);
      const endDate = createEventDto.endDate ? new Date(createEventDto.endDate) : null;

      if (endDate && endDate < startDate) {
        throw new BadRequestException('End date must be after start date');
      }

      // Check for duplicate events (same name and date)
      const existing = await this.prisma.event.findFirst({
        where: {
          name: { equals: createEventDto.name, mode: 'insensitive' },
          date: startDate,
        },
      });

      if (existing) {
        throw new ConflictException(
          `Event "${createEventDto.name}" on this date already exists`,
        );
      }

      const event = await this.prisma.event.create({
        data: {
          ...createEventDto,
          date: startDate,
          endDate,
        },
      });

      this.logger.log(`Event created: ${event.id} - ${event.name}`);

      // Publish to Kafka
      await this.kafka.publish(KAFKA_TOPICS.EVENT_CREATED, {
        id: event.id,
        name: event.name,
        date: event.date,
        organization: event.organization,
        category: event.category,
        timestamp: new Date().toISOString(),
      });

      // Invalidate cache
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT}:*`);

      return event;
    } catch (error) {
      this.logger.error('Error creating event:', error);
      throw error;
    }
  }

  async findAll(pagination: PaginationDto, filters?: EventFilterDto) {
    const cacheKey = `${CACHE_KEYS.EVENT_LIST}:${pagination.page}:${pagination.limit}:${JSON.stringify(filters || {})}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return cached;
    }

    // Build where clause
    const where: any = {};

    if (filters?.organization) {
      where.organization = { equals: filters.organization, mode: 'insensitive' };
    }

    if (filters?.category) {
      where.category = filters.category;
    }

    if (filters?.country) {
      where.country = { equals: filters.country, mode: 'insensitive' };
    }

    if (filters?.city) {
      where.city = { equals: filters.city, mode: 'insensitive' };
    }

    if (filters?.year) {
      const year = parseInt(filters.year, 10);
      where.date = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`),
      };
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { location: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { date: 'desc' },
        include: {
          _count: {
            select: {
              eventVideos: true,
            },
          },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    // Add video count to each event
    const eventsWithCount = events.map((event) => ({
      ...event,
      videoCount: event._count.eventVideos,
      _count: undefined,
    }));

    const result = new PaginatedResponseDto(
      eventsWithCount,
      total,
      pagination.page,
      pagination.limit,
    );

    // Cache result
    await this.redis.setJson(cacheKey, result, CACHE_TTL.MEDIUM);

    return result;
  }

  async findOne(id: string) {
    const cacheKey = `${CACHE_KEYS.EVENT}:${id}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return cached;
    }

    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        eventVideos: {
          include: {
            video: {
              select: {
                id: true,
                title: true,
                source: true,
                sourceId: true,
                thumbnailUrl: true,
                duration: true,
                status: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            eventVideos: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Format response
    const response = {
      ...event,
      videoCount: event._count.eventVideos,
      videos: event.eventVideos.map((ev) => ({
        ...ev.video,
        division: ev.division,
        round: ev.round,
      })),
      eventVideos: undefined,
      _count: undefined,
    };

    // Cache result
    await this.redis.setJson(cacheKey, response, CACHE_TTL.MEDIUM);

    return response;
  }

  async findUpcoming(limit: number = 10) {
    const cacheKey = `${CACHE_KEYS.EVENT}:upcoming:${limit}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const events = await this.prisma.event.findMany({
      where: {
        date: { gte: now },
      },
      take: limit,
      orderBy: { date: 'asc' },
      include: {
        _count: {
          select: {
            eventVideos: true,
          },
        },
      },
    });

    const eventsWithCount = events.map((event) => ({
      ...event,
      videoCount: event._count.eventVideos,
      _count: undefined,
    }));

    // Cache result
    await this.redis.setJson(cacheKey, eventsWithCount, CACHE_TTL.SHORT);

    return eventsWithCount;
  }

  async findPast(limit: number = 10) {
    const cacheKey = `${CACHE_KEYS.EVENT}:past:${limit}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const events = await this.prisma.event.findMany({
      where: {
        date: { lt: now },
      },
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        _count: {
          select: {
            eventVideos: true,
          },
        },
      },
    });

    const eventsWithCount = events.map((event) => ({
      ...event,
      videoCount: event._count.eventVideos,
      _count: undefined,
    }));

    // Cache result
    await this.redis.setJson(cacheKey, eventsWithCount, CACHE_TTL.SHORT);

    return eventsWithCount;
  }

  async update(id: string, updateEventDto: UpdateEventDto) {
    try {
      // Validate dates if provided
      if (updateEventDto.date && updateEventDto.endDate) {
        const startDate = new Date(updateEventDto.date);
        const endDate = new Date(updateEventDto.endDate);
        if (endDate < startDate) {
          throw new BadRequestException('End date must be after start date');
        }
      }

      const event = await this.prisma.event.update({
        where: { id },
        data: {
          ...updateEventDto,
          ...(updateEventDto.date && { date: new Date(updateEventDto.date) }),
          ...(updateEventDto.endDate && { endDate: new Date(updateEventDto.endDate) }),
        },
      });

      this.logger.log(`Event updated: ${event.id}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.EVENT}:${id}`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT_LIST}:*`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT}:upcoming:*`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT}:past:*`);

      return event;
    } catch (error) {
      this.logger.error(`Error updating event ${id}:`, error);
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.event.delete({ where: { id } });

      this.logger.log(`Event deleted: ${id}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.EVENT}:${id}`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT_LIST}:*`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT}:upcoming:*`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.EVENT}:past:*`);

      return { message: 'Event deleted successfully' };
    } catch (error) {
      this.logger.error(`Error deleting event ${id}:`, error);
      throw error;
    }
  }

  async addVideo(eventId: string, addVideoDto: AddVideoToEventDto) {
    try {
      // Verify event exists
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new NotFoundException(`Event with ID ${eventId} not found`);
      }

      // Verify video exists
      const video = await this.prisma.video.findUnique({
        where: { id: addVideoDto.videoId },
      });

      if (!video) {
        throw new NotFoundException(`Video with ID ${addVideoDto.videoId} not found`);
      }

      // Check if already associated
      const existing = await this.prisma.eventVideo.findUnique({
        where: {
          eventId_videoId: {
            eventId,
            videoId: addVideoDto.videoId,
          },
        },
      });

      if (existing) {
        throw new ConflictException('Video is already associated with this event');
      }

      // Create association
      const eventVideo = await this.prisma.eventVideo.create({
        data: {
          eventId,
          videoId: addVideoDto.videoId,
          division: addVideoDto.division,
          round: addVideoDto.round,
        },
        include: {
          video: true,
        },
      });

      this.logger.log(`Video ${addVideoDto.videoId} added to event ${eventId}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.EVENT}:${eventId}`);
      await this.redis.del(`video:${addVideoDto.videoId}`);

      return eventVideo;
    } catch (error) {
      this.logger.error('Error adding video to event:', error);
      throw error;
    }
  }

  async removeVideo(eventId: string, videoId: string) {
    try {
      await this.prisma.eventVideo.delete({
        where: {
          eventId_videoId: {
            eventId,
            videoId,
          },
        },
      });

      this.logger.log(`Video ${videoId} removed from event ${eventId}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.EVENT}:${eventId}`);
      await this.redis.del(`video:${videoId}`);

      return { message: 'Video removed from event successfully' };
    } catch (error) {
      this.logger.error('Error removing video from event:', error);
      throw error;
    }
  }

  async getStatistics(id: string): Promise<EventStatsDto> {
    const cacheKey = `${CACHE_KEYS.EVENT}:${id}:stats`;

    // Try cache
    const cached = await this.redis.getJson<EventStatsDto>(cacheKey);
    if (cached) {
      return cached;
    }

    // Get event videos
    const eventVideos = await this.prisma.eventVideo.findMany({
      where: { eventId: id },
      include: {
        video: {
          include: {
            clips: {
              include: {
                athleteAppearances: {
                  distinct: ['athleteId'],
                },
              },
            },
          },
        },
      },
    });

    // Calculate stats
    const totalVideos = eventVideos.length;
    const totalClips = eventVideos.reduce(
      (sum, ev) => sum + ev.video.clips.length,
      0,
    );

    // Unique athletes
    const athleteIds = new Set<string>();
    eventVideos.forEach((ev) => {
      ev.video.clips.forEach((clip) => {
        clip.athleteAppearances.forEach((appearance) => {
          athleteIds.add(appearance.athleteId);
        });
      });
    });

    // Videos by division
    const videosByDivision: Record<string, number> = {};
    eventVideos.forEach((ev) => {
      if (ev.division) {
        videosByDivision[ev.division] = (videosByDivision[ev.division] || 0) + 1;
      }
    });

    // Videos by round
    const videosByRound: Record<string, number> = {};
    eventVideos.forEach((ev) => {
      if (ev.round) {
        videosByRound[ev.round] = (videosByRound[ev.round] || 0) + 1;
      }
    });

    // Total duration
    const totalSeconds = eventVideos.reduce((sum, ev) => {
      return sum + (ev.video.duration || 0);
    }, 0);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const totalDuration = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    const stats: EventStatsDto = {
      totalVideos,
      totalClips,
      uniqueAthletes: athleteIds.size,
      videosByDivision,
      videosByRound,
      totalDuration,
    };

    // Cache result
    await this.redis.setJson(cacheKey, stats, CACHE_TTL.MEDIUM);

    return stats;
  }

  async getByOrganization(organization: string, pagination: PaginationDto) {
    const where = {
      organization: { equals: organization, mode: 'insensitive' as const },
    };

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { date: 'desc' },
        include: {
          _count: {
            select: {
              eventVideos: true,
            },
          },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    const eventsWithCount = events.map((event) => ({
      ...event,
      videoCount: event._count.eventVideos,
      _count: undefined,
    }));

    return new PaginatedResponseDto(
      eventsWithCount,
      total,
      pagination.page,
      pagination.limit,
    );
  }

  async getByCategory(category: string, pagination: PaginationDto) {
    const where = { category };

    const [events, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { date: 'desc' },
        include: {
          _count: {
            select: {
              eventVideos: true,
            },
          },
        },
      }),
      this.prisma.event.count({ where }),
    ]);

    const eventsWithCount = events.map((event) => ({
      ...event,
      videoCount: event._count.eventVideos,
      _count: undefined,
    }));

    return new PaginatedResponseDto(
      eventsWithCount,
      total,
      pagination.page,
      pagination.limit,
    );
  }
}
