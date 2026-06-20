// src/types.test.ts
import { describe, it, expect } from 'vitest';
import { DIFFICULTY_WEIGHT, type Question } from './index';

describe('types', () => {
  it('exposes difficulty weights ordered easy < medium < hard', () => {
    expect(DIFFICULTY_WEIGHT.easy).toBeLessThan(DIFFICULTY_WEIGHT.medium);
    expect(DIFFICULTY_WEIGHT.medium).toBeLessThan(DIFFICULTY_WEIGHT.hard);
  });

  it('allows constructing a Question', () => {
    const q: Question = { id: 'q1', topicId: 't1', difficulty: 'hard' };
    expect(q.difficulty).toBe('hard');
  });
});
