import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsUUID,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AthleteRole, DetectionType, MatchOutcome } from '../../../common/interfaces';

export class CreateAthleteAppearanceDto {
  @ApiProperty({
    description: 'Clip ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  clipId: string;

  @ApiProperty({
    description: 'Athlete ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  athleteId: string;

  @ApiProperty({
    description: 'Role of the athlete in the clip',
    enum: AthleteRole,
    example: AthleteRole.COMPETITOR_1,
  })
  @IsString()
  @IsIn(Object.values(AthleteRole))
  role: string;

  @ApiPropertyOptional({
    description: 'Detection confidence (0.0 to 1.0)',
    example: 0.95,
    minimum: 0,
    maximum: 1,
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  @Type(() => Number)
  confidence?: number;

  @ApiPropertyOptional({
    description: 'Detection type',
    enum: DetectionType,
    example: DetectionType.MANUAL,
    default: DetectionType.MANUAL,
  })
  @IsString()
  @IsIn(Object.values(DetectionType))
  @IsOptional()
  detectionType?: string;

  @ApiPropertyOptional({
    description: 'Match outcome for this athlete',
    enum: MatchOutcome,
    example: MatchOutcome.WIN,
  })
  @IsString()
  @IsIn(Object.values(MatchOutcome))
  @IsOptional()
  outcome?: string;
}

export class UpdateAthleteAppearanceDto {
  @ApiPropertyOptional({
    description: 'Role of the athlete in the clip',
    enum: AthleteRole,
  })
  @IsString()
  @IsIn(Object.values(AthleteRole))
  @IsOptional()
  role?: string;

  @ApiPropertyOptional({
    description: 'Detection confidence (0.0 to 1.0)',
    minimum: 0,
    maximum: 1,
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  @Type(() => Number)
  confidence?: number;

  @ApiPropertyOptional({
    description: 'Detection type',
    enum: DetectionType,
  })
  @IsString()
  @IsIn(Object.values(DetectionType))
  @IsOptional()
  detectionType?: string;

  @ApiPropertyOptional({
    description: 'Match outcome for this athlete',
    enum: MatchOutcome,
  })
  @IsString()
  @IsIn(Object.values(MatchOutcome))
  @IsOptional()
  outcome?: string;
}