# Schora — Design Spec

**Date:** 2026-06-20
**Status:** Approved design, pre-implementation
**Working name:** Schora

## 1. Summary

Schora is a JAMB/UTME exam-prep Progressive Web App (PWA) for Nigerian students. It
competes with existing CBT practice platforms (e.g. Eroidan) by being unmistakably
better at the things they do weakly: **measurable score improvement** through an
adaptive engine, **AI-explained practice**, and **genuine offline-first** operation on
low-end Android devices with unreliable internet and power.

The product loop: adaptive diagnostic → personalized day-by-day study plan →
AI-explained practice → timed mock exams under real JAMB conditions → tracked
improvement (predicted score trend) over time.

This spec covers the **student-facing B2C v1 only**. The schools/B2B platform,
affiliate program, payments, and psychometric (IRT) modeling are explicitly deferred.

## 2. Goals & non-goals

### Goals (v1)
- Adaptive diagnostic that identifies weak topics and generates an adaptive study plan.
- On-device adaptive mastery engine that drives practice selection and a predicted
  JAMB score (the "proof of improvement" surface).
- AI step-by-step explanation available on every question, fully offline.
- Online "why am I wrong" chat tutor as an online-only enhancement.
- Installable offline-first PWA: practice, mocks, explanations, and analytics all work
  with zero connectivity.
- Timed full mock exams under JAMB conditions + performance analytics dashboard.
- AI-generated, human-reviewed question bank with a review/publish pipeline.

### Non-goals (deferred)
- Schools / B2B institutional platform (gradebook, proctoring, parent portal).
- Affiliate / referral program.
- Payments and paid tiers (launch free first).
- Item Response Theory (IRT) psychometrics — data model must allow layering it in later.
- SMS / WhatsApp notifications.

## 3. Differentiation (vs. the reference competitor)

| Gap in competitor | Schora's answer |
|---|---|
| Vague offline sync | Real PWA + IndexedDB + append-only sync, documented and tested |
| No proof of score improvement | Predicted-score trend driven by transparent mastery model |
| Only basic "weak area detection" | Per-topic mastery + spaced repetition + AI explanations per question |
| Underspecified "AI" | Pre-computed offline explanations + online scoped chat tutor |

## 4. Architecture

Three independently testable layers.

### 4.1 Client — Next.js App Router PWA
- React UI (App Router), installable PWA with a service worker.
- On-device **adaptive engine** implemented as pure functions over local data.
- **IndexedDB** local store for questions, attempts, mastery, study plan, mock results.
- Runs fully offline; only the chat tutor requires connectivity.

### 4.2 Backend — Supabase
- **Postgres**: content (subjects/topics/questions) + student data + append-only attempts.
- **Auth**: email/phone OTP (low-friction, no heavy password flow).
- **Storage**: question images/diagrams.
- **Row-Level Security (RLS)**: students can read/write only their own rows.

### 4.3 AI services — Vercel Functions + Vercel AI Gateway
- **Content pipeline (authoring-time)**: LLM generates questions per syllabus topic →
  stored as `draft` → human review UI → `published`. Pre-computes the step-by-step
  explanation stored alongside each question.
- **Chat tutor (runtime, online-only)**: streaming endpoint scoped to the current
  question for "why is my answer wrong / explain differently." Rate-limited.

### 4.4 Data flow
1. Question bank authored once (AI + human review) → published to Postgres.
2. On install/login, the student's active question set + pre-computed explanations are
   cached to the device.
3. Practice and mocks happen locally. Attempts queue in IndexedDB.
4. When online, the sync queue flushes attempts to Postgres (append-only, conflict-free).
5. Mastery + predicted score recompute locally for instant feedback; server recomputes
   the same pure functions on sync as the source of truth.

## 5. Adaptive engine (the wedge)

### 5.1 Topic mastery model
- Every (student, topic) pair holds a **mastery score in [0, 1]**.
- After each answer, mastery updates with a decay-weighted rule: recent answers weighted
  more heavily; a correct answer on a harder question moves mastery more than on an easy
  one; an incorrect answer pulls it down proportionally to prior confidence.
- Pure function: `updateMastery(currentScore, question, answer) -> newScore`.

