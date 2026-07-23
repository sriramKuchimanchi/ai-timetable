import { createClient } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { DEMO_PROFILES } from '@/lib/mockData';
import { registerAccount } from '@/lib/accountStore';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Create a new user account (teacher / student / parent) as an admin or teacher.
 */
export async function createAccount({ email, phone, password, fullName, role, extra = {} }) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const newAccount = registerAccount({ email, password, fullName, role, phone, extra });
    return {
      success: true,
      user: { id: newAccount.id, email: newAccount.email, role: newAccount.role },
      profile: newAccount,
    };
  }

  // Create a TEMPORARY client — persistSession:false means it NEVER touches localStorage
  // or the main supabase client's auth state. Admin stays logged in.
  // Use a unique storageKey to avoid 'Multiple GoTrueClient' browser warning.
  const tempClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: `mca_temp_${Date.now()}`,
    },
  });

  const { data, error } = await tempClient.auth.signUp({
    email,
    password: password || Math.random().toString(36).slice(-12) + 'Aa1!',
    options: {
      data: {
        full_name: fullName,
        role,
        phone: phone || '',
        ...extra,
      },
    },
  });

  if (error) {
    if (error.message?.toLowerCase().includes('already registered')) {
      throw new Error('An account with this email address already exists.');
    }
    throw error;
  }

  if (!data.user) throw new Error('Failed to create user account.');

  // Clean up temp client session
  await tempClient.auth.signOut();

  // Give the DB trigger time to run, then read profile via MAIN admin client
  await new Promise((r) => setTimeout(r, 800));
  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  // If trigger didn't fire, manually insert the profile
  let newProfile = profileData;
  if (!newProfile) {
    const { data: inserted } = await supabase
      .from('profiles')
      .upsert({ id: data.user.id, email, role, full_name: fullName, phone: phone || '' })
      .select()
      .single();
    newProfile = inserted;
  }

  return { success: true, user: data.user, profile: newProfile };
}

/**
 * Delete a user by removing their profile row.
 * Cascade on profiles→auth.users means the auth user is also removed.
 * Note: In production you may want a Supabase Edge Function with service role
 * to call auth.admin.deleteUser(). For now, deleting the profile suffices.
 */
export async function deleteAccount(profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return { success: true };
  }
  const { error } = await supabase.from('profiles').delete().eq('id', profileId);
  if (error) throw error;
  return { success: true };
}

export async function listProfiles(role, { search = '', page = 1, perPage = 20 } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = Object.values(DEMO_PROFILES);
    if (role) items = items.filter((p) => p.role === role);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((p) => p.full_name?.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q));
    }
    return { items, total: items.length };
  }
  let query = supabase.from('profiles').select('*', { count: 'exact' });
  if (role) query = query.eq('role', role);
  if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;
  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0 };
}

export async function getProfile(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const p = Object.values(DEMO_PROFILES).find((item) => item.id === id);
    return p || DEMO_PROFILES.super_admin;
  }
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const p = Object.values(DEMO_PROFILES).find((item) => item.id === id) || DEMO_PROFILES.super_admin;
    return { ...p, ...updates };
  }
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getAdminStats() {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return {
      students: 124,
      teachers: 18,
      parents: 95,
      classes: 6,
      subjects: 12,
      homework: 8,
      submissions: 210,
      graded: 185,
      pending_grading: 25,
      timetable_slots: 48,
    };
  }
  const { data, error } = await supabase.rpc('admin_dashboard_stats');
  if (error) throw error;
  return data;
}
