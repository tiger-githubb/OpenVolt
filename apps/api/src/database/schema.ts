import { ANSWERS } from "@openvolt/core/confidence";
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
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
  /** Quand l'équipe a noté qu'il y avait du courant. */
  teamPowerAt: integer("team_power_at", { mode: "timestamp_ms" }),
});

/** Une seule ligne, ajoutée quand un mainteneur change un réglage. */
export const settings = sqliteTable("settings", {
  id: integer().primaryKey(),
  areReportsSuspended: integer("reports_suspended", {
    mode: "boolean",
  }).notNull(),
});
