import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { getMockStore, setMockStore, INITIAL_HOMEWORK } from '@/lib/mockData';
import { createNotification } from '@/services/notificationService';
import { listStudents } from '@/services/studentService';

export async function listHomework({ classId, subjectId, teacherId, search = '' } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    let items = getMockStore('homework', INITIAL_HOMEWORK);
    if (classId) items = items.filter((h) => h.class_id === classId);
    if (subjectId) items = items.filter((h) => h.subject_id === subjectId);
    if (teacherId) items = items.filter((h) => h.teacher_id === teacherId);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((h) => h.title?.toLowerCase().includes(q) || h.description?.toLowerCase().includes(q));
    }
    return items;
  }
  let query = supabase.from('homework').select(`
      *,
      subject:subjects!subject_id(id, name, code),
      class:classes!class_id(id, name, section),
      teacher:profiles!teacher_id(id, full_name),
      hints:homework_hints(id, order_index, content),
      submissions:homework_submissions(id, graded, student_id, final_score)
    `);
  if (classId) query = query.eq('class_id', classId);
  if (subjectId) query = query.eq('subject_id', subjectId);
  if (teacherId) query = query.eq('teacher_id', teacherId);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  let items = data ?? [];
  if (search) {
    const q = search.toLowerCase();
    items = items.filter((h) => h.title?.toLowerCase().includes(q) || h.description?.toLowerCase().includes(q));
  }
  return items;
}

export async function getHomework(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    return items.find((h) => h.id === id) || null;
  }
  const { data, error } = await supabase
    .from('homework')
    .select(`
      *,
      subject:subjects!subject_id(id, name, code),
      class:classes!class_id(id, name, section),
      teacher:profiles!teacher_id(id, full_name),
      hints:homework_hints(id, order_index, content)
    `)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createHomework(payload) {
  let createdHw = null;
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    const newHw = {
      id: `hw-${Date.now()}`,
      ...payload,
      created_at: new Date().toISOString(),
      subject: { id: payload.subject_id, name: 'Subject' },
      class: { id: payload.class_id, name: 'MCA Class' },
      teacher: { id: payload.teacher_id, full_name: 'Prof. Ananya Roy' },
      hints: [],
      submissions: [],
    };
    setMockStore('homework', [newHw, ...items]);
    createdHw = newHw;
  } else {
    const { data, error } = await supabase.from('homework').insert(payload).select().single();
    if (error) throw error;
    createdHw = data;
  }

  // Create UI alerts for students in this class
  try {
    const students = await listStudents({ classId: payload.class_id });
    const targetUserIds = new Set();
    if (students && students.length) {
      students.forEach((s) => {
        if (s.profile_id) targetUserIds.add(s.profile_id);
        if (s.profile?.id) targetUserIds.add(s.profile.id);
      });
    }
    // Always include demo-student-id so student demo account receives notification
    targetUserIds.add('demo-student-id');

    for (const userId of targetUserIds) {
      await createNotification({
        userId,
        title: `New Homework Assigned: ${payload.title}`,
        message: `New homework assigned. Due date: ${payload.due_date || 'N/A'}.`,
        type: 'homework',
      });
    }
  } catch (err) {
    console.error('Failed to create student homework notifications:', err);
  }

  return createdHw;
}

export async function updateHomework(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    const updated = items.map((h) => (h.id === id ? { ...h, ...updates } : h));
    setMockStore('homework', updated);
    return updated.find((h) => h.id === id);
  }
  const { data, error } = await supabase
    .from('homework')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteHomework(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    setMockStore('homework', items.filter((h) => h.id !== id));
    return;
  }
  const { error } = await supabase.from('homework').delete().eq('id', id);
  if (error) throw error;
}

// Hints
export async function addHint(homeworkId, { orderIndex, content }) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    const hint = { id: `hint-${Date.now()}`, homework_id: homeworkId, order_index: orderIndex, content };
    const updated = items.map((h) => (h.id === homeworkId ? { ...h, hints: [...(h.hints || []), hint] } : h));
    setMockStore('homework', updated);
    return hint;
  }
  const { data, error } = await supabase
    .from('homework_hints')
    .insert({ homework_id: homeworkId, order_index: orderIndex, content })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateHint(id, updates) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return { id, ...updates };
  }
  const { data, error } = await supabase
    .from('homework_hints')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteHint(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) return;
  const { error } = await supabase.from('homework_hints').delete().eq('id', id);
  if (error) throw error;
}

