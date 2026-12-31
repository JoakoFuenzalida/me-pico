import { defineConfig } from "vitest/config";

// Needs a local Supabase running: `pnpm db:start`.
export default defineConfig({
  test: { root: import.meta.dirname, include: ["tests/**/*.db.ts"] },
});
