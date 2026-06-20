// packages/db/src/client.ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export function createBrowserClient(url: string, anonKey: string): SupabaseClient<Database> {
  return createClient<Database>(url, anonKey);
}

type OtpChannel = { email: string } | { phone: string };

export async function signInWithOtp(
  client: Pick<SupabaseClient<Database>, 'auth'>,
  channel: OtpChannel,
): Promise<{ error: string | null }> {
  const { error } = await client.auth.signInWithOtp(channel);
  return { error: error ? error.message : null };
}
