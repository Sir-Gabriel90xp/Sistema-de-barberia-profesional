import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  webServer: {
    command: "pnpm --filter web start -H 127.0.0.1 -p 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: true,
  },
});
