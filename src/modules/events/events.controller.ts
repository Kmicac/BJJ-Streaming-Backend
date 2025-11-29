import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import {
  CreateEventDto,
  UpdateEventDto,
  AddVideoToEventDto,
  EventFilterDto,
  EventResponseDto,
  EventStatsDto,
} from './dto/event.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/interfaces';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create a new event',
    description: 'Register a new BJJ event or tournament (Admin/Moderator only)',
  })
  @ApiResponse({
    status: 201,
    description: 'Event successfully created',
    type: EventResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Event already exists',
  })
  create(@Body() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Get all events',
    description: 'Retrieve a paginated and filtered list of events',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'organization', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'country', required: false, type: String })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'year', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Events retrieved successfully',
  })
  findAll(@Query() pagination: PaginationDto, @Query() filters: EventFilterDto) {
    return this.eventsService.findAll(pagination, filters);
  }

  @Public()
  @Get('upcoming')
  @ApiOperation({
    summary: 'Get upcoming events',
    description: 'Get events that are scheduled in the future',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Maximum number of events to return',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Upcoming events retrieved successfully',
  })
  findUpcoming(@Query('limit') limit?: number) {
    return this.eventsService.findUpcoming(limit);
  }

  @Public()
  @Get('past')
  @ApiOperation({
    summary: 'Get past events',
    description: 'Get events that have already occurred',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Maximum number of events to return',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Past events retrieved successfully',
  })
  findPast(@Query('limit') limit?: number) {
    return this.eventsService.findPast(limit);
  }

  @Public()
  @Get('organization/:organization')
  @ApiOperation({
    summary: 'Get events by organization',
    description: 'Retrieve all events from a specific organization',
  })
  @ApiParam({
    name: 'organization',
    description: 'Organization name',
    example: 'IBJJF',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Events retrieved successfully',
  })
  getByOrganization(
    @Param('organization') organization: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.eventsService.getByOrganization(organization, pagination);
  }

  @Public()
  @Get('category/:category')
  @ApiOperation({
    summary: 'Get events by category',
    description: 'Retrieve all events of a specific category (gi, nogi, mma)',
  })
  @ApiParam({
    name: 'category',
    description: 'Event category',
    example: 'gi',
    enum: ['gi', 'nogi', 'mma'],
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Events retrieved successfully',
  })
  getByCategory(
    @Param('category') category: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.eventsService.getByCategory(category, pagination);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Get event by ID',
    description: 'Retrieve detailed information about a specific event including associated videos',
  })
  @ApiParam({
    name: 'id',
    description: 'Event UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Event found',
    type: EventResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Public()
  @Get(':id/statistics')
  @ApiOperation({
    summary: 'Get event statistics',
    description: 'Get detailed statistics about an event (videos, clips, athletes, duration)',
  })
  @ApiParam({
    name: 'id',
    description: 'Event UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: EventStatsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  getStatistics(@Param('id') id: string) {
    return this.eventsService.getStatistics(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update event',
    description: 'Update event information (Admin/Moderator only)',
  })
  @ApiParam({ name: 'id', description: 'Event UUID' })
  @ApiResponse({
    status: 200,
    description: 'Event updated successfully',
    type: EventResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete event',
    description: 'Delete an event (Admin only)',
  })
  @ApiParam({ name: 'id', description: 'Event UUID' })
  @ApiResponse({
    status: 204,
    description: 'Event deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Event not found',
  })
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }

  @Post(':id/videos')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Add video to event',
    description: 'Associate a video with an event (Admin/Moderator only)',
  })
  @ApiParam({ name: 'id', description: 'Event UUID' })
  @ApiResponse({
    status: 201,
    description: 'Video successfully added to event',
  })
  @ApiResponse({
    status: 404,
    description: 'Event or video not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Video already associated with this event',
  })
  addVideo(@Param('id') id: string, @Body() addVideoDto: AddVideoToEventDto) {
    return this.eventsService.addVideo(id, addVideoDto);
  }

  @Delete(':id/videos/:videoId')
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove video from event',
    description: 'Remove video association from an event (Admin/Moderator only)',
  })
  @ApiParam({ name: 'id', description: 'Event UUID' })
  @ApiParam({ name: 'videoId', description: 'Video UUID' })
  @ApiResponse({
    status: 204,
    description: 'Video removed from event successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Event or video not found',
  })
  removeVideo(@Param('id') id: string, @Param('videoId') videoId: string) {
    return this.eventsService.removeVideo(id, videoId);
  }
}
