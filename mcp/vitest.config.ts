import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./vitest.setup.ts"],
    // Image conversion can take up to 20 s. Serialize suites so temp-directory assertions
    // and filesystem benchmarks do not race the server's own image conversion.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
