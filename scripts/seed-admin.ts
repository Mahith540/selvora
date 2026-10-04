/**
 * Creates (or updates) the single Selvora admin account.
 *
 *   npm run seed:admin
 *
 * Reads from .env.local (never commit it):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
 *
 * Running it again with a new ADMIN_PASSWORD changes the password.
 * Running it with a new ADMIN_EMAIL replaces the admin (the old account loses access).
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

function fail(msg: string): never {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

if (!url || !serviceKey) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Set a valid ADMIN_EMAIL in .env.local");
if (!password || password.length < 12) fail("ADMIN_PASSWORD must be at least 12 characters");
if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password))
  fail("ADMIN_PASSWORD needs upper-case, lower-case letters and a number");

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
  let user = await findUserByEmail(email!);

  if (user) {
    const { error } = await sb.auth.admin.updateUserById(user.id, { password, email_confirm: true });
    if (error) fail(`Could not update password: ${error.message}`);
    console.log(`✓ Updated password for ${email}`);
  } else {
    const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "admin" } });
    if (error || !data.user) fail(`Could not create user: ${error?.message}`);
    user = data.user;
    console.log(`✓ Created admin user ${email}`);
  }

  // Single admin: remove anyone else, then register this user.
  const { error: delErr } = await sb.from("admin_users").delete().neq("user_id", user.id);
  if (delErr) fail(`Could not reset admin_users (did you run the SQL migration?): ${delErr.message}`);
  const { error: insErr } = await sb.from("admin_users").upsert({ user_id: user.id });
  if (insErr) fail(`Could not register admin: ${insErr.message}`);

  console.log("✓ Admin access granted. Sign in at /admin/login\n");
}

main();
