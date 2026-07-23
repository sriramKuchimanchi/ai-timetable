import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

const MOCK_PERFORMANCE = [
  { id: 'perf-1', student_id: 'demo-student-id', subject_id: 'sub-1', average_score: 95, homework_count: 5, hint_penalty_total: 5, subject: { id: 'sub-1', name: 'Advanced Data Structures', code: 'MCA-101' } },
  { id: 'perf-2', student_id: 'demo-student-id', subject_id: 'sub-2', average_score: 88, homework_count: 4, hint_penalty_total: 10, subject: { id: 'sub-2', name: 'Full Stack Web Development', code: 'MCA-102' } },
  { id: 'perf-3', student_id: 'demo-student-id', subject_id: 'sub-3', average_score: 92, homework_count: 3, hint_penalty_total: 0, subject: { id: 'sub-3', name: 'Database Management Systems', code: 'MCA-103' } },
];

const MOCK_HISTORY = [
  {
    id: 'subm-1',
    final_score: 95,
    graded: true,
    hints_used: 1,
    submitted_at: new Date().toISOString(),
    teacher_feedback: 'Excellent clean implementation!',
    homework: {
      id: 'hw-1',
      title: 'Implement Binary Search Tree operations',
      max_score: 100,
      due_date: '2026-07-30',
      subject: { id: 'sub-1', name: 'Advanced Data Structures', code: 'MCA-101' },
    },
  },
];

export async function listPerformance(studentId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return MOCK_PERFORMANCE;
  }
  const { data, error } = await supabase
    .from('performance')
    .select(`
      *,
      subject:subjects!subject_id(id, name, code)
    `)
    .eq('student_id', studentId)
    .order('average_score', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function recomputePerformance(studentId, term = 'Term 1') {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) return;
  const { error } = await supabase.rpc('recompute_performance', {
    p_student_id: studentId,
    p_term: term,
  });
  if (error) throw error;
}

export async function getStudentSubmissionHistory(studentId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return MOCK_HISTORY;
  }
  const { data, error } = await supabase
    .from('homework_submissions')
    .select(`
      id, final_score, graded, hints_used, submitted_at, graded_at, teacher_feedback,
      homework:homework!homework_id(id, title, max_score, due_date, subject:subjects!subject_id(id, name, code))
    `)
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
