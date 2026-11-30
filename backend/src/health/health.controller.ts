
import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Check API and MongoDB connection',
  })
  checkHealth() {
    const databaseConnected = this.connection.readyState === 1;

    if (!databaseConnected) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'disconnected',
      });
    }

    return {
      status: 'success',
      application: 'EduTrack API',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
