-- ================================================================
-- FULL DATABASE SETUP — Run this entire script in Supabase SQL Editor
-- Paste everything below and click "Run"
-- ================================================================

-- ================================================================
-- STEP 1: CORE TABLES
-- ================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin','teacher','student','parent')),
  full_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  avatar_url text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  section text DEFAULT '',
  academic_year text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text DEFAULT '',
  teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_code text DEFAULT '',
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  qualification text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.parents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  occupation text DEFAULT '',
  address text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  roll_number text DEFAULT '',
  class_id uuid REFERENCES public.classes(id) ON DELETE SET NULL,
  parent_id uuid REFERENCES public.parents(id) ON DELETE SET NULL,
  admission_date date DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.timetable (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  room text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT timetable_time_order CHECK (end_time > start_time)
);
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS timetable_class_slot_uidx
  ON public.timetable (class_id, day_of_week, start_time, end_time);
CREATE UNIQUE INDEX IF NOT EXISTS timetable_teacher_slot_uidx
  ON public.timetable (teacher_id, day_of_week, start_time, end_time);

CREATE TABLE IF NOT EXISTS public.homework (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date NOT NULL,
  max_score integer NOT NULL DEFAULT 100 CHECK (max_score > 0),
  penalty_per_hint numeric(3,2) NOT NULL DEFAULT 0.10 CHECK (penalty_per_hint >= 0 AND penalty_per_hint <= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.homework_hints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id uuid NOT NULL REFERENCES public.homework(id) ON DELETE CASCADE,
  order_index integer NOT NULL CHECK (order_index >= 1),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT homework_hints_unique UNIQUE (homework_id, order_index)
);
ALTER TABLE public.homework_hints ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.homework_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id uuid NOT NULL REFERENCES public.homework(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submission_text text DEFAULT '',
  file_url text DEFAULT '',
  hints_used integer NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  final_score numeric(6,2) DEFAULT NULL,
  graded boolean NOT NULL DEFAULT false,
  teacher_feedback text DEFAULT '',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  graded_at timestamptz DEFAULT NULL,
  CONSTRAINT one_submission_per_student UNIQUE (homework_id, student_id)
);
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  term text DEFAULT 'Term 1',
  average_score numeric(6,2) DEFAULT 0,
  submission_count integer DEFAULT 0,
  graded_count integer DEFAULT 0,
  hints_used_total integer DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT performance_student_subject_term UNIQUE (student_id, subject_id, term)
);
ALTER TABLE public.performance ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_students_class ON public.students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_parent ON public.students(parent_id);
CREATE INDEX IF NOT EXISTS idx_teachers_class ON public.teachers(class_id);
CREATE INDEX IF NOT EXISTS idx_homework_class ON public.homework(class_id);
CREATE INDEX IF NOT EXISTS idx_homework_subject ON public.homework(subject_id);
CREATE INDEX IF NOT EXISTS idx_homework_teacher ON public.homework(teacher_id);
CREATE INDEX IF NOT EXISTS idx_homework_due ON public.homework(due_date);
CREATE INDEX IF NOT EXISTS idx_submissions_homework ON public.homework_submissions(homework_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON public.homework_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_timetable_class_day ON public.timetable(class_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_performance_student ON public.performance(student_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, read);


-- ================================================================
-- STEP 2: AUTO-CREATE PROFILE ON SIGNUP (trigger on auth.users)
-- This fixes the "Cannot insert into profiles" error after signup.
-- The trigger fires server-side with service role so it bypasses RLS.
-- ================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, full_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ================================================================
-- STEP 3: HELPER FUNCTIONS
-- ================================================================

CREATE OR REPLACE FUNCTION public.is_role(p_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_touch_updated_at ON public.profiles;
CREATE TRIGGER profiles_touch_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.touch_updated_at();


-- ================================================================
-- STEP 4: ROW LEVEL SECURITY POLICIES
-- ================================================================

-- profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id OR public.is_role('super_admin'))
WITH CHECK (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles FOR DELETE TO authenticated
USING (public.is_role('super_admin'));

-- classes
DROP POLICY IF EXISTS "classes_read" ON public.classes;
CREATE POLICY "classes_read" ON public.classes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "classes_admin_write" ON public.classes;
CREATE POLICY "classes_admin_write" ON public.classes FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "classes_admin_update" ON public.classes;
CREATE POLICY "classes_admin_update" ON public.classes FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "classes_admin_delete" ON public.classes;
CREATE POLICY "classes_admin_delete" ON public.classes FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- subjects
DROP POLICY IF EXISTS "subjects_read" ON public.subjects;
CREATE POLICY "subjects_read" ON public.subjects FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "subjects_admin_write" ON public.subjects;
CREATE POLICY "subjects_admin_write" ON public.subjects FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "subjects_admin_update" ON public.subjects;
CREATE POLICY "subjects_admin_update" ON public.subjects FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "subjects_admin_delete" ON public.subjects;
CREATE POLICY "subjects_admin_delete" ON public.subjects FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- teachers
DROP POLICY IF EXISTS "teachers_read" ON public.teachers;
CREATE POLICY "teachers_read" ON public.teachers FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND profile_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = auth.uid() AND s.class_id = teachers.class_id)
  OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.class_id = teachers.class_id)
);
DROP POLICY IF EXISTS "teachers_admin_write" ON public.teachers;
CREATE POLICY "teachers_admin_write" ON public.teachers FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "teachers_admin_update" ON public.teachers;
CREATE POLICY "teachers_admin_update" ON public.teachers FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "teachers_admin_delete" ON public.teachers;
CREATE POLICY "teachers_admin_delete" ON public.teachers FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- parents
DROP POLICY IF EXISTS "parents_read" ON public.parents;
CREATE POLICY "parents_read" ON public.parents FOR SELECT TO authenticated
USING (public.is_role('super_admin') OR profile_id = auth.uid() OR EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = auth.uid() AND s.parent_id = parents.id));
DROP POLICY IF EXISTS "parents_admin_write" ON public.parents;
CREATE POLICY "parents_admin_write" ON public.parents FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "parents_admin_update" ON public.parents;
CREATE POLICY "parents_admin_update" ON public.parents FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "parents_admin_delete" ON public.parents;
CREATE POLICY "parents_admin_delete" ON public.parents FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- students
DROP POLICY IF EXISTS "students_read" ON public.students;
CREATE POLICY "students_read" ON public.students FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.teachers t WHERE t.profile_id = auth.uid() AND t.class_id = students.class_id))
  OR profile_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.parents p WHERE p.profile_id = auth.uid() AND p.id = students.parent_id)
);
DROP POLICY IF EXISTS "students_admin_write" ON public.students;
CREATE POLICY "students_admin_write" ON public.students FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "students_admin_update" ON public.students;
CREATE POLICY "students_admin_update" ON public.students FOR UPDATE TO authenticated USING (public.is_role('super_admin') OR profile_id = auth.uid()) WITH CHECK (public.is_role('super_admin') OR profile_id = auth.uid());
DROP POLICY IF EXISTS "students_admin_delete" ON public.students;
CREATE POLICY "students_admin_delete" ON public.students FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- timetable
DROP POLICY IF EXISTS "timetable_read" ON public.timetable;
CREATE POLICY "timetable_read" ON public.timetable FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = auth.uid() AND s.class_id = timetable.class_id)
  OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.class_id = timetable.class_id)
);
DROP POLICY IF EXISTS "timetable_admin_write" ON public.timetable;
CREATE POLICY "timetable_admin_write" ON public.timetable FOR INSERT TO authenticated WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "timetable_admin_update" ON public.timetable;
CREATE POLICY "timetable_admin_update" ON public.timetable FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));
DROP POLICY IF EXISTS "timetable_admin_delete" ON public.timetable;
CREATE POLICY "timetable_admin_delete" ON public.timetable FOR DELETE TO authenticated USING (public.is_role('super_admin'));

