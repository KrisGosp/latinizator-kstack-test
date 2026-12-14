import { gzipSync } from "node:zlib";
import { expect, test, type Response } from "@playwright/test";

const title = "Транслитерация на латиница";
const scriptBudget = 170_000;

test("the page shows its heading in Bulgarian with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page).toHaveTitle(title);
  expect(errors).toEqual([]);
});

test(`the scripts / loads stay under ${scriptBudget} gzipped bytes`, async ({ page }, testInfo) => {
  const scripts: Response[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") scripts.push(response);
  });

  await page.goto("/", { waitUntil: "networkidle" });

  expect(scripts.length).toBeGreaterThan(0);
  const sizes = await Promise.all(scripts.map(async (response) => gzipSync(await response.body()).length));
  const total = sizes.reduce((sum, size) => sum + size, 0);
  console.log(`[${testInfo.project.name}] ${scripts.length} scripts, ${total} gzipped bytes`);
  expect(total).toBeLessThanOrEqual(scriptBudget);
});
