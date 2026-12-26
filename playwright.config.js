import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.js",
  workers: 1,
  timeout: 16000,
  use: {
    baseURL: "http://127.0.0.1:4187",
    locale: "tr-TR",
    viewport: { width: 390, height: 844 },
    channel: process.env.PW_CHANNEL || undefined,
    launchOptions: { executablePath: process.env.CHROME || undefined },
  },
  webServer: {
    command:
      "npm run preview -- --bypass-lock --strictPort --port 4187 --host 127.0.0.1",
    url: "http://127.0.0.1:4187",
  },
});
