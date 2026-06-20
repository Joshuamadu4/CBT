// src/replay.test.ts
import { describe, it, expect } from 'vitest';
import { replayMastery, DEFAULT_MASTERY, type Question, type Answer, type TopicMastery } from './index';

const questions = new Map<string, Question>([
  ['q1', { id: 'q1', topicId: 't1', difficulty: 'medium' }],
  ['q2', { id: 'q2', topicId: 't1', difficulty: 'medium' }],
  ['q3', { id: 'q3', topicId: 't2', difficulty: 'easy' }],
]);
const a = (questionId: string, correct: boolean, at: number): Answer => ({ questionId, correct, elapsedMs: 1000, at });

describe('replayMastery', () => {
  it('starts unseen topics at DEFAULT_MASTERY then applies answers', () => {
    const m = replayMastery([a('q1', true, 1)], questions);
    expect(m.get('t1')!.attempts).toBe(1);
    expect(m.get('t1')!.score).toBeGreaterThan(DEFAULT_MASTERY);
  });

  it('folds multiple answers per topic in order', () => {
    const m = replayMastery([a('q1', true, 1), a('q2', true, 2)], questions);
    expect(m.get('t1')!.attempts).toBe(2);
  });

  it('is deterministic: same input -> identical output', () => {
    const input = [a('q1', true, 1), a('q3', false, 2), a('q2', true, 3)];
    const m1 = replayMastery(input, questions);
    const m2 = replayMastery(input, questions);
    expect(m1.get('t1')!.score).toBe(m2.get('t1')!.score);
    expect(m1.get('t2')!.score).toBe(m2.get('t2')!.score);
  });

  it('skips answers whose question is unknown', () => {
    const m = replayMastery([a('ghost', true, 1)], questions);
    expect(m.size).toBe(0);
  });

  it('carries forward seeded state without mutating the seed map', () => {
    const seed = new Map<string, TopicMastery>([
      ['t1', { topicId: 't1', score: 0.8, updatedAt: 0, attempts: 5 }],
    ]);
    const m = replayMastery([a('q1', true, 10)], questions, seed);
    expect(m.get('t1')!.attempts).toBe(6); // 5 seeded + 1 new
    expect(m.get('t1')!.score).toBeGreaterThan(0.8); // correct answer raised it from the seed
    expect(seed.get('t1')!.attempts).toBe(5); // seed map untouched
  });
});
