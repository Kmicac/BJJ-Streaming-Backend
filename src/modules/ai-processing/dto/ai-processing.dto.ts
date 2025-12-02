import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsOptional,
  IsNumber,
  Min,
  Max,
  IsEnum,
  IsBoolean,
} from 'class-validator';

// ================== START PROCESSING ==================

export class StartProcessingDto {
  @ApiProperty({
    description: 'Video ID to process',
    example: '460a7511-f1dc-4b2e-9f53-df55b3959d6a',
  })
  @IsUUID()
  @IsNotEmpty()
  videoId: string;

  @ApiPropertyOptional({
    description: 'Enable OCR detection',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  enableOCR?: boolean;

  @ApiPropertyOptional({
    description: 'Enable audio transcription',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  enableAudioTranscription?: boolean;

  @ApiPropertyOptional({
    description: 'Enable scene detection',
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  enableSceneDetection?: boolean;

  @ApiPropertyOptional({
    description: 'Minimum confidence threshold for detections (0.0-1.0)',
    default: 0.7,
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  minConfidence?: number;
}

// ================== PROCESSING STATUS ==================

export class ProcessingStatusDto {
  @ApiProperty({
    description: 'Processing ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Video ID',
    example: '460a7511-f1dc-4b2e-9f53-df55b3959d6a',
  })
  videoId: string;

  @ApiProperty({
    description: 'Processing status',
    enum: ['PENDING', 'ANALYZING', 'GENERATING_CLIPS', 'COMPLETED', 'FAILED', 'CANCELLED'],
    example: 'ANALYZING',
  })
  status: string;

  @ApiProperty({
    description: 'Processing progress (0-100)',
    example: 45,
  })
  progress: number;

  @ApiProperty({
    description: 'Scene detection completed',
  })
  sceneDetectionDone: boolean;

  @ApiProperty({
    description: 'OCR completed',
  })
  ocrDone: boolean;

  @ApiProperty({
    description: 'Audio transcription completed',
  })
  audioTranscriptDone: boolean;

  @ApiProperty({
    description: 'Clip generation completed',
  })
  clipGenerationDone: boolean;

  @ApiPropertyOptional({
    description: 'Total scenes detected',
    example: 24,
  })
  totalScenes?: number;

  @ApiPropertyOptional({
    description: 'Total athlete detections',
    example: 8,
  })
  totalDetections?: number;

  @ApiPropertyOptional({
    description: 'Total clips generated',
    example: 4,
  })
  totalClipsGenerated?: number;

  @ApiPropertyOptional({
    description: 'When processing started',
  })
  startedAt?: Date;

  @ApiPropertyOptional({
    description: 'When processing completed',
  })
  completedAt?: Date;

  @ApiPropertyOptional({
    description: 'Error message if failed',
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

// ================== DETECTION RESULT ==================

export class DetectionResultDto {
  @ApiProperty({
    description: 'Detection ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Video processing ID',
  })
  videoProcessingId: string;

  @ApiPropertyOptional({
    description: 'Matched athlete ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  athleteId?: string;

  @ApiPropertyOptional({
    description: 'Matched athlete info',
  })
  athlete?: {
    id: string;
    name: string;
    nickname?: string;
  };

  @ApiProperty({
    description: 'Raw detected text',
    example: 'GORDON RYAN',
  })
  detectedName: string;

  @ApiProperty({
    description: 'Timestamp in video (seconds)',
    example: 125.5,
  })
  timestamp: number;

  @ApiPropertyOptional({
    description: 'Duration of appearance (seconds)',
    example: 15.0,
  })
  duration?: number;

  @ApiProperty({
    description: 'Detection method',
    enum: ['OCR', 'AUDIO', 'MANUAL', 'COMBINED'],
    example: 'OCR',
  })
  method: string;

  @ApiProperty({
    description: 'Confidence score (0.0-1.0)',
    example: 0.85,
  })
  confidence: number;

  @ApiProperty({
    description: 'Review status',
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'UNCERTAIN'],
    example: 'PENDING',
  })
  status: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
  })
  metadata?: any;

  @ApiProperty({
    description: 'Created at',
  })
  createdAt: Date;
}

// ================== SCENE ==================

export class SceneDto {
  @ApiProperty({
    description: 'Scene start time (seconds)',
    example: 125.5,
  })
  startTime: number;

  @ApiProperty({
    description: 'Scene end time (seconds)',
    example: 140.5,
  })
  endTime: number;

  @ApiProperty({
    description: 'Scene duration (seconds)',
    example: 15.0,
  })
  duration: number;

  @ApiPropertyOptional({
    description: 'Scene confidence score',
    example: 0.92,
  })
  confidence?: number;
}

// ================== REVIEW DETECTION ==================

export class ReviewDetectionDto {
  @ApiProperty({
    description: 'Review action',
    enum: ['APPROVED', 'REJECTED', 'UNCERTAIN'],
    example: 'APPROVED',
  })
  @IsEnum(['APPROVED', 'REJECTED', 'UNCERTAIN'])
  @IsNotEmpty()
  action: 'APPROVED' | 'REJECTED' | 'UNCERTAIN';

  @ApiPropertyOptional({
    description: 'Correct athlete ID if different from detected',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  correctAthleteId?: string;

  @ApiPropertyOptional({
    description: 'Review notes',
    example: 'Name was partially occluded but correct',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}

// ================== GENERATE CLIPS ==================

export class GenerateClipsDto {
  @ApiProperty({
    description: 'Video processing ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  videoProcessingId: string;

  @ApiPropertyOptional({
    description: 'Minimum confidence for clip generation (0.0-1.0)',
    default: 0.85,
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  minConfidence?: number;

  @ApiPropertyOptional({
    description: 'Only generate clips for approved detections',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  onlyApproved?: boolean;

  @ApiPropertyOptional({
    description: 'Padding before detection (seconds)',
    default: 10,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  paddingBefore?: number;

  @ApiPropertyOptional({
    description: 'Padding after detection (seconds)',
    default: 10,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  paddingAfter?: number;
}