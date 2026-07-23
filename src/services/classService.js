import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { getMockStore, setMockStore, INITIAL_CLASSES } from '@/lib/mockData';

export async function listClasses() {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return getMockStore('classes', INITIAL_CLASSES);
  }
  const { data, error } = await supabase.from('classes').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function createClass(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('classes', INITIAL_CLASSES);
    const newClass = { id: `class-${Date.now()}`, ...payload };
    setMockStore('classes', [newClass, ...list]);
    return newClass;
  }
  const { data, error } = await supabase.from('classes').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateClass(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('classes', INITIAL_CLASSES);
    const updated = list.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setMockStore('classes', updated);
    return updated.find((c) => c.id === id);
  }
  const { data, error } = await supabase.from('classes').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteClass(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('classes', INITIAL_CLASSES);
    setMockStore('classes', list.filter((c) => c.id !== id));
    return;
  }
  const { error } = await supabase.from('classes').delete().eq('id', id);
  if (error) throw error;
}

export async function getClass(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('classes', INITIAL_CLASSES);
    const item = list.find((c) => c.id === id);
    if (!item) return null;
    return { ...item, students: [{ count: 25 }], timetable: [{ count: 8 }] };
  }
  const { data, error } = await supabase
    .from('classes')
    .select('*, students(count), timetable(count)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
