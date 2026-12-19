import type { ProgressChange } from "./progress";
export type SaveStatus = "saved" | "saving" | "error";

// Serialize idempotent item updates, retaining failed changes until a retry succeeds.
export function createProgressQueue(
  send: (change: ProgressChange) => Promise<void>,
  notify: (status: SaveStatus) => void,
) {
  const pending: ProgressChange[] = [];
  let running = false;
  async function flush() {
    if (running || pending.length === 0) return;
    running = true;
    notify("saving");
    try {
      while (pending.length) {
        await send(pending[0]);
        pending.shift();
      }
      notify("saved");
    } catch {
      notify("error");
    } finally {
      running = false;
    }
  }
  return {
    enqueue(change: ProgressChange) { pending.push(change); void flush(); },
    retry: flush,
  };
}
