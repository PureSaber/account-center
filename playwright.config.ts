import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3101",
    ...devices["Desktop Edge"],
    channel: "msedge",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node --experimental-strip-types tests/fixtures/supabase.ts",
      url: "http://127.0.0.1:55432/health",
      timeout: 30000,
      reuseExistingServer: false,
    },
    {
      command: "npx next dev --hostname 127.0.0.1 --port 3101",
      url: "http://127.0.0.1:3101/login",
      timeout: 60000,
      reuseExistingServer: false,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3101",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55432",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-public-key",
      },
    },
  ],
});
