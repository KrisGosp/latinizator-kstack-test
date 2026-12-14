// Usage: npm run verify:live -- <url>
// Runs every Playwright spec in tests/e2e/ in the four profiles against a deployed page.
import { spawnSync } from "node:child_process";

const usage = "usage: npm run verify:live -- <url>, for example npm run verify:live -- https://example.vercel.app";
const [url, ...extra] = process.argv.slice(2);

let parsed;
try {
  parsed = new URL(url);
} catch {
  parsed = undefined;
}
if (!parsed || !["http:", "https:"].includes(parsed.protocol)) {
  console.error(url ? `not an http(s) URL: ${url}\n${usage}` : usage);
  process.exit(1);
}

console.log(`verify:live against ${parsed.origin}`);
const run = spawnSync("npx", ["playwright", "test", ...extra], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, VERIFY_LIVE_URL: parsed.origin },
});
process.exit(run.status ?? 1);
