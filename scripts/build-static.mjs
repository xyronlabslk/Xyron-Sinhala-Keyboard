#!/usr/bin/env node
/**
 * Builds the fully offline (static) version of the app and copies it into
 *   desktop/app   (Windows / Electron)
 *   mobile/www    (Android / Capacitor)
 *
 * Usage (from the project root):   node scripts/build-static.mjs
 * Works on Windows, macOS and Linux.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const api = join(root, "src", "app", "api");
const apiBackup = join(root, ".api-backup");

let moved = false;
try {
  // API routes (health check / database) are not part of an offline app.
  if (existsSync(api)) {
    rmSync(apiBackup, { recursive: true, force: true });
    renameSync(api, apiBackup);
    moved = true;
  }
  rmSync(join(root, "out"), { recursive: true, force: true });
  rmSync(join(root, ".next"), { recursive: true, force: true });

  console.log("› Building static export …");
  const res = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, STATIC_EXPORT: "1", NEXT_TELEMETRY_DISABLED: "1" },
  });
  if (res.status !== 0) throw new Error("next build failed");

  const out = join(root, "out");
  if (!existsSync(join(out, "index.html"))) throw new Error("out/index.html not found");

  for (const target of [join(root, "desktop", "app"), join(root, "mobile", "www")]) {
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    cpSync(out, target, { recursive: true });
    console.log("✓ copied to", target);
  }
  console.log("\nDone. Static app is in ./out, desktop/app and mobile/www");
} catch (err) {
  console.error("\n✗", err.message);
  process.exitCode = 1;
} finally {
  if (moved) {
    rmSync(api, { recursive: true, force: true });
    renameSync(apiBackup, api);
  }
  // the static build reuses ./.next – remove it so a stale cache is never started by accident
  rmSync(join(root, ".next"), { recursive: true, force: true });
}
