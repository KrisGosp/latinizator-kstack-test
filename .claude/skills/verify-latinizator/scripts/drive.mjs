// Usage: node .claude/skills/verify-latinizator/scripts/drive.mjs --pr pr1 [--feature page|transliterate|copy] [--url <deployed url>]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices, webkit } from "@playwright/test";
import { cases, twoLineSteps } from "../../../../tests/support/cases.ts";
import {
  allowClipboardWrite,
  pasteInto,
  readClickToStatus,
  readCopies,
  seedClipboard,
  stubClipboard,
  timeClickToStatus,
} from "../../../../tests/support/clipboard.ts";
import { arg, gitHead, readState, root } from "./state.mjs";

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
const liveUrl = arg("url");
let state;
if (liveUrl) {
  let parsed;
  try {
    parsed = new URL(liveUrl);
  } catch {
    parsed = undefined;
  }
  if (!parsed || !["http:", "https:"].includes(parsed.protocol)) {
    console.error(`--url needs an http(s) URL, got ${liveUrl}`);
    process.exit(1);
  }
  state = { url: parsed.origin, head: `${gitHead()} (local checkout, not the deploy)`, buildId: "deployed" };
} else {
  state = readState();
  if (!state) {
    console.error("no server recorded. Run launch.mjs, then doctor.mjs, or pass --url <deployed url>.");
    process.exit(1);
  }
}

const outDir = join(root, "artifacts", "verify", pr);
mkdirSync(outDir, { recursive: true });
const transcript = join(outDir, `transcript-${feature}.md`);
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

const copyLabel = "Копирай";
const copiedText = "Копирано";
const failedText = "Копирането не успя";
const twoLineOutput = "Zhelyo Tsvetkov\nul. Yuriy Venelin 5";
const statusBudgetMs = 500;

async function openWithStub(page, stub, errors) {
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(stubClipboard, stub);
  log(`- action: open ${state.url}/ with clipboard stub "${stub}"`);
  await page.goto(state.url + "/", { waitUntil: "networkidle" });
  return {
    input: page.getByLabel(inputLabel, { exact: true }),
    output: page.getByLabel(outputLabel, { exact: true }),
    button: page.getByRole("button", { name: copyLabel }),
    status: page.getByRole("status"),
  };
}

async function textOnceSettled(locator, want) {
  const deadline = Date.now() + 2000;
  let text = await locator.innerText();
  while (text !== want && Date.now() < deadline) text = await locator.innerText();
  return text;
}

// Types the two lines, clicks once, and reads back what the clipboard got.
async function copyTwoLines(page, box, stub, via, canPaste, checks, slug) {
  if (canPaste) {
    const sentinel = `sentinel ${stub} ${Date.now()}`;
    const seeded = await seedClipboard(box.input, sentinel);
    checks.push([`${stub}: clipboard seeded with a sentinel by keyboard copy`, seeded === sentinel]);
    await box.input.fill("");
  }
  await box.input.pressSequentially("Жельо Цветков");
  await box.input.press("Enter");
  await box.input.pressSequentially("ул. Юрий Венелин 5");
  const shown = await valueOnceSettled(box.output, twoLineOutput);
  await page.evaluate(timeClickToStatus);
  log(`- action: click ${copyLabel}`);
  await box.button.click();
  const status = await textOnceSettled(box.status, copiedText);
  if (slug) await capture(page, slug);
  const copies = await readCopies(page);
  const pasted = canPaste ? await pasteInto(box.input) : undefined;
  const [ms] = await readClickToStatus(page);
  const clickToStatusMs = ms === undefined ? undefined : Math.round(ms * 10) / 10;
  log(`- observed: ${JSON.stringify({ stub, output: shown, status, copies, pasted, clickToStatusMs })}`);
  checks.push(
    [`${stub}: output is the two lines`, shown === twoLineOutput],
    [`${stub}: status reads ${copiedText}`, status === copiedText],
    [`${stub}: ${via} received exactly the output, once`, copies.length === 1 && copies[0].via === via && copies[0].text === shown],
  );
  if (canPaste) checks.push([`${stub}: keyboard paste equals the output`, pasted === shown]);
  checks.push([`${stub}: click to status within ${statusBudgetMs} ms`, clickToStatusMs !== undefined && clickToStatusMs <= statusBudgetMs]);
}

async function driveCopy(page, slug) {
  const context = page.context();
  const canPaste = context.browser().browserType().name() === "chromium";
  await allowClipboardWrite(context);
  const errors = [];
  const checks = [];

  const box = await openWithStub(page, "record", errors);
  const before = {
    button: await box.button.innerText(),
    disabled: await box.button.isDisabled(),
    ariaLive: await box.status.getAttribute("aria-live"),
    status: await box.status.innerText(),
  };
  log(`- observed: ${JSON.stringify(before)}`);
  checks.push(
    [`button reads ${copyLabel} and is disabled on an empty page`, before.button === copyLabel && before.disabled],
    ['status is an empty aria-live="polite" element', before.ariaLive === "polite" && before.status === ""],
  );
  await copyTwoLines(page, box, "record", "writeText", canPaste, checks, slug);

  log("- action: type София, click, then press Backspace");
  await box.input.fill("");
  await box.input.pressSequentially("София");
  await box.button.click();
  const afterClick = await textOnceSettled(box.status, copiedText);
  await box.input.press("Backspace");
  const afterEdit = await textOnceSettled(box.status, "");
  log(`- observed: ${JSON.stringify({ afterClick, afterEdit })}`);
  checks.push(["status clears when the input changes", afterClick === copiedText && afterEdit === ""]);

  for (const stub of ["missing", "rejecting"]) {
    const other = await context.newPage();
    await copyTwoLines(other, await openWithStub(other, stub, errors), stub, "execCommand", canPaste, checks);
    await other.close();
  }

  const failing = await context.newPage();
  const failBox = await openWithStub(failing, "failing", errors);
  log("- action: type София and click with both copy paths failing");
  await failBox.input.pressSequentially("София");
  await failBox.button.click();
  const failStatus = await textOnceSettled(failBox.status, failedText);
  log(`- observed: ${JSON.stringify({ stub: "failing", status: failStatus, copies: await readCopies(failing) })}`);
  checks.push([`failing: status reads ${failedText}`, failStatus === failedText]);
  await failing.close();

  log(`- observed: ${JSON.stringify({ consoleErrors: errors })}`);
  checks.push(["no console errors", errors.length === 0]);
  return checks;
}

const drives = { page: drivePage, transliterate: driveTransliterate, copy: driveCopy };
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
    const context = await browser.newContext({ ...device });
    context.setDefaultTimeout(5000);
    const page = await context.newPage();
    log(`\n## ${profile} (${device.defaultBrowserType}, ${device.viewport.width}x${device.viewport.height})\n`);
    let checks;
    try {
      checks = await drives[feature](page, slug);
    } catch (error) {
      checks = [[`${feature} threw: ${error.message.split("\n")[0]}`, false]];
    }
    for (const [name, ok] of checks) {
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