### 5.2 Study plan
- Generates a day-by-day plan allocating practice to the lowest-mastery,
  highest-`exam_weight` topics first.
- Re-balances nightly (and on demand) as mastery shifts.
- **Spaced repetition** resurfaces previously-shaky topics at increasing intervals.

### 5.3 Predicted score
- Weighted aggregate of mastery across subjects, mapped to the **0–400 JAMB scale**.
- Surfaced as a trend line over time — the central "proof of improvement" view.

### 5.4 Forward-compatibility
- Engine reads an optional per-question `difficulty` parameter. The interface is designed
  so IRT-calibrated difficulty/discrimination parameters can feed in later **without
  changing the engine's public interface or the data model's shape**.

## 6. Offline-first design

- **PWA**: installable; service worker pre-caches the app shell + active question set +
  pre-computed explanations.
- **Local store (IndexedDB)**: questions, attempts, topic_mastery, study_plan, mock results.
- **Sync model**: attempts are **append-only events** (no updates/deletes) → no merge
  conflicts. A sync queue flushes to Supabase when connectivity returns. Mastery and
  predicted score reconcile **deterministically** by replaying the same pure functions.
  Last-write-wins applies only to lightweight study-plan metadata.
- **Graceful degradation**: chat tutor is the only online-only feature. Practice, mocks,
  stored explanations, and analytics all work with zero connectivity.

## 7. AI layer

- **Pre-computed explanations (offline)**: every reviewed/published question stores a
  step-by-step explanation generated at authoring time → zero runtime cost, available
  offline. This is the bulk of the AI value.
- **Chat tutor (online)**: streaming endpoint for "why is my answer wrong / explain
  differently," scoped to the current question and the student's chosen answer.
  Rate-limited; clearly marked as requiring connectivity.
- **Content pipeline (authoring-time)**: LLM generates per-topic question drafts → human
  review UI approves/edits → published. Un-reviewed questions are never served to students.

## 8. Data model (core tables)

Content:
- `subjects` (id, name)
- `topics` (id, subject_id, name, `exam_weight`)
- `questions` (id, topic_id, stem, options, answer, explanation, `difficulty`,
  `status` ∈ {draft, published})
- `question_images` (id, question_id, storage_path)

Student:
- `profiles` (id/user, name, target_subjects, ...)
- `attempts` (id, student_id, question_id, chosen, correct, elapsed_ms, ts) — **append-only**
- `topic_mastery` (student_id, topic_id, score, updated_at)
- `study_plans` (student_id, plan_json, generated_at)
- `mock_exams` (id, subject_set, config) and `mock_results` (id, student_id, mock_id,
  score, breakdown_json, ts)

RLS isolates all student-owned rows (`profiles`, `attempts`, `topic_mastery`,
`study_plans`, `mock_results`) to the owning user.

## 9. Error handling

- **Sync failures**: retry with exponential backoff; attempts persist locally until the
  server acknowledges them — they are never lost.
- **AI endpoints fail soft**: if the chat tutor is unavailable, the UI falls back to the
  stored pre-computed explanation.
- **Content pipeline**: never publishes un-reviewed questions; `draft` status is a hard
  gate before a question is eligible for caching/serving.

## 10. Testing strategy

- **Adaptive engine**: pure functions → unit-tested (TDD) with fixture answer streams;
  assert mastery and predicted-score trajectories.
- **Sync layer**: tested against simulated offline→online transitions; assert no lost
  or duplicated attempts and deterministic reconciliation.
- **Mock exams**: deterministic timing tests (injectable clock).
- **Content pipeline**: golden-fixture test for the review/publish gate (un-reviewed
  questions never reach `published`).

## 11. Tech stack

- **Frontend**: Next.js (App Router) as a PWA, React, service worker, IndexedDB.
- **Backend**: Supabase (Postgres, Auth, Storage, RLS).
- **AI**: Vercel Functions + Vercel AI Gateway (`provider/model` routing), AI SDK.
- **Hosting**: Vercel.

## 12. Open questions / follow-ups

- Question-bank seeding volume and per-subject coverage targets for launch.
- Syllabus topic taxonomy source (official JAMB syllabus mapping).
- Auth channel: confirm email vs phone OTP availability/cost in target market.
- Exact mastery-update and predicted-score mapping constants (tuned during build/TDD).
