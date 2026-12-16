import { BadRequestException } from '@nestjs/common';
import { ResponsesService } from './responses.service.js';

describe('ResponsesService', () => {
  const emptyModel = {};
  const service = new ResponsesService(
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
    emptyModel as never,
  );
  const validate = (service as unknown as {
    validateAnswers: (questions: unknown[], dto: unknown) => void;
  }).validateAnswers.bind(service);

  it('requires every assigned question to be answered', () => {
    const questions = [
      { questionId: 'q1', questionType: 'short_answer', options: [] },
      { questionId: 'q2', questionType: 'true_false', options: [] },
    ];
    expect(() => validate(questions, {
      answers: [{ questionId: 'q1', answerText: 'Because...' }],
    })).toThrow(BadRequestException);
  });

  it('rejects MCQ option keys that do not belong to the assigned question', () => {
    const questions = [{
      questionId: 'q1',
      questionType: 'mcq',
      options: [{ key: 'A' }, { key: 'B' }],
    }];
    expect(() => validate(questions, {
      answers: [{ questionId: 'q1', selectedOptionKeys: ['Z'] }],
    })).toThrow(BadRequestException);
  });

  it('accepts a complete valid answer set without evaluating correctness', () => {
    const questions = [
      { questionId: 'q1', questionType: 'mcq', options: [{ key: 'A' }, { key: 'B' }] },
      { questionId: 'q2', questionType: 'true_false', options: [] },
    ];
    expect(() => validate(questions, {
      answers: [
        { questionId: 'q1', selectedOptionKeys: ['A'] },
        { questionId: 'q2', answerText: 'true' },
      ],
    })).not.toThrow();
  });
});
