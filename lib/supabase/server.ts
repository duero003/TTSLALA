import "server-only";
import { createClient } from "@supabase/supabase-js";

// WARNING: this client bypasses Row Level Security.
// Only import this file from Route Handlers (app/api/**) — never from
// a "use client" component or anything that ships to the browser.
export function createServiceRoleSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

// Backward-compat alias: some modules (lib/puzzle/db.ts) import
// `getServiceClient`. Keep both names pointing to the same factory.
export const getServiceClient = createServiceRoleSupabaseClient;
