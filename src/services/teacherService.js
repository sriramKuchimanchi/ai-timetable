import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { DEMO_PROFILES } from '@/lib/mockData';
import { getTeachersList, addTeacherRecord, deleteTeacherRecord } from '@/lib/accountStore';

export async function listTeachers({ classId, search = '' } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = getTeachersList();
    if (classId) items = items.filter((t) => t.class_id === classId);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (t) =>
          t.profile?.full_name?.toLowerCase().includes(q) ||
          t.profile?.email?.toLowerCase().includes(q) ||
          t.employee_code?.toLowerCase().includes(q)
      );
    }
    return items;
  }
  let query = supabase.from('teachers').select(`
      *,
      profile:profiles!profile_id(id, email, full_name, phone, avatar_url),
      class:classes!class_id(id, name, section)
    `);
  if (classId) query = query.eq('class_id', classId);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  let items = data ?? [];
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (t) =>
        t.profile?.full_name?.toLowerCase().includes(q) ||
        t.profile?.email?.toLowerCase().includes(q) ||
        t.employee_code?.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function getTeacher(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getTeachersList();
    return list.find((t) => t.id === id) || list[0];
  }
  const { data, error } = await supabase
    .from('teachers')
    .select(`
      *,
      profile:profiles!profile_id(*),
      class:classes!class_id(*)
    `)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getTeacherByProfile(profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getTeachersList();
    return list.find((t) => t.profile_id === profileId) || list[0];
  }
  const { data, error } = await supabase
    .from('teachers')
    .select(`
      *,
      profile:profiles!profile_id(*),
      class:classes!class_id(*)
    `)
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createTeacher(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return addTeacherRecord(payload);
  }
  const { data, error } = await supabase.from('teachers').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateTeacher(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return { id, ...updates };
  }
  const { data, error } = await supabase
    .from('teachers')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTeacher(id, profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return deleteTeacherRecord(id, profileId);
  }
  const { error } = await supabase.from('teachers').delete().eq('id', id);
  if (error) throw error;
}
