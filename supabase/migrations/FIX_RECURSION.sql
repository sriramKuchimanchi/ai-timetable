-- ================================================================
-- COMPLETE RLS FIX — Drop all policies and recreate from scratch
-- No circular references. Run this in Supabase SQL Editor.
-- ================================================================

-- STEP 1: Create SECURITY DEFINER helper functions
-- These bypass RLS, breaking all circular reference chains.
-- Drop first in case they exist with different parameter names.

DROP FUNCTION IF EXISTS public.get_teacher_class_id(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_student_class_id(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_parent_id(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_child_class_id(uuid) CASCADE;

CREATE OR REPLACE FUNCTION public.get_teacher_class_id(p uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT class_id FROM public.teachers WHERE profile_id = p LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_student_class_id(p uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT class_id FROM public.students WHERE profile_id = p LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_parent_id(p uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.parents WHERE profile_id = p LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_child_class_id(p uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.class_id FROM public.students s
  JOIN public.parents par ON par.id = s.parent_id
  WHERE par.profile_id = p LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_teacher_class_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_class_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_parent_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_child_class_id(uuid) TO authenticated;


-- STEP 2: Drop ALL existing policies on every affected table
-- (regardless of their current names — catches everything)

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename IN (
      'students','teachers','parents','timetable',
      'homework','homework_hints','homework_submissions',
      'performance','notifications'
    )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END;
$$;


-- STEP 3: STUDENTS — no cross-table subqueries
CREATE POLICY "students_select" ON public.students FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND class_id = public.get_teacher_class_id(auth.uid()))
  OR profile_id = auth.uid()
  OR (public.is_role('parent') AND parent_id = public.get_parent_id(auth.uid()))
);
CREATE POLICY "students_insert" ON public.students FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "students_update" ON public.students FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'))
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "students_delete" ON public.students FOR DELETE TO authenticated
  USING (public.is_role('super_admin'));


-- STEP 4: TEACHERS — no cross-table subqueries
CREATE POLICY "teachers_select" ON public.teachers FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND profile_id = auth.uid())
  OR (public.is_role('student') AND class_id = public.get_student_class_id(auth.uid()))
  OR (public.is_role('parent') AND class_id = public.get_child_class_id(auth.uid()))
);
CREATE POLICY "teachers_insert" ON public.teachers FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin'));
CREATE POLICY "teachers_update" ON public.teachers FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR (public.is_role('teacher') AND profile_id = auth.uid()))
  WITH CHECK (public.is_role('super_admin') OR (public.is_role('teacher') AND profile_id = auth.uid()));
CREATE POLICY "teachers_delete" ON public.teachers FOR DELETE TO authenticated
  USING (public.is_role('super_admin'));


-- STEP 5: PARENTS — no cross-table subqueries
CREATE POLICY "parents_select" ON public.parents FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR profile_id = auth.uid()
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.parent_id = parents.id
      AND s.class_id = public.get_teacher_class_id(auth.uid())
  ))
);
CREATE POLICY "parents_insert" ON public.parents FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "parents_update" ON public.parents FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR profile_id = auth.uid())
  WITH CHECK (public.is_role('super_admin') OR profile_id = auth.uid());
CREATE POLICY "parents_delete" ON public.parents FOR DELETE TO authenticated
  USING (public.is_role('super_admin'));


-- STEP 6: TIMETABLE
CREATE POLICY "timetable_select" ON public.timetable FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR (public.is_role('student') AND class_id = public.get_student_class_id(auth.uid()))
  OR (public.is_role('parent') AND class_id = public.get_child_class_id(auth.uid()))
);
CREATE POLICY "timetable_insert" ON public.timetable FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "timetable_update" ON public.timetable FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'))
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "timetable_delete" ON public.timetable FOR DELETE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'));


-- STEP 7: HOMEWORK
CREATE POLICY "homework_select" ON public.homework FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR (public.is_role('student') AND class_id = public.get_student_class_id(auth.uid()))
  OR (public.is_role('parent') AND class_id = public.get_child_class_id(auth.uid()))
);
CREATE POLICY "homework_insert" ON public.homework FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "homework_update" ON public.homework FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR (public.is_role('teacher') AND teacher_id = auth.uid()))
  WITH CHECK (public.is_role('super_admin') OR (public.is_role('teacher') AND teacher_id = auth.uid()));
CREATE POLICY "homework_delete" ON public.homework FOR DELETE TO authenticated
  USING (public.is_role('super_admin') OR (public.is_role('teacher') AND teacher_id = auth.uid()));


-- STEP 8: HOMEWORK HINTS
CREATE POLICY "hints_select" ON public.homework_hints FOR SELECT TO authenticated USING (
  public.is_role('super_admin') OR public.is_role('teacher')
  OR (public.is_role('student') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id
      AND h.class_id = public.get_student_class_id(auth.uid())
  ))
  OR (public.is_role('parent') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id
      AND h.class_id = public.get_child_class_id(auth.uid())
  ))
);
CREATE POLICY "hints_insert" ON public.homework_hints FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "hints_update" ON public.homework_hints FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'))
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "hints_delete" ON public.homework_hints FOR DELETE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'));


-- STEP 9: HOMEWORK SUBMISSIONS
CREATE POLICY "submissions_select" ON public.homework_submissions FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()
  ))
  OR student_id = auth.uid()
  OR (public.is_role('parent') AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = homework_submissions.student_id
      AND s.parent_id = public.get_parent_id(auth.uid())
  ))
);
CREATE POLICY "submissions_insert" ON public.homework_submissions FOR INSERT TO authenticated
  WITH CHECK (public.is_role('student') AND student_id = auth.uid());
CREATE POLICY "submissions_update" ON public.homework_submissions FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher') OR student_id = auth.uid())
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher') OR student_id = auth.uid());


-- STEP 10: PERFORMANCE
CREATE POLICY "performance_select" ON public.performance FOR SELECT TO authenticated USING (
  public.is_role('super_admin')
  OR student_id = auth.uid()
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = performance.student_id
      AND s.class_id = public.get_teacher_class_id(auth.uid())
  ))
  OR (public.is_role('parent') AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = performance.student_id
      AND s.parent_id = public.get_parent_id(auth.uid())
  ))
);
CREATE POLICY "performance_insert" ON public.performance FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "performance_update" ON public.performance FOR UPDATE TO authenticated
  USING (public.is_role('super_admin') OR public.is_role('teacher'))
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));


-- STEP 11: NOTIFICATIONS
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_role('super_admin'));
CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_role('super_admin') OR public.is_role('teacher'));
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "notifications_delete" ON public.notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_role('super_admin'));

-- ================================================================
-- FINAL STEP: Force PostgREST to reload its schema cache
-- This fixes 400 errors after dropping/recreating functions & policies
-- ================================================================
NOTIFY pgrst, 'reload schema';
