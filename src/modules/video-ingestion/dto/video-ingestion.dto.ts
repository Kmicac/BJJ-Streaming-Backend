import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsUrl,
  IsOptional,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class IngestYoutubeVideoDto {
  @ApiProperty({
    description: 'YouTube video URL',
    example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  })
  @IsUrl({}, { message: 'Must be a valid URL' })
  @IsNotEmpty()
  @Matches(
    /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/,
    { message: 'Must be a valid YouTube URL' },
  )
  youtubeUrl: string;

  @ApiProperty({
    description: 'Video title',
    example: 'ADCC 2022 - Gordon Ryan vs Nicholas Meregali',
    minLength: 3,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  title: string;

  @ApiPropertyOptional({
    description: 'Video description',
    example: 'Full match from ADCC 2022 final',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Event ID to associate with this video',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  eventId?: string;
}

export class IngestionStatusDto {
  @ApiProperty({
    description: 'Ingestion ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Associated video ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  videoId: string;

  @ApiProperty({
    description: 'YouTube URL',
    example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  })
  youtubeUrl: string;

  @ApiProperty({
    description: 'YouTube video ID',
    example: 'dQw4w9WgXcQ',
  })
  youtubeId: string;

  @ApiProperty({
    description: 'Current status',
    enum: ['PENDING', 'DOWNLOADING', 'DOWNLOADED', 'FAILED', 'CANCELLED'],
    example: 'DOWNLOADING',
  })
  status: string;

  @ApiProperty({
    description: 'Download progress (0-100)',
    example: 45,
  })
  progress: number;

  @ApiPropertyOptional({
    description: 'Path to downloaded file',
    example: 'videos/123e4567-e89b-12d3-a456-426614174000/original.mp4',
  })
  originalPath?: string;

  @ApiPropertyOptional({
    description: 'File size in bytes',
    example: 1500000000,
  })
  fileSize?: bigint;

  @ApiPropertyOptional({
    description: 'When download started',
  })
  startedAt?: Date;

  @ApiPropertyOptional({
    description: 'When download completed',
  })
  completedAt?: Date;

  @ApiPropertyOptional({
    description: 'When download failed',
  })
  failedAt?: Date;

  @ApiPropertyOptional({
    description: 'Error message if failed',
    example: 'Video not available in your country',
  })
  errorMessage?: string;

  @ApiProperty({
    description: 'Created at',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Updated at',
  })
  updatedAt: Date;
}

export class YoutubeMetadataDto {
  @ApiProperty({
    description: 'YouTube video ID',
    example: 'dQw4w9WgXcQ',
  })
  id: string;

  @ApiProperty({
    description: 'Video title from YouTube',
    example: 'ADCC 2022 Full Stream',
  })
  title: string;

  @ApiPropertyOptional({
    description: 'Video description from YouTube',
  })
  description?: string;

  @ApiProperty({
    description: 'Duration in seconds',
    example: 21600,
  })
  duration: number;

  @ApiPropertyOptional({
    description: 'Thumbnail URL',
    example: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
  })
  thumbnail?: string;

  @ApiPropertyOptional({
    description: 'Upload date',
  })
  uploadDate?: string;

  @ApiPropertyOptional({
    description: 'Channel name',
    example: 'FloGrappling',
  })
  channel?: string;

  @ApiPropertyOptional({
    description: 'View count',
    example: 1500000,
  })
  viewCount?: number;
}

export class CancelIngestionDto {
  @ApiProperty({
    description: 'Reason for cancellation',
    example: 'Wrong video uploaded',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}