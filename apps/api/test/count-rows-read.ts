import { env } from "cloudflare:workers";
import { vi } from "vitest";

/**
 * Compte les lignes lues par D1 pendant une action. D1 ne donne ce nombre
 * qu'avec ses résultats : on l'écoute donc à la frontière de la base, quelle
 * que soit la façon dont l'API écrit et groupe ses requêtes.
 */
export async function countRowsRead(action: () => Promise<unknown>) {
  let rowsRead = 0;
  const count = <T>(result: D1Result<T>) => {
    rowsRead += result.meta.rows_read;
    return result;
  };
  const prepare = env.DB.prepare.bind(env.DB);
  const batch = env.DB.batch.bind(env.DB);

  /** `first` et `raw` cachent le nombre de lignes : `all` les remplace. */
  const listen = (statement: D1PreparedStatement): D1PreparedStatement => {
    const bind = statement.bind.bind(statement);
    const readAll = statement.all.bind(statement);
    const all = async <T>() => count(await readAll<T>());
    return Object.assign(statement, {
      bind: (...values: unknown[]) => listen(bind(...values)),
      all,
      run: all,
      first: async (column?: string) => {
        const [row] = (await all<Record<string, unknown>>()).results;
        return (column ? row?.[column] : row) ?? null;
      },
      raw: async () =>
        (await all<Record<string, unknown>>()).results.map(Object.values),
    });
  };

  const spies = [
    vi
      .spyOn(env.DB, "prepare")
      .mockImplementation((query) => listen(prepare(query))),
    vi
      .spyOn(env.DB, "batch")
      .mockImplementation(async <T>(statements: D1PreparedStatement[]) =>
        (await batch<T>(statements)).map(count),
      ),
  ];
  try {
    await action();
  } finally {
    spies.forEach((spy) => {
      spy.mockRestore();
    });
  }
  return rowsRead;
}
