
export const ROOM_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

const MAX_AGE = 24 * 60 * 60 * 1000;

export function isValidRoomCode(code) {
  return typeof code === "string" && ROOM_CODE_PATTERN.test(code);
}

export function isPermissionDenied(error) {
  return error?.code === "PERMISSION_DENIED" ||
    error?.code === "database/permission-denied" ||
    /^PERMISSION_DENIED\b/.test(error?.message || "");
}

export function isRoomExpired(room, now = Date.now()) {
  const createdAt = Number(room?.createdAt);
  return !Number.isFinite(createdAt) ||
    createdAt <= 0 ||
    now < createdAt ||
    now - createdAt >= MAX_AGE;
}

export function roomJoinErrorMessage(error) {
  if (isPermissionDenied(error)) {
    return "تعذر الانضمام: رمز الغرفة غير صحيح، أو الغرفة ممتلئة أو منتهية الصلاحية أو المباراة انتهت.";
  }

  return `تعذر الانضمام إلى الغرفة: ${
    error?.message || "تحقق من اتصال الإنترنت وحاول مجدداً."
  }`;
}

export function claimBuzz(round, actor, now, durationMs) {
  if (
    !round ||
    typeof actor !== "string" ||
    !actor ||
    round.state !== "open" ||
    round.buzzedBy ||
    round.blockedUid === actor ||
    !Number.isFinite(now) ||
    !Number.isFinite(durationMs) ||
    durationMs <= 0
  ) {
    return null;
  }

  return {
    ...round,
    buzzedBy: actor,
    buzzedAt: now,
    answerDeadline: now + durationMs
  };
}

export function recordAnswer(round, actor, choice, isCorrect, now) {
  if (
    !round ||
    typeof actor !== "string" ||
    !actor ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice > 3 ||
    typeof isCorrect !== "boolean" ||
    !Number.isFinite(now) ||
    round.state !== "open" ||
    round.buzzedBy !== actor ||
    !Number.isFinite(round.answerDeadline) ||
    now > round.answerDeadline
  ) {
    return null;
  }

  const attempts = (Number(round.attempts) || 0) + 1;

  const next = {
    ...round,
    attempts,
    lastAnswerBy: actor,
    lastResult: isCorrect,
    buzzedBy: null,
    buzzedAt: null,
    answerDeadline: null
  };

  if (isCorrect) {
    next.state = "resolved";
    next.answeredBy = actor;
    next.timedOut = false;
  } else {
    next.blockedUid = actor;

    if (attempts >= 2) {
      next.state = "resolved";
    }
  }

  return next;
}

export function expireAnswer(round, now) {
  if (
    !round ||
    round.state !== "open" ||
    !round.buzzedBy ||
    !Number.isFinite(round.answerDeadline) ||
    !Number.isFinite(now) ||
    now < round.answerDeadline
  ) {
    return null;
  }

  const actor = round.buzzedBy;
  const attempts = (Number(round.attempts) || 0) + 1;

  return {
    ...round,
    attempts,
    state: attempts >= 2 ? "resolved" : "open",
    blockedUid: actor,
    buzzedBy: null,
    buzzedAt: null,
    answerDeadline: null,
    lastAnswerBy: actor,
    lastResult: false,
    timedOut: true,
    answeredBy: null
  };
}
