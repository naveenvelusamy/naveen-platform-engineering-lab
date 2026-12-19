import test from "node:test";
import assert from "node:assert/strict";
import { parseProgressChange, readProgress } from "../lib/learning/progress.ts";
import { createProgressQueue } from "../lib/learning/progress-queue.ts";
import { sameOrigin, matchesRenderedAccount } from "../lib/learning/requests.ts";
import { getSiteOrigin } from "../lib/supabase/config.ts";

const catalog = [{ id: "why-python", exercises: [{}, {}] }];
const change = { kind: "lesson", itemId: "why-python", checked: true };
const turn = () => new Promise((resolve) => setImmediate(resolve));

test("Progress accepts only known topic or exercise IDs with explicit booleans", () => {
  assert.deepEqual(parseProgressChange(change, catalog), change);
  assert.ok(parseProgressChange({ kind: "practice", itemId: "why-python-1", checked: false }, catalog));
  for (const input of [null, [], { ...change, user_id: "another-user" }, { ...change, checked: "true" }, { ...change, itemId: "unknown" }, { ...change, kind: "admin" }, { kind: "practice", itemId: "why-python-2", checked: true }]) {
    assert.equal(parseProgressChange(input, catalog), null);
  }
});

test("Stored item rows restore all three kinds without losing earlier topic IDs", () => {
  assert.deepEqual(readProgress([
    { kind: "lesson", item_id: "python-and-pip" },
    { kind: "quiz", item_id: "why-python" },
    { kind: "practice", item_id: "why-python-0" },
  ]), { completed: ["python-and-pip"], quizzes: ["why-python"], practices: ["why-python-0"] });
  assert.deepEqual(readProgress([]), { completed: [], quizzes: [], practices: [] });
});

test("Writes stay ordered and failed changes are retained for retry", async () => {
  const delivered = [];
  const statuses = [];
  let offline = true;
  const queue = createProgressQueue(async (item) => {
    if (offline) throw new Error("offline");
    delivered.push(item);
  }, (status) => statuses.push(status));
  queue.enqueue(change);
  queue.enqueue({ kind: "practice", itemId: "why-python-0", checked: true });
  await turn();
  assert.equal(statuses.at(-1), "error");
  assert.deepEqual(delivered, []);
  offline = false;
  await queue.retry();
  assert.deepEqual(delivered, [change, { kind: "practice", itemId: "why-python-0", checked: true }]);
  assert.equal(statuses.at(-1), "saved");
});

test("Check and uncheck writes cannot overtake an in-flight request", async () => {
  let release;
  const first = new Promise((resolve) => { release = resolve; });
  const writes = [];
  const queue = createProgressQueue(async (item) => {
    if (writes.length === 0) await first;
    writes.push(item.checked);
  }, () => {});
  queue.enqueue({ kind: "practice", itemId: "why-python-0", checked: true });
  queue.enqueue({ kind: "practice", itemId: "why-python-0", checked: false });
  const duplicateRetry = queue.retry();
  release();
  await duplicateRetry;
  await turn();
  assert.deepEqual(writes, [true, false]);
});

test("Authenticated mutations reject missing or foreign origins", () => {
  const origin = "https://example.com";
  assert.equal(sameOrigin(new Request(origin, { headers: { origin } }), origin), true);
  assert.equal(sameOrigin(new Request(origin, { headers: { origin: "https://evil.example" } }), origin), false);
  assert.equal(sameOrigin(new Request(origin), origin), false);
});

test("OAuth redirects use a configured HTTPS origin or local development origin", () => {
  const before = process.env.SITE_URL;
  try {
    process.env.SITE_URL = "https://example.com/path";
    assert.equal(getSiteOrigin(), "https://example.com");
    process.env.SITE_URL = "http://localhost:3000";
    assert.equal(getSiteOrigin(), "http://localhost:3000");
    process.env.SITE_URL = "http://public.example";
    assert.throws(getSiteOrigin);
    delete process.env.SITE_URL;
    assert.throws(getSiteOrigin);
  } finally {
    if (before === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = before;
  }
});


test("A stale tab cannot save into a newly signed-in account", () => {
  const request = new Request("https://example.com", { headers: { "x-learning-account": "account-a" } });
  assert.equal(matchesRenderedAccount(request, "account-a"), true);
  assert.equal(matchesRenderedAccount(request, "account-b"), false);
  assert.equal(matchesRenderedAccount(new Request("https://example.com"), "account-a"), false);
});
