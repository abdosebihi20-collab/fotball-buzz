import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("database rules are valid JSON and block client-written stats", async () => {
  const rules = JSON.parse(await readFile(new URL("../database.rules.json", import.meta.url), "utf8"));
  const room = rules.rules?.rooms?.$roomCode;

  assert.equal(rules.rules?.profiles?.$uid?.stats?.[".write"], false);
  assert.equal(rules.rules?.friendCodes?.$code?.[".validate"]?.includes("FB-"), true);
  assert.match(room?.[".read"], /players.*auth\.uid/);
  for (const child of ["hostUid", "createdAt", "status", "players"]) {
    assert.equal(room?.[child]?.[".read"], undefined);
  }
  assert.match(room?.players?.$uid?.[".write"], /status.*playing/);
  assert.match(room?.players?.$uid?.[".write"], /numChildren\(\) < 2/);
  assert.match(room?.players?.$uid?.[".validate"], /numChildren\(\)/);
  assert.match(room?.actions?.$uid?.$actionId?.[".validate"], /numChildren\(\) == 2/);
  assert.match(room?.actions?.$uid?.$actionId?.[".validate"], /numChildren\(\) == 3/);
  assert.match(rules.rules?.friendRequests?.$toUid?.$fromUid?.[".validate"], /numChildren\(\) == 5/);
  assert.match(rules.rules?.outgoingRequests?.$fromUid?.$toUid?.[".validate"], /numChildren\(\) == 2/);
  assert.match(rules.rules?.friends?.$uid?.$friendUid?.[".validate"], /numChildren\(\) == 3/);
  assert.match(rules.rules?.presence?.$uid?.[".validate"], /numChildren\(\) == 2/);
});

test("the app shell uses Arabic RTL and the new answer label", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /<html[^>]+dir="rtl"/);
  assert.match(html, /اضغط للإجابة/);
  assert.doesNotMatch(html, />BUZZ</);
});

test("the service worker cache includes the extracted game logic", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

  assert.match(sw, /football-buzz-v4/);
  assert.match(sw, /\.\/game-logic\.js/);
});

test("room joining writes membership first and only reads the room after a denied write", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const helperStart = html.indexOf("async function joinRoomByCode(");
  const helperEnd = html.indexOf("function startHostActionListener()", helperStart);
  const helper = html.slice(helperStart, helperEnd);
  const start = html.indexOf("async function joinRoom()");
  const end = html.indexOf("async function buzz()", start);
  const joinRoom = html.slice(start, end);

  assert.ok(helperStart >= 0 && helperEnd > helperStart);
  assert.ok(start >= 0 && end > start);
  assert.match(helper, /set\(ref\(db,`rooms\/\$\{code\}\/players\/\$\{uid\}`\)/);
  assert.ok(helper.indexOf("await set(") < helper.indexOf("await get(roomRef(code))"));
  assert.match(joinRoom, /await joinRoomByCode\(code,myName\)/);
  assert.match(joinRoom, /isPermissionDenied\(e\)/);
});
