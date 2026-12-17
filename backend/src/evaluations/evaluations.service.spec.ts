import { EvaluationsService } from './evaluations.service.js';
import { QuestionType } from '../questions/schemas/question.schema.js';

describe('EvaluationsService objective marking', () => {
  const emptyModel = {};
  const service = new EvaluationsService(
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    { notifyStudents: vi.fn().mockResolvedValue(1) } as never,
  );
  const autoMark = (service as unknown as {
    autoMark: (question: unknown, answer: unknown) => number | null;
  }).autoMark.bind(service);

  it('auto-marks an MCQ answer by option key without depending on option order', () => {
    expect(autoMark({
      questionType: QuestionType.MCQ,
      answerKey: { correctOptionKeys: ['B', 'A'] },
      marks: 2,
      negativeMarks: 0,
    }, {
      selectedOptionKeys: ['a', 'b'],
    })).toBe(2);
  });

  it('applies configured negative marks to an incorrect objective answer', () => {
    expect(autoMark({
      questionType: QuestionType.MCQ,
      answerKey: { correctOptionKey: 'A' },
      marks: 2,
      negativeMarks: 0.5,
    }, {
      selectedOptionKeys: ['B'],
    })).toBe(-0.5);
  });

  it('normalizes Nepali true/false values', () => {
    expect(autoMark({
      questionType: QuestionType.TRUE_FALSE,
      answerKey: { value: true },
      marks: 1,
      negativeMarks: 0,
    }, {
      answerText: 'सही',
    })).toBe(1);
  });

  it('requires manual marking when no supported answer key exists', () => {
    expect(autoMark({
      questionType: QuestionType.SHORT_ANSWER,
      answerKey: { text: 'Sample response' },
      marks: 5,
      negativeMarks: 0,
    }, {
      answerText: 'My answer',
    })).toBeNull();
  });
});
