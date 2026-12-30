import { describe, expect, it } from "vitest";

import { type Answer, evaluateZone, type Report } from "../src/confidence";

const NOW = new Date("2026-06-01T12:00:00Z");

function minutesAgo(minutes: number) {
  return new Date(NOW.getTime() - minutes * 60_000);
}

/** Une réponse par ancienneté, chacune d'un téléphone différent. */
function answers(answer: Answer, ages: number[]): Report[] {
  return ages.map((age, index) => ({
    phoneCode: `${answer}-${index}`,
    answer,
    observedAt: minutesAgo(age),
    receivedAt: minutesAgo(age),
  }));
}

function evaluate(ages: { outage?: number[]; power?: number[] }) {
  return evaluateZone(
    [
      ...answers("outage", ages.outage ?? []),
      ...answers("power", ages.power ?? []),
    ],
    NOW,
  );
}

describe("Tableau de confiance", () => {
  it("sans réponse, ne donne aucune information", () => {
    expect(evaluate({}).state).toBe("no_information");
  });

  it.each([
    { power: [10], state: "power_unconfirmed" },
    { power: [10, 20], state: "power_unconfirmed" },
    { power: [10, 20, 30], state: "power_available" },
  ])("avec $power.length « disponible » : $state", ({ power, state }) => {
    expect(evaluate({ power }).state).toBe(state);
  });

  it.each([
    { outage: [10], power: [] },
    { outage: [10, 20], power: [] },
    { outage: [40], power: [5, 6] },
    { outage: [10, 20], power: [5, 6] },
  ])(
    "avec $outage.length « pas de courant » et $power.length « disponible » : coupure à confirmer",
    (ages) => {
      expect(evaluate(ages).state).toBe("outage_unconfirmed");
    },
  );

  it("avec 1 ou 2 « pas de courant » récents et 3 « disponible » : coupure à confirmer", () => {
    const power = [5, 6, 7];
    expect(evaluate({ outage: [20], power }).state).toBe("outage_unconfirmed");
    expect(evaluate({ outage: [20, 90], power }).state).toBe(
      "outage_unconfirmed",
    );
  });

  it("avec 1 ou 2 « pas de courant » anciens et 3 « disponible » : électricité disponible", () => {
    const power = [50, 60, 70];
    expect(evaluate({ outage: [40], power }).state).toBe("power_available");
    expect(evaluate({ outage: [40, 45], power }).state).toBe("power_available");
  });

  it("avec 3 « pas de courant » seuls : coupure probable", () => {
    expect(evaluate({ outage: [10, 20, 30] })).toMatchObject({
      state: "outage_likely",
      isPartial: false,
      isReturnToConfirm: false,
    });
  });

  it("avec 3 « pas de courant » et 1 ou 2 « disponible » plus récents : retour à confirmer", () => {
    for (const power of [[5], [5, 50]]) {
      expect(evaluate({ outage: [10, 20, 30], power })).toMatchObject({
        state: "outage_likely",
        isPartial: false,
        isReturnToConfirm: true,
      });
    }
  });

  it("avec 3 « pas de courant » et 1 ou 2 « disponible » plus anciens : coupure probable", () => {
    for (const power of [[15], [15, 50]]) {
      expect(evaluate({ outage: [10, 20, 30], power })).toMatchObject({
        state: "outage_likely",
        isPartial: false,
        isReturnToConfirm: false,
      });
    }
  });

  it("avec deux groupes de 3 récents : coupure probable, partielle", () => {
    expect(
      evaluate({ outage: [20, 60, 70], power: [5, 60, 70] }),
    ).toMatchObject({
      state: "outage_likely",
      isPartial: true,
      isReturnToConfirm: false,
    });
  });

  it("avec deux groupes de 3 dont un ancien : l'état du groupe le plus récent", () => {
    expect(evaluate({ outage: [40, 41, 42], power: [5, 6, 7] })).toMatchObject({
      state: "power_available",
      isPartial: false,
    });
    expect(evaluate({ outage: [5, 6, 7], power: [40, 41, 42] })).toMatchObject({
      state: "outage_likely",
      isPartial: false,
      isReturnToConfirm: false,
    });
    expect(evaluate({ outage: [50, 51, 52], power: [40, 41, 42] }).state).toBe(
      "power_available",
    );
  });
});

describe("Limites de durée", () => {
  const JUST_OVER = 1 / 60_000;

  it("compte une réponse pendant 2 heures incluses", () => {
    expect(evaluate({ outage: [120] }).state).toBe("outage_unconfirmed");
    expect(evaluate({ outage: [120 + JUST_OVER] }).state).toBe(
      "no_information",
    );
    expect(evaluate({ power: [10, 20, 120] }).state).toBe("power_available");
    expect(evaluate({ power: [10, 20, 120 + JUST_OVER] }).state).toBe(
      "power_unconfirmed",
    );
  });

  it("un groupe est récent à moins de 30 minutes, pas à 30 minutes", () => {
    const power = [1, 2, 3];
    expect(evaluate({ outage: [30 - JUST_OVER], power }).state).toBe(
      "outage_unconfirmed",
    );
    expect(evaluate({ outage: [30], power }).state).toBe("power_available");
  });

  it("une coupure n'est partielle que si les deux groupes ont moins de 30 minutes", () => {
    const others = [50, 60];
    const isPartial = (outage: number, power: number) =>
      evaluate({ outage: [outage, ...others], power: [power, ...others] })
        .isPartial;

    expect(isPartial(30 - JUST_OVER, 30 - JUST_OVER)).toBe(true);
    expect(isPartial(30, 5)).toBe(false);
    expect(isPartial(5, 30)).toBe(false);
  });
});

