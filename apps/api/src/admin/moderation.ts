import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { reports, settings } from "../database/schema";

const SETTINGS_ID = 1;

type VisibilityChange = { id: number; isHidden: boolean };

/**
 * Masque ou rétablit un signalement, sans toucher à sa prise en compte : un
 * signalement remplacé ou tardif le reste. Renvoie faux s'il n'existe pas.
 */
export async function changeVisibility(
  d1: D1Database,
  { id, isHidden }: VisibilityChange,
  now: Date,
) {
  const changed = await drizzle(d1)
    .update(reports)
    .set({
      // Masquer deux fois garde l'heure de la première.
      hiddenAt: isHidden
        ? sql`coalesce(${reports.hiddenAt}, ${now.getTime()})`
        : null,
    })
    .where(eq(reports.id, id))
    .returning({ id: reports.id });
  return changed.length > 0;
}

export async function changeSuspension(
  d1: D1Database,
  areReportsSuspended: boolean,
) {
  await drizzle(d1)
    .insert(settings)
    .values({ id: SETTINGS_ID, areReportsSuspended })
    .onConflictDoUpdate({ target: settings.id, set: { areReportsSuspended } });
}
