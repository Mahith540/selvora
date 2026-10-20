/**
 * Safe Cloudflare deploy:  npm run deploy
 *
 * OpenNext embeds every .env file it finds into the Worker bundle. To keep
 * ADMIN_PASSWORD and the Supabase secret key out of the bundle, this script:
 *   1. builds only from .env.production (public values, committed),
 *   2. moves .env.local aside during the build and always restores it,
 *   3. fails if anything secret-looking ended up in the output,
 *   4. deploys. Runtime secrets live in `wrangler secret` (encrypted).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const LOCAL = ".env.local";
const BACKUP = ".env.local.deploy-backup";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });

if (fs.existsSync(BACKUP)) {
  console.error(`✖ ${BACKUP} exists from an interrupted deploy. Rename it back to ${LOCAL} first.`);
  process.exit(1);
}
if (!fs.existsSync(".env.production")) {
  console.error("✖ Missing .env.production (public build values). See README → Deploy.");
  process.exit(1);
}

const hadLocal = fs.existsSync(LOCAL);

// The real secret values (from .env.local) — the build output must contain none of them.
const SECRET_KEYS = ["SUPABASE_SERVICE_ROLE_KEY", "ADMIN_PASSWORD", "ADMIN_EMAIL"];
const secrets = hadLocal
  ? fs
      .readFileSync(LOCAL, "utf8")
      .split("\n")
      .map((l) => l.match(/^([A-Z_]+)=(.+)$/))
      .filter((m) => m && SECRET_KEYS.includes(m[1]) && m[2].trim().length >= 6)
      .map((m) => m[2].trim())
  : [];
const restore = () => hadLocal && fs.existsSync(BACKUP) && fs.renameSync(BACKUP, LOCAL);
process.on("SIGINT", () => {
  restore();
  process.exit(130);
});

try {
  if (hadLocal) fs.renameSync(LOCAL, BACKUP);
  // Start from a fresh catalog: a stale fetch cache from an earlier build would freeze old products/links
  fs.rmSync(".next/cache/fetch-cache", { recursive: true, force: true });
  run("npx opennextjs-cloudflare build");

  const leaks = [];
  const scan = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = `${dir}/${f.name}`;
      if (f.isDirectory()) scan(p);
      else if (/\.(m?js|json)$/.test(f.name)) {
        const s = fs.readFileSync(p, "utf8");
        if (secrets.some((v) => s.includes(v)) || /sb_secret_[A-Za-z0-9_-]{20,}/.test(s)) leaks.push(p);
      }
    }
  };
  scan(".open-next");
  if (leaks.length) {
    restore(); // process.exit skips `finally`
    console.error("✖ Secret-looking values found in the build output — aborting deploy:\n  " + leaks.join("\n  "));
    process.exit(1);
  }
  console.log("✓ Build output contains no secrets");
} finally {
  restore();
}

run("npx opennextjs-cloudflare deploy");
