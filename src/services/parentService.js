import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { DEMO_PROFILES } from '@/lib/mockData';
import { getParentsList, addParentRecord, deleteParentRecord } from '@/lib/accountStore';

export async function listParents({ search = '' } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = getParentsList();
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (p) => p.profile?.full_name?.toLowerCase().includes(q) || p.profile?.email?.toLowerCase().includes(q)
      );
    }
    return items;
  }

  // Step 1: load parents
  const { data: parentsData, error: parentsError } = await supabase
    .from('parents')
    .select('*')
    .order('created_at', { ascending: false });
  if (parentsError) throw parentsError;

  // Step 2: load matching profiles (avoids FK join 400 errors)
  const profileIds = (parentsData ?? []).map((p) => p.profile_id).filter(Boolean);
  let profileMap = {};
  if (profileIds.length) {
    const { data: profilesData } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, avatar_url')
      .in('id', profileIds);
    profileMap = Object.fromEntries((profilesData ?? []).map((p) => [p.id, p]));
  }

  let items = (parentsData ?? []).map((p) => ({
    ...p,
    profile: profileMap[p.profile_id] ?? null,
    students: [],
  }));

  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (p) => p.profile?.full_name?.toLowerCase().includes(q) || p.profile?.email?.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function getParent(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getParentsList();
    return list.find((p) => p.id === id) || list[0];
  }
  const { data, error } = await supabase
    .from('parents')
    .select(`
      *,
      profile:profiles!profile_id(*),
      students:students!parent_id(
        id, roll_number, class_id,
        profile:profiles!profile_id(full_name, email),
        class:classes!class_id(name, section)
      )
    `)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getParentByProfile(profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getParentsList();
    return list.find((p) => p.profile_id === profileId) || list[0];
  }
  const { data, error } = await supabase
    .from('parents')
    .select(`
      *,
      profile:profiles!profile_id(*),
      students:students!parent_id(
        id, roll_number, class_id,
        profile:profiles!profile_id(full_name, email),
        class:classes!class_id(name, section)
      )
    `)
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createParent(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return addParentRecord(payload);
  }
  const { data, error } = await supabase.from('parents').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateParent(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return { id, ...updates };
  }
  const { data, error } = await supabase.from('parents').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteParent(id, profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return deleteParentRecord(id, profileId);
  }
  const { error } = await supabase.from('parents').delete().eq('id', id);
  if (error) throw error;
}
