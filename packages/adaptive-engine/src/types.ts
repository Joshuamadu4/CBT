// src/types.ts
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  examWeight: number;
}

export interface Question {
  id: string;
  topicId: string;
  difficulty: Difficulty;
}

export interface Answer {
  questionId: string;
  correct: boolean;
  elapsedMs: number;
  at: number;
}

export interface TopicMastery {
  topicId: string;
  score: number;
  updatedAt: number;
  attempts: number;
}

export const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  easy: 0.5,
  medium: 1,
  hard: 1.5,
};

/** Starting mastery score for a topic with no recorded attempts. */
export const DEFAULT_MASTERY = 0.3;
