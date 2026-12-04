import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const cachedChrome = join(
  homedir(),
  "AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe",
);
export default defineConfig({
  globalSetup: "./tests/setup.ts",
  testDir: "./tests/browser",
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5174",
    viewport: { width: 1440, height: 1000 },
    launchOptions: {
      executablePath:
        process.env.CHROME_PATH ||
        (existsSync(cachedChrome) ? cachedChrome : undefined),
    },
  },
  reporter: [
    ["list"],
    ["json", { outputFile: "artifacts/pattern-lab/browser-results.json" }],
  ],
  webServer: {
    command: "npm run dev -- --port 5174 --strictPort",
    url: "http://127.0.0.1:5174",
    reuseExistingServer: true,
  },
});
