// Cloud copy of the progress in Supabase (table `user_progress`, see supabase/schema.sql).
// The project URL and publishable key are public by design: access is protected by
// Row Level Security, not by keeping them secret. Without them, sync is simply off.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { fromStored, toStored, type AppData } from './appData'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

const TABLE = 'user_progress'

/** The user's cloud copy, or null if they have none yet. Throws if it cannot be read. */
export async function pullProgress(client: SupabaseClient, userId: string): Promise<AppData | null> {
  const { data, error } = await client.from(TABLE).select('data').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data ? fromStored(data.data) : null
}

export async function pushProgress(client: SupabaseClient, userId: string, progress: AppData): Promise<void> {
  const now = new Date()
  const { error } = await client
    .from(TABLE)
    .upsert({ user_id: userId, data: toStored(progress, now), updated_at: now.toISOString() })
  if (error) throw error
}

/** Emails a one-time code; creates the account on first use. */
export async function sendSignInCode(client: SupabaseClient, email: string): Promise<void> {
  const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
  if (error) throw error
}

export async function verifySignInCode(client: SupabaseClient, email: string, code: string): Promise<void> {
  const { error } = await client.auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) throw error
}

export async function signOut(client: SupabaseClient): Promise<void> {
  const { error } = await client.auth.signOut()
  if (error) throw error
}
