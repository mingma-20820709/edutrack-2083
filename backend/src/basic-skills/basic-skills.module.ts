import { Module } from '@nestjs/common';
import { BasicSkillsController } from './basic-skills.controller.js';
import { BasicSkillsService } from './basic-skills.service.js';

@Module({
  controllers: [BasicSkillsController],
  providers: [BasicSkillsService]
})
export class BasicSkillsModule {}
