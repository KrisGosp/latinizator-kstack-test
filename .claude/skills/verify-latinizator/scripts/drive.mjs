// Usage: node .claude/skills/verify-latinizator/scripts/drive.mjs --pr pr1 [--feature page|transliterate]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices, webkit } from "@playwright/test";
import { cases, twoLineSteps } from "../../../../tests/support/cases.ts";
import { arg, readState, root } from "./state.mjs";

const profiles = ["Desktop Chrome", "Pixel 7", "Desktop Safari", "iPhone 14"];
const title = "Транслитерация на латиница";
const inputLabel = "Текст на кирилица";
const outputLabel = "Текст на латиница";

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

function collectErrors(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function capture(page, slug) {
  writeFileSync(join(outDir, `${feature}-${slug}.aria.txt`), await page.locator("html").ariaSnapshot());
  await page.screenshot({ path: join(outDir, `${feature}-${slug}.png`), fullPage: true });
}

async function drivePage(page, slug) {
  const errors = collectErrors(page);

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
  await capture(page, slug);
  log(`- observed: ${JSON.stringify(observed)}`);
  return checks;
}

async function valueOnceSettled(box, want) {
  const deadline = Date.now() + 2000;
  let value = await box.inputValue();
  while (value !== want && Date.now() < deadline) value = await box.inputValue();
  return value;
}

async function driveTransliterate(page, slug) {
  const errors = collectErrors(page);
  log(`- action: open ${state.url}/`);
  await page.goto(state.url + "/", { waitUntil: "networkidle" });
  const input = page.getByLabel(inputLabel, { exact: true });
  const output = page.getByLabel(outputLabel, { exact: true });

  const text = {
    title: await page.title(),
    h1: await page.getByRole("heading", { level: 1 }).allInnerTexts(),
    labels: await page.locator("label").allInnerTexts(),
  };
  log(`- observed: ${JSON.stringify(text)}`);
  const checks = [
    [`title is ${title}`, text.title === title],
    [`one h1 reading ${title}`, text.h1.length === 1 && text.h1[0] === title],
    [`labels read ${inputLabel}, ${outputLabel}`, text.labels.join("|") === `${inputLabel}|${outputLabel}`],
  ];

  log(`- action: type each of ${cases.length} CSV inputs key by key into an emptied box`);
  for (const row of cases) {
    await input.fill("");
    await input.pressSequentially(row.input);
    const shown = await valueOnceSettled(output, row.expected);
    log(`- observed: ${JSON.stringify({ typed: row.input, output: shown })}`);
    checks.push([`typed ${JSON.stringify(row.input)} shows ${JSON.stringify(row.expected)}`, shown === row.expected]);
  }

  log("- action: type the two-line case key by key with Enter between the lines, reading the output after each key");
  await input.fill("");
  let expected = "";
  const mismatches = [];
  for (const [key, latin] of twoLineSteps) {
    if (key === "Enter") await input.press("Enter");
    else await input.pressSequentially(key);
    expected += latin;
    const shown = await valueOnceSettled(output, expected);
    if (shown !== expected) mismatches.push({ after: key, expected, shown });
  }
  const twoLine = { keys: twoLineSteps.length, input: await input.inputValue(), output: await output.inputValue(), mismatches };
  log(`- observed: ${JSON.stringify(twoLine)}`);
  checks.push([`two-line output right after each of ${twoLineSteps.length} keys`, mismatches.length === 0]);
  checks.push(["two-line output ends as Zhelyo Tsvetkov, line break, ul. Yuriy Venelin 5", twoLine.output === "Zhelyo Tsvetkov\nul. Yuriy Venelin 5"]);

  await capture(page, slug);
  log(`- observed: ${JSON.stringify({ consoleErrors: errors })}`);
  checks.push(["no console errors", errors.length === 0]);
  return checks;
}

const drives = { page: drivePage, transliterate: driveTransliterate };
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
