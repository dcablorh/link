import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";

/** Load .env.local then .env from the repository root, without overriding existing values. */
export function loadEnv(): void {
  const root = resolve(import.meta.dirname, "../../..");
  for (const name of [".env.local", ".env"]) {
    const file = resolve(root, name);
    if (existsSync(file)) {
      dotenv.config({ path: file, override: false });
    }
  }
}
