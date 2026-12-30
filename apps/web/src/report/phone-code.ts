import * as z from "zod/mini";

import { createStoredText } from "../stored-text";

const storedCode = createStoredText("ezo.phone-code");

/** Le pseudonyme aléatoire de ce téléphone, créé à la première réponse. */
export function getPhoneCode() {
  const known = z.uuid().safeParse(storedCode.read());
  if (known.success) {
    return known.data;
  }
  const code = crypto.randomUUID();
  storedCode.write(code);
  return code;
}