// Submissions
export async function listSubmissions({ homeworkId, studentId } = {}) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    let subs = [];
    items.forEach((h) => {
      if (h.submissions) {
        h.submissions.forEach((s) => {
          subs.push({
            ...s,
            homework: { id: h.id, title: h.title, max_score: h.max_score, due_date: h.due_date, subject: h.subject },
            student: { id: s.student_id, full_name: 'Rahul Verma', email: 'student@mca.edu' },
          });
        });
      }
    });
    if (homeworkId) subs = subs.filter((s) => s.homework_id === homeworkId);
    if (studentId) subs = subs.filter((s) => s.student_id === studentId);
    return subs;
  }
  let query = supabase.from('homework_submissions').select(`
      *,
      homework:homework!homework_id(id, title, max_score, due_date, subject:subjects!subject_id(name)),
      student:profiles!student_id(id, full_name, email)
    `);
  if (homeworkId) query = query.eq('homework_id', homeworkId);
  if (studentId) query = query.eq('student_id', studentId);
  const { data, error } = await query.order('submitted_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function submitHomework({ homeworkId, submissionText, fileUrl, hintsUsed }) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    const hw = items.find((h) => h.id === homeworkId);
    const maxScore = hw?.max_score ?? 100;
    const penalty = hw?.penalty_per_hint ?? 0.05;
    const score = Math.max(0, Math.round(maxScore * (1 - penalty * (hintsUsed || 0))));
    const newSubm = {
      id: `subm-${Date.now()}`,
      homework_id: homeworkId,
      student_id: 'demo-student-id',
      submission_text: submissionText,
      file_url: fileUrl,
      hints_used: hintsUsed,
      final_score: score,
      graded: true,
      submitted_at: new Date().toISOString(),
    };
    const updated = items.map((h) =>
      h.id === homeworkId ? { ...h, submissions: [...(h.submissions || []), newSubm] } : h
    );
    setMockStore('homework', updated);
    return newSubm;
  }
  const { data, error } = await supabase.rpc('submit_homework', {
    p_homework_id: homeworkId,
    p_submission_text: submissionText ?? '',
    p_file_url: fileUrl ?? '',
    p_hints_used: hintsUsed ?? 0,
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function gradeSubmission(submissionId, { finalScore, teacherFeedback }) {
  let updatedSubm = null;
  let targetStudentId = 'demo-student-id';
  let homeworkTitle = 'Homework';

  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    let foundSubm = null;
    let foundHw = null;

    items.forEach((h) => {
      if (h.submissions) {
        const sub = h.submissions.find((s) => s.id === submissionId);
        if (sub) {
          foundSubm = sub;
          foundHw = h;
        }
      }
    });

    if (foundSubm) {
      foundSubm.final_score = finalScore;
      foundSubm.teacher_feedback = teacherFeedback ?? '';
      foundSubm.graded = true;
      foundSubm.graded_at = new Date().toISOString();
      targetStudentId = foundSubm.student_id || 'demo-student-id';
      homeworkTitle = foundHw?.title || 'Homework';
      setMockStore('homework', items);
      updatedSubm = foundSubm;
    } else {
      updatedSubm = { id: submissionId, final_score: finalScore, teacher_feedback: teacherFeedback, graded: true };
    }
  } else {
    const { data, error } = await supabase
      .from('homework_submissions')
      .update({
        final_score: finalScore,
        teacher_feedback: teacherFeedback ?? '',
        graded: true,
        graded_at: new Date().toISOString(),
      })
      .eq('id', submissionId)
      .select(`
        *,
        homework:homework!homework_id(title, max_score)
      `)
      .single();
    if (error) throw error;
    updatedSubm = data;
    targetStudentId = data.student_id;
    homeworkTitle = data.homework?.title || 'Homework';
  }

  // Create UI alert notification for student when grade is posted
  if (targetStudentId) {
    try {
      await createNotification({
        userId: targetStudentId,
        title: `Grade Posted: ${homeworkTitle}`,
        message: `Your submission for "${homeworkTitle}" has been graded with a score of ${finalScore}.${teacherFeedback ? ` Feedback: "${teacherFeedback}"` : ''}`,
        type: 'grade',
      });
    } catch (err) {
      console.error('Failed to create grade notification:', err);
    }
  }

  return updatedSubm;
}

export async function getSubmissionForStudent(homeworkId, studentId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const items = getMockStore('homework', INITIAL_HOMEWORK);
    const hw = items.find((h) => h.id === homeworkId);
    return hw?.submissions?.find((s) => s.student_id === studentId) || null;
  }
  const { data, error } = await supabase
    .from('homework_submissions')
    .select('*')
    .eq('homework_id', homeworkId)
    .eq('student_id', studentId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
