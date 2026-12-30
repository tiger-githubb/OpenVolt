import { ANSWERS } from "@openvolt/core/confidence";
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/** Conservés sans limite de durée, sauf le lien avec le téléphone. */
export const reports = sqliteTable(
  "reports",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    zoneId: text("zone_id").notNull(),
    answer: text({ enum: ANSWERS }).notNull(),
    observedAt: integer("observed_at", { mode: "timestamp_ms" }).notNull(),
    receivedAt: integer("received_at", { mode: "timestamp_ms" }).notNull(),
    /**
     * Prise en compte sur la carte. « late » : reçu trop tard pour la changer.
     * « replaced » : corrigé par un autre signalement du même téléphone.
     */
    consideration: text({ enum: ["counted", "late", "replaced"] }).notNull(),
    /** Masqué par un mainteneur. */
    hiddenAt: integer("hidden_at", { mode: "timestamp_ms" }),

    // Effacés après 21 jours : ils relient des signalements entre eux.
    /** Pseudonyme : ne jamais le renvoyer par l'API ni le journaliser. */
    phoneCode: text("phone_code"),
    /** Choisi par le téléphone, pour qu'un envoi répété ne compte qu'une fois. */
    submissionId: text("submission_id").unique(),
    /** Le signalement que celui-ci corrige. */
    replacesId: integer("replaces_id").references(
      (): AnySQLiteColumn => reports.id,
    ),
  },
  (table) => [
    index("reports_zone_observed_index").on(table.zoneId, table.observedAt),
    // Compte les zones récentes d'un téléphone.
    index("reports_phone_received_index").on(table.phoneCode, table.receivedAt),
  ],
);

/** Une zone absente de cette table est verrouillée. */
export const zoneStatuses = sqliteTable("zone_statuses", {
  zoneId: text("zone_id").primaryKey(),
  status: text({ enum: ["open", "locked"] }).notNull(),
});

/** Une seule ligne, ajoutée quand un mainteneur change un réglage. */
export const settings = sqliteTable("settings", {
  id: integer().primaryKey(),
  areReportsSuspended: integer("reports_suspended", {
    mode: "boolean",
  }).notNull(),
});

/** Une ligne par demande : les compter donne le besoin de chaque préfecture. */
export const openingRequests = sqliteTable(
  "opening_requests",
  {
    prefectureId: text("prefecture_id").notNull(),
    requestedAt: integer("requested_at", { mode: "timestamp_ms" }).notNull(),
    /**
     * Pseudonyme : ne jamais le renvoyer par l'API ni le journaliser. Effacé
     * après 21 jours, la demande reste comptée.
     */
    phoneCode: text("phone_code"),
  },
  (table) => [
    // Un téléphone compte une fois. Les codes effacés ne se gênent pas entre eux.
    uniqueIndex("opening_requests_prefecture_phone_index").on(
      table.prefectureId,
      table.phoneCode,
    ),
  ],
);
