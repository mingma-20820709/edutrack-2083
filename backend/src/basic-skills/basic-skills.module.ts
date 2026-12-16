import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { BasicSkillRecord, BasicSkillRecordSchema } from './schemas/basic-skill-record.schema.js';
import { BasicSkillsController } from './basic-skills.controller.js';
import { BasicSkillsService } from './basic-skills.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BasicSkillRecord.name, schema: BasicSkillRecordSchema },
      { name: Student.name, schema: StudentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Subject.name, schema: SubjectSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
    ]),
  ],
  controllers: [BasicSkillsController],
  providers: [BasicSkillsService],
  exports: [BasicSkillsService],
})
export class BasicSkillsModule {}
