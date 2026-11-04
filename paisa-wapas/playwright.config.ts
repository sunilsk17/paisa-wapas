import { defineConfig, devices } from "@playwright/test";

// Run `npm run build` first; tests use `vite preview` on the built files.
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4174", trace: "retain-on-failure" },
  webServer: { command: "npm run preview", url: "http://localhost:4174", reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
