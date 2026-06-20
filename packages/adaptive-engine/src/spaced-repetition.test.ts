// src/spaced-repetition.test.ts
import { describe, it, expect } from 'vitest';
import { nextReviewAt, dueTopics, REVIEW_BASE_MS, type TopicMastery } from './index';

const tm = (topicId: string, score: number, attempts: number, updatedAt: number): TopicMastery =>
  ({ topicId, score, attempts, updatedAt });

describe('nextReviewAt', () => {
  it('schedules low-mastery topics sooner than high-mastery ones', () => {
    const weak = nextReviewAt(tm('t1', 0.1, 1, 0));
    const strong = nextReviewAt(tm('t2', 0.9, 1, 0));
    expect(weak).toBeLessThan(strong);
  });

  it('grows the interval as attempts increase', () => {
    const few = nextReviewAt(tm('t1', 0.5, 1, 0));
    const many = nextReviewAt(tm('t1', 0.5, 5, 0));
    expect(many).toBeGreaterThan(few);
  });
});

describe('dueTopics', () => {
  it('returns only overdue topics, most-overdue first', () => {
    const now = REVIEW_BASE_MS * 100;
    const due = dueTopics(
      [tm('fresh', 0.5, 0, now), tm('old', 0.5, 0, 0), tm('older', 0.1, 0, 0)],
      now,
    );
    expect(due).toContain('old');
    expect(due).toContain('older');
    expect(due).not.toContain('fresh');
    expect(due[0]).toBe('older'); // lower score -> sooner due -> more overdue
  });
});
