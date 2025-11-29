import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { SearchService } from './search.service';
import {
  SearchDto,
  AdvancedSearchDto,
  SearchResultDto,
  AutocompleteDto,
  AutocompleteSuggestion,
  PopularSearchesDto,
} from './dto/search.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('search')
@Controller('search')
@Public() // All search endpoints are public
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ApiOperation({
    summary: 'Search across all content',
    description:
      'Search for videos, athletes, events, and clips. ' +
      'Supports filtering by type and returns paginated results.',
  })
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Search query (minimum 2 characters)',
    example: 'Gordon Ryan',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Type of content to search',
    enum: ['all', 'video', 'athlete', 'event', 'clip'],
    example: 'all',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Maximum results per type',
    type: Number,
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results',
    type: SearchResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid search query (too short or too long)',
  })
  async search(@Query() searchDto: SearchDto): Promise<SearchResultDto> {
    return this.searchService.search(searchDto);
  }

  @Get('advanced')
  @ApiOperation({
    summary: 'Advanced search with filters',
    description:
      'Search with additional filters like organization, category, belt level, year, and technique',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'type', required: false, enum: ['all', 'video', 'athlete', 'event', 'clip'] })
  @ApiQuery({ name: 'organization', required: false, description: 'Filter by organization', example: 'IBJJF' })
  @ApiQuery({ name: 'category', required: false, enum: ['gi', 'nogi', 'mma'] })
  @ApiQuery({ name: 'belt', required: false, enum: ['white', 'blue', 'purple', 'brown', 'black'] })
  @ApiQuery({ name: 'year', required: false, description: 'Filter by year', example: '2024' })
  @ApiQuery({ name: 'technique', required: false, description: 'Filter by technique', example: 'heel_hook' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Advanced search results',
    type: SearchResultDto,
  })
  async advancedSearch(@Query() advancedSearchDto: AdvancedSearchDto): Promise<SearchResultDto> {
    return this.searchService.advancedSearch(advancedSearchDto);
  }

  @Get('autocomplete')
  @ApiOperation({
    summary: 'Autocomplete suggestions',
    description:
      'Get search suggestions as the user types. ' +
      'Returns relevant athletes, events, and techniques.',
  })
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Partial query (minimum 2 characters)',
    example: 'Gord',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'Type for autocomplete',
    enum: ['all', 'athlete', 'event', 'technique'],
    example: 'all',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Maximum number of suggestions',
    type: Number,
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Autocomplete suggestions',
    type: [AutocompleteSuggestion],
  })
  async autocomplete(@Query() autocompleteDto: AutocompleteDto): Promise<AutocompleteSuggestion[]> {
    return this.searchService.autocomplete(autocompleteDto);
  }

  @Get('popular')
  @ApiOperation({
    summary: 'Get popular searches',
    description: 'Get the most popular search queries for a given time period',
  })
  @ApiQuery({
    name: 'period',
    required: false,
    description: 'Time period',
    enum: ['today', 'week', 'month'],
    example: 'week',
  })
  @ApiResponse({
    status: 200,
    description: 'Popular searches',
    type: PopularSearchesDto,
  })
  async getPopularSearches(
    @Query('period') period?: 'today' | 'week' | 'month',
  ): Promise<PopularSearchesDto> {
    return this.searchService.getPopularSearches(period || 'week');
  }

  @Get('videos')
  @ApiOperation({
    summary: 'Search videos only',
    description: 'Search specifically for videos',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'Video search results',
  })
  async searchVideos(@Query('q') query: string, @Query('limit') limit?: number) {
    return this.searchService.search({ q: query, type: 'video', limit: limit || 20 });
  }

  @Get('athletes')
  @ApiOperation({
    summary: 'Search athletes only',
    description: 'Search specifically for athletes',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'Athlete search results',
  })
  async searchAthletes(@Query('q') query: string, @Query('limit') limit?: number) {
    return this.searchService.search({ q: query, type: 'athlete', limit: limit || 20 });
  }

  @Get('events')
  @ApiOperation({
    summary: 'Search events only',
    description: 'Search specifically for events',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'Event search results',
  })
  async searchEvents(@Query('q') query: string, @Query('limit') limit?: number) {
    return this.searchService.search({ q: query, type: 'event', limit: limit || 20 });
  }

  @Get('clips')
  @ApiOperation({
    summary: 'Search clips only',
    description: 'Search specifically for clips',
  })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'Clip search results',
  })
  async searchClips(@Query('q') query: string, @Query('limit') limit?: number) {
    return this.searchService.search({ q: query, type: 'clip', limit: limit || 20 });
  }
}