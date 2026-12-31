import test from "node:test";
import assert from "node:assert/strict";

import {
  claimBuzz,
  expireAnswer,
  isPermissionDenied,
  isRoomExpired,
  isValidRoomCode,
  recordAnswer,
  roomJoinErrorMessage
} from "../game-logic.js";

const initialRound = () => ({
  state: "open",
  buzzedBy: null,
  blockedUid: null,
  attempts: 0,
  lastResult: null
});

test("only the first buzz is claimed and it carries a deadline", () => {
  const first = claimBuzz(initialRound(), "player-a", 1000, 15000);

  assert.equal(first.buzzedBy, "player-a");
  assert.equal(first.answerDeadline, 16000);
  assert.equal(claimBuzz(first, "player-b", 1001, 15000), null);
});

test("a wrong answer gives the other player the next buzz", () => {
  const buzzed = claimBuzz(initialRound(), "player-a", 1000, 15000);
  const wrong = recordAnswer(buzzed, "player-a", 0, false, 2000);

  assert.equal(wrong.attempts, 1);
  assert.equal(wrong.blockedUid, "player-a");
  assert.equal(claimBuzz(wrong, "player-a", 3000, 15000), null);
  assert.equal(claimBuzz(wrong, "player-b", 3000, 15000).buzzedBy, "player-b");
});

test("a correct answer resolves once and cannot be counted twice", () => {
  const buzzed = claimBuzz(initialRound(), "player-a", 1000, 15000);
  const won = recordAnswer(buzzed, "player-a", 2, true, 2000);

  assert.equal(won.state, "resolved");
  assert.equal(won.answeredBy, "player-a");
  assert.equal(recordAnswer(won, "player-a", 2, true, 2001), null);
});

test("the second wrong answer resolves the round", () => {
  const firstBuzz = claimBuzz(initialRound(), "player-a", 1000, 15000);
  const afterFirst = recordAnswer(firstBuzz, "player-a", 0, false, 2000);
  const secondBuzz = claimBuzz(afterFirst, "player-b", 3000, 15000);
  const afterSecond = recordAnswer(secondBuzz, "player-b", 1, false, 4000);

  assert.equal(afterSecond.attempts, 2);
  assert.equal(afterSecond.state, "resolved");
});

test("late answers are rejected and timeout resolves only at the deadline", () => {
  const buzzed = claimBuzz(initialRound(), "player-a", 1000, 15000);

  assert.equal(recordAnswer(buzzed, "player-a", 1, true, 16001), null);
  assert.equal(expireAnswer(buzzed, 15999), null);
  assert.equal(expireAnswer(buzzed, 16000).timedOut, true);
});

test("room codes accept only the six-character alphabet used by generation", () => {
  assert.equal(isValidRoomCode("ABCD23"), true);
  assert.equal(isValidRoomCode("ABCI23"), false);
  assert.equal(isValidRoomCode("ABCO23"), false);
  assert.equal(isValidRoomCode("ABC123"), false);
  assert.equal(isValidRoomCode("ABC23"), false);
});

test("permission-denied room joins return a safe, actionable explanation", () => {
  assert.equal(isPermissionDenied({ code: "PERMISSION_DENIED" }), true);
  assert.equal(isPermissionDenied({ message: "PERMISSION_DENIED: Permission denied" }), true);
  assert.equal(isPermissionDenied({ code: "network/timeout" }), false);
  assert.match(roomJoinErrorMessage({ code: "PERMISSION_DENIED" }), /ممتلئة أو منتهية الصلاحية/);
  assert.match(roomJoinErrorMessage({ code: "network/timeout", message: "timeout" }), /timeout/);
});

test("room expiry is calculated from a valid creation timestamp", () => {
  const createdAt = 1000;

  assert.equal(isRoomExpired({ createdAt }, createdAt + 24 * 60 * 60 * 1000 - 1), false);
  assert.equal(isRoomExpired({ createdAt }, createdAt + 24 * 60 * 60 * 1000), true);
  assert.equal(isRoomExpired({}), true);
});
