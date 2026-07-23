/*
# Seed Reference Data

## Overview
Inserts base classes and subjects so the Super Admin can immediately start
assigning teachers and building timetables. These are reference rows only;
no user accounts are seeded here (accounts are created via the admin edge
function and the registration flow).

## Data
- 3 classes: MCA-1, MCA-2, MCA-3 (sections A, academic year 2025-2026)
- 6 MCA subjects: Data Structures, DBMS, Operating Systems, Algorithms,
  Computer Networks, Software Engineering
*/

INSERT INTO public.classes (name, section, academic_year)
SELECT * FROM (VALUES
  ('MCA-1', 'A', '2025-2026'),
  ('MCA-2', 'A', '2025-2026'),
  ('MCA-3', 'A', '2025-2026')
) AS t(name, section, academic_year)
WHERE NOT EXISTS (SELECT 1 FROM public.classes WHERE name = t.name);

INSERT INTO public.subjects (name, code, description)
SELECT * FROM (VALUES
  ('Data Structures', 'DS101', 'Foundational data structures and algorithms'),
  ('Database Management Systems', 'DBMS102', 'Relational databases and SQL'),
  ('Operating Systems', 'OS201', 'Process, memory and file system management'),
  ('Design and Analysis of Algorithms', 'DAA202', 'Algorithm design techniques'),
  ('Computer Networks', 'CN301', 'Network protocols and architecture'),
  ('Software Engineering', 'SE302', 'Software development lifecycle and practices')
) AS t(name, code, description)
WHERE NOT EXISTS (SELECT 1 FROM public.subjects WHERE code = t.code);
