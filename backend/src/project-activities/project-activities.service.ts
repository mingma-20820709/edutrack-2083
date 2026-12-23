import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { AcademicPeriod, AcademicSessionType } from '../academic-management/schemas/period.schema.js';
import { Timetable, TimetableDay, TimetableStatus } from '../academic-management/schemas/timetable.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Enrollment, EnrollmentStatus } from '../enrollments/schemas/enrollment.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCategory } from '../notifications/schemas/notification.schema.js';
import { CreateProjectActivityDto } from './dto/create-project-activity.dto.js';
import { QueryProjectActivitiesDto } from './dto/query-project-activities.dto.js';
import { ProjectActivity, ProjectActivityStatus } from './schemas/project-activity.schema.js';
import { ProjectSubmission, ProjectSubmissionStatus } from './schemas/project-submission.schema.js';
import { SubmitProjectDto } from './dto/submit-project.dto.js';
import { ReviewProjectDto } from './dto/review-project.dto.js';

interface Actor { userId: string; role: UserRole }
@Injectable()
export class ProjectActivitiesService {
 constructor(
  @InjectModel(ProjectActivity.name) private readonly projectModel: Model<ProjectActivity>,
  @InjectModel(ProjectSubmission.name) private readonly submissionModel: Model<ProjectSubmission>,
  @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
  @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
  @InjectModel(Topic.name) private readonly topicModel: Model<Topic>,
  @InjectModel(AcademicYear.name) private readonly yearModel: Model<AcademicYear>,
  @InjectModel(AcademicPeriod.name) private readonly periodModel: Model<AcademicPeriod>,
  @InjectModel(Timetable.name) private readonly timetableModel: Model<Timetable>,
  @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
  @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
  @InjectModel(Student.name) private readonly studentModel: Model<Student>,
  @InjectModel(ParentStudent.name) private readonly parentStudentModel: Model<ParentStudent>,
  private readonly notifications: NotificationsService,
 ) {}
 async create(dto: CreateProjectActivityDto, actor: Actor) {
  for (const id of [dto.classId,dto.subjectId,dto.academicYearId,dto.periodId,...(dto.topicId?[dto.topicId]:[])]) this.assertId(id);
  const [schoolClass,subject,year,period] = await Promise.all([
   this.classModel.findOne({_id:dto.classId,isActive:true}).lean(),
   this.subjectModel.findOne({_id:dto.subjectId,isActive:true}).lean(),
   this.yearModel.findById(dto.academicYearId).lean(),
   this.periodModel.findOne({_id:dto.periodId,academicYearId:dto.academicYearId,sessionType:dto.sessionType,isActive:true}).lean(),
  ]);
  if(!schoolClass || !subject || !year || !period) throw new NotFoundException('Check that the class, subject, academic year and period are active.');
  if(schoolClass.academicYear!==year.name) throw new BadRequestException('Class and academic year do not match.');
  if(subject.classIds.length && !subject.classIds.some(id=>id.toString()===dto.classId)) throw new BadRequestException('Subject is not allocated to this class.');
  if(dto.topicId && !await this.topicModel.exists({_id:dto.topicId,subjectId:dto.subjectId,isActive:true})) throw new BadRequestException('Topic must be active and belong to the selected subject.');
  await this.assertTeacher(actor,dto.classId,dto.subjectId,dto.academicYearId);
  const timetable=await this.timetableModel.findOne({classId:dto.classId,academicYearId:dto.academicYearId,sessionType:dto.sessionType,status:TimetableStatus.PUBLISHED}).select('entries').lean() as unknown as {entries:Array<{dayOfWeek:TimetableDay;periodId:Types.ObjectId;subjectId:Types.ObjectId;teacherId:Types.ObjectId}>}|null;
  const entry=timetable?.entries.find(item=>item.dayOfWeek===dto.dayOfWeek && item.periodId.toString()===dto.periodId && item.subjectId.toString()===dto.subjectId);
  if(!entry) throw new BadRequestException('This subject is not scheduled for the selected class, day and period.');
  if(TEACHING_STAFF_ROLES.includes(actor.role as never)){
   const teacher=await this.teacherModel.findOne({userId:actor.userId,isActive:true}).select('_id').lean();
   if(!teacher || entry.teacherId.toString()!==teacher._id.toString()) throw new ForbiddenException('Only the teacher scheduled for this period can create its project.');
  }
  const assignedAt=dto.assignedAt?new Date(dto.assignedAt):new Date();
  const dueAt=new Date(dto.dueAt);
  if(Number.isNaN(dueAt.getTime()) || dueAt<=assignedAt) throw new BadRequestException('Project due date must be later than its assigned date.');
  const activityDay=(['sunday','monday','tuesday','wednesday','thursday','friday','saturday'] as const)[assignedAt.getUTCDay()];
  if(activityDay!==dto.dayOfWeek) throw new BadRequestException('The selected weekday must match the assigned date.');
  const enrollments=await this.enrollmentModel.find({classId:dto.classId,academicYearId:dto.academicYearId,status:EnrollmentStatus.ACTIVE}).select('studentId').lean();
  const roster=[...new Set(enrollments.map(item=>item.studentId.toString()))];
  const selected=dto.studentIds?.length?dto.studentIds:roster;
  if(!selected.length) throw new BadRequestException('There are no active students enrolled in this class.');
  if(new Set(selected).size!==selected.length || selected.some(id=>!roster.includes(id))) throw new BadRequestException('Selected students must be unique and actively enrolled in this class.');
  const active=await this.studentModel.countDocuments({_id:{$in:selected},status:StudentStatus.ACTIVE});
  if(active!==selected.length) throw new BadRequestException('One or more selected students are inactive.');
  const resources=(dto.resources??[]).map(item=>({label:item.label.trim(),url:item.url.trim()}));
  for(const item of resources){let parsed:URL;try{parsed=new URL(item.url)}catch{throw new BadRequestException('Project resource URLs must be valid HTTP or HTTPS links.')}if(!['http:','https:'].includes(parsed.protocol)) throw new BadRequestException('Project resource URLs must use HTTP or HTTPS.');}
  return this.projectModel.create({
   activityType:dto.activityType??'project',title:dto.title.trim(),instructions:dto.instructions.trim(),classId:dto.classId,subjectId:dto.subjectId,
   topicId:dto.topicId,academicYearId:dto.academicYearId,periodId:dto.periodId,sessionType:dto.sessionType,
   dayOfWeek:dto.dayOfWeek,studentIds:selected,resources,assignedAt,dueAt,status:ProjectActivityStatus.DRAFT,createdBy:actor.userId,
  });
 }
 async findAll(query:QueryProjectActivitiesDto,actor:Actor){
  const filter:QueryFilter<ProjectActivity>={};
  if(query.classId) filter.classId=new Types.ObjectId(query.classId);
  if(query.subjectId) filter.subjectId=new Types.ObjectId(query.subjectId);
  if(query.status) filter.status=query.status;
  if(query.activityType === 'project') filter.$and=[{ $or: [{activityType:'project'},{activityType:{$exists:false}}] }] as never;
  else if(query.activityType === 'practical') filter.activityType='practical';
  if(TEACHING_STAFF_ROLES.includes(actor.role as never)){
   const teacher=await this.teacherModel.findOne({userId:actor.userId,isActive:true}).select('_id').lean();
   if(!teacher) throw new ForbiddenException('Active teacher profile not found.');
   const assigned=await this.teacherAssignmentModel.find({teacherId:teacher._id,isActive:true}).select('classId subjectId academicYearId').lean();
   const clauses=assigned.map(a=>({classId:a.classId,subjectId:a.subjectId,academicYearId:a.academicYearId}));
   if(!clauses.length) return this.page([],0,query);
   filter.$or=clauses as never;
  } else if(!ACADEMIC_STAFF_ROLES.includes(actor.role as never)) throw new ForbiddenException('You cannot view project activities.');
  const page=query.page??1,limit=query.limit??20;
  const [data,total]=await Promise.all([this.projectModel.find(filter).populate('classId','className section').populate('subjectId','name code').populate('periodId','periodNumber startTime endTime').populate('createdBy','displayName username').sort({assignedAt:-1}).skip((page-1)*limit).limit(limit).lean(),this.projectModel.countDocuments(filter)]);
  return this.page(data,total,query);
 }
 async publish(id:string,actor:Actor){
  this.assertId(id);
  const project=await this.projectModel.findById(id);
  if(!project) throw new NotFoundException('Project activity not found.');
  if(project.status!==ProjectActivityStatus.DRAFT) throw new BadRequestException('Only draft projects can be published.');
  if(TEACHING_STAFF_ROLES.includes(actor.role as never) && project.createdBy.toString()!==actor.userId) throw new ForbiddenException('You can publish only projects you created.');
  if(!TEACHING_STAFF_ROLES.includes(actor.role as never) && !ACADEMIC_STAFF_ROLES.includes(actor.role as never)) throw new ForbiddenException('You cannot publish projects.');
  project.status=ProjectActivityStatus.PUBLISHED;project.publishedBy=new Types.ObjectId(actor.userId);project.publishedAt=new Date();
  await project.save();
  await this.notifications.notifyStudents(project.studentIds,{category:NotificationCategory.ASSIGNMENT,title:'New project assigned',message:project.title,entityType:'project_activity',entityId:project._id,actionUrl:'/my-work',actorUserId:new Types.ObjectId(actor.userId)});
  return project;
 }
 async findMine(actor:Actor){
  let studentIds:Types.ObjectId[]=[];
  if(actor.role===UserRole.STUDENT){
   const student=await this.studentModel.findOne({userId:new Types.ObjectId(actor.userId),status:StudentStatus.ACTIVE}).select('_id').lean();
   if(!student) return [];
   studentIds=[student._id];
  }else if(actor.role===UserRole.PARENT){
   const links=await this.parentStudentModel.find({parentUserId:new Types.ObjectId(actor.userId),isActive:true}).select('studentId').lean();
   studentIds=links.map(link=>link.studentId);
  }else throw new ForbiddenException('This view is for students and parents.');
  if(!studentIds.length) return [];
  const projects=await this.projectModel.find({studentIds:{$in:studentIds},status:{$in:[ProjectActivityStatus.PUBLISHED,ProjectActivityStatus.CLOSED]}}).populate('classId','className section').populate('subjectId','name code').populate('periodId','periodNumber startTime endTime').sort({dueAt:1}).lean();
  const submissions=await this.submissionModel.find({projectActivityId:{$in:projects.map(p=>p._id)},studentId:{$in:studentIds}}).lean();
  const byProject=new Map(submissions.map(item=>[item.projectActivityId.toString(),item]));
  return projects.map(project=>{
   const safeProject={...project} as Record<string,unknown>;
   delete safeProject.studentIds;
   return {...safeProject,submission:byProject.get(project._id.toString())??null};
  });
 }
 async submit(projectId:string,dto:SubmitProjectDto,actor:Actor){
  this.assertId(projectId);
  const student=await this.studentModel.findOne({userId:new Types.ObjectId(actor.userId),status:StudentStatus.ACTIVE}).select('_id').lean();
  if(!student) throw new ForbiddenException('Active student profile not found.');
  const project=await this.projectModel.findOne({_id:projectId,studentIds:student._id,status:ProjectActivityStatus.PUBLISHED});
  if(!project) throw new NotFoundException('Published project assigned to you was not found.');
  const description=dto.description.trim();
  if(!description) throw new BadRequestException('Submission description is required.');
  let resourceUrl=dto.resourceUrl?.trim();
  if(resourceUrl){let parsed:URL;try{parsed=new URL(resourceUrl)}catch{throw new BadRequestException('Submission link must be a valid HTTP or HTTPS URL.')}if(!['http:','https:'].includes(parsed.protocol)) throw new BadRequestException('Submission link must use HTTP or HTTPS.');}
  const existing=await this.submissionModel.findOne({projectActivityId:project._id,studentId:student._id});
  if(existing?.status===ProjectSubmissionStatus.REVIEWED) throw new BadRequestException('This project has already been reviewed. Contact your teacher if a correction is needed.');
  const isLate=new Date()>project.dueAt;
  if(existing){
   existing.description=description;existing.resourceUrl=resourceUrl;existing.submittedAt=new Date();existing.isLate=isLate;
   existing.status=ProjectSubmissionStatus.SUBMITTED;existing.teacherFeedback=undefined;existing.score=undefined;existing.reviewedAt=undefined;existing.reviewedBy=undefined;
   await existing.save();return existing;
  }
  return this.submissionModel.create({projectActivityId:project._id,studentId:student._id,description,resourceUrl,submittedAt:new Date(),isLate,status:ProjectSubmissionStatus.SUBMITTED});
 }
 async findSubmissions(projectId:string,actor:Actor){
  this.assertId(projectId);
  const project=await this.projectModel.findById(projectId).select('classId subjectId academicYearId createdBy').lean();
  if(!project) throw new NotFoundException('Project activity not found.');
  await this.assertCanReview(project,actor);
  return this.submissionModel.find({projectActivityId:project._id}).populate('studentId','admissionNumber firstName middleName lastName rollNumber').populate('reviewedBy','displayName username').sort({submittedAt:1}).lean();
 }
 async reviewSubmission(projectId:string,submissionId:string,dto:ReviewProjectDto,actor:Actor){
  this.assertId(projectId);this.assertId(submissionId);
  const project=await this.projectModel.findById(projectId).select('classId subjectId academicYearId createdBy').lean();
  if(!project) throw new NotFoundException('Project activity not found.');
  await this.assertCanReview(project,actor);
  const submission=await this.submissionModel.findOne({_id:submissionId,projectActivityId:projectId});
  if(!submission) throw new NotFoundException('Project submission not found.');
  submission.status=dto.status==='reviewed'?ProjectSubmissionStatus.REVIEWED:ProjectSubmissionStatus.RETURNED;
  submission.teacherFeedback=dto.teacherFeedback?.trim();submission.score=dto.score;
  submission.reviewedBy=new Types.ObjectId(actor.userId);submission.reviewedAt=new Date();
  await submission.save();return submission;
 }
 private async assertCanReview(project:{classId:Types.ObjectId;subjectId:Types.ObjectId;academicYearId:Types.ObjectId;createdBy:Types.ObjectId},actor:Actor){
  if(TEACHING_STAFF_ROLES.includes(actor.role as never)){
   const teacher=await this.teacherModel.findOne({userId:actor.userId,isActive:true}).select('_id').lean();
   if(!teacher) throw new ForbiddenException('Active teacher profile not found.');
   const assigned=await this.teacherAssignmentModel.exists({teacherId:teacher._id,classId:project.classId,subjectId:project.subjectId,academicYearId:project.academicYearId,isActive:true});
   if(!assigned) throw new ForbiddenException('You are not assigned to review this project.');
  }else if(!ACADEMIC_STAFF_ROLES.includes(actor.role as never)) throw new ForbiddenException('You cannot review project submissions.');
 }
 private async assertTeacher(actor:Actor,classId:string,subjectId:string,yearId:string){
  if(TEACHING_STAFF_ROLES.includes(actor.role as never)){
   const teacher=await this.teacherModel.findOne({userId:actor.userId,isActive:true}).select('_id').lean();
   if(!teacher) throw new ForbiddenException('Active teacher profile not found.');
   const ok=await this.teacherAssignmentModel.exists({teacherId:teacher._id,classId,subjectId,academicYearId:yearId,isActive:true});
   if(!ok) throw new ForbiddenException('You are not assigned to this class and subject.');
  }else if(!ACADEMIC_STAFF_ROLES.includes(actor.role as never)) throw new ForbiddenException('You cannot create project activities.');
 }
 private assertId(value:string){if(!Types.ObjectId.isValid(value)) throw new BadRequestException('Invalid ID format.');}
 private page(data:unknown[],total:number,query:QueryProjectActivitiesDto){
  const page=query.page??1,limit=query.limit??20;
  return {data,pagination:{total,page,limit,totalPages:Math.ceil(total/limit),hasNextPage:page*limit<total,hasPreviousPage:page>1}};
 }
}