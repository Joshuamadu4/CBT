// src/predicted-score.ts
import { DEFAULT_MASTERY } from './replay';
import type { Topic, TopicMastery } from './types';

export const JAMB_MAX = 400;

export function predictedScore(mastery: Map<string, TopicMastery>, topics: Topic[]): number {
  let weighted = 0;
  let totalWeight = 0;
  for (const topic of topics) {
    const score = mastery.get(topic.id)?.score ?? DEFAULT_MASTERY;
    weighted += topic.examWeight * score;
    totalWeight += topic.examWeight;
  }
  if (totalWeight === 0) return 0;
  return Math.round((JAMB_MAX * weighted) / totalWeight);
}