-- homework
DROP POLICY IF EXISTS "homework_read" ON public.homework;
CREATE POLICY "homework_read" ON public.homework FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = auth.uid() AND s.class_id = homework.class_id)
  OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.class_id = homework.class_id)
);
DROP POLICY IF EXISTS "homework_teacher_write" ON public.homework;
CREATE POLICY "homework_teacher_write" ON public.homework FOR INSERT TO authenticated WITH CHECK (public.is_role('teacher') AND teacher_id = auth.uid());
DROP POLICY IF EXISTS "homework_teacher_update" ON public.homework;
CREATE POLICY "homework_teacher_update" ON public.homework FOR UPDATE TO authenticated USING (public.is_role('teacher') AND teacher_id = auth.uid()) WITH CHECK (public.is_role('teacher') AND teacher_id = auth.uid());
DROP POLICY IF EXISTS "homework_teacher_delete" ON public.homework;
CREATE POLICY "homework_teacher_delete" ON public.homework FOR DELETE TO authenticated USING (public.is_role('teacher') AND teacher_id = auth.uid());

-- homework_hints
DROP POLICY IF EXISTS "hints_read" ON public.homework_hints;
CREATE POLICY "hints_read" ON public.homework_hints FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_hints.homework_id AND (
    (public.is_role('teacher') AND h.teacher_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = auth.uid() AND s.class_id = h.class_id)
    OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.class_id = h.class_id)
  ))
);
DROP POLICY IF EXISTS "hints_teacher_write" ON public.homework_hints;
CREATE POLICY "hints_teacher_write" ON public.homework_hints FOR INSERT TO authenticated WITH CHECK (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()));
DROP POLICY IF EXISTS "hints_teacher_update" ON public.homework_hints;
CREATE POLICY "hints_teacher_update" ON public.homework_hints FOR UPDATE TO authenticated USING (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid())) WITH CHECK (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()));
DROP POLICY IF EXISTS "hints_teacher_delete" ON public.homework_hints;
CREATE POLICY "hints_teacher_delete" ON public.homework_hints FOR DELETE TO authenticated USING (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()));

