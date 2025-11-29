import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.module';
import { RedisService } from '../../config/redis.module';
import {
  SearchDto,
  AdvancedSearchDto,
  SearchResultDto,
  AutocompleteDto,
  AutocompleteSuggestion,
  PopularSearchesDto,
} from './dto/search.dto';
import { CACHE_TTL, CACHE_KEYS, SEARCH_CONFIG } from '../../common/constants';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async search(searchDto: SearchDto): Promise<SearchResultDto> {
    const startTime = Date.now();

    // Validate query length
    if (searchDto.q.length < SEARCH_CONFIG.MIN_QUERY_LENGTH) {
      throw new BadRequestException(
        `Search query must be at least ${SEARCH_CONFIG.MIN_QUERY_LENGTH} characters`,
      );
    }

    if (searchDto.q.length > SEARCH_CONFIG.MAX_QUERY_LENGTH) {
      throw new BadRequestException(
        `Search query must not exceed ${SEARCH_CONFIG.MAX_QUERY_LENGTH} characters`,
      );
    }

    const cacheKey = `${CACHE_KEYS.SEARCH}:${searchDto.type}:${searchDto.q}:${searchDto.limit}`;

    // Try cache
    const cached = await this.redis.getJson<SearchResultDto>(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for search: ${searchDto.q}`);
      return cached;
    }

    const query = searchDto.q.trim();
    const limit = searchDto.limit || 10;

    const results: SearchResultDto = {
      totalResults: 0,
      query,
      videos: [],
      athletes: [],
      events: [],
      clips: [],
      executionTime: 0,
    };

    // Search Videos
    if (searchDto.type === 'all' || searchDto.type === 'video') {
      results.videos = await this.searchVideos(query, limit);
    }

    // Search Athletes
    if (searchDto.type === 'all' || searchDto.type === 'athlete') {
      results.athletes = await this.searchAthletes(query, limit);
    }

    // Search Events
    if (searchDto.type === 'all' || searchDto.type === 'event') {
      results.events = await this.searchEvents(query, limit);
    }

    // Search Clips
    if (searchDto.type === 'all' || searchDto.type === 'clip') {
      results.clips = await this.searchClips(query, limit);
    }

    // Calculate totals
    results.totalResults =
      results.videos.length +
      results.athletes.length +
      results.events.length +
      results.clips.length;

    results.executionTime = Date.now() - startTime;

    // Track search query (for popular searches)
    await this.trackSearch(query);

    // Cache results
    await this.redis.setJson(cacheKey, results, CACHE_TTL.SHORT);

    this.logger.log(
      `Search completed: "${query}" (${results.totalResults} results in ${results.executionTime}ms)`,
    );

    return results;
  }

  async advancedSearch(advancedSearchDto: AdvancedSearchDto): Promise<SearchResultDto> {
    const startTime = Date.now();
    const query = advancedSearchDto.q.trim();
    const limit = advancedSearchDto.limit || 10;

    const results: SearchResultDto = {
      totalResults: 0,
      query,
      videos: [],
      athletes: [],
      events: [],
      clips: [],
      executionTime: 0,
    };

    // Build where clauses with filters
    const videoWhere: any = {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    };

    const athleteWhere: any = {
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { nickname: { contains: query, mode: 'insensitive' } },
        { team: { contains: query, mode: 'insensitive' } },
      ],
    };

    if (advancedSearchDto.belt) {
      athleteWhere.belt = advancedSearchDto.belt;
    }

    const eventWhere: any = {
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { location: { contains: query, mode: 'insensitive' } },
      ],
    };

    if (advancedSearchDto.organization) {
      eventWhere.organization = {
        equals: advancedSearchDto.organization,
        mode: 'insensitive',
      };
    }

    if (advancedSearchDto.category) {
      eventWhere.category = advancedSearchDto.category;
    }

    if (advancedSearchDto.year) {
      const year = parseInt(advancedSearchDto.year, 10);
      eventWhere.date = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`),
      };
    }

    const clipWhere: any = {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ],
    };

    // Execute searches with filters
    if (!advancedSearchDto.type || advancedSearchDto.type === 'all' || advancedSearchDto.type === 'video') {
      results.videos = await this.prisma.video.findMany({
        where: videoWhere,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
      });
    }

    if (!advancedSearchDto.type || advancedSearchDto.type === 'all' || advancedSearchDto.type === 'athlete') {
      results.athletes = await this.prisma.athlete.findMany({
        where: athleteWhere,
        take: limit,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          nickname: true,
          team: true,
          belt: true,
          weightClass: true,
          nationality: true,
        },
      });
    }

    if (!advancedSearchDto.type || advancedSearchDto.type === 'all' || advancedSearchDto.type === 'event') {
      results.events = await this.prisma.event.findMany({
        where: eventWhere,
        take: limit,
        orderBy: { date: 'desc' },
        select: {
          id: true,
          name: true,
          date: true,
          location: true,
          organization: true,
          category: true,
        },
      });
    }

    if (!advancedSearchDto.type || advancedSearchDto.type === 'all' || advancedSearchDto.type === 'clip') {
      results.clips = await this.prisma.clip.findMany({
        where: clipWhere,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          startTime: true,
          endTime: true,
          duration: true,
          video: {
            select: {
              id: true,
              title: true,
              thumbnailUrl: true,
            },
          },
        },
      });
    }

    results.totalResults =
      results.videos.length +
      results.athletes.length +
      results.events.length +
      results.clips.length;

    results.executionTime = Date.now() - startTime;

    await this.trackSearch(query);

    return results;
  }

  async autocomplete(autocompleteDto: AutocompleteDto): Promise<AutocompleteSuggestion[]> {
    const query = autocompleteDto.q.trim();
    const limit = autocompleteDto.limit || 5;

    if (query.length < 2) {
      return [];
    }

    const suggestions: AutocompleteSuggestion[] = [];

    // Autocomplete athletes
    if (autocompleteDto.type === 'all' || autocompleteDto.type === 'athlete') {
      const athletes = await this.prisma.athlete.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { nickname: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: limit,
        select: {
          id: true,
          name: true,
          team: true,
        },
      });

      suggestions.push(
        ...athletes.map((athlete) => ({
          value: athlete.name,
          type: 'athlete',
          id: athlete.id,
          subtitle: athlete.team || undefined,
        })),
      );
    }

    // Autocomplete events
    if (autocompleteDto.type === 'all' || autocompleteDto.type === 'event') {
      const events = await this.prisma.event.findMany({
        where: {
          name: { contains: query, mode: 'insensitive' },
        },
        take: limit,
        select: {
          id: true,
          name: true,
          organization: true,
        },
      });

      suggestions.push(
        ...events.map((event) => ({
          value: event.name,
          type: 'event',
          id: event.id,
          subtitle: event.organization || undefined,
        })),
      );
    }

    // Autocomplete techniques (from constants)
    if (autocompleteDto.type === 'all' || autocompleteDto.type === 'technique') {
      const techniques = [
        'armbar',
        'triangle',
        'kimura',
        'guillotine',
        'heel_hook',
        'ankle_lock',
        'rear_naked_choke',
        'omoplata',
        'darce',
        'anaconda',
      ];

      const matchingTechniques = techniques
        .filter((tech) => tech.toLowerCase().includes(query.toLowerCase()))
        .slice(0, limit);

      suggestions.push(
        ...matchingTechniques.map((tech) => ({
          value: tech.replace(/_/g, ' '),
          type: 'technique',
          id: tech,
        })),
      );
    }

    return suggestions.slice(0, limit);
  }

  async getPopularSearches(period: 'today' | 'week' | 'month' = 'week'): Promise<PopularSearchesDto> {
    const cacheKey = `${CACHE_KEYS.SEARCH}:popular:${period}`;

    // Try cache
    const cached = await this.redis.getJson<PopularSearchesDto>(cacheKey);
    if (cached) {
      return cached;
    }

    // In production, this would query actual search logs
    // For now, return mock data
    const mockSearches = [
      { query: 'Gordon Ryan', count: 1523 },
      { query: 'ADCC 2022', count: 987 },
      { query: 'heel hook', count: 756 },
      { query: 'Mikey Musumeci', count: 654 },
      { query: 'IBJJF Worlds', count: 543 },
      { query: 'berimbolo', count: 432 },
      { query: 'Buchecha', count: 398 },
      { query: 'leg lock', count: 356 },
      { query: 'Guard passing', count: 312 },
      { query: 'Triangle choke', count: 289 },
    ];

    const result: PopularSearchesDto = {
      searches: mockSearches.slice(0, 10),
      period: `last_${period === 'today' ? '1_day' : period === 'week' ? '7_days' : '30_days'}`,
    };

    // Cache for 1 hour
    await this.redis.setJson(cacheKey, result, CACHE_TTL.LONG);

    return result;
  }

  private async searchVideos(query: string, limit: number) {
    return this.prisma.video.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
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
    });
  }

  private async searchAthletes(query: string, limit: number) {
    return this.prisma.athlete.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { nickname: { contains: query, mode: 'insensitive' } },
          { team: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        nickname: true,
        team: true,
        belt: true,
        weightClass: true,
        nationality: true,
        _count: {
          select: {
            appearances: true,
          },
        },
      },
    });
  }

  private async searchEvents(query: string, limit: number) {
    return this.prisma.event.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { location: { contains: query, mode: 'insensitive' } },
          { organization: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { date: 'desc' },
      select: {
        id: true,
        name: true,
        date: true,
        location: true,
        organization: true,
        category: true,
        _count: {
          select: {
            eventVideos: true,
          },
        },
      },
    });
  }

  private async searchClips(query: string, limit: number) {
    return this.prisma.clip.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        startTime: true,
        endTime: true,
        duration: true,
        video: {
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
          },
        },
      },
    });
  }

  private async trackSearch(query: string) {
    try {
      // Increment search count in Redis
      const key = `search:count:${query.toLowerCase()}`;
      await this.redis.getClient().incr(key);
      // Set expiry to 30 days
      await this.redis.getClient().expire(key, 30 * 24 * 60 * 60);
    } catch (error) {
      this.logger.error('Error tracking search:', error);
      // Don't throw - tracking is not critical
    }
  }
}