describe("Dernière réponse d'un téléphone", () => {
  type Change = { answer: Answer; observed: number; received?: number };

  function reportFromOnePhone(changes: Change[]) {
    return changes.map(({ answer, observed, received = observed }) => ({
      phoneCode: "un-telephone",
      answer,
      observedAt: minutesAgo(observed),
      receivedAt: minutesAgo(received),
    }));
  }

  it("ne compte qu'une fois, même s'il répond souvent", () => {
    const reports = reportFromOnePhone([
      { answer: "outage", observed: 50 },
      { answer: "outage", observed: 30 },
      { answer: "outage", observed: 10 },
    ]);
    expect(evaluateZone(reports, NOW).state).toBe("outage_unconfirmed");
  });

  it("suit un changement d'avis", () => {
    const reports = reportFromOnePhone([
      { answer: "power", observed: 5 },
      { answer: "outage", observed: 50 },
    ]);
    expect(evaluateZone(reports, NOW).state).toBe("power_unconfirmed");
  });

  it("suit l'heure observée, même si un message ancien arrive après", () => {
    const reports = reportFromOnePhone([
      { answer: "power", observed: 10 },
      { answer: "outage", observed: 60, received: 1 },
    ]);
    expect(evaluateZone(reports, NOW).state).toBe("power_unconfirmed");
  });

  it("à heure observée égale, garde la réponse reçue en dernier", () => {
    const changes: Change[] = [
      { answer: "power", observed: 10, received: 2 },
      { answer: "outage", observed: 10, received: 8 },
    ];
    for (const ordered of [changes, changes.toReversed()]) {
      expect(evaluateZone(reportFromOnePhone(ordered), NOW).state).toBe(
        "power_unconfirmed",
      );
    }
  });
});

describe("Égalité entre deux groupes", () => {
  it("l'absence de courant l'emporte", () => {
    expect(
      evaluate({ outage: [10, 20, 30], power: [10] }).isReturnToConfirm,
    ).toBe(false);
    expect(evaluate({ outage: [40, 50, 60], power: [40, 50, 60] }).state).toBe(
      "outage_likely",
    );
  });
});

describe("Nombre, ancienneté et nuance", () => {
  it("décrit chaque groupe à part", () => {
    expect(evaluate({ outage: [10, 20, 30, 40], power: [5, 50] })).toEqual({
      state: "outage_likely",
      shade: 1,
      isPartial: false,
      isReturnToConfirm: true,
      outage: { count: 4, lastObservedAt: minutesAgo(10) },
      power: { count: 2, lastObservedAt: minutesAgo(5) },
    });
  });

  it("sans réponse, n'a ni nombre, ni ancienneté, ni nuance", () => {
    expect(evaluate({})).toEqual({
      state: "no_information",
      shade: null,
      isPartial: false,
      isReturnToConfirm: false,
      outage: { count: 0, lastObservedAt: null },
      power: { count: 0, lastObservedAt: null },
    });
  });

  it.each([
    [1, "outage_unconfirmed", 1],
    [2, "outage_unconfirmed", 2],
    [3, "outage_likely", 1],
    [4, "outage_likely", 1],
    [5, "outage_likely", 2],
    [9, "outage_likely", 2],
    [10, "outage_likely", 3],
    [25, "outage_likely", 3],
  ])("%i « pas de courant » : %s, nuance %i", (count, state, shade) => {
    const outage = Array.from({ length: count }, () => 10);
    expect(evaluate({ outage })).toMatchObject({ state, shade });
  });

  it.each([
    [1, "power_unconfirmed", 1],
    [2, "power_unconfirmed", 2],
    [3, "power_available", 1],
    [5, "power_available", 1],
    [6, "power_available", 2],
    [25, "power_available", 2],
  ])("%i « disponible » : %s, nuance %i", (count, state, shade) => {
    const power = Array.from({ length: count }, () => 10);
    expect(evaluate({ power })).toMatchObject({ state, shade });
  });

  it("la nuance suit le groupe qui donne l'état, pas l'autre", () => {
    expect(evaluate({ outage: [20], power: [1, 2, 3, 4, 5, 6] })).toMatchObject(
      { state: "outage_unconfirmed", shade: 1 },
    );
  });
});

