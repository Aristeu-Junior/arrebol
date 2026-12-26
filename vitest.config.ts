import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["packages/**/*.test.ts", "apps/**/*.test.ts", "ferramentas/**/*.test.ts"], testTimeout: 10_000 },
});
