import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    allowCypressEnv: false,
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:4732",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    supportFile: "cypress/support/e2e.js",
    video: false,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 10000,
    requestTimeout: 15000,
    responseTimeout: 30000,
    retries: {
      runMode: 1,
      openMode: 0,
    },
  },
});
