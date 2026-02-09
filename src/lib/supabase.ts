import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { MonthData } from './types';

/** Server-side client with write access. Returns null when Supabase is not configured. */
export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Read-only client that respects row level security. */
export function supabasePublic(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export interface SnapshotRow {
  username: string;
  display_name: string | null;
  year: number;
  month: number;
  commits: number;
  poster_url: string | null;
  updated_at: string;
}

export async function saveSnapshot(input: {
  username: string;
  displayName: string | null;
  month: MonthData;
  posterUrl: string | null;
}): Promise<boolean> {
  const db = supabaseAdmin();
  if (!db) return false;
  const { error } = await db.from('garden_snapshots').upsert(
    {
      username: input.username.toLowerCase(),
      display_name: input.displayName,
      year: input.month.year,
      month: input.month.month,
      commits: input.month.commits,
      data: input.month,
      poster_url: input.posterUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'username,year,month' },
  );
  return !error;
}

export async function recentSnapshots(limit = 24): Promise<SnapshotRow[]> {
  const db = supabasePublic();
  if (!db) return [];
  const { data, error } = await db
    .from('garden_snapshots')
    .select('username,display_name,year,month,commits,poster_url,updated_at')
    .not('poster_url', 'is', null)
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data as SnapshotRow[];
}
