import { predictedScore, type Topic } from "@schora/adaptive-engine";

const DEMO_TOPICS: Topic[] = [
  { id: "t1", subjectId: "s1", name: "Algebra", examWeight: 3 },
  { id: "t2", subjectId: "s1", name: "Geometry", examWeight: 1 },
];

export default function Home() {
  const score = predictedScore(new Map(), DEMO_TOPICS);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2">
      <h1 className="text-2xl font-semibold">Schora</h1>
      <p className="text-gray-600">Predicted JAMB score (demo): {score} / 400</p>
    </main>
  );
}
