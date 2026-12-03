import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { FeesService } from './fees.service.js';
import type { FeeStatus } from './schemas/fee.schema.js';
import { CreateFeeChargeDto } from './dto/create-fee-charge.dto.js';
import { RecordFeePaymentDto } from './dto/record-fee-payment.dto.js';

@ApiTags('Fees')
@ApiBearerAuth()
@Controller('fees')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.TEACHER)
export class FeesController {
  constructor(private readonly feesService: FeesService) {}

  @Post('charges')
  @Roles(UserRole.ADMIN)
  createCharge(@Body() dto: CreateFeeChargeDto) {
    return this.feesService.createCharge(dto);
  }

  @Patch('charges/:id/pay')
  @Roles(UserRole.ADMIN)
  recordPayment(
    @Param('id') id: string,
    @Body() dto: RecordFeePaymentDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.feesService.recordPayment(id, dto, userId);
  }

  @Get()
  findAll(@Query() query: { studentId?: string; academicYearId?: string; status?: FeeStatus }) {
    return this.feesService.findAll(query);
  }

  @Get('student/:studentId')
  findByStudent(
    @Param('studentId') studentId: string,
    @Query('academicYearId') academicYearId?: string,
  ) {
    return this.feesService.findByStudent(studentId, academicYearId);
  }
}
