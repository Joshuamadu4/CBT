// src/replay.ts
import { updateMastery } from './mastery';
import type { Question, Answer, TopicMastery } from './types';

export const DEFAULT_MASTERY = 0.3;

export function replayMastery(
  answers: Answer[],
  questions: Map<string, Question>,
  seed?: Map<string, TopicMastery>,
): Map<string, TopicMastery> {
  const out = new Map<string, TopicMastery>(seed ?? []);
  for (const answer of answers) {
    const question = questions.get(answer.questionId);
    if (!question) continue;
    const current: TopicMastery =
      out.get(question.topicId) ??
      { topicId: question.topicId, score: DEFAULT_MASTERY, updatedAt: 0, attempts: 0 };
    out.set(question.topicId, updateMastery(current, question, answer));
  }
  return out;
}
