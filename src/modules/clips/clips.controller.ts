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
import { ClipResponseDto, CreateClipDto, UpdateClipDto } from './dto/clip.dto';
import { ClipsService } from './clips.service';

@ApiTags('clips')
@Controller('clips')
export class ClipsController {
  constructor(private readonly clipsService: ClipsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new clip',
    description: 'Create a clip segment from a video',
  })
  @ApiResponse({
    status: 201,
    description: 'Clip successfully created',
    type: ClipResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Video not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid time range',
  })
  create(@Body() createClipDto: CreateClipDto) {
    return this.clipsService.create(createClipDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get clip by ID',
    description: 'Retrieve detailed information about a specific clip',
  })
  @ApiParam({
    name: 'id',
    description: 'Clip UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Clip found',
    type: ClipResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Clip not found',
  })
  findOne(@Param('id') id: string) {
    return this.clipsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update clip',
    description: 'Update clip information',
  })
  @ApiParam({ name: 'id', description: 'Clip UUID' })
  @ApiResponse({
    status: 200,
    description: 'Clip updated successfully',
    type: ClipResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Clip not found',
  })
  update(@Param('id') id: string, @Body() updateClipDto: UpdateClipDto) {
    return this.clipsService.update(id, updateClipDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete clip',
    description: 'Delete a clip',
  })
  @ApiParam({ name: 'id', description: 'Clip UUID' })
  @ApiResponse({
    status: 204,
    description: 'Clip deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Clip not found',
  })
  remove(@Param('id') id: string) {
    return this.clipsService.remove(id);
  }
}

@ApiTags('videos')
@Controller('videos/:videoId/clips')
export class VideoClipsController {
  constructor(private readonly clipsService: ClipsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get clips by video',
    description: 'Retrieve all clips for a specific video',
  })
  @ApiParam({
    name: 'videoId',
    description: 'Video UUID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Clips retrieved successfully',
  })
  findByVideo(@Param('videoId') videoId: string, @Query() pagination: PaginationDto) {
    return this.clipsService.findByVideo(videoId, pagination);
  }
}

@ApiTags('athletes')
@Controller('athletes/:athleteId/clips')
export class AthleteClipsController {
  constructor(private readonly clipsService: ClipsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get clips by athlete',
    description: 'Retrieve all clips featuring a specific athlete',
  })
  @ApiParam({
    name: 'athleteId',
    description: 'Athlete UUID',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Clips retrieved successfully',
  })
  findByAthlete(
    @Param('athleteId') athleteId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.clipsService.findByAthlete(athleteId, pagination);
  }
}
