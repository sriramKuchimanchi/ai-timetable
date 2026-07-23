import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { getMockStore, setMockStore, INITIAL_SUBJECTS } from '@/lib/mockData';

export async function listSubjects() {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return getMockStore('subjects', INITIAL_SUBJECTS);
  }
  const { data, error } = await supabase
    .from('subjects')
    .select('*, teacher:profiles!teacher_id(full_name,email)')
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function createSubject(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('subjects', INITIAL_SUBJECTS);
    const newSubject = { id: `sub-${Date.now()}`, ...payload };
    setMockStore('subjects', [newSubject, ...list]);
    return newSubject;
  }
  const { data, error } = await supabase.from('subjects').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateSubject(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('subjects', INITIAL_SUBJECTS);
    const updated = list.map((s) => (s.id === id ? { ...s, ...updates } : s));
    setMockStore('subjects', updated);
    return updated.find((s) => s.id === id);
  }
  const { data, error } = await supabase.from('subjects').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSubject(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('subjects', INITIAL_SUBJECTS);
    setMockStore('subjects', list.filter((s) => s.id !== id));
    return;
  }
  const { error } = await supabase.from('subjects').delete().eq('id', id);
  if (error) throw error;
}
