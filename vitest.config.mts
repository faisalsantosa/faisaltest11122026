import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    env: { NEXT_PUBLIC_SIMULATED_FAILURE_RATE: "0" },
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      // the task asks for >80% on schemas, helpers and slices
      include: [
        "src/features/**/*{schema,Schema}*.ts",
        "src/features/wizard/buildProductPayload.ts",
        "src/lib/**/*.ts",
        "src/store/**/*.ts",
        "src/services/**/*.ts",
      ],
      exclude: ["src/**/*.test.{ts,tsx}"],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
