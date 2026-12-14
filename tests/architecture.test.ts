import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const probe = `__probe_${process.pid}`;
const layers = ["domain", "platform", "ui", "app"] as const;
const probeDirs = [...layers.map((layer) => join(root, "src", layer, probe)), join(root, "src", probe)];

const files: Record<string, string> = {
  [`src/ui/${probe}/target.ts`]: `export const ui = "ui";\n`,
  [`src/platform/${probe}/target.ts`]: `export const platform = "platform";\n`,
  [`src/domain/${probe}/target.ts`]: `export const domain = "domain";\n`,
  [`src/domain/${probe}/imports-ui.ts`]: `import { ui } from "../../ui/${probe}/target";\nexport const x = ui;\n`,
  [`src/domain/${probe}/imports-react.ts`]: `import { useState } from "react";\nexport const x = useState;\n`,
  [`src/domain/${probe}/reads-window.ts`]: `export const x = () => window.location.href;\n`,
  [`src/app/${probe}/imports-platform.ts`]: `import { platform } from "../../platform/${probe}/target";\nexport const x = platform;\n`,
  [`src/${probe}/outside.ts`]: `export const x = 1;\n`,
  [`src/ui/${probe}/imports-domain.ts`]: `import { domain } from "../../domain/${probe}/target";\nexport const x = domain;\n`,
};

const eslint = new ESLint({ cwd: root });

async function ruleIds(file: string): Promise<string[]> {
  const [result] = await eslint.lintFiles([join(root, file)]);
  return result.messages.map((message) => message.ruleId ?? message.message);
}

function removeProbes() {
  for (const dir of probeDirs) rmSync(dir, { recursive: true, force: true });
}

beforeAll(() => {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
});

afterAll(removeProbes);

describe("layer boundaries", () => {
  it.each([
    ["domain imports ui by relative path", `src/domain/${probe}/imports-ui.ts`, "boundaries/dependencies"],
    ["domain imports react", `src/domain/${probe}/imports-react.ts`, "no-restricted-imports"],
    ["domain reads window", `src/domain/${probe}/reads-window.ts`, "no-restricted-globals"],
    ["app imports platform", `src/app/${probe}/imports-platform.ts`, "boundaries/dependencies"],
    ["a file in src/ outside the four folders", `src/${probe}/outside.ts`, "boundaries/no-unknown-files"],
  ])("rejects %s", async (_, file, rule) => {
    expect(await ruleIds(file)).toEqual([rule]);
  });

  it("allows ui to import domain", async () => {
    expect(await ruleIds(`src/ui/${probe}/imports-domain.ts`)).toEqual([]);
  });
});
