export function claimBuzz(round, actor, now, durationMs) {
  if (
    !round ||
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
    if (attempts >= 2) next.state = "resolved";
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

  return {
    ...round,
    state: "resolved",
    buzzedBy: null,
    timedOut: true,
    lastResult: false,
    answeredBy: null
  };
}
