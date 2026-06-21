// packages/db/src/mappers.test.ts
import { describe, it, expect } from 'vitest';
import { rowToTopic, rowToQuestion, rowToAnswer, rowToMastery } from './index';

describe('row mappers', () => {
  it('maps a topic row to camelCase engine Topic', () => {
    const t = rowToTopic({ id: 't1', subject_id: 's1', name: 'Algebra', exam_weight: 3 });
    expect(t).toEqual({ id: 't1', subjectId: 's1', name: 'Algebra', examWeight: 3 });
  });

  it('maps a question row keeping only engine fields', () => {
    const q = rowToQuestion({ id: 'q1', topic_id: 't1', difficulty: 'hard', stem: 'x', options: [], answer: 'A', status: 'published' });
    expect(q).toEqual({ id: 'q1', topicId: 't1', difficulty: 'hard' });
  });

  it('maps an attempt row to an engine Answer with epoch-ms `at`', () => {
    const a = rowToAnswer({ id: 'a1', student_id: 'u1', question_id: 'q1', chosen: 'A', correct: true, elapsed_ms: 1500, ts: '2026-01-01T00:00:00.000Z' });
    expect(a).toEqual({ questionId: 'q1', correct: true, elapsedMs: 1500, at: Date.parse('2026-01-01T00:00:00.000Z') });
  });

  it('maps a topic_mastery row to engine TopicMastery with epoch-ms updatedAt', () => {
    const m = rowToMastery({ student_id: 'u1', topic_id: 't1', score: 0.5, attempts: 4, updated_at: '2026-01-01T00:00:00.000Z' });
    expect(m).toEqual({ topicId: 't1', score: 0.5, updatedAt: Date.parse('2026-01-01T00:00:00.000Z'), attempts: 4 });
  });
});
