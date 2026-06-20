// src/study-plan.test.ts
import { describe, it, expect } from 'vitest';
import { rankTopics, dailyPlan, type Topic, type TopicMastery } from './index';

const topics: Topic[] = [
  { id: 't1', subjectId: 's1', name: 'A', examWeight: 1 },
  { id: 't2', subjectId: 's1', name: 'B', examWeight: 3 },
  { id: 't3', subjectId: 's1', name: 'C', examWeight: 1 },
];
const mastery = (entries: Array<[string, number]>): Map<string, TopicMastery> =>
  new Map(entries.map(([topicId, score]) => [topicId, { topicId, score, updatedAt: 0, attempts: 1 }]));

describe('rankTopics', () => {
  it('prioritizes low mastery + high exam weight first', () => {
    const ranked = rankTopics(mastery([['t1', 0.9], ['t2', 0.2], ['t3', 0.9]]), topics);
    expect(ranked[0]!.topicId).toBe('t2'); // weight 3, low mastery -> highest priority
  });

  it('is deterministic with a stable id tie-break', () => {
    const ranked = rankTopics(mastery([['t1', 0.5], ['t3', 0.5]]), topics.filter(t => t.id !== 't2'));
    expect(ranked.map(r => r.topicId)).toEqual(['t1', 't3']);
  });
});

describe('dailyPlan', () => {
  it('returns the top N topic ids and clamps N', () => {
    const plan = dailyPlan(mastery([['t1', 0.9], ['t2', 0.2], ['t3', 0.5]]), topics, 2);
    expect(plan).toHaveLength(2);
    expect(plan[0]).toBe('t2');
    expect(dailyPlan(new Map(), topics, 99)).toHaveLength(3);
  });
});
