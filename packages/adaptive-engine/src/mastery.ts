// src/mastery.ts
import { DIFFICULTY_WEIGHT, type Question, type Answer, type TopicMastery } from './types';

export const LEARNING_RATE = 0.15;

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

export function updateMastery(
  current: TopicMastery,
  question: Question,
  answer: Answer,
): TopicMastery {
  const step = LEARNING_RATE * DIFFICULTY_WEIGHT[question.difficulty];
  const next = answer.correct
    ? current.score + step * (1 - current.score)
    : current.score - step * current.score;
  return {
    topicId: current.topicId,
    score: clamp(next, 0, 1),
    updatedAt: answer.at,
    attempts: current.attempts + 1,
  };
}
