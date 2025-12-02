import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AiProcessingService } from './services/ai-processing.service';
import {
  StartProcessingDto,
  ProcessingStatusDto,
  DetectionResultDto,
  ReviewDetectionDto,
  GenerateClipsDto,
} from './dto/ai-processing.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/interfaces';

@ApiTags('AI Processing')
@Controller('ai-processing')
export class AiProcessingController {
  constructor(
    private readonly aiProcessingService: AiProcessingService,
  ) {}

  @Post('start')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Start AI processing for a video',
    description:
      'Analyze video using OCR, audio transcription, and scene detection to identify athletes',
  })
  @ApiResponse({
    status: 201,
    description: 'Processing started successfully',
    type: ProcessingStatusDto,
  })
  @ApiResponse({ status: 400, description: 'Video not downloaded yet' })
  @ApiResponse({ status: 404, description: 'Video not found' })
  @ApiResponse({ status: 409, description: 'Already being processed' })
  async startProcessing(@Body() dto: StartProcessingDto) {
    const result = await this.aiProcessingService.startProcessing(dto);

    return {
      success: true,
      data: result.processing,
      message: 'AI processing started successfully',
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get processing status by ID',
    description: 'Get the current status of AI processing for a video',
  })
  @ApiResponse({
    status: 200,
    description: 'Processing status retrieved successfully',
    type: ProcessingStatusDto,
  })
  @ApiResponse({ status: 404, description: 'Processing not found' })
  async getProcessingStatus(@Param('id') id: string) {
    const data = await this.aiProcessingService.getProcessingStatus(id);

    return {
      success: true,
      data,
    };
  }

  @Get('video/:videoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get processing status by video ID',
    description: 'Get the AI processing status for a specific video',
  })
  @ApiResponse({
    status: 200,
    description: 'Processing status retrieved successfully',
    type: ProcessingStatusDto,
  })
  @ApiResponse({ status: 404, description: 'Processing not found for this video' })
  async getProcessingStatusByVideoId(@Param('videoId') videoId: string) {
    const data =
      await this.aiProcessingService.getProcessingStatusByVideoId(videoId);

    return {
      success: true,
      data,
    };
  }

  @Get(':processingId/detections')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all detections for a processing',
    description: 'Get athlete detections found by AI with optional filters',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'UNCERTAIN'],
  })
  @ApiQuery({
    name: 'minConfidence',
    required: false,
    type: Number,
    example: 0.8,
  })
  @ApiResponse({
    status: 200,
    description: 'Detections retrieved successfully',
    type: [DetectionResultDto],
  })
  async getDetections(
    @Param('processingId') processingId: string,
    @Query('status') status?: string,
    @Query('minConfidence') minConfidence?: string,
  ) {
    const detections = await this.aiProcessingService.getDetections(
      processingId,
      {
        status,
        minConfidence: minConfidence ? parseFloat(minConfidence) : undefined,
      },
    );

    return {
      success: true,
      data: detections,
      total: detections.length,
    };
  }

  @Patch('detections/:detectionId/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Review a detection',
    description: 'Approve, reject, or mark detection as uncertain',
  })
  @ApiResponse({
    status: 200,
    description: 'Detection reviewed successfully',
    type: DetectionResultDto,
  })
  @ApiResponse({ status: 404, description: 'Detection not found' })
  async reviewDetection(
    @Param('detectionId') detectionId: string,
    @Body() dto: ReviewDetectionDto,
    @Request() req,
  ) {
    const data = await this.aiProcessingService.reviewDetection(
      detectionId,
      dto,
      req.user.userId,
    );

    return {
      success: true,
      data,
      message: 'Detection reviewed successfully',
    };
  }

  @Post('generate-clips')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Generate clips from detections',
    description:
      'Create video clips based on approved athlete detections',
  })
  @ApiResponse({
    status: 202,
    description: 'Clip generation job enqueued',
  })
  @ApiResponse({
    status: 400,
    description: 'Processing must be completed first',
  })
  async generateClips(@Body() dto: GenerateClipsDto) {
    await this.aiProcessingService.generateClips(dto);

    return {
      success: true,
      message: 'Clip generation job enqueued successfully',
    };
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel processing',
    description: 'Cancel an ongoing AI processing job',
  })
  @ApiResponse({
    status: 200,
    description: 'Processing cancelled successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot cancel processing with current status',
  })
  @ApiResponse({ status: 404, description: 'Processing not found' })
  async cancelProcessing(@Param('id') id: string) {
    await this.aiProcessingService.cancelProcessing(id);

    return {
      success: true,
      message: 'Processing cancelled successfully',
    };
  }
}