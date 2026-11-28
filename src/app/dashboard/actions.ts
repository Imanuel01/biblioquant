'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { profileName } from '@/lib/auth/validation';
export async function initializeProfile() {
  if (!getSupabaseConfig()) redirect('/login');
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous) redirect('/login');
  const { error: failure } = await supabase.from('profiles').upsert({user_id:data.user.id,full_name:profileName(data.user.user_metadata?.full_name)}, {onConflict:'user_id',ignoreDuplicates:true});
  if (failure) redirect('/dashboard?profile=error');
  redirect('/dashboard');
}
export async function logout() {
  if (!getSupabaseConfig()) redirect('/login');
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({scope:'local'});
  if (error) redirect('/dashboard?logout=error');
  redirect('/login');
}
