import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { getMockStore, setMockStore, INITIAL_TIMETABLE } from '@/lib/mockData';

export async function listTimetable({ classId, teacherId } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = getMockStore('timetable', INITIAL_TIMETABLE);
    if (classId) items = items.filter((t) => t.class_id === classId);
    if (teacherId) items = items.filter((t) => t.teacher_id === teacherId);
    return items;
  }
  let query = supabase.from('timetable').select(`
      *,
      class:classes!class_id(id, name, section),
      subject:subjects!subject_id(id, name, code),
      teacher:profiles!teacher_id(id, full_name)
    `);
  if (classId) query = query.eq('class_id', classId);
  if (teacherId) query = query.eq('teacher_id', teacherId);
  const { data, error } = await query.order('day_of_week').order('start_time');
  if (error) throw error;
  return data ?? [];
}

export async function createSlot(payload) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('timetable', INITIAL_TIMETABLE);
    const newSlot = {
      id: `slot-${Date.now()}`,
      ...payload,
      class: { id: payload.class_id, name: 'MCA Semester' },
      subject: { id: payload.subject_id, name: 'Subject' },
      teacher: { id: payload.teacher_id, full_name: 'Prof. Ananya Roy' },
    };
    setMockStore('timetable', [...list, newSlot]);
    return newSlot;
  }
  const { data, error } = await supabase.from('timetable').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateSlot(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('timetable', INITIAL_TIMETABLE);
    const updated = list.map((s) => (s.id === id ? { ...s, ...updates } : s));
    setMockStore('timetable', updated);
    return updated.find((s) => s.id === id);
  }
  const { data, error } = await supabase.from('timetable').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteSlot(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('timetable', INITIAL_TIMETABLE);
    setMockStore('timetable', list.filter((s) => s.id !== id));
    return;
  }
  const { error } = await supabase.from('timetable').delete().eq('id', id);
  if (error) throw error;
}

export async function checkConflict({ classId, teacherId, dayOfWeek, startTime, excludeId }) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('timetable', INITIAL_TIMETABLE);
    const classConflicts = list.filter(
      (t) => t.class_id === classId && t.day_of_week === Number(dayOfWeek) && t.start_time === startTime && t.id !== excludeId
    );
    const teacherConflicts = list.filter(
      (t) => t.teacher_id === teacherId && t.day_of_week === Number(dayOfWeek) && t.start_time === startTime && t.id !== excludeId
    );
    return { classConflicts, teacherConflicts };
  }
  const { data: classClash, error: e1 } = await supabase
    .from('timetable')
    .select('id, class:classes!class_id(name), subject:subjects!subject_id(name)')
    .eq('class_id', classId)
    .eq('day_of_week', dayOfWeek)
    .eq('start_time', startTime)
    .neq('id', excludeId ?? '00000000-0000-0000-0000-000000000000');
  if (e1) throw e1;

  const { data: teacherClash, error: e2 } = await supabase
    .from('timetable')
    .select('id, teacher:profiles!teacher_id(full_name), subject:subjects!subject_id(name)')
    .eq('teacher_id', teacherId)
    .eq('day_of_week', dayOfWeek)
    .eq('start_time', startTime)
    .neq('id', excludeId ?? '00000000-0000-0000-0000-000000000000');
  if (e2) throw e2;

  return { classConflicts: classClash ?? [], teacherConflicts: teacherClash ?? [] };
}
