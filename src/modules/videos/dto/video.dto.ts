import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsInt, IsObject, IsIn, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateVideoDto {
  @ApiProperty({
    description: 'Video source platform',
    example: 'youtube',
    enum: ['youtube', 'vimeo', 'custom'],
  })
  @IsString()
  @IsNotEmpty()
  @IsIn(['youtube', 'vimeo', 'custom'])
  source: string;

  @ApiProperty({
    description: 'Video ID from the source platform',
    example: 'dQw4w9WgXcQ',
  })
  @IsString()
  @IsNotEmpty()
  sourceId: string;

  @ApiProperty({
    description: 'Video title',
    example: 'Gordon Ryan vs Buchecha - ADCC 2022 Final',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({
    description: 'Video description',
    example: 'Epic match between two legends',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Video duration in seconds',
    example: 1200,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  duration?: number;

  @ApiPropertyOptional({
    description: 'Thumbnail URL',
    example: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
  })
  @IsString()
  @IsOptional()
  thumbnailUrl?: string;

  @ApiPropertyOptional({
    description: 'Video processing status',
    example: 'pending',
    enum: ['pending', 'processing', 'completed', 'failed'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['pending', 'processing', 'completed', 'failed'])
  status?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
    example: { views: 1000000, uploadDate: '2022-09-17' },
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateVideoDto {
  @ApiPropertyOptional({
    description: 'Video title',
    example: 'Gordon Ryan vs Buchecha - ADCC 2022 Final (Full Match)',
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'Video description',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Video duration in seconds',
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  duration?: number;

  @ApiPropertyOptional({
    description: 'Thumbnail URL',
  })
  @IsString()
  @IsOptional()
  thumbnailUrl?: string;

  @ApiPropertyOptional({
    description: 'Video status',
    enum: ['pending', 'processing', 'completed', 'failed'],
  })
  @IsString()
  @IsOptional()
  @IsIn(['pending', 'processing', 'completed', 'failed'])
  status?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class VideoResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'youtube' })
  source: string;

  @ApiProperty({ example: 'dQw4w9WgXcQ' })
  sourceId: string;

  @ApiProperty({ example: 'Gordon Ryan vs Buchecha - ADCC 2022 Final' })
  title: string;

  @ApiProperty({ example: 'Epic match between two legends', nullable: true })
  description: string | null;

  @ApiProperty({ example: 1200, nullable: true })
  duration: number | null;

  @ApiProperty({ example: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg', nullable: true })
  thumbnailUrl: string | null;

  @ApiProperty({ example: { views: 1000000 }, nullable: true })
  metadata: any;

  @ApiProperty({ example: 'completed' })
  status: string;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00Z' })
  updatedAt: Date;
}
