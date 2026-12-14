// Usage: node .claude/skills/verify-latinizator/scripts/drive.mjs --pr pr1 [--feature page]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices, webkit } from "@playwright/test";
import { arg, readState, root } from "./state.mjs";

const profiles = ["Desktop Chrome", "Pixel 7", "Desktop Safari", "iPhone 14"];
const title = "Транслитерация на латиница";

const pr = arg("pr");
const feature = arg("feature", "page");
if (!pr) {
  console.error("missing --pr <label>, for example --pr pr1");
  process.exit(1);
}
const state = readState();
if (!state) {
  console.error("no server recorded. Run launch.mjs, then doctor.mjs.");
  process.exit(1);
}

const outDir = join(root, "artifacts", "verify", pr);
mkdirSync(outDir, { recursive: true });
const transcript = join(outDir, "transcript.md");
writeFileSync(transcript, `# verify-latinizator ${pr}\n\n- url: ${state.url}\n- head: ${state.head}\n- build: ${state.buildId}\n- feature: ${feature}\n- at: ${new Date().toISOString()}\n`);
const log = (line) => {
  console.log(line);
  appendFileSync(transcript, line + "\n");
};

async function drivePage(page, slug) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  log(`- action: open ${state.url}/`);
  const response = await page.goto(state.url + "/", { waitUntil: "networkidle" });
  const observed = {
    status: response?.status(),
    lang: await page.locator("html").getAttribute("lang"),
    title: await page.title(),
    h1: await page.getByRole("heading", { level: 1 }).allInnerTexts(),
    consoleErrors: errors,
  };
  const checks = [
    ["HTTP 200", observed.status === 200],
    ['html lang="bg"', observed.lang === "bg"],
    [`title is ${title}`, observed.title === title],
    [`one h1 reading ${title}`, observed.h1.length === 1 && observed.h1[0] === title],
    ["no console errors", errors.length === 0],
  ];
  writeFileSync(join(outDir, `${feature}-${slug}.aria.txt`), await page.locator("html").ariaSnapshot());
  await page.screenshot({ path: join(outDir, `${feature}-${slug}.png`), fullPage: true });
  log(`- observed: ${JSON.stringify(observed)}`);
  return checks;
}

const drives = { page: drivePage };
if (!drives[feature]) {
  console.error(`unknown --feature ${feature}. Known: ${Object.keys(drives).join(", ")}`);
  process.exit(1);
}

let failed = 0;
for (const profile of profiles) {
  const device = devices[profile];
  const slug = profile.toLowerCase().replaceAll(" ", "-");
  const browser = await (device.defaultBrowserType === "webkit" ? webkit : chromium).launch();
  try {
    const page = await (await browser.newContext({ ...device })).newPage();
    log(`\n## ${profile} (${device.defaultBrowserType}, ${device.viewport.width}x${device.viewport.height})\n`);
    for (const [name, ok] of await drives[feature](page, slug)) {
      log(`- ${ok ? "PASS" : "FAIL"} ${name}`);
      if (!ok) failed++;
    }
    log(`- evidence: artifacts/verify/${pr}/${feature}-${slug}.png, ${feature}-${slug}.aria.txt`);
  } finally {
    await browser.close();
  }
}

log(`\n${failed === 0 ? "RESULT PASS" : `RESULT FAIL (${failed} checks)`}`);
process.exit(failed === 0 ? 0 : 1);
