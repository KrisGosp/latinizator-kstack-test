import { describe, expect, test } from "vitest";
import { transliterate } from "../src/domain/transliterate";
import { cases } from "./support/cases";

describe("transliterate", () => {
  test.each(cases)("$input gives $expected", ({ input, expected }) => {
    expect(transliterate(input)).toBe(expected);
  });

  test("keeps line breaks", () => {
    expect(transliterate("Жельо Цветков\nул. Юрий Венелин 5")).toBe("Zhelyo Tsvetkov\nul. Yuriy Venelin 5");
  });

  test("reads й written as и plus a combining breve", () => {
    expect(transliterate("Йордан Стойков")).toBe("Yordan Stoykov");
  });

  test("reads ѝ written as и plus a combining grave", () => {
    expect(transliterate("Каза ѝ")).toBe("Kaza i");
    expect(transliterate("Ѝ")).toBe("I");
  });

  test("counts Ѝ as a letter of an ALL CAPS word", () => {
    expect(transliterate("ЖЍ")).toBe("ZHI");
    expect(transliterate("Жѝ")).toBe("Zhi");
  });

  test("gives bulgaria for mixed-case бЪлгария", () => {
    expect(transliterate("бЪлгария")).toBe("bulgaria");
  });

  test("passes Latin letters, digits and № through", () => {
    expect(transliterate("Hello World 2026 №7")).toBe("Hello World 2026 №7");
  });
});
