import { expect, it } from "vitest";

import { considerAge } from "../src/confidence";

const HOUR = 3600;

it.each([
  { age: -1, result: "invalid" },
  { age: 0, result: "counted" },
  { age: 2 * HOUR, result: "counted" },
  { age: 2 * HOUR + 1, result: "late" },
  { age: 24 * HOUR, result: "late" },
  { age: 24 * HOUR + 1, result: "invalid" },
])("une observation de $age secondes est « $result »", ({ age, result }) => {
  expect(considerAge(age)).toBe(result);
});
