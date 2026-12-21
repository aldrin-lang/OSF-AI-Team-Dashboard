import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { OPEN_VIEW, VIEW_COOKIE, hasViewPass } from "@/lib/open-view";

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable: ${name}`);
  return v;
}

/** Supabase client bound to the current request's auth cookies (RLS enforced). */
export async function getServerSupabase() {
  const cookieStore = await cookies();
  const client = cookieClient(cookieStore);
  // View pass, no login cookie -> read with the service client (guest is view-only, writes blocked in proxy).
  if (OPEN_VIEW && hasViewPass(cookieStore.get(VIEW_COOKIE)?.value) && !cookieStore.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"))) {
    return getAdminSupabase() as unknown as typeof client;
  }
  return client;
}

function cookieClient(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  return createServerClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — safe to ignore; middleware refreshes.
        }
      },
    },
  });
}

/** Service-role client — bypasses RLS. Server-only. Use sparingly (cron, imports, admin). */
export function getAdminSupabase() {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
