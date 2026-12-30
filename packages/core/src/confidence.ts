/** Règles de confiance : partie 5 de docs/brief-v1.md. */

/** « Non, pas de courant » ou « Oui, j'ai du courant ». */
export const ANSWERS = ["outage", "power"] as const;
export type Answer = (typeof ANSWERS)[number];

export const ZONE_STATES = [
  "no_information",
  "outage_unconfirmed",
  "outage_likely",
  "power_unconfirmed",
  "power_available",
] as const;
export type ZoneState = (typeof ZONE_STATES)[number];

/** Un signalement à prendre en compte : ni masqué, ni remplacé. */
export type Report = {
  phoneCode: string;
  answer: Answer;
  observedAt: Date;
  receivedAt: Date;
};

export type AnswerGroup = {
  /** Nombre de téléphones. */
  count: number;
  lastObservedAt: Date | null;
};

type Decision = {
  state: ZoneState;
  isPartial?: boolean;
  isReturnToConfirm?: boolean;
};

export type ZoneEvaluation = Required<Decision> & {
  /** Combien de personnes ont répondu, de 1 à 3. Ce n'est pas une gravité. */
  shade: number | null;
  outage: AnswerGroup;
  power: AnswerGroup;
};

export const REPORT_LIFETIME_MINUTES = 120;
const LONGEST_AGE_MINUTES = 24 * 60;
const RECENT_GROUP_MINUTES = 30;
const SECONDS_PER_MINUTE = 60;
export const MILLISECONDS_PER_MINUTE = 60_000;
const ENOUGH_ANSWERS = 3;

/** À partir de combien de téléphones commence chaque nuance. */
const SHADE_THRESHOLDS: Record<ZoneState, number[]> = {
  no_information: [],
  outage_unconfirmed: [1, 2],
  outage_likely: [3, 5, 10],
  power_unconfirmed: [1, 2],
  power_available: [3, 6],
};

/** Le groupe qui donne son état à la zone. */
export function findLeadingAnswer(state: ZoneState): Answer | null {
  switch (state) {
    case "outage_unconfirmed":
    case "outage_likely":
      return "outage";
    case "power_unconfirmed":
    case "power_available":
      return "power";
    case "no_information":
      return null;
  }
}

/** Le plus ancien moment observé qui compte encore pour la carte. */
export function findOldestCountedTime(now: Date) {
  return new Date(
    now.getTime() - REPORT_LIFETIME_MINUTES * MILLISECONDS_PER_MINUTE,
  );
}

/** Ce que devient un signalement, selon l'ancienneté de l'observation à son arrivée. */
export function considerAge(ageSeconds: number) {
  const ageMinutes = ageSeconds / SECONDS_PER_MINUTE;
  if (ageMinutes < 0 || ageMinutes > LONGEST_AGE_MINUTES) {
    return "invalid";
  }
  return ageMinutes > REPORT_LIFETIME_MINUTES ? "late" : "counted";
}

export function evaluateZone(
  reports: readonly Report[],
  now: Date,
): ZoneEvaluation {
  const oldest = findOldestCountedTime(now);
  const counted = keepLatestByPhone(
    reports.filter(({ observedAt }) => observedAt >= oldest),
  );
  return evaluateGroups(
    {
      outage: groupAnswers(counted, "outage"),
      power: groupAnswers(counted, "power"),
    },
    now,
  );
}

type Groups = Record<Answer, AnswerGroup>;

/** L'état d'une zone dont on ne connaît que les deux groupes de réponses. */
export function evaluateGroups(groups: Groups, now: Date): ZoneEvaluation {
  const outage = dropExpired(groups.outage, now);
  const power = dropExpired(groups.power, now);
  const decision = decide({ outage, power, now });
  return {
    isPartial: false,
    isReturnToConfirm: false,
    ...decision,
    shade: findShade(decision.state, { outage, power }),
    outage,
    power,
  };
}

/** Quand sa dernière réponse ne compte plus, aucune du groupe ne compte. */
function dropExpired(group: AnswerGroup, now: Date): AnswerGroup {
  const { lastObservedAt } = group;
  return lastObservedAt && lastObservedAt < findOldestCountedTime(now)
    ? { count: 0, lastObservedAt: null }
    : group;
}

/** Suit le tableau du brief, ligne par ligne. */
function decide({ outage, power, now }: Groups & { now: Date }): Decision {
  const hasEnoughPower = power.count >= ENOUGH_ANSWERS;

  if (outage.count === 0) {
    return { state: describePower(power) };
  }
  if (outage.count < ENOUGH_ANSWERS) {
    return hasEnoughPower && !isRecent(outage, now)
      ? { state: "power_available" }
      : { state: "outage_unconfirmed" };
  }
  if (!hasEnoughPower) {
    return {
      state: "outage_likely",
      isReturnToConfirm: isPowerLatest({ outage, power }),
    };
  }
  if (isRecent(outage, now) && isRecent(power, now)) {
    return { state: "outage_likely", isPartial: true };
  }
  return {
    state: isPowerLatest({ outage, power })
      ? "power_available"
      : "outage_likely",
  };
}

/** L'état d'une zone où personne ne signale d'absence de courant. */
function describePower({ count }: AnswerGroup): ZoneState {
  if (count === 0) {
    return "no_information";
  }
  return count >= ENOUGH_ANSWERS ? "power_available" : "power_unconfirmed";
}

/** Un téléphone ne compte qu'une fois, avec ce qu'il a observé en dernier. */
function keepLatestByPhone(reports: readonly Report[]) {
  const latest = new Map<string, Report>();
  for (const report of reports) {
    const known = latest.get(report.phoneCode);
    if (!known || isLater(report, known)) {
      latest.set(report.phoneCode, report);
    }
  }
  return [...latest.values()];
}

/** À heure observée égale, le signalement reçu en dernier compte. */
function isLater(report: Report, known: Report) {
  const difference = report.observedAt.getTime() - known.observedAt.getTime();
  return difference === 0
    ? report.receivedAt >= known.receivedAt
    : difference > 0;
}

function groupAnswers(reports: Report[], answer: Answer): AnswerGroup {
  const times = reports
    .filter((report) => report.answer === answer)
    .map(({ observedAt }) => observedAt.getTime());
  return {
    count: times.length,
    lastObservedAt: times.length > 0 ? new Date(Math.max(...times)) : null,
  };
}

function isRecent({ lastObservedAt }: AnswerGroup, now: Date) {
  return (
    lastObservedAt !== null &&
    now.getTime() - lastObservedAt.getTime() <
      RECENT_GROUP_MINUTES * MILLISECONDS_PER_MINUTE
  );
}

/** À heure égale, l'absence de courant l'emporte. */
function isPowerLatest({ outage, power }: Groups) {
  return (
    power.lastObservedAt !== null &&
    outage.lastObservedAt !== null &&
    power.lastObservedAt > outage.lastObservedAt
  );
}

function findShade(state: ZoneState, groups: Groups) {
  const answer = findLeadingAnswer(state);
  if (!answer) {
    return null;
  }
  const { count } = groups[answer];
  return SHADE_THRESHOLDS[state].filter((threshold) => count >= threshold)
    .length;
}
