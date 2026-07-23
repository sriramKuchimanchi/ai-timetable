import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { DEMO_PROFILES } from '@/lib/mockData';
import { getStudentsList, addStudentRecord, deleteStudentRecord } from '@/lib/accountStore';

export async function listStudents({ classId, parentId, search = '' } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = getStudentsList();
    if (classId) items = items.filter((s) => s.class_id === classId);
    if (parentId) items = items.filter((s) => s.parent_id === parentId);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (s) =>
          s.profile?.full_name?.toLowerCase().includes(q) ||
          s.profile?.email?.toLowerCase().includes(q) ||
          s.roll_number?.toLowerCase().includes(q)
      );
    }
    return items;
  }
  let query = supabase.from('students').select(`
      *,
      profile:profiles!profile_id(id, email, full_name, phone, avatar_url),
      class:classes!class_id(id, name, section),
      parent:parents!parent_id(id, profile:profiles!profile_id(full_name, email))
    `);
  if (classId) query = query.eq('class_id', classId);
  if (parentId) query = query.eq('parent_id', parentId);
  if (search) query = query.or(`roll_number.ilike.%${search}%`);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  let items = data ?? [];
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      (s) =>
        s.profile?.full_name?.toLowerCase().includes(q) ||
        s.profile?.email?.toLowerCase().includes(q) ||
        s.roll_number?.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function getStudent(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getStudentsList();
    return list.find((s) => s.id === id) || list[0];
  }
  const { data, error } = await supabase
    .from('students')
    .select(`
      *,
      profile:profiles!profile_id(*),
      class:classes!class_id(*),
      parent:parents!parent_id(*, profile:profiles!profile_id(full_name, email, phone))
    `)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getStudentByProfile(profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getStudentsList();
    return list.find((s) => s.profile_id === profileId) || list[0];
  }
  const { data, error } = await supabase
    .from('students')
    .select(`
      *,
      profile:profiles!profile_id(*),
      class:classes!class_id(*),
      parent:parents!parent_id(*, profile:profiles!profile_id(full_name, email, phone))
    `)
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createStudent(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return addStudentRecord(payload);
  }
  const { data, error } = await supabase.from('students').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateStudent(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return { id, ...updates };
  }
  const { data, error } = await supabase
    .from('students')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteStudent(id, profileId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return deleteStudentRecord(id, profileId);
  }
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) throw error;
}
