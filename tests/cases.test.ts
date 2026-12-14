import { describe, expect, test } from "vitest";
import { cases } from "./support/cases";

const alphabet = "абвгдежзийклмнопрстуфхцчшщъьюя";
const inputs = cases.map((row) => row.input);

const categories: [string, RegExp][] = [
  ["a lower-case word", /(?<!\p{L})\p{Ll}+(?!\p{L})/u],
  ["a Title Case word", /(?<!\p{L})\p{Lu}\p{Ll}+(?!\p{L})/u],
  ["an ALL CAPS word", /(?<!\p{L})\p{Lu}{2,}(?!\p{L})/u],
  ["punctuation", /\p{P}/u],
  ["-ия ending the input", /ия$/iu],
  ["-ия before a hyphen", /ия-/iu],
  ["-ия before punctuation", /ия[.,!?;:]/iu],
  ["a lone capital", /^\p{Lu}$/u],
  ["an initial", /(?<!\p{L})\p{Lu}\. /u],
  ["ѝ", /ѝ/u],
];

describe("fixtures/cases.csv", () => {
  test("has at least 20 rows, each with an input and an expected value", () => {
    expect(cases.length).toBeGreaterThanOrEqual(20);
    for (const row of cases) {
      expect(row.input).not.toBe("");
      expect(row.expected).not.toBe("");
    }
  });

  test("covers all 30 letters", () => {
    expect(alphabet).toHaveLength(30);
    const typed = inputs.join("").toLowerCase();
    expect([...alphabet].filter((letter) => !typed.includes(letter))).toEqual([]);
  });

  test.each(categories)("has %s", (_name, pattern) => {
    expect(inputs.some((input) => pattern.test(input))).toBe(true);
  });
});
