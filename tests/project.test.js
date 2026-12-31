import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("database rules are valid JSON and block client-written stats", async () => {
  const rules = JSON.parse(await readFile(new URL("../database.rules.json", import.meta.url), "utf8"));

  assert.equal(rules.rules?.profiles?.$uid?.stats?.[".write"], false);
  assert.equal(rules.rules?.friendCodes?.$code?.[".validate"]?.includes("FB-"), true);
});

test("the app shell uses Arabic RTL and the new answer label", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /<html[^>]+dir="rtl"/);
  assert.match(html, /اضغط للإجابة/);
  assert.doesNotMatch(html, />BUZZ</);
});

test("the service worker cache includes the extracted game logic", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

  assert.match(sw, /\.\/game-logic\.js/);
});
