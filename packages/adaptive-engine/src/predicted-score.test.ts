// src/predicted-score.test.ts
import { describe, it, expect } from 'vitest';
import { predictedScore, DEFAULT_MASTERY, type Topic, type TopicMastery } from './index';

const topics: Topic[] = [
  { id: 't1', subjectId: 's1', name: 'A', examWeight: 3 },
  { id: 't2', subjectId: 's1', name: 'B', examWeight: 1 },
];
const mastery = (entries: Array<[string, number]>): Map<string, TopicMastery> =>
  new Map(entries.map(([topicId, score]) => [topicId, { topicId, score, updatedAt: 0, attempts: 1 }]));

describe('predictedScore', () => {
  it('returns an integer in [0,400]', () => {
    const s = predictedScore(mastery([['t1', 0.5], ['t2', 0.5]]), topics);
    expect(Number.isInteger(s)).toBe(true);
    expect(s).toBe(200);
  });

  it('weights high-examWeight topics more', () => {
    const highT1 = predictedScore(mastery([['t1', 1], ['t2', 0]]), topics); // 3/4 -> 300
    const highT2 = predictedScore(mastery([['t1', 0], ['t2', 1]]), topics); // 1/4 -> 100
    expect(highT1).toBe(300);
    expect(highT2).toBe(100);
  });

  it('uses DEFAULT_MASTERY for topics with no entry', () => {
    const s = predictedScore(new Map(), topics);
    expect(s).toBe(Math.round(400 * DEFAULT_MASTERY));
  });

  it('returns 0 for empty topics', () => {
    expect(predictedScore(mastery([['t1', 1]]), [])).toBe(0);
  });

  it('returns 0 when total exam weight is zero', () => {
    const zeroWeight: Topic[] = [
      { id: 't1', subjectId: 's1', name: 'A', examWeight: 0 },
      { id: 't2', subjectId: 's1', name: 'B', examWeight: 0 },
    ];
    expect(predictedScore(mastery([['t1', 1], ['t2', 1]]), zeroWeight)).toBe(0);
  });
});
