/*
# Core Schema — Tables (Part 1 of 2)

## Overview
Creates all base tables for the MCA Homework & Timetable Management System.
Policies and helper functions are added in 0001b to avoid cross-table
validation errors (PostgreSQL validates policy bodies at creation time).

## Tables
1. profiles — extends auth.users with role, full_name, phone, avatar_url.
2. classes — academic classes (e.g. MCA-1, MCA-2).
3. subjects — taught subjects with optional teacher owner.
4. teachers — teacher records keyed to class (homeroom) + profile.
5. students — student records linked to class, profile, parent.
6. parents — parent records linked to profile.
7. timetable — weekly schedule entries: class + subject + teacher + slot.
8. homework — assigned homework with max_score + penalty_per_hint.
9. homework_hints — ordered hints per homework.
10. homework_submissions — student submissions with hints used + final score.
11. performance — aggregated metrics per student per subject.
12. notifications — in-app notifications per user.

## Constraints
- profiles.id REFERENCES auth.users(id) ON DELETE CASCADE.
- Unique indexes on timetable prevent class+slot and teacher+slot conflicts.
- One submission per student per homework (unique constraint).
- One performance row per student+subject+term.

## Important notes
1. RLS is enabled on every table but no policies exist yet — all tables are
   locked until 0001b creates policies. This is intentional: policies that
   reference not-yet-created tables fail to validate.
2. Tables are created with IF NOT EXISTS so re-running is safe.
*/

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

-- =========================================================
-- Indexes
-- =========================================================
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
