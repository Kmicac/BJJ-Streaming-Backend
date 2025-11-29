import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsIn, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class SearchDto {
  @ApiProperty({
    description: 'Search query string',
    example: 'Gordon Ryan',
    minLength: 2,
  })
  @IsString()
  q: string;

  @ApiPropertyOptional({
    description: 'Type of content to search',
    example: 'all',
    enum: ['all', 'video', 'athlete', 'event', 'clip'],
    default: 'all',
  })
  @IsString()
  @IsIn(['all', 'video', 'athlete', 'event', 'clip'])
  @IsOptional()
  type?: string = 'all';

  @ApiPropertyOptional({
    description: 'Maximum number of results per type',
    example: 10,
    minimum: 1,
    maximum: 50,
    default: 10,
  })
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 10;
}

export class AdvancedSearchDto {
  @ApiProperty({
    description: 'Search query string',
    example: 'heel hook',
  })
  @IsString()
  q: string;

  @ApiPropertyOptional({
    description: 'Type of content to search',
    enum: ['all', 'video', 'athlete', 'event', 'clip'],
  })
  @IsString()
  @IsIn(['all', 'video', 'athlete', 'event', 'clip'])
  @IsOptional()
  type?: string;

  @ApiPropertyOptional({
    description: 'Filter by organization',
    example: 'IBJJF',
  })
  @IsString()
  @IsOptional()
  organization?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'gi',
    enum: ['gi', 'nogi', 'mma'],
  })
  @IsString()
  @IsIn(['gi', 'nogi', 'mma'])
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Filter by belt level',
    example: 'black',
    enum: ['white', 'blue', 'purple', 'brown', 'black'],
  })
  @IsString()
  @IsIn(['white', 'blue', 'purple', 'brown', 'black'])
  @IsOptional()
  belt?: string;

  @ApiPropertyOptional({
    description: 'Filter by year',
    example: '2024',
  })
  @IsString()
  @IsOptional()
  year?: string;

  @ApiPropertyOptional({
    description: 'Filter by technique/position',
    example: 'heel_hook',
  })
  @IsString()
  @IsOptional()
  technique?: string;

  @ApiPropertyOptional({
    description: 'Results per type',
    minimum: 1,
    maximum: 50,
    default: 10,
  })
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 10;
}

export class SearchResultDto {
  @ApiProperty({
    description: 'Total number of results found',
    example: 42,
  })
  totalResults: number;

  @ApiProperty({
    description: 'Search query used',
    example: 'Gordon Ryan',
  })
  query: string;

  @ApiProperty({
    description: 'Video results',
    type: 'array',
  })
  videos: any[];

  @ApiProperty({
    description: 'Athlete results',
    type: 'array',
  })
  athletes: any[];

  @ApiProperty({
    description: 'Event results',
    type: 'array',
  })
  events: any[];

  @ApiProperty({
    description: 'Clip results',
    type: 'array',
  })
  clips: any[];

  @ApiProperty({
    description: 'Search execution time in milliseconds',
    example: 45,
  })
  executionTime: number;
}

export class AutocompleteDto {
  @ApiProperty({
    description: 'Partial search query',
    example: 'Gord',
    minLength: 2,
  })
  @IsString()
  q: string;

  @ApiPropertyOptional({
    description: 'Type of content for autocomplete',
    enum: ['all', 'athlete', 'event', 'technique'],
    default: 'all',
  })
  @IsString()
  @IsIn(['all', 'athlete', 'event', 'technique'])
  @IsOptional()
  type?: string = 'all';

  @ApiPropertyOptional({
    description: 'Maximum number of suggestions',
    minimum: 1,
    maximum: 20,
    default: 5,
  })
  @IsInt()
  @Min(1)
  @Max(20)
  @Type(() => Number)
  @IsOptional()
  limit?: number = 5;
}

export class AutocompleteSuggestion {
  @ApiProperty({ example: 'Gordon Ryan' })
  value: string;

  @ApiProperty({ example: 'athlete' })
  type: string;

  @ApiProperty({ example: 'gordon-ryan' })
  id: string;

  @ApiPropertyOptional({ example: 'New Wave Jiu-Jitsu' })
  subtitle?: string;
}

export class PopularSearchesDto {
  @ApiProperty({
    description: 'List of popular search queries',
    example: [
      { query: 'Gordon Ryan', count: 1523 },
      { query: 'ADCC 2022', count: 987 },
      { query: 'heel hook', count: 756 },
    ],
  })
  searches: Array<{ query: string; count: number }>;

  @ApiProperty({
    description: 'Time period for these statistics',
    example: 'last_7_days',
  })
  period: string;
}