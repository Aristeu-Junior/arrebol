import { defineConfig, devices } from "@playwright/test";

const PORTA = 2599;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  // A contagem de pessoas é global no servidor, então um teste por vez.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORTA}`, trace: "retain-on-failure", launchOptions: { executablePath: process.env.CHROMIUM || undefined } },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node apps/server/dist/index.js",
    url: `http://localhost:${PORTA}/api/status`,
    env: { PORT: String(PORTA), BANCO_EMBUTIDO: "memoria" },
    reuseExistingServer: false,
  },
});
