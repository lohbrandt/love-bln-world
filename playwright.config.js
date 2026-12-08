// Browser-Tests (E2E) für das Riff: drei kleine Server (Zuhause mit Test-Stick, Zuhause mit leerem Stick, Panorama).
// Aufruf: npx playwright test   (oder npm run test:e2e)
const { defineConfig, devices } = require("@playwright/test");

const server = (ansicht, port) => ({
  command: `python3 tests/e2e/server.py ${ansicht} ${port}`,
  url: `http://127.0.0.1:${port}/zuhause.html`,
  reuseExistingServer: !process.env.CI,
  timeout: 30 * 1000,
});

module.exports = defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { trace: "off" },
  projects: [
    { name: "rechner", use: { ...devices["Desktop Chrome"] } },
    { name: "ipad", use: { ...devices["iPad (gen 7) landscape"], browserName: "chromium", defaultBrowserType: "chromium" } },
  ],
  webServer: [server("zuhause", 8131), server("leer", 8132), server("panorama", 8133)],
});
