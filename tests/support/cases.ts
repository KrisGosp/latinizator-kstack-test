import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

export type Case = { input: string; expected: string };

export const cases: Case[] = parse(readFileSync(new URL("../../fixtures/cases.csv", import.meta.url), "utf8"), {
  columns: true,
});

// Typed one key at a time, each key paired with the Latin it adds to the output. Written by hand from the table.
export const twoLineSteps: [key: string, latin: string][] = [
  ["Ж", "Zh"], ["е", "e"], ["л", "l"], ["ь", "y"], ["о", "o"], [" ", " "],
  ["Ц", "Ts"], ["в", "v"], ["е", "e"], ["т", "t"], ["к", "k"], ["о", "o"], ["в", "v"],
  ["Enter", "\n"],
  ["у", "u"], ["л", "l"], [".", "."], [" ", " "],
  ["Ю", "Yu"], ["р", "r"], ["и", "i"], ["й", "y"], [" ", " "],
  ["В", "V"], ["е", "e"], ["н", "n"], ["е", "e"], ["л", "l"], ["и", "i"], ["н", "n"], [" ", " "], ["5", "5"],
];
