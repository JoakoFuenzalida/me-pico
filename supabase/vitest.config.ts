import { defineConfig } from "vitest/config";

// Needs a local Supabase running: `pnpm db:start`.
export default defineConfig({
  test: { include: ["supabase/tests/**/*.db.ts", "apps/web/src/**/*.db.ts"] },
});
