/**
 * Creates / updates the Selvora Studio admin accounts.
 *
 *   npm run seed:admin
 *
 * Reads from .env.local (never commit it):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *   ADMIN_EMAIL,   ADMIN_PASSWORD      ← main admin (required)
 *   ADMIN_2_EMAIL, ADMIN_2_PASSWORD    ← optional extra admins (ADMIN_3_…, ADMIN_4_…)
 *
 * - Re-running with a new password changes it.
 * - Admin access is synced to exactly the accounts listed: anyone removed from
 *   .env.local loses Studio access (their login still exists but can't do anything).
 * - More than one admin needs migration 0003_multiple_admins.sql.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function fail(msg: string): never {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

if (!url || !serviceKey) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");

interface AdminSpec {
  label: string;
  email: string;
  password: string;
}

const specs: AdminSpec[] = [];
for (let n = 1; n <= 10; n++) {
  const prefix = n === 1 ? "ADMIN" : `ADMIN_${n}`;
  const email = process.env[`${prefix}_EMAIL`]?.trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`];
  if (!email && !password) continue;
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(`Set a valid ${prefix}_EMAIL in .env.local`);
  if (!password || password.length < 12) fail(`${prefix}_PASSWORD must be at least 12 characters`);
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password))
    fail(`${prefix}_PASSWORD needs upper-case, lower-case letters and a number`);
  specs.push({ label: prefix, email, password });
}
if (!specs.some((s) => s.label === "ADMIN")) fail("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local");
if (new Set(specs.map((s) => s.email)).size !== specs.length) fail("The same email is listed twice");

const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUserByEmail(target: string) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === target);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  const ids: string[] = [];
  for (const s of specs) {
    let user = await findUserByEmail(s.email);
    if (user) {
      const { error } = await sb.auth.admin.updateUserById(user.id, { password: s.password, email_confirm: true });
      if (error) fail(`Could not update ${s.email}: ${error.message}`);
      console.log(`✓ Updated password for ${s.email}`);
    } else {
      const { data, error } = await sb.auth.admin.createUser({ email: s.email, password: s.password, email_confirm: true, app_metadata: { role: "admin" } });
      if (error || !data.user) fail(`Could not create ${s.email}: ${error?.message}`);
      user = data.user;
      console.log(`✓ Created admin user ${s.email}`);
    }
    ids.push(user.id);
  }

  // Sync admin access to exactly these accounts.
  const { error: delErr } = await sb.from("admin_users").delete().not("user_id", "in", `(${ids.join(",")})`);
  if (delErr) fail(`Could not update admin access (did you run the SQL migrations?): ${delErr.message}`);
  const { error: insErr } = await sb.from("admin_users").upsert(ids.map((user_id) => ({ user_id })));
  if (insErr) {
    if (/admin_users_singleton|duplicate key/i.test(insErr.message))
      fail("Only one admin is allowed by the database. Run supabase/migrations/0003_multiple_admins.sql in the Supabase SQL Editor first.");
    fail(`Could not grant admin access: ${insErr.message}`);
  }

  console.log(`✓ Studio access: ${specs.length} admin${specs.length > 1 ? "s" : ""}. Sign in at /admin/login\n`);
}

main();
