// src/study-plan.ts
import { DEFAULT_MASTERY } from './replay';
import type { Topic, TopicMastery } from './types';

export interface PlanItem {
  topicId: string;
  priority: number;
}

export function rankTopics(mastery: Map<string, TopicMastery>, topics: Topic[]): PlanItem[] {
  return topics
    .map((topic) => {
      const score = mastery.get(topic.id)?.score ?? DEFAULT_MASTERY;
      return { topicId: topic.id, priority: topic.examWeight * (1 - score) };
    })
    .sort((a, b) => b.priority - a.priority || a.topicId.localeCompare(b.topicId));
}

export function dailyPlan(
  mastery: Map<string, TopicMastery>,
  topics: Topic[],
  topicsPerDay: number,
): string[] {
  const n = Math.min(Math.max(topicsPerDay, 0), topics.length);
  return rankTopics(mastery, topics).slice(0, n).map((item) => item.topicId);
}
