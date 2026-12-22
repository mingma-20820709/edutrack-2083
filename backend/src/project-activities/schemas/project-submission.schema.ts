import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
export type ProjectSubmissionDocument = HydratedDocument<ProjectSubmission>;
export enum ProjectSubmissionStatus { SUBMITTED='submitted', REVIEWED='reviewed', RETURNED='returned' }
@Schema({timestamps:true,collection:'project_submissions'})
export class ProjectSubmission {
 @Prop({type:Types.ObjectId,ref:'ProjectActivity',required:true,index:true}) projectActivityId:Types.ObjectId;
 @Prop({type:Types.ObjectId,ref:'Student',required:true,index:true}) studentId:Types.ObjectId;
 @Prop({required:true,trim:true,maxlength:10000}) description:string;
 @Prop({trim:true,maxlength:1000}) resourceUrl?:string;
 @Prop({type:Date,required:true}) submittedAt:Date;
 @Prop({type:String,enum:ProjectSubmissionStatus,default:ProjectSubmissionStatus.SUBMITTED}) status:ProjectSubmissionStatus;
 @Prop({type:Boolean,default:false}) isLate:boolean;
 @Prop({trim:true,maxlength:3000}) teacherFeedback?:string;
 @Prop({type:Number,min:0,max:100}) score?:number;
 @Prop({type:Types.ObjectId,ref:'User'}) reviewedBy?:Types.ObjectId;
 @Prop({type:Date}) reviewedAt?:Date;
}
export const ProjectSubmissionSchema=SchemaFactory.createForClass(ProjectSubmission);
ProjectSubmissionSchema.index({projectActivityId:1,studentId:1},{unique:true});
