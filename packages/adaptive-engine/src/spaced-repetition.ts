// src/spaced-repetition.ts
import type { TopicMastery } from './types';

export const REVIEW_BASE_MS = 86_400_000; // 1 day

export function nextReviewAt(mastery: TopicMastery): number {
  const interval = REVIEW_BASE_MS * (1 + mastery.attempts) * (0.5 + mastery.score);
  return mastery.updatedAt + interval;
}

export function dueTopics(masteries: TopicMastery[], now: number): string[] {
  return masteries
    .map((m) => ({ topicId: m.topicId, due: nextReviewAt(m) }))
    .filter((x) => x.due <= now)
    .sort((a, b) => a.due - b.due || a.topicId.localeCompare(b.topicId))
    .map((x) => x.topicId);
}
