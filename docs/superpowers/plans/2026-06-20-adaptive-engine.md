# Schora Adaptive Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the pure-TypeScript adaptive engine that powers Schora's "proven score improvement" wedge — per-topic mastery updates, a 0–400 predicted JAMB score, study-plan generation, and spaced-repetition scheduling — with zero infrastructure dependencies.

**Architecture:** A standalone, dependency-free TypeScript library of pure functions over plain data. No I/O, no Supabase, no React. It is consumed later by both the on-device client (for instant offline feedback) and the server (for source-of-truth reconciliation), so the exact same functions must produce identical results given identical inputs (determinism). All state is passed in and returned out — the engine never reads a clock or storage itself; callers inject `now`.

**Tech Stack:** TypeScript, Vitest (test runner), tsup (build). No runtime dependencies.

## Global Constraints

- Language: TypeScript, `strict` mode on. No `any` in exported signatures.
- Determinism: engine functions MUST be pure — no `Date.now()`, no `Math.random()`, no I/O. Any "current time" is passed in as a `now: number` (epoch ms) parameter.
- Mastery scores are always clamped to the closed interval `[0, 1]`.
- Predicted score is always an integer in the closed interval `[0, 400]` (the JAMB scale).
- Package location: `packages/adaptive-engine/` (a workspace package, so Plans 2+ can import `@schora/adaptive-engine`).
- Public API is exported only from `packages/adaptive-engine/src/index.ts` (barrel file).
- Every exported function has a unit test. TDD: test first, watch it fail, then implement.

---

### Task 1: Package scaffold and types

**Files:**
- Create: `packages/adaptive-engine/package.json`
- Create: `packages/adaptive-engine/tsconfig.json`
- Create: `packages/adaptive-engine/vitest.config.ts`
- Create: `packages/adaptive-engine/src/types.ts`
- Create: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/types.test.ts`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: the core data types every later task imports.
  - `Difficulty = 'easy' | 'medium' | 'hard'`
  - `interface Topic { id: string; subjectId: string; name: string; examWeight: number }` — `examWeight` is a positive number; relative weights within a subject.
  - `interface Question { id: string; topicId: string; difficulty: Difficulty }`
  - `interface Answer { questionId: string; correct: boolean; elapsedMs: number; at: number }` — `at` is epoch ms when answered.
  - `interface TopicMastery { topicId: string; score: number; updatedAt: number; attempts: number }` — `score` in `[0,1]`, `attempts` = count of answers folded in so far.
  - `const DIFFICULTY_WEIGHT: Record<Difficulty, number>` = `{ easy: 0.5, medium: 1, hard: 1.5 }` (how much a question of each difficulty moves mastery).

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "@schora/adaptive-engine",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" } },
  "scripts": {
    "build": "tsup src/index.ts --format esm --dts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "tsup": "^8.0.0",
    "typescript": "^5.4.0",
    "vitest": "^1.6.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "declaration": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "outDir": "dist"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
});
```

- [ ] **Step 4: Write the failing test for types + difficulty weights**

```ts
// src/types.test.ts
import { describe, it, expect } from 'vitest';
import { DIFFICULTY_WEIGHT, type Question } from './index';

describe('types', () => {
  it('exposes difficulty weights ordered easy < medium < hard', () => {
    expect(DIFFICULTY_WEIGHT.easy).toBeLessThan(DIFFICULTY_WEIGHT.medium);
    expect(DIFFICULTY_WEIGHT.medium).toBeLessThan(DIFFICULTY_WEIGHT.hard);
  });

  it('allows constructing a Question', () => {
    const q: Question = { id: 'q1', topicId: 't1', difficulty: 'hard' };
    expect(q.difficulty).toBe('hard');
  });
});
```

- [ ] **Step 5: Run test to verify it fails**

Run: `cd packages/adaptive-engine && npm install && npx vitest run src/types.test.ts`
Expected: FAIL — cannot resolve `./index` exports (`DIFFICULTY_WEIGHT` not defined).

- [ ] **Step 6: Implement `types.ts`**

```ts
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
```

