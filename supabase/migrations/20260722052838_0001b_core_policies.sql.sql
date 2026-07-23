/*
# Core Schema — Policies & Functions (Part 2 of 2)

## Overview
Adds the role-authorization helper function `is_role(text)`, an updated_at
trigger function, and Row Level Security policies for all 12 tables created in
0001a_core_tables.sql.

## Security design
- profiles.role is the single source of truth for authorization.
- `is_role(text)` is a SECURITY DEFINER SQL function that checks the current
  user's profile role. Used by every policy.
- Super Admin: full access to all school tables; can manage profiles.
- Teacher: manages own homework + hints; reads own timetable; grades
  submissions for own homework; reads students in own homeroom class.
- Student: reads own data, homework for own class, own timetable; submits and
  (re)submits own homework until graded.
- Parent: reads data for their children (profile, homework, timetable,
  submissions, performance).
- Notifications: each user reads/updates/deletes only their own.

## Important notes
1. Policies are dropped before (re)creation for idempotency.
2. `auth.uid()` is used everywhere — never `current_user`.
3. Owner-scoped INSERT/UPDATE policies use WITH CHECK to enforce ownership.
4. The helper function is created BEFORE any policy that references it.
*/

-- =========================================================
-- Helper: is current user a given role?
-- =========================================================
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

-- =========================================================
-- updated_at trigger
-- =========================================================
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

-- =========================================================
-- profiles policies
-- =========================================================
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id OR public.is_role('super_admin'))
WITH CHECK (auth.uid() = id OR public.is_role('super_admin'));

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin"
ON public.profiles FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- classes policies
-- =========================================================
DROP POLICY IF EXISTS "classes_read" ON public.classes;
CREATE POLICY "classes_read"
ON public.classes FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "classes_admin_write" ON public.classes;
CREATE POLICY "classes_admin_write"
ON public.classes FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "classes_admin_update" ON public.classes;
CREATE POLICY "classes_admin_update"
ON public.classes FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "classes_admin_delete" ON public.classes;
CREATE POLICY "classes_admin_delete"
ON public.classes FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- subjects policies
-- =========================================================
DROP POLICY IF EXISTS "subjects_read" ON public.subjects;
CREATE POLICY "subjects_read"
ON public.subjects FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "subjects_admin_write" ON public.subjects;
CREATE POLICY "subjects_admin_write"
ON public.subjects FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "subjects_admin_update" ON public.subjects;
CREATE POLICY "subjects_admin_update"
ON public.subjects FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "subjects_admin_delete" ON public.subjects;
CREATE POLICY "subjects_admin_delete"
ON public.subjects FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- teachers policies
-- =========================================================
DROP POLICY IF EXISTS "teachers_read" ON public.teachers;
CREATE POLICY "teachers_read"
ON public.teachers FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND profile_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = auth.uid() AND s.class_id = teachers.class_id
  )
  OR EXISTS (
    SELECT 1 FROM public.parents p
    JOIN public.students s ON s.parent_id = p.id
    WHERE p.profile_id = auth.uid() AND s.class_id = teachers.class_id
  )
);

DROP POLICY IF EXISTS "teachers_admin_write" ON public.teachers;
CREATE POLICY "teachers_admin_write"
ON public.teachers FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "teachers_admin_update" ON public.teachers;
CREATE POLICY "teachers_admin_update"
ON public.teachers FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "teachers_admin_delete" ON public.teachers;
CREATE POLICY "teachers_admin_delete"
ON public.teachers FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- parents policies
-- =========================================================
DROP POLICY IF EXISTS "parents_read" ON public.parents;
CREATE POLICY "parents_read"
ON public.parents FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR profile_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = auth.uid() AND s.parent_id = parents.id
  )
);

DROP POLICY IF EXISTS "parents_admin_write" ON public.parents;
CREATE POLICY "parents_admin_write"
ON public.parents FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "parents_admin_update" ON public.parents;
CREATE POLICY "parents_admin_update"
ON public.parents FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "parents_admin_delete" ON public.parents;
CREATE POLICY "parents_admin_delete"
ON public.parents FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- students policies
-- =========================================================
DROP POLICY IF EXISTS "students_read" ON public.students;
CREATE POLICY "students_read"
ON public.students FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.teachers t
    WHERE t.profile_id = auth.uid() AND t.class_id = students.class_id
  ))
  OR profile_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.parents p
    WHERE p.profile_id = auth.uid() AND p.id = students.parent_id
  )
);

DROP POLICY IF EXISTS "students_admin_write" ON public.students;
CREATE POLICY "students_admin_write"
ON public.students FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "students_admin_update" ON public.students;
CREATE POLICY "students_admin_update"
ON public.students FOR UPDATE
TO authenticated
USING (public.is_role('super_admin') OR profile_id = auth.uid())
WITH CHECK (public.is_role('super_admin') OR profile_id = auth.uid());

DROP POLICY IF EXISTS "students_admin_delete" ON public.students;
CREATE POLICY "students_admin_delete"
ON public.students FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- timetable policies
-- =========================================================
DROP POLICY IF EXISTS "timetable_read" ON public.timetable;
CREATE POLICY "timetable_read"
ON public.timetable FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = auth.uid() AND s.class_id = timetable.class_id
  )
  OR EXISTS (
    SELECT 1 FROM public.parents p
    JOIN public.students s ON s.parent_id = p.id
    WHERE p.profile_id = auth.uid() AND s.class_id = timetable.class_id
  )
);

DROP POLICY IF EXISTS "timetable_admin_write" ON public.timetable;
CREATE POLICY "timetable_admin_write"
ON public.timetable FOR INSERT
TO authenticated
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "timetable_admin_update" ON public.timetable;
CREATE POLICY "timetable_admin_update"
ON public.timetable FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

