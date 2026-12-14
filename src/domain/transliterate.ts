const letters: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya",
  ѝ: "i",
};

// Text pasted from macOS can hold these letters as a base letter plus a combining mark.
const composed: Record<string, string> = {
  "й": "й", "Й": "Й",
  "ѝ": "ѝ", "Ѝ": "Ѝ",
};

function isUpper(char: string): boolean {
  return char !== char.toLowerCase();
}

function convertWord(word: string): string {
  const chars = [...word];
  const lower = word.toLowerCase();
  const cased = chars.filter((char) => char.toLowerCase() !== char.toUpperCase());
  const allCaps = cased.length >= 2 && cased.every(isUpper);

  if (lower === "българия") return allCaps ? "BULGARIA" : isUpper(chars[0]) ? "Bulgaria" : "bulgaria";

  const endsInIa = lower.endsWith("ия");
  return chars
    .map((char, index) => {
      const latin = endsInIa && index === chars.length - 1 ? "a" : letters[char.toLowerCase()];
      if (latin === undefined || !isUpper(char)) return latin ?? char;
      return allCaps ? latin.toUpperCase() : latin[0].toUpperCase() + latin.slice(1);
    })
    .join("");
}

export function transliterate(text: string): string {
  return text.replace(/[иИ][̆̀]/g, (pair) => composed[pair]).replace(/\p{Script=Cyrillic}+/gu, convertWord);
}
