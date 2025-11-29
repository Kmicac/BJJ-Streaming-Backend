import { Injectable, NotFoundException, Logger, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../config/prisma.module';
import { RedisService } from '../../config/redis.module';
import { CreateAthleteDto, UpdateAthleteDto } from './dto/athlete.dto';
import { PaginationDto, PaginatedResponseDto } from '../../common/dto/pagination.dto';
import { CACHE_TTL, CACHE_KEYS } from '../../common/constants';

@Injectable()
export class AthletesService {
  private readonly logger = new Logger(AthletesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async create(createAthleteDto: CreateAthleteDto) {
    try {
      // Check if athlete with same name already exists
      const existing = await this.prisma.athlete.findFirst({
        where: {
          OR: [
            { name: { equals: createAthleteDto.name, mode: 'insensitive' as Prisma.QueryMode } },
            ...(createAthleteDto.aliases || []).map((alias) => ({
              name: { equals: alias, mode: 'insensitive' as Prisma.QueryMode },
            })),
          ],
        },
      });

      if (existing) {
        throw new ConflictException(
          `Athlete with name "${createAthleteDto.name}" already exists`,
        );
      }

      const athlete = await this.prisma.athlete.create({
        data: {
          ...createAthleteDto,
          aliases: createAthleteDto.aliases || [],
          birthDate: createAthleteDto.birthDate
            ? new Date(createAthleteDto.birthDate)
            : null,
        },
      });

      this.logger.log(`Athlete created: ${athlete.id} - ${athlete.name}`);

      // Invalidate cache
      await this.redis.invalidatePattern(`${CACHE_KEYS.ATHLETE}:*`);

      return athlete;
    } catch (error) {
      this.logger.error('Error creating athlete:', error);
      throw error;
    }
  }

  async findAll(pagination: PaginationDto) {
    const cacheKey = `${CACHE_KEYS.ATHLETE_LIST}:${pagination.page}:${pagination.limit}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return cached;
    }

    const [athletes, total] = await Promise.all([
      this.prisma.athlete.findMany({
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.athlete.count(),
    ]);

    const result = new PaginatedResponseDto(
      athletes,
      total,
      pagination.page,
      pagination.limit,
    );

    // Cache result
    await this.redis.setJson(cacheKey, result, CACHE_TTL.LONG);

    return result;
  }

  async findOne(id: string): Promise<any> {
    const cacheKey = `${CACHE_KEYS.ATHLETE}:${id}`;

    // Try cache
    const cached = await this.redis.getJson<any>(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return cached;
    }

    const athlete = await this.prisma.athlete.findUnique({
      where: { id },
      include: {
        appearances: {
          include: {
            clip: {
              include: {
                video: {
                  select: {
                    id: true,
                    title: true,
                    source: true,
                    sourceId: true,
                    thumbnailUrl: true,
                  },
                },
              },
            },
          },
          take: 20,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            appearances: true,
          },
        },
      },
    });

    if (!athlete) {
      throw new NotFoundException(`Athlete with ID ${id} not found`);
    }

    // Cache result
    await this.redis.setJson(cacheKey, athlete, CACHE_TTL.LONG);

    return athlete;
  }

  async searchByName(query: string) {
    const athletes = await this.prisma.athlete.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { nickname: { contains: query, mode: 'insensitive' } },
          {
            aliases: {
              hasSome: [query],
            },
          },
        ],
      },
      take: 20,
      orderBy: { name: 'asc' },
    });

    return athletes;
  }

  async update(id: string, updateAthleteDto: UpdateAthleteDto) {
    try {
      const athlete = await this.prisma.athlete.update({
        where: { id },
        data: {
          ...updateAthleteDto,
          ...(updateAthleteDto.birthDate && {
            birthDate: new Date(updateAthleteDto.birthDate),
          }),
        },
      });

      this.logger.log(`Athlete updated: ${athlete.id}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.ATHLETE}:${id}`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.ATHLETE_LIST}:*`);

      return athlete;
    } catch (error) {
      this.logger.error(`Error updating athlete ${id}:`, error);
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.athlete.delete({ where: { id } });

      this.logger.log(`Athlete deleted: ${id}`);

      // Invalidate cache
      await this.redis.del(`${CACHE_KEYS.ATHLETE}:${id}`);
      await this.redis.invalidatePattern(`${CACHE_KEYS.ATHLETE_LIST}:*`);

      return { message: 'Athlete deleted successfully' };
    } catch (error) {
      this.logger.error(`Error deleting athlete ${id}:`, error);
      throw error;
    }
  }

  async getAppearances(id: string, pagination: PaginationDto) {
    const cacheKey = `${CACHE_KEYS.ATHLETE}:${id}:appearances:${pagination.page}:${pagination.limit}`;

    // Try cache
    const cached = await this.redis.getJson(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return cached;
    }

    const [appearances, total] = await Promise.all([
      this.prisma.athleteAppearance.findMany({
        where: { athleteId: id },
        include: {
          clip: {
            include: {
              video: {
                select: {
                  id: true,
                  title: true,
                  source: true,
                  sourceId: true,
                  thumbnailUrl: true,
                  duration: true,
                },
              },
            },
          },
        },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.athleteAppearance.count({ where: { athleteId: id } }),
    ]);

    const result = new PaginatedResponseDto(
      appearances,
      total,
      pagination.page,
      pagination.limit,
    );

    // Cache result
    await this.redis.setJson(cacheKey, result, CACHE_TTL.MEDIUM);

    return result;
  }

  async getStatistics(id: string) {
    const athlete = await this.findOne(id);

    const stats = await this.prisma.athleteAppearance.groupBy({
      by: ['outcome', 'role'],
      where: { athleteId: id },
      _count: true,
    });

    const totalAppearances = await this.prisma.athleteAppearance.count({
      where: { athleteId: id },
    });

    const wins = stats
      .filter((s) => s.outcome === 'win')
      .reduce((sum, s) => sum + s._count, 0);

    const losses = stats
      .filter((s) => s.outcome === 'loss')
      .reduce((sum, s) => sum + s._count, 0);

    const draws = stats
      .filter((s) => s.outcome === 'draw')
      .reduce((sum, s) => sum + s._count, 0);

    return {
      athlete: {
        id: athlete.id,
        name: athlete.name,
        team: athlete.team,
        belt: athlete.belt,
      },
      statistics: {
        totalAppearances,
        wins,
        losses,
        draws,
        winRate: totalAppearances > 0 ? (wins / (wins + losses + draws)) * 100 : 0,
        roleBreakdown: stats.map((s) => ({
          role: s.role,
          count: s._count,
        })),
      },
    };
  }
}
