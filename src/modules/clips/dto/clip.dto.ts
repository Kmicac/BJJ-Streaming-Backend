import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateClipDto {
  @ApiProperty({
    description: 'Video UUID to which the clip belongs',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  videoId: string;

  @ApiProperty({
    description: 'Start time in seconds',
    example: 60.5,
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  startTime: number;

  @ApiProperty({
    description: 'End time in seconds',
    example: 180.2,
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  endTime: number;

  @ApiPropertyOptional({
    description: 'Clip duration in seconds (defaults to endTime - startTime)',
    example: 119.7,
    minimum: 0,
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(0)
  duration?: number;

  @ApiPropertyOptional({
    description: 'Clip title',
    example: 'Gordon Ryan heel hook attempt',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Clip description',
    example: 'Gordon attempts a heel hook but Buchecha defends',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata as JSON',
    example: { technique: 'heel_hook', position: 'ashi_garami' },
  })
  @IsOptional()
  metadata?: Record<string, unknown>;
}

export class UpdateClipDto extends PartialType(CreateClipDto) {}

export class ClipResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  videoId: string;

  @ApiProperty({ example: 60.5 })
  startTime: number;

  @ApiProperty({ example: 180.2 })
  endTime: number;

  @ApiProperty({ example: 119.7 })
  duration: number;

  @ApiPropertyOptional({ example: 'Gordon Ryan heel hook attempt' })
  title?: string;

  @ApiPropertyOptional({ example: 'Gordon attempts a heel hook but Buchecha defends' })
  description?: string;

  @ApiPropertyOptional({ example: { technique: 'heel_hook', position: 'ashi_garami' } })
  metadata?: Record<string, unknown>;

  @ApiProperty({ example: '2022-09-17T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2022-09-18T00:00:00.000Z' })
  updatedAt: Date;
}