-- homework_submissions
DROP POLICY IF EXISTS "submissions_read" ON public.homework_submissions;
CREATE POLICY "submissions_read" ON public.homework_submissions FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()))
  OR student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.profile_id = homework_submissions.student_id)
);
DROP POLICY IF EXISTS "submissions_student_write" ON public.homework_submissions;
CREATE POLICY "submissions_student_write" ON public.homework_submissions FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid());
DROP POLICY IF EXISTS "submissions_student_update" ON public.homework_submissions;
CREATE POLICY "submissions_student_update" ON public.homework_submissions FOR UPDATE TO authenticated USING (student_id = auth.uid() AND graded = false) WITH CHECK (student_id = auth.uid());
DROP POLICY IF EXISTS "submissions_teacher_grade" ON public.homework_submissions;
CREATE POLICY "submissions_teacher_grade" ON public.homework_submissions FOR UPDATE TO authenticated
USING (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()))
WITH CHECK (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.homework h WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()));
DROP POLICY IF EXISTS "submissions_student_delete" ON public.homework_submissions;
CREATE POLICY "submissions_student_delete" ON public.homework_submissions FOR DELETE TO authenticated USING (student_id = auth.uid() AND graded = false);

-- performance
DROP POLICY IF EXISTS "performance_read" ON public.performance;
CREATE POLICY "performance_read" ON public.performance FOR SELECT TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (SELECT 1 FROM public.students s WHERE s.profile_id = performance.student_id AND EXISTS (SELECT 1 FROM public.teachers t WHERE t.profile_id = auth.uid() AND t.class_id = s.class_id)))
  OR student_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.parents p JOIN public.students s ON s.parent_id = p.id WHERE p.profile_id = auth.uid() AND s.profile_id = performance.student_id)
);
DROP POLICY IF EXISTS "performance_admin_update" ON public.performance;
CREATE POLICY "performance_admin_update" ON public.performance FOR UPDATE TO authenticated USING (public.is_role('super_admin')) WITH CHECK (public.is_role('super_admin'));

-- notifications
DROP POLICY IF EXISTS "notifications_read" ON public.notifications;
CREATE POLICY "notifications_read" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_insert_own" ON public.notifications;
CREATE POLICY "notifications_insert_own" ON public.notifications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());


-- ================================================================
-- STEP 5: BUSINESS LOGIC RPCs
-- ================================================================

