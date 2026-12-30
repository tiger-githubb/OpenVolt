import { texts } from "./texts";

/** Vrai seulement dans le site compilé par `pnpm deploy:staging`. */
export const IS_TEST_VERSION = import.meta.env.VITE_IS_TEST_VERSION === "true";

/** Personne ne doit prendre une coupure fictive pour une vraie. */
export function TestVersionBadge() {
  if (!IS_TEST_VERSION) {
    return null;
  }
  return (
    <p className="pointer-events-none fixed top-3 right-3 z-20 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
      {texts.testVersion}
    </p>
  );
}