- [ ] **Step 7: Implement the barrel `index.ts`**

```ts
// src/index.ts
export * from './types';
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run src/types.test.ts`
Expected: PASS (2 passing).

- [ ] **Step 9: Commit**

```bash
git add packages/adaptive-engine
git commit -m "feat(engine): scaffold adaptive-engine package and core types"
```

---

### Task 2: Mastery update function

**Files:**
- Create: `packages/adaptive-engine/src/mastery.ts`
- Modify: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/mastery.test.ts`

**Interfaces:**
- Consumes: `Question`, `Answer`, `TopicMastery`, `DIFFICULTY_WEIGHT` from Task 1.
- Produces:
  - `const LEARNING_RATE = 0.15` (base step size for a medium question).
  - `function updateMastery(current: TopicMastery, question: Question, answer: Answer): TopicMastery`
    - Decay-weighted, clamped to `[0,1]`. A correct answer moves the score **up toward 1**; an incorrect answer moves it **down toward 0**. Step size scales with `DIFFICULTY_WEIGHT[question.difficulty] * LEARNING_RATE`. The move is proportional to the remaining distance to the target bound (so it saturates near the bounds). Returns a NEW object (never mutates `current`); increments `attempts`; sets `updatedAt = answer.at`.
    - Formula:
      - `step = LEARNING_RATE * DIFFICULTY_WEIGHT[question.difficulty]`
      - if `answer.correct`: `next = current.score + step * (1 - current.score)`
      - else: `next = current.score - step * current.score`
      - `score = clamp(next, 0, 1)`

- [ ] **Step 1: Write the failing test**

```ts
// src/mastery.test.ts
import { describe, it, expect } from 'vitest';
import { updateMastery, LEARNING_RATE, type Question, type Answer, type TopicMastery } from './index';

const base: TopicMastery = { topicId: 't1', score: 0.5, updatedAt: 0, attempts: 0 };
const q = (difficulty: Question['difficulty']): Question => ({ id: 'q', topicId: 't1', difficulty });
const ans = (correct: boolean): Answer => ({ questionId: 'q', correct, elapsedMs: 1000, at: 42 });

