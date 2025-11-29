import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
    ApiOperation,
    ApiParam,
    ApiQuery,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateVideoDto, UpdateVideoDto, VideoResponseDto } from './dto/video.dto';
import { VideosService } from './videos.service';

@ApiTags('videos')
@Controller('videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Post()
  @ApiOperation({
    summary: 'Register a new video',
    description: 'Register a video from YouTube, Vimeo, or custom source',
  })
  @ApiResponse({
    status: 201,
    description: 'Video successfully registered',
    type: VideoResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Video already exists',
  })
  create(@Body() createVideoDto: CreateVideoDto) {
    return this.videosService.create(createVideoDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all videos',
    description: 'Retrieve a paginated list of all videos',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Videos retrieved successfully',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.videosService.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get video by ID',
    description:
      'Retrieve detailed information about a specific video including clips and events',
  })
  @ApiParam({
    name: 'id',
    description: 'Video UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Video found',
    type: VideoResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  findOne(@Param('id') id: string) {
    return this.videosService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update video',
    description: 'Update video information',
  })
  @ApiParam({ name: 'id', description: 'Video UUID' })
  @ApiResponse({
    status: 200,
    description: 'Video updated successfully',
    type: VideoResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  update(@Param('id') id: string, @Body() updateVideoDto: UpdateVideoDto) {
    return this.videosService.update(id, updateVideoDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete video',
    description: 'Delete a video and all associated clips',
  })
  @ApiParam({ name: 'id', description: 'Video UUID' })
  @ApiResponse({
    status: 204,
    description: 'Video deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  remove(@Param('id') id: string) {
    return this.videosService.remove(id);
  }

  @Post(':id/process')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Enqueue video for processing',
    description: 'Add video to processing queue for analysis and clip extraction',
  })
  @ApiParam({ name: 'id', description: 'Video UUID' })
  @ApiResponse({
    status: 202,
    description: 'Video processing enqueued',
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  enqueueProcessing(@Param('id') id: string) {
    return this.videosService.enqueueProcessing(id);
  }
}