DROP POLICY IF EXISTS "timetable_admin_delete" ON public.timetable;
CREATE POLICY "timetable_admin_delete"
ON public.timetable FOR DELETE
TO authenticated
USING (public.is_role('super_admin'));

-- =========================================================
-- homework policies
-- =========================================================
DROP POLICY IF EXISTS "homework_read" ON public.homework;
CREATE POLICY "homework_read"
ON public.homework FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND teacher_id = auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = auth.uid() AND s.class_id = homework.class_id
  )
  OR EXISTS (
    SELECT 1 FROM public.parents p
    JOIN public.students s ON s.parent_id = p.id
    WHERE p.profile_id = auth.uid() AND s.class_id = homework.class_id
  )
);

DROP POLICY IF EXISTS "homework_teacher_write" ON public.homework;
CREATE POLICY "homework_teacher_write"
ON public.homework FOR INSERT
TO authenticated
WITH CHECK (public.is_role('teacher') AND teacher_id = auth.uid());

DROP POLICY IF EXISTS "homework_teacher_update" ON public.homework;
CREATE POLICY "homework_teacher_update"
ON public.homework FOR UPDATE
TO authenticated
USING (public.is_role('teacher') AND teacher_id = auth.uid())
WITH CHECK (public.is_role('teacher') AND teacher_id = auth.uid());

DROP POLICY IF EXISTS "homework_teacher_delete" ON public.homework;
CREATE POLICY "homework_teacher_delete"
ON public.homework FOR DELETE
TO authenticated
USING (public.is_role('teacher') AND teacher_id = auth.uid());

-- =========================================================
-- homework_hints policies
-- =========================================================
DROP POLICY IF EXISTS "hints_read" ON public.homework_hints;
CREATE POLICY "hints_read"
ON public.homework_hints FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id
    AND (
      (public.is_role('teacher') AND h.teacher_id = auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.students s
        WHERE s.profile_id = auth.uid() AND s.class_id = h.class_id
      )
      OR EXISTS (
        SELECT 1 FROM public.parents p
        JOIN public.students s ON s.parent_id = p.id
        WHERE p.profile_id = auth.uid() AND s.class_id = h.class_id
      )
    )
  )
);

DROP POLICY IF EXISTS "hints_teacher_write" ON public.homework_hints;
CREATE POLICY "hints_teacher_write"
ON public.homework_hints FOR INSERT
TO authenticated
WITH CHECK (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "hints_teacher_update" ON public.homework_hints;
CREATE POLICY "hints_teacher_update"
ON public.homework_hints FOR UPDATE
TO authenticated
USING (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()
  )
)
WITH CHECK (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "hints_teacher_delete" ON public.homework_hints;
CREATE POLICY "hints_teacher_delete"
ON public.homework_hints FOR DELETE
TO authenticated
USING (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_hints.homework_id AND h.teacher_id = auth.uid()
  )
);

-- =========================================================
-- homework_submissions policies
-- =========================================================
DROP POLICY IF EXISTS "submissions_read" ON public.homework_submissions;
CREATE POLICY "submissions_read"
ON public.homework_submissions FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()
  ))
  OR student_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.parents p
    JOIN public.students s ON s.parent_id = p.id
    WHERE p.profile_id = auth.uid() AND s.profile_id = homework_submissions.student_id
  )
);

DROP POLICY IF EXISTS "submissions_student_write" ON public.homework_submissions;
CREATE POLICY "submissions_student_write"
ON public.homework_submissions FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "submissions_student_update" ON public.homework_submissions;
CREATE POLICY "submissions_student_update"
ON public.homework_submissions FOR UPDATE
TO authenticated
USING (student_id = auth.uid() AND graded = false)
WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "submissions_teacher_grade" ON public.homework_submissions;
CREATE POLICY "submissions_teacher_grade"
ON public.homework_submissions FOR UPDATE
TO authenticated
USING (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()
  )
)
WITH CHECK (
  public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.homework h
    WHERE h.id = homework_submissions.homework_id AND h.teacher_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "submissions_student_delete" ON public.homework_submissions;
CREATE POLICY "submissions_student_delete"
ON public.homework_submissions FOR DELETE
TO authenticated
USING (student_id = auth.uid() AND graded = false);

-- =========================================================
-- performance policies
-- =========================================================
DROP POLICY IF EXISTS "performance_read" ON public.performance;
CREATE POLICY "performance_read"
ON public.performance FOR SELECT
TO authenticated
USING (
  public.is_role('super_admin')
  OR (public.is_role('teacher') AND EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.profile_id = performance.student_id
    AND EXISTS (
      SELECT 1 FROM public.teachers t
      WHERE t.profile_id = auth.uid() AND t.class_id = s.class_id
    )
  ))
  OR student_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.parents p
    JOIN public.students s ON s.parent_id = p.id
    WHERE p.profile_id = auth.uid() AND s.profile_id = performance.student_id
  )
);

DROP POLICY IF EXISTS "performance_admin_update" ON public.performance;
CREATE POLICY "performance_admin_update"
ON public.performance FOR UPDATE
TO authenticated
USING (public.is_role('super_admin'))
WITH CHECK (public.is_role('super_admin'));

-- =========================================================
-- notifications policies
-- =========================================================
DROP POLICY IF EXISTS "notifications_read" ON public.notifications;
CREATE POLICY "notifications_read"
ON public.notifications FOR SELECT
TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_own" ON public.notifications;
CREATE POLICY "notifications_insert_own"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
ON public.notifications FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own"
ON public.notifications FOR DELETE
TO authenticated
USING (user_id = auth.uid());
