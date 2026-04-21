import { defineConfig } from "drizzle-kit";
import { DB_URL } from "./src/config";

export default defineConfig({
  schema: "./src/db/schema/*",
  dialect: "postgresql",
  out: "./src/db/migrations",
  // driver: "pglite",
  dbCredentials: {
    url: DB_URL as string,
  },
  strict: true,
  verbose: true,
});
