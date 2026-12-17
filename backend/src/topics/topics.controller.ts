import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateTopicDto } from './dto/create-topic.dto.js';
import { QueryTopicsDto } from './dto/query-topics.dto.js';
import { UpdateTopicDto } from './dto/update-topic.dto.js';
import { TopicsService, type TopicActor } from './topics.service.js';

@ApiTags('Topics')
@ApiBearerAuth()
@Controller('topics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Post()
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Create a topic under an active subject' })
  create(@Body() dto: CreateTopicDto) {
    return this.topicsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List topics; teachers are restricted to assigned subjects and classes' })
  findAll(@Query() query: QueryTopicsDto, @CurrentUser() actor: TopicActor) {
    return this.topicsService.findAll(query, actor);
  }

  @Patch(':id')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Update topic details' })
  update(@Param('id') id: string, @Body() dto: UpdateTopicDto) {
    return this.topicsService.update(id, dto);
  }

  @Patch(':id/deactivate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Deactivate a topic without deleting history' })
  deactivate(@Param('id') id: string) {
    return this.topicsService.deactivate(id);
  }
}
