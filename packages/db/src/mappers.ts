// packages/db/src/mappers.ts
import type { Topic, Question, Answer, TopicMastery, Difficulty } from '@schora/adaptive-engine';

// Row interfaces mirror the real DB columns; mappers pick only the engine fields.
export interface TopicRow { id: string; subject_id: string; name: string; exam_weight: number }
export interface QuestionRow {
  id: string; topic_id: string; difficulty: Difficulty;
  stem: string; options: unknown; answer: string; status: 'draft' | 'published';
}
export interface AttemptRow {
  id: string; student_id: string; question_id: string;
  chosen: string; correct: boolean; elapsed_ms: number; ts: string;
}
export interface MasteryRow {
  student_id: string; topic_id: string; score: number; attempts: number; updated_at: string;
}

export function rowToTopic(row: TopicRow): Topic {
  return { id: row.id, subjectId: row.subject_id, name: row.name, examWeight: row.exam_weight };
}

export function rowToQuestion(row: QuestionRow): Question {
  return { id: row.id, topicId: row.topic_id, difficulty: row.difficulty };
}

export function rowToAnswer(row: AttemptRow): Answer {
  return { questionId: row.question_id, correct: row.correct, elapsedMs: row.elapsed_ms, at: Date.parse(row.ts) };
}

export function rowToMastery(row: MasteryRow): TopicMastery {
  return { topicId: row.topic_id, score: row.score, updatedAt: Date.parse(row.updated_at), attempts: row.attempts };
}