describe('updateMastery', () => {
  it('moves score up on a correct answer', () => {
    const next = updateMastery(base, q('medium'), ans(true));
    expect(next.score).toBeCloseTo(0.5 + LEARNING_RATE * 1 * 0.5, 6); // 0.575
  });

  it('moves score down on an incorrect answer', () => {
    const next = updateMastery(base, q('medium'), ans(false));
    expect(next.score).toBeCloseTo(0.5 - LEARNING_RATE * 1 * 0.5, 6); // 0.425
  });

  it('moves harder questions more than easier ones', () => {
    const easy = updateMastery(base, q('easy'), ans(true)).score - base.score;
    const hard = updateMastery(base, q('hard'), ans(true)).score - base.score;
    expect(hard).toBeGreaterThan(easy);
  });

  it('clamps to [0,1] and never exceeds bounds', () => {
    const high: TopicMastery = { ...base, score: 0.99 };
    expect(updateMastery(high, q('hard'), ans(true)).score).toBeLessThanOrEqual(1);
    const low: TopicMastery = { ...base, score: 0.01 };
    expect(updateMastery(low, q('hard'), ans(false)).score).toBeGreaterThanOrEqual(0);
  });

  it('is pure: does not mutate input, increments attempts, sets updatedAt', () => {
    const next = updateMastery(base, q('medium'), ans(true));
    expect(base.attempts).toBe(0);
    expect(next.attempts).toBe(1);
    expect(next.updatedAt).toBe(42);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/mastery.test.ts`
Expected: FAIL — `updateMastery` is not exported.

- [ ] **Step 3: Implement `mastery.ts`**

```ts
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
```

- [ ] **Step 4: Export from the barrel**

```ts
// src/index.ts
export * from './types';
export * from './mastery';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/mastery.test.ts`
Expected: PASS (5 passing).

- [ ] **Step 6: Commit**

```bash
git add packages/adaptive-engine/src
git commit -m "feat(engine): add decay-weighted updateMastery"
```

---

### Task 3: Replay mastery from an attempt stream

**Files:**
- Create: `packages/adaptive-engine/src/replay.ts`
- Modify: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/replay.test.ts`

**Interfaces:**
- Consumes: `updateMastery` (Task 2), `Question`, `Answer`, `TopicMastery`.
- Produces:
  - `const DEFAULT_MASTERY = 0.3` (starting score for an unseen topic).
  - `function replayMastery(answers: Answer[], questions: Map<string, Question>, seed?: Map<string, TopicMastery>): Map<string, TopicMastery>`
    - Folds an append-only ordered `answers` array into a per-topic mastery map. This is the deterministic reconciliation used by both client and server (Spec §6). Looks up each answer's question via `questions` (keyed by `question.id`); skips answers whose question is missing. Topic is taken from the question. Unseen topics start at `{ score: DEFAULT_MASTERY, attempts: 0, updatedAt: 0 }`. Processes answers in array order (caller sorts by `at` first). Returns a fresh map.

- [ ] **Step 1: Write the failing test**

```ts
// src/replay.test.ts
import { describe, it, expect } from 'vitest';
import { replayMastery, DEFAULT_MASTERY, type Question, type Answer } from './index';

const questions = new Map<string, Question>([
  ['q1', { id: 'q1', topicId: 't1', difficulty: 'medium' }],
  ['q2', { id: 'q2', topicId: 't1', difficulty: 'medium' }],
  ['q3', { id: 'q3', topicId: 't2', difficulty: 'easy' }],
]);
const a = (questionId: string, correct: boolean, at: number): Answer => ({ questionId, correct, elapsedMs: 1000, at });

describe('replayMastery', () => {
  it('starts unseen topics at DEFAULT_MASTERY then applies answers', () => {
    const m = replayMastery([a('q1', true, 1)], questions);
    expect(m.get('t1')!.attempts).toBe(1);
    expect(m.get('t1')!.score).toBeGreaterThan(DEFAULT_MASTERY);
  });

  it('folds multiple answers per topic in order', () => {
    const m = replayMastery([a('q1', true, 1), a('q2', true, 2)], questions);
    expect(m.get('t1')!.attempts).toBe(2);
  });

  it('is deterministic: same input -> identical output', () => {
    const input = [a('q1', true, 1), a('q3', false, 2), a('q2', true, 3)];
    const m1 = replayMastery(input, questions);
    const m2 = replayMastery(input, questions);
    expect(m1.get('t1')!.score).toBe(m2.get('t1')!.score);
    expect(m1.get('t2')!.score).toBe(m2.get('t2')!.score);
  });

  it('skips answers whose question is unknown', () => {
    const m = replayMastery([a('ghost', true, 1)], questions);
    expect(m.size).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/replay.test.ts`
Expected: FAIL — `replayMastery` is not exported.

- [ ] **Step 3: Implement `replay.ts`**

```ts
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
```

- [ ] **Step 4: Export from the barrel**

```ts
// src/index.ts
export * from './types';
export * from './mastery';
export * from './replay';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/replay.test.ts`
Expected: PASS (4 passing).

- [ ] **Step 6: Commit**

```bash
git add packages/adaptive-engine/src
git commit -m "feat(engine): add deterministic replayMastery reconciliation"
```

---

### Task 4: Predicted JAMB score

**Files:**
- Create: `packages/adaptive-engine/src/predicted-score.ts`
- Modify: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/predicted-score.test.ts`

**Interfaces:**
- Consumes: `Topic`, `TopicMastery`.
- Produces:
  - `const JAMB_MAX = 400`.
  - `function predictedScore(mastery: Map<string, TopicMastery>, topics: Topic[]): number`
    - Weighted average of per-topic mastery, weighted by `examWeight`, scaled to `[0, JAMB_MAX]`, returned as an integer (`Math.round`). Topics with no mastery entry contribute `DEFAULT_MASTERY` (imported from `replay.ts`) so a fresh student gets a non-zero baseline. If `topics` is empty or total weight is 0, returns 0.
    - Formula: `round(JAMB_MAX * sum(weight_i * score_i) / sum(weight_i))`.

- [ ] **Step 1: Write the failing test**

```ts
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/predicted-score.test.ts`
Expected: FAIL — `predictedScore` is not exported.

- [ ] **Step 3: Implement `predicted-score.ts`**

```ts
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
```

- [ ] **Step 4: Export from the barrel**

```ts
// src/index.ts  (append)
export * from './predicted-score';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/predicted-score.test.ts`
Expected: PASS (4 passing).

- [ ] **Step 6: Commit**

```bash
git add packages/adaptive-engine/src
git commit -m "feat(engine): add weighted predictedScore on the 0-400 JAMB scale"
```

---

### Task 5: Study-plan generation

**Files:**
- Create: `packages/adaptive-engine/src/study-plan.ts`
- Modify: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/study-plan.test.ts`

**Interfaces:**
- Consumes: `Topic`, `TopicMastery`, `DEFAULT_MASTERY`.
- Produces:
  - `interface PlanItem { topicId: string; priority: number }` — `priority` higher = study sooner.
  - `function rankTopics(mastery: Map<string, TopicMastery>, topics: Topic[]): PlanItem[]`
    - Ranks topics by `priority = examWeight * (1 - score)` descending (low mastery + high exam weight first). Missing mastery uses `DEFAULT_MASTERY`. Stable tie-break by `topic.id` ascending so output is deterministic. Returns one `PlanItem` per topic.
  - `function dailyPlan(mastery: Map<string, TopicMastery>, topics: Topic[], topicsPerDay: number): string[]`
    - Returns the top `topicsPerDay` topic ids from `rankTopics`. Clamps `topicsPerDay` to `[0, topics.length]`.

- [ ] **Step 1: Write the failing test**

```ts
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
    expect(ranked[0].topicId).toBe('t2'); // weight 3, low mastery -> highest priority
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/study-plan.test.ts`
Expected: FAIL — `rankTopics` / `dailyPlan` not exported.

- [ ] **Step 3: Implement `study-plan.ts`**

```ts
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
```

- [ ] **Step 4: Export from the barrel**

```ts
// src/index.ts  (append)
export * from './study-plan';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/study-plan.test.ts`
Expected: PASS (4 passing).

- [ ] **Step 6: Commit**

```bash
git add packages/adaptive-engine/src
git commit -m "feat(engine): add study-plan ranking and dailyPlan selection"
```

---

### Task 6: Spaced-repetition scheduling

**Files:**
- Create: `packages/adaptive-engine/src/spaced-repetition.ts`
- Modify: `packages/adaptive-engine/src/index.ts`
- Test: `packages/adaptive-engine/src/spaced-repetition.test.ts`

**Interfaces:**
- Consumes: `TopicMastery`.
- Produces:
  - `const REVIEW_BASE_MS = 86_400_000` (1 day in ms).
  - `function nextReviewAt(mastery: TopicMastery): number`
    - Spaced-repetition due time. Interval grows with both mastery and number of attempts: `interval = REVIEW_BASE_MS * (1 + attempts) * (0.5 + score)`. Due time = `mastery.updatedAt + interval`. Higher mastery and more attempts → longer interval (resurfaced less often); shaky (low-score) topics come back sooner.
  - `function dueTopics(masteries: TopicMastery[], now: number): string[]`
    - Returns ids of topics whose `nextReviewAt <= now`, sorted by most-overdue first (smallest `nextReviewAt` first). `now` is injected (determinism — engine never reads the clock).

- [ ] **Step 1: Write the failing test**

```ts
// src/spaced-repetition.test.ts
import { describe, it, expect } from 'vitest';
import { nextReviewAt, dueTopics, REVIEW_BASE_MS, type TopicMastery } from './index';

const tm = (topicId: string, score: number, attempts: number, updatedAt: number): TopicMastery =>
  ({ topicId, score, attempts, updatedAt });

describe('nextReviewAt', () => {
  it('schedules low-mastery topics sooner than high-mastery ones', () => {
    const weak = nextReviewAt(tm('t1', 0.1, 1, 0));
    const strong = nextReviewAt(tm('t2', 0.9, 1, 0));
    expect(weak).toBeLessThan(strong);
  });

  it('grows the interval as attempts increase', () => {
    const few = nextReviewAt(tm('t1', 0.5, 1, 0));
    const many = nextReviewAt(tm('t1', 0.5, 5, 0));
    expect(many).toBeGreaterThan(few);
  });
});

describe('dueTopics', () => {
  it('returns only overdue topics, most-overdue first', () => {
    const now = REVIEW_BASE_MS * 100;
    const due = dueTopics(
      [tm('fresh', 0.5, 0, now), tm('old', 0.5, 0, 0), tm('older', 0.1, 0, 0)],
      now,
    );
    expect(due).toContain('old');
    expect(due).toContain('older');
    expect(due).not.toContain('fresh');
    expect(due[0]).toBe('older'); // lower score -> sooner due -> more overdue
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/spaced-repetition.test.ts`
Expected: FAIL — `nextReviewAt` / `dueTopics` not exported.

- [ ] **Step 3: Implement `spaced-repetition.ts`**

```ts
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
    .sort((a, b) => a.due - b.due)
    .map((x) => x.topicId);
}
```

- [ ] **Step 4: Export from the barrel**

```ts
// src/index.ts  (append)
export * from './spaced-repetition';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/spaced-repetition.test.ts`
Expected: PASS (3 passing).

- [ ] **Step 6: Commit**

```bash
git add packages/adaptive-engine/src
git commit -m "feat(engine): add spaced-repetition scheduling"
```

---

### Task 7: Full-suite green + build verification

**Files:**
- Modify: `packages/adaptive-engine/src/index.ts` (verify barrel completeness only)
- Test: all of `packages/adaptive-engine/src/*.test.ts`

**Interfaces:**
- Consumes: everything from Tasks 1–6.
- Produces: a verified, buildable `@schora/adaptive-engine` package that Plans 2+ can import.

- [ ] **Step 1: Run the whole test suite**

Run: `cd packages/adaptive-engine && npx vitest run`
Expected: PASS — all test files green (22 tests across 6 files).

- [ ] **Step 2: Type-check + build the package**

Run: `npx tsc --noEmit && npm run build`
Expected: no type errors; `dist/index.js` and `dist/index.d.ts` produced.

- [ ] **Step 3: Verify the public API surface**

Confirm `dist/index.d.ts` exports: `Difficulty`, `Topic`, `Question`, `Answer`, `TopicMastery`, `DIFFICULTY_WEIGHT`, `updateMastery`, `LEARNING_RATE`, `replayMastery`, `DEFAULT_MASTERY`, `predictedScore`, `JAMB_MAX`, `rankTopics`, `dailyPlan`, `PlanItem`, `nextReviewAt`, `dueTopics`, `REVIEW_BASE_MS`.

- [ ] **Step 4: Commit**

```bash
git add packages/adaptive-engine
git commit -m "chore(engine): verify full suite green and package build"
```

---

## Self-Review notes

- **Spec coverage:** This plan implements Spec §5 (adaptive engine: mastery §5.1, study plan §5.2, predicted score §5.3, forward-compat `difficulty` param §5.4) and the deterministic-reconciliation requirement of §6 (`replayMastery`). Spec §3, §4, §7–§11 are intentionally out of scope and covered by Plans 2–6 in the roadmap.
- **Determinism:** No function calls `Date.now()`/`Math.random()`; `now` is injected into `dueTopics`. Satisfies the Global Constraint and the client/server "identical results" requirement.
- **Type consistency:** Names are stable across tasks — `updateMastery`, `replayMastery`, `predictedScore`, `rankTopics`, `dailyPlan`, `nextReviewAt`, `dueTopics`; shared constant `DEFAULT_MASTERY` defined once in `replay.ts` and reused by Tasks 4 and 5.
- **No placeholders:** every code step contains complete, runnable code and exact commands.
