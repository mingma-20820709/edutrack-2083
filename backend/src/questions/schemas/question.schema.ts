
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  Schema as MongooseSchema,
  Types,
} from 'mongoose';

import type { HydratedDocument } from 'mongoose';

export type CurriculumQuestionDocument = HydratedDocument<CurriculumQuestion>;

// -------------------------------------
// QUESTION TYPES
// -------------------------------------

export enum QuestionType {
  MCQ = 'mcq',
  SHORT_ANSWER = 'short_answer',
  LONG_ANSWER = 'long_answer',
  MATHEMATICAL = 'mathematical',
  FILL_BLANK = 'fill_blank',
  TRUE_FALSE = 'true_false',
  DIAGRAM = 'diagram',
  PRACTICAL = 'practical',
}

// -------------------------------------
// DIFFICULTY
// -------------------------------------

export enum QuestionDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

// -------------------------------------
// QUESTION STATUS
// -------------------------------------

export enum QuestionAssessmentMode {
  READ_ONLY = 'read_only',
  WRITE_ONLY = 'write_only',
  BOTH = 'both',
}

export enum QuestionAssessmentCriterion {
  MEMORIZATION = 'memorization', MEANING = 'meaning', FLUENCY = 'fluency',
  PRONUNCIATION = 'pronunciation', RECALL = 'recall', CORRECTNESS = 'correctness',
  INDEPENDENCE = 'independence', WORKING_STEPS = 'working_steps', HANDWRITING = 'handwriting',
  LETTER_FORMATION = 'letter_formation', SPACING = 'spacing', ALIGNMENT = 'alignment', PRESENTATION = 'presentation',
}

export enum QuestionStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

// -------------------------------------
// QUESTION OPTION INTERFACE
// -------------------------------------

export interface QuestionOption {
  key: string;
  text: string;
  latex?: string;
  imageUrl?: string;
}

// -------------------------------------
// QUESTION MEDIA INTERFACE
// -------------------------------------

export interface QuestionMedia {
  type: 'image' | 'diagram';
  url: string;
  altText?: string;
  caption?: string;
}

// -------------------------------------
// MAIN QUESTION SCHEMA
// -------------------------------------

@Schema({
  timestamps: true,
  collection: 'questions',
})
export class CurriculumQuestion {

  // Unique optional question code
  @Prop({
    trim: true,
    uppercase: true,
  })
  questionCode?: string;

  // Question subject
  @Prop({
    type: Types.ObjectId,
    ref: 'Subject',
    required: true,
  })
  subjectId: Types.ObjectId;

  // Related topic or chapter
  @Prop({
    type: Types.ObjectId,
    ref: 'Topic',
    required: true,
  })
  topicId: Types.ObjectId;

  // Applicable classes.
  // Empty array means no class-specific restriction.
  @Prop({
    type: [Types.ObjectId],
    ref: 'SchoolClass',
    default: [],
  })
  classIds: Types.ObjectId[];

  // Question type
  @Prop({
    type: String,
    enum: QuestionType,
    required: true,
  })
  questionType: QuestionType;

  // Main question text
  @Prop({
    required: true,
    trim: true,
  })
  questionText: string;

  // Mathematical LaTeX expression
  @Prop()
  questionLatex?: string;

  // Options for MCQ questions
  @Prop({
    type: [
      {
        key: { type: String, required: true },
        text: { type: String, required: true },
        latex: { type: String },
        imageUrl: { type: String },
      },
    ],
    default: [],
  })
  options: QuestionOption[];

  // Question images and diagrams
  @Prop({
    type: [
      {
        type: {
          type: String,
          enum: ['image', 'diagram'],
          required: true,
        },
        url: { type: String, required: true },
        altText: { type: String },
        caption: { type: String },
      },
    ],
    default: [],
  })
  media: QuestionMedia[];

  // Correct answer.
  // Hidden by default to prevent accidental exposure to students.
  @Prop({
    type: MongooseSchema.Types.Mixed,
    select: false,
  })
  answerKey?: Record<string, unknown>;

  // Explanation of the correct answer.
  @Prop({
    type: String,
    select: false,
  })
  explanation?: string;

  // Evaluation rubric for subjective questions.
  @Prop({
    type: MongooseSchema.Types.Mixed,
    select: false,
  })
  markingRubric?: Record<string, unknown>;

  @Prop({ type: String, enum: QuestionAssessmentMode, default: QuestionAssessmentMode.WRITE_ONLY })
  assessmentMode: QuestionAssessmentMode;

  @Prop({ type: [String], enum: QuestionAssessmentCriterion, default: [] })
  assessmentCriteria: QuestionAssessmentCriterion[];

  // Difficulty level
  @Prop({
    type: String,
    enum: QuestionDifficulty,
    default: QuestionDifficulty.MEDIUM,
  })
  difficulty: QuestionDifficulty;

  // Maximum marks
  @Prop({
    required: true,
    min: 0.1,
    default: 1,
  })
  marks: number;

  // Optional negative marks
  @Prop({
    min: 0,
    default: 0,
  })
  negativeMarks: number;

  // Search tags
  @Prop({
    type: [String],
    default: [],
  })
  tags: string[];

  // Estimated completion time in minutes
  @Prop({
    min: 1,
  })
  estimatedMinutes?: number;

  // Question status
  @Prop({
    type: String,
    enum: QuestionStatus,
    default: QuestionStatus.DRAFT,
  })
  status: QuestionStatus;

  // Allow automatic question generation
  @Prop({
    default: true,
  })
  isRandomizable: boolean;

  // Question version
  @Prop({
    default: 1,
    min: 1,
  })
  version: number;

  // Question creator
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy: Types.ObjectId;

  // Last editor
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
  })
  updatedBy?: Types.ObjectId;
}

// -------------------------------------
// CREATE MONGOOSE SCHEMA
// -------------------------------------

export const CurriculumQuestionSchema =
  SchemaFactory.createForClass(CurriculumQuestion);

// -------------------------------------
// DATABASE INDEXES
// -------------------------------------

CurriculumQuestionSchema.index({
  subjectId: 1,
  topicId: 1,
  difficulty: 1,
  status: 1,
});

CurriculumQuestionSchema.index({
  classIds: 1,
  subjectId: 1,
  difficulty: 1,
});

CurriculumQuestionSchema.index({
  tags: 1,
});