describe("Scénarios", () => {
  /** [téléphone, réponse, minute observée, minute reçue si différente] */
  type Entry = [string, Answer, number, number?];

  const START = NOW.getTime();
  const atMinute = (minute: number) => new Date(START + minute * 60_000);

  /** Ce que la carte montre à cette minute, avec les réponses déjà reçues. */
  function evaluateAt(minute: number, entries: Entry[]) {
    const reports = entries
      .map(([phoneCode, answer, observed, received = observed]) => ({
        phoneCode,
        answer,
        observedAt: atMinute(observed),
        receivedAt: atMinute(received),
      }))
      .filter(({ receivedAt }) => receivedAt <= atMinute(minute));
    return evaluateZone(reports, atMinute(minute));
  }

  it("coupure longue : elle reste probable tant que des voisins la redisent", () => {
    const start: Entry[] = [
      ["a", "outage", 0],
      ["b", "outage", 5],
      ["c", "outage", 10],
    ];
    const repeated: Entry[] = [
      ["a", "outage", 100],
      ["b", "outage", 110],
      ["c", "outage", 120],
    ];

    expect(evaluateAt(120, start).state).toBe("outage_likely");
    expect(evaluateAt(121, start).state).toBe("outage_unconfirmed");
    expect(evaluateAt(131, start).state).toBe("no_information");
    expect(evaluateAt(200, [...start, ...repeated])).toMatchObject({
      state: "outage_likely",
      outage: { count: 3, lastObservedAt: atMinute(120) },
    });
  });

  it("retour réel : le retour est à confirmer, puis l'électricité est disponible", () => {
    const entries: Entry[] = [
      ["a", "outage", 0],
      ["b", "outage", 1],
      ["c", "outage", 2],
      ["d", "outage", 3],
      ["a", "power", 60],
      ["b", "power", 62],
      ["c", "power", 64],
    ];

    // Le retour n'a pas rajeuni la coupure.
    expect(evaluateAt(60, entries)).toMatchObject({
      state: "outage_likely",
      isReturnToConfirm: true,
      outage: { count: 3, lastObservedAt: atMinute(3) },
      power: { count: 1, lastObservedAt: atMinute(60) },
    });
    // Il ne reste que deux absences, encore à confirmer.
    expect(evaluateAt(62, entries).state).toBe("outage_unconfirmed");
    expect(evaluateAt(64, entries)).toMatchObject({
      state: "power_available",
      power: { count: 3, lastObservedAt: atMinute(64) },
    });
  });

  it("retour partiel : la coupure est partielle tant que les deux groupes sont récents", () => {
    const entries: Entry[] = [
      ["a", "outage", 0],
      ["b", "outage", 1],
      ["c", "outage", 2],
      ["d", "power", 10],
      ["e", "power", 11],
      ["f", "power", 12],
    ];

    expect(evaluateAt(15, entries)).toMatchObject({
      state: "outage_likely",
      isPartial: true,
    });
    expect(evaluateAt(32, entries)).toMatchObject({
      state: "power_available",
      isPartial: false,
    });
  });

  it("nouvelle coupure après un retour : elle est à confirmer, puis probable", () => {
    const entries: Entry[] = [
      ["a", "power", 0],
      ["b", "power", 1],
      ["c", "power", 2],
      ["d", "power", 3],
      ["e", "outage", 40],
      ["a", "outage", 42],
      ["b", "outage", 44],
    ];

    expect(evaluateAt(39, entries).state).toBe("power_available");
    expect(evaluateAt(40, entries).state).toBe("outage_unconfirmed");
    expect(evaluateAt(44, entries)).toMatchObject({
      state: "outage_likely",
      isReturnToConfirm: false,
      outage: { count: 3 },
      power: { count: 2 },
    });
  });

  it("réponses étalées : elles s'additionnent pendant 2 heures", () => {
    const entries: Entry[] = [
      ["a", "outage", 0],
      ["b", "outage", 55],
      ["c", "outage", 110],
    ];

    expect(evaluateAt(110, entries).state).toBe("outage_likely");
    expect(evaluateAt(121, entries).state).toBe("outage_unconfirmed");
  });

  it("messages tardifs : ils comptent à l'heure observée, ou pas du tout", () => {
    const entries: Entry[] = [
      ["a", "power", 100],
      ["b", "outage", 0, 130],
      ["c", "outage", 60, 130],
    ];

    expect(evaluateAt(129, entries).state).toBe("power_unconfirmed");
    expect(evaluateAt(130, entries)).toMatchObject({
      state: "outage_unconfirmed",
      outage: { count: 1, lastObservedAt: atMinute(60) },
    });
  });

  it("changement d'avis : seule la dernière réponse du téléphone reste", () => {
    const entries: Entry[] = [
      ["a", "outage", 0],
      ["b", "outage", 1],
      ["c", "outage", 2],
      ["c", "power", 5],
      ["c", "outage", 8],
    ];

    expect(evaluateAt(5, entries)).toMatchObject({
      state: "outage_unconfirmed",
      power: { count: 1 },
    });
    expect(evaluateAt(8, entries)).toMatchObject({
      state: "outage_likely",
      power: { count: 0 },
    });
  });
});
