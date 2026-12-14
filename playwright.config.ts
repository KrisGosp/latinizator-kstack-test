import { defineConfig, devices } from "@playwright/test";

const port = 3417;
// Set by scripts/verify-live.mjs to run the specs against a deployed page.
const liveUrl = process.env.VERIFY_LIVE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: true,
  reporter: "list",
  use: { baseURL: liveUrl ?? `http://127.0.0.1:${port}` },
  projects: [
    { name: "Desktop Chrome", use: { ...devices["Desktop Chrome"] } },
    { name: "Pixel 7", use: { ...devices["Pixel 7"] } },
    { name: "Desktop Safari", use: { ...devices["Desktop Safari"] } },
    { name: "iPhone 14", use: { ...devices["iPhone 14"] } },
  ],
  webServer: liveUrl
    ? undefined
    : {
        command: `npx next build && npx next start --hostname 127.0.0.1 --port ${port}`,
        url: `http://127.0.0.1:${port}`,
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
