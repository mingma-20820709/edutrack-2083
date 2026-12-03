
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import Joi from 'joi';
import { schoolTenantPlugin } from '../schools/school-tenant.plugin.js';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',

      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),

        MONGODB_URI: Joi.string().required(),

        JWT_SECRET: Joi.string().min(32).required(),

        JWT_EXPIRES_IN: Joi.string().default('15m'),

        JWT_REFRESH_SECRET: Joi.string().min(32).required(),

        JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

        ADMIN_EMAIL: Joi.string().email().required(),

        ADMIN_PASSWORD: Joi.string().min(12).required(),

        ADMIN_USERNAME: Joi.string().min(3).max(30).required(),

        SCHOOL_NAME: Joi.string().min(2).max(120).default('EduTrack'),

        FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),

        SMTP_HOST: Joi.string().allow('').optional(),
        SMTP_PORT: Joi.number().default(587),
        SMTP_SECURE: Joi.boolean().default(false),
        SMTP_USER: Joi.string().allow('').optional(),
        SMTP_PASS: Joi.string().allow('').optional(),
        SMTP_FROM: Joi.string().default('EduTrack <no-reply@example.com>'),

        TWILIO_ACCOUNT_SID: Joi.string().allow('').optional(),
        TWILIO_AUTH_TOKEN: Joi.string().allow('').optional(),
        TWILIO_FROM_NUMBER: Joi.string().allow('').optional(),

        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
      }),
    }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
        connectionFactory: (connection) => {
          connection.plugin(schoolTenantPlugin);
          return connection;
        },
      }),
    }),
  ],

  exports: [MongooseModule],
})
export class DatabaseModule {}
