// src/mastery.test.ts
import { describe, it, expect } from 'vitest';
import { updateMastery, LEARNING_RATE, type Question, type Answer, type TopicMastery } from './index';

const base: TopicMastery = { topicId: 't1', score: 0.5, updatedAt: 0, attempts: 0 };
const q = (difficulty: Question['difficulty']): Question => ({ id: 'q', topicId: 't1', difficulty });
const ans = (correct: boolean): Answer => ({ questionId: 'q', correct, elapsedMs: 1000, at: 42 });

describe('updateMastery', () => {
  it('moves score up on a correct answer', () => {
    const next = updateMastery(base, q('medium'), ans(true));
    expect(next.score).toBeCloseTo(0.5 + LEARNING_RATE * 1 * 0.5, 6); // 0.575
  });

  it('moves score down on an incorrect answer', () => {
    const next = updateMastery(base, q('medium'), ans(false));
    expect(next.score).toBeCloseTo(0.5 - LEARNING_RATE * 1 * 0.5, 6); // 0.425
  });

  it('moves harder questions more than easier ones', () => {
    const easy = updateMastery(base, q('easy'), ans(true)).score - base.score;
    const hard = updateMastery(base, q('hard'), ans(true)).score - base.score;
    expect(hard).toBeGreaterThan(easy);
  });

  it('clamps to [0,1] and never exceeds bounds', () => {
    const high: TopicMastery = { ...base, score: 0.99 };
    expect(updateMastery(high, q('hard'), ans(true)).score).toBeLessThanOrEqual(1);
    const low: TopicMastery = { ...base, score: 0.01 };
    expect(updateMastery(low, q('hard'), ans(false)).score).toBeGreaterThanOrEqual(0);
  });

  it('is pure: does not mutate input, increments attempts, sets updatedAt', () => {
    const next = updateMastery(base, q('medium'), ans(true));
    expect(base.attempts).toBe(0);
    expect(next.attempts).toBe(1);
    expect(next.updatedAt).toBe(42);
  });
});
