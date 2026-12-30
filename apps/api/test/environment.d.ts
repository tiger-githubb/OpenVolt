declare namespace Cloudflare {
  /* eslint-disable @typescript-eslint/consistent-type-definitions --
     Seule une interface complète les types fournis par Cloudflare. */
  interface GlobalProps {
    mainModule: typeof import("../src/index");
  }
  interface Env {
    DB: D1Database;
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}

declare module "*?raw" {
  const content: string;
  export default content;
}
