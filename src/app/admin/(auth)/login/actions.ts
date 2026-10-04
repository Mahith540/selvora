"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSupabase, getServiceSupabase } from "@/lib/supabase/server";

const WINDOW_MIN = 15;
const MAX_PER_IP = 5;
const MAX_PER_EMAIL = 10;

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
  next: z.string().optional(),
});

export interface LoginState {
  error?: string;
}

async function clientIp() {
  const h = await headers();
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

const GENERIC = "That email and password don't match.";

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password"), next: form.get("next") ?? undefined });
  if (!parsed.success) return { error: "Enter your email and password." };
  const { email, password, next } = parsed.data;

  const service = getServiceSupabase();
  if (!service) return { error: "Login is not configured on the server (missing SUPABASE_SERVICE_ROLE_KEY)." };

  // ---- rate limit (fails closed) ----
  const ip = await clientIp();
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const [byIp, byEmail] = await Promise.all([
    service.from("login_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).eq("success", false).gte("created_at", since),
    service.from("login_attempts").select("id", { count: "exact", head: true }).eq("email", email).eq("success", false).gte("created_at", since),
  ]);
  if (byIp.error || byEmail.error) return { error: "Login is temporarily unavailable. Please try again shortly." };
  if ((byIp.count ?? 0) >= MAX_PER_IP || (byEmail.count ?? 0) >= MAX_PER_EMAIL) {
    return { error: `Too many attempts. Please wait ${WINDOW_MIN} minutes and try again.` };
  }

  // ---- sign in ----
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  let ok = !error && Boolean(data.user);
  if (ok) {
    const { data: admin } = await supabase.from("admin_users").select("user_id").eq("user_id", data.user!.id).maybeSingle();
    if (!admin) {
      ok = false;
      await supabase.auth.signOut();
    }
  }

  await service.from("login_attempts").insert({ ip, email, success: ok });
  // Opportunistic cleanup of old rows
  void service.from("login_attempts").delete().lt("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString());

  if (!ok) return { error: GENERIC };

  const safeNext = next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
  redirect(safeNext);
}

export async function logout() {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
