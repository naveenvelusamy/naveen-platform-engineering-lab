export type ProgressKind = "lesson" | "quiz" | "practice";
export type ProgressChange = { kind: ProgressKind; itemId: string; checked: boolean };
export type SavedProgress = { completed: string[]; quizzes: string[]; practices: string[] };

export function parseProgressChange(
  value: unknown,
  catalog: readonly { id: string; exercises: readonly unknown[] }[],
): ProgressChange | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some((key) => !["kind", "itemId", "checked"].includes(key))) return null;
  if (typeof input.itemId !== "string" || typeof input.checked !== "boolean") return null;
  const { kind, itemId, checked } = input;
  if (kind !== "lesson" && kind !== "quiz" && kind !== "practice") return null;
  const allowed = kind === "practice"
    ? catalog.some((lesson) => lesson.exercises.some((_, index) => `${lesson.id}-${index}` === itemId))
    : catalog.some((lesson) => lesson.id === itemId);
  return allowed ? { kind, itemId, checked } : null;
}

export function readProgress(rows: readonly { kind: string; item_id: string }[]): SavedProgress {
  return {
    completed: rows.filter((row) => row.kind === "lesson").map((row) => row.item_id),
    quizzes: rows.filter((row) => row.kind === "quiz").map((row) => row.item_id),
    practices: rows.filter((row) => row.kind === "practice").map((row) => row.item_id),
  };
}
