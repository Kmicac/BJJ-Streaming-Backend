import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsObject, IsDateString } from 'class-validator';

export class CreateAthleteDto {
  @ApiProperty({ description: 'Athlete name', example: 'Gordon Ryan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Nickname', example: 'The King' })
  @IsString()
  @IsOptional()
  nickname?: string;

  @ApiPropertyOptional({ description: 'Alternative names', example: ['Gordon Ryan', 'G Ryan'] })
  @IsArray()
  @IsOptional()
  aliases?: string[];

  @ApiPropertyOptional({ description: 'Team', example: 'New Wave Jiu-Jitsu' })
  @IsString()
  @IsOptional()
  team?: string;

  @ApiPropertyOptional({ description: 'Belt level', example: 'black' })
  @IsString()
  @IsOptional()
  belt?: string;

  @ApiPropertyOptional({ description: 'Weight class', example: 'heavyweight' })
  @IsString()
  @IsOptional()
  weightClass?: string;

  @ApiPropertyOptional({ description: 'Nationality', example: 'USA' })
  @IsString()
  @IsOptional()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Birth date', example: '1995-07-08' })
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiPropertyOptional({ description: 'Biography' })
  @IsString()
  @IsOptional()
  biography?: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateAthleteDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nickname?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  aliases?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  team?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  belt?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  weightClass?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nationality?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  biography?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}