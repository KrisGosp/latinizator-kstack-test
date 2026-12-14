import { expect, test, type Page } from "@playwright/test";
import {
  allowClipboardWrite,
  pasteInto,
  readClickToStatus,
  readCopies,
  plantSentinel,
  stubClipboard,
  timeClickToStatus,
  type ClipboardStub,
  type Copy,
} from "../support/clipboard";

const button = "Копирай";
const copied = "Копирано";
const failed = "Копирането не успя";
const output = "Zhelyo Tsvetkov\nul. Yuriy Venelin 5";
const statusBudget = 500;

async function open(page: Page, stub: ClipboardStub) {
  await allowClipboardWrite(page.context());
  await page.addInitScript(stubClipboard, stub);
  await page.goto("/");
  return {
    input: page.getByLabel("Текст на кирилица", { exact: true }),
    output: page.getByLabel("Текст на латиница", { exact: true }),
    button: page.getByRole("button", { name: button }),
    status: page.getByRole("status"),
  };
}

test("the button reads Копирай and is disabled on an empty page", async ({ page }) => {
  const { button: copy, status } = await open(page, "bothWork");
  await expect(copy).toHaveText(button);
  await expect(copy).toBeDisabled();
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveText("");
});

const paths: { stub: ClipboardStub; via: Copy["via"]; title: string }[] = [
  { stub: "bothWork", via: "writeText", title: "one click copies the shown output" },
  { stub: "noClipboardApi", via: "execCommand", title: "with no navigator.clipboard the fallback copies the shown output" },
  { stub: "writeTextRejects", via: "execCommand", title: "when writeText rejects the fallback copies the shown output" },
];

for (const { stub, via, title } of paths) {
  test(title, async ({ page, browserName }, testInfo) => {
    const box = await open(page, stub);
    const canPaste = browserName === "chromium";
    if (canPaste) {
      const sentinel = `sentinel ${testInfo.testId} ${testInfo.repeatEachIndex} ${Date.now()}`;
      expect(await plantSentinel(box.input, sentinel)).toBe(sentinel);
      await box.input.fill("");
    }
    await box.input.pressSequentially("Жельо Цветков");
    await box.input.press("Enter");
    await box.input.pressSequentially("ул. Юрий Венелин 5");
    await expect(box.output).toHaveValue(output);
    await page.evaluate(timeClickToStatus);

    await box.button.click();
    await expect(box.status).toHaveText(copied);

    expect(await readCopies(page)).toEqual([{ via, text: output }]);
    if (canPaste) expect(await pasteInto(box.input)).toBe(output);

    const [ms] = await readClickToStatus(page);
    console.log(`[${testInfo.project.name}] ${stub}: click to status ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThanOrEqual(statusBudget);
  });
}

test("when both copy paths fail the status says so", async ({ page }) => {
  const box = await open(page, "bothFail");
  await box.input.pressSequentially("София");
  await box.button.click();
  await expect(box.status).toHaveText(failed);
  expect(await readCopies(page)).toEqual([]);
});

test("the status clears when the input changes", async ({ page }) => {
  const box = await open(page, "bothWork");
  await box.input.pressSequentially("София");
  await box.button.click();
  await expect(box.status).toHaveText(copied);
  await box.input.press("Backspace");
  await expect(box.status).toHaveText("");
  await expect(box.button).toBeEnabled();
});

test("a copy that settles after the input changed shows no status", async ({ page }) => {
  type Held = { __release?: () => void; __settled?: boolean };
  await page.addInitScript(() => {
    const held = window as unknown as Held;
    const writeText = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = async (text) => {
      await new Promise<void>((resolve) => (held.__release = resolve));
      await writeText(text);
      held.__settled = true;
    };
  });
  const box = await open(page, "bothWork");
  await box.input.pressSequentially("София");
  await box.button.click();
  await expect.poll(() => page.evaluate(() => typeof (window as unknown as Held).__release)).toBe("function");
  await box.input.pressSequentially("т");
  await expect(box.output).toHaveValue("Sofiyat");
  await page.evaluate(() => (window as unknown as Held).__release!());
  await expect.poll(() => page.evaluate(() => (window as unknown as Held).__settled)).toBe(true);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))));
  await expect(box.status).toHaveText("");
});
