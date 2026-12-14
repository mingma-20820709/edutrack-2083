import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  ACADEMIC_STAFF_ROLES,
  UserRole,
} from '../users/schemas/user.schema.js';
import { CreateTopicDto } from './dto/create-topic.dto.js';
import { QueryTopicsDto } from './dto/query-topics.dto.js';
import { UpdateTopicDto } from './dto/update-topic.dto.js';
import { TopicsService } from './topics.service.js';

@ApiTags('Topics and Curriculum')
@ApiBearerAuth()
@Controller('topics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Post()
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Create a chapter, unit or topic' })
  create(@Body() dto: CreateTopicDto) {
    return this.topicsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List curriculum nodes with filters and pagination' })
  findAll(@Query() query: QueryTopicsDto) {
    return this.topicsService.findAll(query);
  }

  @Get('subject/:subjectId/tree')
  @ApiOperation({ summary: 'Get a subject curriculum as a Chapter → Unit → Topic tree' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  findTree(
    @Param('subjectId') subjectId: string,
    @Query('includeInactive', new ParseBoolPipe({ optional: true })) includeInactive = false,
  ) {
    return this.topicsService.findTree(subjectId, includeInactive);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one curriculum node' })
  findOne(@Param('id') id: string) {
    return this.topicsService.findOne(id);
  }

  @Patch(':id')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Update a curriculum node' })
  update(@Param('id') id: string, @Body() dto: UpdateTopicDto) {
    return this.topicsService.update(id, dto);
  }

  @Patch(':id/activate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Activate a curriculum node' })
  activate(@Param('id') id: string) {
    return this.topicsService.activate(id);
  }

  @Patch(':id/deactivate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Deactivate a curriculum node without deleting its history' })
  deactivate(@Param('id') id: string) {
    return this.topicsService.deactivate(id);
  }
}
