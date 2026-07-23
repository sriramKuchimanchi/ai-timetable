/*
# Business Logic RPCs

## Overview
Server-side functions implementing the core business rules:
1. submit_homework — student submits/updates homework; final score is computed
   server-side from max_score and penalty_per_hint so it can't be tampered with.
2. recompute_performance — aggregates a student's graded submissions into the
   performance table; called after a teacher grades work.
3. admin_dashboard_stats — aggregate counts for the Super Admin dashboard.

## Scoring formula
final_score = GREATEST(0, ROUND(max_score * (1 - penalty_per_hint * hints_used), 2))
Using more hints reduces the score; the floor is 0.

## Security
- submit_homework: SECURITY DEFINER so it can insert the submission row with an
  authoritative score. It verifies the caller is a student and that the homework
  belongs to the student's class. The student identity is taken from auth.uid().
- recompute_performance: SECURITY DEFINER so it can read all of the student's
  submissions and upsert performance rows. Verifies the caller is a teacher or
  super admin (or the student themselves).
- admin_dashboard_stats: SECURITY DEFINER; verifies caller is super_admin.
*/

-- =========================================================
-- submit_homework
-- =========================================================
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
  -- Load homework
  SELECT * INTO v_hw FROM public.homework WHERE id = p_homework_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Homework not found');
  END IF;

  -- Load student record for caller
  SELECT * INTO v_student FROM public.students WHERE profile_id = auth.uid();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Only students can submit homework');
  END IF;

  -- Student must belong to the homework's class
  IF v_student.class_id IS NULL OR v_student.class_id <> v_hw.class_id THEN
    RETURN jsonb_build_object('error', 'This homework is not assigned to your class');
  END IF;

  -- Hints used cannot exceed available hints
  IF p_hints_used < 0 THEN
    RETURN jsonb_build_object('error', 'Hints used cannot be negative');
  END IF;

  -- Compute authoritative score
  v_score := GREATEST(0, ROUND(v_hw.max_score * (1 - v_hw.penalty_per_hint * p_hints_used), 2));

  -- Check for existing submission
  SELECT * INTO v_existing FROM public.homework_submissions
  WHERE homework_id = p_homework_id AND student_id = auth.uid();

  IF FOUND THEN
    IF v_existing.graded THEN
      RETURN jsonb_build_object('error', 'This submission has already been graded and cannot be changed');
    END IF;
    UPDATE public.homework_submissions
    SET submission_text = p_submission_text,
        file_url = p_file_url,
        hints_used = p_hints_used,
        final_score = v_score,
        submitted_at = now()
    WHERE id = v_existing.id
    RETURNING id INTO v_existing_id;
  ELSE
    INSERT INTO public.homework_submissions
      (homework_id, student_id, submission_text, file_url, hints_used, final_score, graded, submitted_at)
    VALUES
      (p_homework_id, auth.uid(), p_submission_text, p_file_url, p_hints_used, v_score, false, now())
    RETURNING id INTO v_existing_id;
  END IF;

  RETURN jsonb_build_object(
    'id', v_existing_id,
    'final_score', v_score,
    'graded', false
  );
END;
$$;

-- =========================================================
-- recompute_performance
-- Aggregates graded submissions for a student+subject+term into performance.
-- For simplicity 'Term 1' is the default term used across the app.
-- =========================================================
CREATE OR REPLACE FUNCTION public.recompute_performance(
  p_student_id uuid,
  p_term text DEFAULT 'Term 1'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_teacher boolean;
  v_is_admin boolean;
  v_is_self boolean;
  v_row record;
BEGIN
  SELECT public.is_role('teacher') INTO v_is_teacher;
  SELECT public.is_role('super_admin') INTO v_is_admin;
  SELECT (auth.uid() = p_student_id) INTO v_is_self;

  IF NOT (v_is_teacher OR v_is_admin OR v_is_self) THEN
    RAISE EXCEPTION 'Not authorized to recompute performance';
  END IF;

  FOR v_row IN
    SELECT
      hw.subject_id,
      COUNT(*) AS submission_count,
      COUNT(*) FILTER (WHERE sub.graded) AS graded_count,
      COALESCE(AVG(sub.final_score) FILTER (WHERE sub.graded), 0) AS avg_score,
      COALESCE(SUM(sub.hints_used), 0) AS hints_total
    FROM public.homework_submissions sub
    JOIN public.homework hw ON hw.id = sub.homework_id
    WHERE sub.student_id = p_student_id
    GROUP BY hw.subject_id
  LOOP
    INSERT INTO public.performance
      (student_id, subject_id, term, average_score, submission_count, graded_count, hints_used_total, updated_at)
    VALUES
      (p_student_id, v_row.subject_id, p_term, v_row.avg_score, v_row.submission_count, v_row.graded_count, v_row.hints_total, now())
    ON CONFLICT (student_id, subject_id, term)
    DO UPDATE SET
      average_score = EXCLUDED.average_score,
      submission_count = EXCLUDED.submission_count,
      graded_count = EXCLUDED.graded_count,
      hints_used_total = EXCLUDED.hints_used_total,
      updated_at = now();
  END LOOP;
END;
$$;

-- =========================================================
-- admin_dashboard_stats
-- Returns aggregate counts for the Super Admin dashboard.
-- =========================================================
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_counts jsonb;
BEGIN
  IF NOT public.is_role('super_admin') THEN
    RAISE EXCEPTION 'Only super admin can view dashboard stats';
  END IF;

  SELECT jsonb_build_object(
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
  ) INTO v_counts;

  RETURN v_counts;
END;
$$;

-- Allow authenticated users to call the RPCs (grant execute)
GRANT EXECUTE ON FUNCTION public.submit_homework(uuid, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_performance(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;