CREATE OR REPLACE FUNCTION public.submit_homework(
  p_homework_id uuid,
  p_submission_text text DEFAULT '',
  p_file_url text DEFAULT '',
  p_hints_used integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hw public.homework%ROWTYPE;
  v_student public.students%ROWTYPE;
  v_existing public.homework_submissions%ROWTYPE;
  v_score numeric(6,2);
  v_existing_id uuid;
BEGIN
  SELECT * INTO v_hw FROM public.homework WHERE id = p_homework_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('error', 'Homework not found'); END IF;
  SELECT * INTO v_student FROM public.students WHERE profile_id = auth.uid();
  IF NOT FOUND THEN RETURN jsonb_build_object('error', 'Only students can submit homework'); END IF;
  IF v_student.class_id IS NULL OR v_student.class_id <> v_hw.class_id THEN
    RETURN jsonb_build_object('error', 'This homework is not assigned to your class');
  END IF;
  IF p_hints_used < 0 THEN RETURN jsonb_build_object('error', 'Hints used cannot be negative'); END IF;
  v_score := GREATEST(0, ROUND(v_hw.max_score * (1 - v_hw.penalty_per_hint * p_hints_used), 2));
  SELECT * INTO v_existing FROM public.homework_submissions WHERE homework_id = p_homework_id AND student_id = auth.uid();
  IF FOUND THEN
    IF v_existing.graded THEN
      RETURN jsonb_build_object('error', 'This submission has already been graded');
    END IF;
    UPDATE public.homework_submissions SET submission_text = p_submission_text, file_url = p_file_url, hints_used = p_hints_used, final_score = v_score, submitted_at = now()
    WHERE id = v_existing.id RETURNING id INTO v_existing_id;
  ELSE
    INSERT INTO public.homework_submissions (homework_id, student_id, submission_text, file_url, hints_used, final_score, graded, submitted_at)
    VALUES (p_homework_id, auth.uid(), p_submission_text, p_file_url, p_hints_used, v_score, false, now())
    RETURNING id INTO v_existing_id;
  END IF;
  RETURN jsonb_build_object('id', v_existing_id, 'final_score', v_score, 'graded', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.recompute_performance(p_student_id uuid, p_term text DEFAULT 'Term 1')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row record;
BEGIN
  IF NOT (public.is_role('teacher') OR public.is_role('super_admin') OR auth.uid() = p_student_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  FOR v_row IN
    SELECT hw.subject_id, COUNT(*) AS submission_count, COUNT(*) FILTER (WHERE sub.graded) AS graded_count,
      COALESCE(AVG(sub.final_score) FILTER (WHERE sub.graded), 0) AS avg_score, COALESCE(SUM(sub.hints_used), 0) AS hints_total
    FROM public.homework_submissions sub JOIN public.homework hw ON hw.id = sub.homework_id
    WHERE sub.student_id = p_student_id GROUP BY hw.subject_id
  LOOP
    INSERT INTO public.performance (student_id, subject_id, term, average_score, submission_count, graded_count, hints_used_total, updated_at)
    VALUES (p_student_id, v_row.subject_id, p_term, v_row.avg_score, v_row.submission_count, v_row.graded_count, v_row.hints_total, now())
    ON CONFLICT (student_id, subject_id, term) DO UPDATE SET
      average_score = EXCLUDED.average_score, submission_count = EXCLUDED.submission_count,
      graded_count = EXCLUDED.graded_count, hints_used_total = EXCLUDED.hints_used_total, updated_at = now();
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_role('super_admin') THEN RAISE EXCEPTION 'Only super admin can view stats'; END IF;
  RETURN jsonb_build_object(
    'students', (SELECT COUNT(*) FROM public.students),
    'teachers', (SELECT COUNT(*) FROM public.teachers),
    'parents', (SELECT COUNT(*) FROM public.parents),
    'classes', (SELECT COUNT(*) FROM public.classes),
    'subjects', (SELECT COUNT(*) FROM public.subjects),
    'homework', (SELECT COUNT(*) FROM public.homework),
    'submissions', (SELECT COUNT(*) FROM public.homework_submissions),
    'graded', (SELECT COUNT(*) FROM public.homework_submissions WHERE graded),
    'pending_grading', (SELECT COUNT(*) FROM public.homework_submissions WHERE NOT graded),
    'timetable_slots', (SELECT COUNT(*) FROM public.timetable)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_homework(uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_performance(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_role(text) TO authenticated;
