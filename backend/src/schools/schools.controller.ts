import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RegisterSchoolDto } from './dto/register-school.dto.js';
import { SchoolsService } from './schools.service.js';

@ApiTags('Schools')
@Controller('schools')
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Post('register')
  @Throttle({ default: { limit: 3, ttl: 60 * 60 * 1000 } })
  @ApiOperation({ summary: 'Register a school and its first administrator' })
  register(@Body() dto: RegisterSchoolDto) {
    return this.schoolsService.register(dto);
  }
}
