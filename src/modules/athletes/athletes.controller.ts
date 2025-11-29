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
} from '@nestjs/swagger';
import { AthletesService } from './athletes.service';
import { CreateAthleteDto, UpdateAthleteDto } from './dto/athlete.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('athletes')
@Controller('athletes')
export class AthletesController {
  constructor(private readonly athletesService: AthletesService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new athlete',
    description: 'Register a new athlete in the database',
  })
  @ApiResponse({
    status: 201,
    description: 'Athlete successfully created',
  })
  @ApiResponse({
    status: 409,
    description: 'Athlete with this name already exists',
  })
  create(@Body() createAthleteDto: CreateAthleteDto) {
    return this.athletesService.create(createAthleteDto);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Get all athletes',
    description: 'Retrieve a paginated list of all athletes',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Athletes retrieved successfully',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.athletesService.findAll(pagination);
  }

  @Public()
  @Get('search')
  @ApiOperation({
    summary: 'Search athletes by name',
    description: 'Search for athletes by name, nickname, or alias',
  })
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Search query',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Search results',
  })
  search(@Query('q') query: string) {
    return this.athletesService.searchByName(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Get athlete by ID',
    description: 'Retrieve detailed information about a specific athlete',
  })
  @ApiParam({
    name: 'id',
    description: 'Athlete UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Athlete found',
  })
  @ApiResponse({
    status: 404,
    description: 'Athlete not found',
  })
  findOne(@Param('id') id: string) {
    return this.athletesService.findOne(id);
  }

  @Public()
  @Get(':id/statistics')
  @ApiOperation({
    summary: 'Get athlete statistics',
    description: 'Get win/loss record and other statistics for an athlete',
  })
  @ApiParam({ name: 'id', description: 'Athlete UUID' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
  })
  getStatistics(@Param('id') id: string) {
    return this.athletesService.getStatistics(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update athlete',
    description: 'Update athlete information',
  })
  @ApiParam({ name: 'id', description: 'Athlete UUID' })
  @ApiResponse({
    status: 200,
    description: 'Athlete updated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Athlete not found',
  })
  update(@Param('id') id: string, @Body() updateAthleteDto: UpdateAthleteDto) {
    return this.athletesService.update(id, updateAthleteDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete athlete',
    description: 'Delete an athlete from the database',
  })
  @ApiParam({ name: 'id', description: 'Athlete UUID' })
  @ApiResponse({
    status: 204,
    description: 'Athlete deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Athlete not found',
  })
  remove(@Param('id') id: string) {
    return this.athletesService.remove(id);
  }

  @Public()
  @Get(':id/appearances')
  @ApiOperation({
    summary: 'Get athlete appearances in clips',
    description: 'Get all clip appearances for a specific athlete',
  })
  @ApiParam({ name: 'id', description: 'Athlete UUID' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Appearances retrieved successfully',
  })
  getAppearances(@Param('id') id: string, @Query() pagination: PaginationDto) {
    return this.athletesService.getAppearances(id, pagination);
  }
}