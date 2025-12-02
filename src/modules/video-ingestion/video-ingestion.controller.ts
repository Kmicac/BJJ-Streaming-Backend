import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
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
import { VideoIngestionService } from '@modules/video-ingestion/services/video-ingestion.service';
import {
  IngestYoutubeVideoDto,
  IngestionStatusDto,
  CancelIngestionDto,
} from './dto/video-ingestion.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/interfaces/index';

@ApiTags('Video Ingestion')
@Controller('video-ingestion')
export class VideoIngestionController {
  constructor(
    private readonly videoIngestionService: VideoIngestionService,
  ) {}

  @Post('youtube')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Ingest a YouTube video',
    description:
      'Start the process of downloading and ingesting a YouTube video. Creates a video record and enqueues download job.',
  })
  @ApiResponse({
    status: 201,
    description: 'Video ingestion started successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid YouTube URL' })
  @ApiResponse({ status: 409, description: 'Video already exists' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin/Moderator only' })
  async ingestYoutubeVideo(
    @Body() dto: IngestYoutubeVideoDto,
    @Request() req,
  ) {
    const result = await this.videoIngestionService.ingestYoutubeVideo(
      dto,
      req.user.userId,
    );

    return {
      success: true,
      data: result,
      message: 'Video ingestion started successfully',
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all ingestions',
    description: 'Get a paginated list of all video ingestions with optional status filter',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'DOWNLOADING', 'DOWNLOADED', 'FAILED', 'CANCELLED'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiResponse({
    status: 200,
    description: 'List of ingestions retrieved successfully',
  })
  async getAllIngestions(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.videoIngestionService.getAllIngestions({
      status,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });

    return {
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get ingestion status by ID',
    description: 'Get the current status of a specific video ingestion',
  })
  @ApiResponse({
    status: 200,
    description: 'Ingestion status retrieved successfully',
    type: IngestionStatusDto,
  })
  @ApiResponse({ status: 404, description: 'Ingestion not found' })
  async getIngestionStatus(@Param('id') id: string) {
    const data = await this.videoIngestionService.getIngestionStatus(id);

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
    summary: 'Get ingestion status by video ID',
    description: 'Get the ingestion status for a specific video',
  })
  @ApiResponse({
    status: 200,
    description: 'Ingestion status retrieved successfully',
    type: IngestionStatusDto,
  })
  @ApiResponse({ status: 404, description: 'Ingestion not found for this video' })
  async getIngestionStatusByVideoId(@Param('videoId') videoId: string) {
    const data =
      await this.videoIngestionService.getIngestionStatusByVideoId(videoId);

    return {
      success: true,
      data,
    };
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an ingestion',
    description: 'Cancel an ongoing or pending video ingestion',
  })
  @ApiResponse({
    status: 200,
    description: 'Ingestion cancelled successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot cancel ingestion with current status',
  })
  @ApiResponse({ status: 404, description: 'Ingestion not found' })
  async cancelIngestion(
    @Param('id') id: string,
    @Body() dto: CancelIngestionDto,
  ) {
    await this.videoIngestionService.cancelIngestion(id, dto.reason);

    return {
      success: true,
      message: 'Ingestion cancelled successfully',
    };
  }

  @Patch(':id/retry')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Retry a failed ingestion',
    description: 'Retry a failed video ingestion by re-enqueueing the download job',
  })
  @ApiResponse({
    status: 200,
    description: 'Ingestion retry initiated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Can only retry failed ingestions',
  })
  @ApiResponse({ status: 404, description: 'Ingestion not found' })
  async retryIngestion(@Param('id') id: string) {
    await this.videoIngestionService.retryIngestion(id);

    return {
      success: true,
      message: 'Ingestion retry initiated successfully',
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete an ingestion',
    description:
      'Delete an ingestion record and optionally the associated video',
  })
  @ApiQuery({
    name: 'deleteVideo',
    required: false,
    type: Boolean,
    description: 'Also delete the associated video',
    example: false,
  })
  @ApiResponse({
    status: 200,
    description: 'Ingestion deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Ingestion not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async deleteIngestion(
    @Param('id') id: string,
    @Query('deleteVideo') deleteVideo?: string,
  ) {
    await this.videoIngestionService.deleteIngestion(
      id,
      deleteVideo === 'true',
    );

    return {
      success: true,
      message: 'Ingestion deleted successfully',
    };
  }
}