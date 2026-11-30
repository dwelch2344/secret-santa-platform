// The keep-awake workflow carries the two hosted projects' URLs and
// publishable keys inline (it has no checkout, so it can't read config.js).
// This test keeps the two in step: if a project or key changes in
// config.js, the workflow must change too, or it pings the wrong place.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const config = fs.readFileSync(path.join(root, "public", "config.js"), "utf8");
const workflow = fs.readFileSync(path.join(root, ".github", "workflows", "keep-awake.yml"), "utf8");

function hostedTargets(source) {
  // Every https URL in config.js is a hosted project; the key follows it.
  return [...source.matchAll(/url: "(https:\/\/[a-z]{20}\.supabase\.co)",\s*publishableKey: "(sb_publishable_[A-Za-z0-9_-]+)"/g)]
    .map((m) => ({ url: m[1], key: m[2] }));
}

test("the workflow pings every hosted project in config.js, with its own key", () => {
  const targets = hostedTargets(config);
  assert.equal(targets.length, 2, "config.js should name dev and prod");
  for (const { url, key } of targets) {
    assert.ok(workflow.includes(`url: ${url}`), `${url} missing from keep-awake.yml`);
    assert.ok(workflow.includes(`key: ${key}`), `key for ${url} missing or stale in keep-awake.yml`);
  }
});

test("the workflow runs on a schedule and reads a public view", () => {
  assert.match(workflow, /schedule:/);
  assert.match(workflow, /public_counts/);
});
