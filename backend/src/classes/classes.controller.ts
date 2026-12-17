import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { ClassesService } from './classes.service.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';
import { QueryClassesDto } from './dto/query-classes.dto.js';

@ApiTags('Classes')
@ApiBearerAuth()
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Create a class' })
  create(@Body() dto: CreateClassDto) {
    return this.classesService.create(dto);
  }

  @Get()
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH)
  @ApiOperation({ summary: 'Get classes with filters and pagination' })
  findAll(@Query() query: QueryClassesDto) {
    return this.classesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a class by ID' })
  findOne(@Param('id') id: string) {
    return this.classesService.findOne(id);
  }

  @Patch(':id')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Update a class' })
  update(@Param('id') id: string, @Body() dto: UpdateClassDto) {
    return this.classesService.update(id, dto);
  }

  @Patch(':id/activate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Activate a class' })
  activate(@Param('id') id: string) {
    return this.classesService.activate(id);
  }

  @Patch(':id/deactivate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Deactivate a class' })
  deactivate(@Param('id') id: string) {
    return this.classesService.deactivate(id);
  }
}
