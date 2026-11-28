import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./test/setup.ts"],
    // Image rendering tests that include text are resource intensive as they
    // need to load system fonts. Especially in Windows CI enviroments this can
    // lead to timeouts.
    testTimeout: 60 * 1000,
    // Expo integration tests loop on watch mode, disabling by default
    watch: false,
  },
});
