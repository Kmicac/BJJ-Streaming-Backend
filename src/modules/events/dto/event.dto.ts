import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsObject,
  IsIn,
  IsArray,
  MinLength,
} from 'class-validator';
import { EventCategory } from '../../../common/interfaces';

export class CreateEventDto {
  @ApiProperty({
    description: 'Event name',
    example: 'IBJJF World Championship 2024',
    minLength: 3,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'Event name must be at least 3 characters long' })
  name: string;

  @ApiProperty({
    description: 'Event start date (ISO format)',
    example: '2024-06-01',
  })
  @IsDateString()
  @IsNotEmpty()
  date: string;

  @ApiPropertyOptional({
    description: 'Event end date (ISO format)',
    example: '2024-06-05',
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Full event location',
    example: 'Long Beach Convention Center, Long Beach, CA',
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional({
    description: 'City where the event takes place',
    example: 'Long Beach',
  })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional({
    description: 'Country where the event takes place',
    example: 'USA',
  })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({
    description: 'Organization hosting the event',
    example: 'IBJJF',
    enum: [
      'IBJJF',
      'ADCC',
      'UAEJJF',
      'NAGA',
      'Grappling Industries',
      'Fight To Win',
      'EBI',
      'Polaris',
      'Third Coast Grappling',
      'WNO',
      'Other',
    ],
  })
  @IsString()
  @IsOptional()
  organization?: string;

  @ApiPropertyOptional({
    description: 'Event category',
    example: 'gi',
    enum: EventCategory,
  })
  @IsString()
  @IsIn(Object.values(EventCategory))
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Additional event metadata',
    example: {
      venue: 'Long Beach Convention Center',
      capacity: 5000,
      divisions: ['Adult', 'Master', 'Juvenile'],
      prizes: { first: '$10,000', second: '$5,000', third: '$2,500' },
      streaming: { platform: 'FloGrappling', url: 'https://...' },
    },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateEventDto {
  @ApiPropertyOptional({
    description: 'Event name',
    minLength: 3,
  })
  @IsString()
  @MinLength(3)
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Event start date (ISO format)',
  })
  @IsDateString()
  @IsOptional()
  date?: string;

  @ApiPropertyOptional({
    description: 'Event end date (ISO format)',
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({
    description: 'Full event location',
  })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional({
    description: 'City',
  })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional({
    description: 'Country',
  })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({
    description: 'Organization',
  })
  @IsString()
  @IsOptional()
  organization?: string;

  @ApiPropertyOptional({
    description: 'Event category',
    enum: EventCategory,
  })
  @IsString()
  @IsIn(Object.values(EventCategory))
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Additional event metadata',
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class AddVideoToEventDto {
  @ApiProperty({
    description: 'Video ID to add to the event',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  videoId: string;

  @ApiPropertyOptional({
    description: 'Division or weight class',
    example: 'Heavyweight',
  })
  @IsString()
  @IsOptional()
  division?: string;

  @ApiPropertyOptional({
    description: 'Round or stage',
    example: 'Final',
    enum: ['Preliminary', 'Quarterfinal', 'Semifinal', 'Final', 'Absolute'],
  })
  @IsString()
  @IsOptional()
  round?: string;
}

export class EventFilterDto {
  @ApiPropertyOptional({
    description: 'Filter by organization',
    example: 'IBJJF',
  })
  @IsString()
  @IsOptional()
  organization?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    enum: EventCategory,
  })
  @IsString()
  @IsIn(Object.values(EventCategory))
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Filter by country',
    example: 'USA',
  })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({
    description: 'Filter by city',
    example: 'Long Beach',
  })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional({
    description: 'Filter by year',
    example: '2024',
  })
  @IsString()
  @IsOptional()
  year?: string;

  @ApiPropertyOptional({
    description: 'Search by name',
    example: 'World Championship',
  })
  @IsString()
  @IsOptional()
  search?: string;
}

export class EventResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'IBJJF World Championship 2024' })
  name: string;

  @ApiProperty({ example: '2024-06-01T00:00:00Z' })
  date: Date;

  @ApiProperty({ example: '2024-06-05T00:00:00Z', nullable: true })
  endDate: Date | null;

  @ApiProperty({ example: 'Long Beach, CA', nullable: true })
  location: string | null;

  @ApiProperty({ example: 'Long Beach', nullable: true })
  city: string | null;

  @ApiProperty({ example: 'USA', nullable: true })
  country: string | null;

  @ApiProperty({ example: 'IBJJF', nullable: true })
  organization: string | null;

  @ApiProperty({ example: 'gi', nullable: true })
  category: string | null;

  @ApiProperty({ nullable: true })
  metadata: any;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  updatedAt: Date;

  @ApiPropertyOptional({
    description: 'Number of videos associated with this event',
    example: 15,
  })
  videoCount?: number;

  @ApiPropertyOptional({
    description: 'Associated videos (if included)',
    type: 'array',
  })
  videos?: any[];
}

export class EventStatsDto {
  @ApiProperty({ example: 25 })
  totalVideos: number;

  @ApiProperty({ example: 150 })
  totalClips: number;

  @ApiProperty({ example: 50 })
  uniqueAthletes: number;

  @ApiProperty({
    example: { Heavyweight: 10, Lightweight: 8, Middleweight: 7 },
  })
  videosByDivision: Record<string, number>;

  @ApiProperty({
    example: { Final: 5, Semifinal: 10, Quarterfinal: 10 },
  })
  videosByRound: Record<string, number>;

  @ApiProperty({ example: '08:30:00' })
  totalDuration: string;
}