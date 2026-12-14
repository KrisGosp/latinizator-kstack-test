import { expect, test, type Page } from "@playwright/test";
import { cases, twoLineSteps } from "../support/cases";

const title = "Транслитерация на латиница";
const inputLabel = "Текст на кирилица";
const outputLabel = "Текст на латиница";

function boxes(page: Page) {
  return {
    input: page.getByLabel(inputLabel, { exact: true }),
    output: page.getByLabel(outputLabel, { exact: true }),
  };
}

test("the title, heading and labels read exactly as planned", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(title);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.locator("label")).toHaveText([inputLabel, outputLabel]);
  const { input, output } = boxes(page);
  await expect(input).toBeEditable();
  await expect(output).not.toBeEditable();
});

for (const { input: text, expected } of cases) {
  test(`typing ${JSON.stringify(text)} shows ${JSON.stringify(expected)}`, async ({ page }) => {
    await page.goto("/");
    const { input, output } = boxes(page);
    await input.pressSequentially(text);
    await expect(input).toHaveValue(text);
    await expect(output).toHaveValue(expected);
  });
}

test("text typed before the scripts load still shows its Latin once they do", async ({ page }) => {
  let release = () => {};
  const scriptsHeld = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await scriptsHeld;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const { input, output } = boxes(page);
  await input.pressSequentially("София");
  await expect(output).toHaveValue("");
  release();
  await expect(output).toHaveValue("Sofia");
  await expect(input).toHaveValue("София");
});

test("two lines typed key by key update the output after every key", async ({ page }) => {
  await page.goto("/");
  const { input, output } = boxes(page);
  let expected = "";
  for (const [key, latin] of twoLineSteps) {
    if (key === "Enter") await input.press("Enter");
    else await input.pressSequentially(key);
    expected += latin;
    await expect(output, `after ${JSON.stringify(key)}`).toHaveValue(expected);
  }
  expect(expected).toBe("Zhelyo Tsvetkov\nul. Yuriy Venelin 5");
});

test("each keystroke after 500 characters updates the output within 100 ms", async ({ page }, testInfo) => {
  const chunk = "ул. Шипка ";
  const chunkLatin = ["u", "l", ".", " ", "Sh", "i", "p", "k", "a", " "];
  const preload = chunk.repeat(50);
  const keys = chunk.repeat(5);
  const expectedAfter = [...keys].map(
    (_, index) => chunkLatin.join("").repeat(50 + Math.floor(index / 10)) + chunkLatin.slice(0, (index % 10) + 1).join(""),
  );

  await page.goto("/");
  const { input, output } = boxes(page);
  await input.fill(preload);
  expect(preload).toHaveLength(500);
  await expect(output).toHaveValue(chunkLatin.join("").repeat(50));

  await input.evaluate((box, expectations) => {
    const out = document.getElementById("latin") as HTMLTextAreaElement;
    const samples: number[] = [];
    (window as unknown as { __samples: number[] }).__samples = samples;
    let events = 0;
    let pending: { start: number; want: string } | undefined;
    const record = () => {
      if (pending && out.value === pending.want) {
        samples.push(performance.now() - pending.start);
        pending = undefined;
      }
    };
    const { get, set } = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!;
    Object.defineProperty(out, "value", {
      get() {
        return get!.call(this);
      },
      set(value: string) {
        set!.call(this, value);
        record();
      },
    });
    box.addEventListener("input", () => {
      pending = { start: performance.now(), want: expectations[events++] };
      record();
    });
  }, expectedAfter);

  const readSamples = () => page.evaluate(() => (window as unknown as { __samples: number[] }).__samples);
  for (const [index, key] of [...keys].entries()) {
    await input.pressSequentially(key);
    await expect.poll(async () => (await readSamples()).length).toBe(index + 1);
  }
  await expect(output).toHaveValue(expectedAfter.at(-1)!);

  const samples = await readSamples();
  expect(samples).toHaveLength(50);
  const sorted = [...samples].sort((a, b) => a - b);
  const median = (sorted[24] + sorted[25]) / 2;
  console.log(`[${testInfo.project.name}] keystroke to output over 50 keys: max ${sorted[49].toFixed(1)} ms, median ${median.toFixed(1)} ms`);
  expect(sorted[49]).toBeLessThanOrEqual(100);
});
