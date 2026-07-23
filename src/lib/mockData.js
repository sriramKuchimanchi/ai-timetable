import { ROLES } from './constants';

export const DEMO_PROFILES = {
  [ROLES.SUPER_ADMIN]: {
    id: 'demo-admin-id',
    email: 'admin@mca.edu',
    full_name: 'Dr. Rajesh Sharma',
    role: ROLES.SUPER_ADMIN,
    phone: '+91 98765 43210',
    created_at: new Date().toISOString(),
  },
  [ROLES.TEACHER]: {
    id: 'demo-teacher-id',
    email: 'teacher@mca.edu',
    full_name: 'Prof. Ananya Roy',
    role: ROLES.TEACHER,
    department: 'Computer Science',
    phone: '+91 98765 43211',
    created_at: new Date().toISOString(),
  },
  [ROLES.STUDENT]: {
    id: 'demo-student-id',
    email: 'student@mca.edu',
    full_name: 'Rahul Verma',
    role: ROLES.STUDENT,
    roll_number: 'MCA2026-042',
    class_id: 'class-1',
    phone: '+91 98765 43212',
    created_at: new Date().toISOString(),
  },
  [ROLES.PARENT]: {
    id: 'demo-parent-id',
    email: 'parent@mca.edu',
    full_name: 'Suresh Verma',
    role: ROLES.PARENT,
    student_id: 'demo-student-id',
    phone: '+91 98765 43213',
    created_at: new Date().toISOString(),
  },
};

export const INITIAL_CLASSES = [
  { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A', academic_year: '2026' },
  { id: 'class-2', name: 'MCA 2nd Semester', section: 'Section B', academic_year: '2026' },
  { id: 'class-3', name: 'MCA 3rd Semester', section: 'Section A', academic_year: '2026' },
];

export const INITIAL_SUBJECTS = [
  { id: 'sub-1', name: 'Advanced Data Structures', code: 'MCA-101', credits: 4 },
  { id: 'sub-2', name: 'Full Stack Web Development', code: 'MCA-102', credits: 4 },
  { id: 'sub-3', name: 'Database Management Systems', code: 'MCA-103', credits: 3 },
  { id: 'sub-4', name: 'Software Engineering & Agile', code: 'MCA-104', credits: 3 },
];

export const INITIAL_TIMETABLE = [
  {
    id: 'slot-1',
    class_id: 'class-1',
    subject_id: 'sub-1',
    teacher_id: 'demo-teacher-id',
    day_of_week: 1, // Monday
    start_time: '09:00',
    end_time: '10:00',
    room: 'Hall 301',
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    subject: { id: 'sub-1', name: 'Advanced Data Structures', code: 'MCA-101' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
  },
  {
    id: 'slot-2',
    class_id: 'class-1',
    subject_id: 'sub-2',
    teacher_id: 'demo-teacher-id',
    day_of_week: 1, // Monday
    start_time: '10:15',
    end_time: '11:15',
    room: 'Lab 2',
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    subject: { id: 'sub-2', name: 'Full Stack Web Development', code: 'MCA-102' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
  },
  {
    id: 'slot-3',
    class_id: 'class-1',
    subject_id: 'sub-3',
    teacher_id: 'demo-teacher-id',
    day_of_week: 2, // Tuesday
    start_time: '11:30',
    end_time: '12:30',
    room: 'Room 204',
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    subject: { id: 'sub-3', name: 'Database Management Systems', code: 'MCA-103' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
  },
  {
    id: 'slot-4',
    class_id: 'class-1',
    subject_id: 'sub-4',
    teacher_id: 'demo-teacher-id',
    day_of_week: 3, // Wednesday
    start_time: '14:00',
    end_time: '15:00',
    room: 'Hall 301',
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    subject: { id: 'sub-4', name: 'Software Engineering & Agile', code: 'MCA-104' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
  },
];

export const INITIAL_HOMEWORK = [
  {
    id: 'hw-1',
    title: 'Implement Binary Search Tree operations',
    description: 'Write insertion, deletion, and in-order traversal for BST in TypeScript/JavaScript.',
    class_id: 'class-1',
    subject_id: 'sub-1',
    teacher_id: 'demo-teacher-id',
    due_date: '2026-07-30',
    max_score: 100,
    penalty_per_hint: 0.05,
    created_at: new Date().toISOString(),
    subject: { id: 'sub-1', name: 'Advanced Data Structures', code: 'MCA-101' },
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
    hints: [
      { id: 'hint-1', homework_id: 'hw-1', order_index: 1, content: 'Define a Node class with key, left, and right pointers.' },
      { id: 'hint-2', homework_id: 'hw-1', order_index: 2, content: 'Use recursion for insertion by comparing target key.' },
    ],
    submissions: [
      {
        id: 'subm-1',
        homework_id: 'hw-1',
        student_id: 'demo-student-id',
        submission_text: 'Completed BST operations with recursion and tests.',
        hints_used: 1,
        final_score: 95,
        graded: true,
        teacher_feedback: 'Excellent clean implementation!',
        submitted_at: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'hw-2',
    title: 'Build REST API endpoints for Student Management',
    description: 'Create CRUD routes using Node.js, Express, and JSON storage.',
    class_id: 'class-1',
    subject_id: 'sub-2',
    teacher_id: 'demo-teacher-id',
    due_date: '2026-08-05',
    max_score: 50,
    penalty_per_hint: 0.1,
    created_at: new Date().toISOString(),
    subject: { id: 'sub-2', name: 'Full Stack Web Development', code: 'MCA-102' },
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    teacher: { id: 'demo-teacher-id', full_name: 'Prof. Ananya Roy' },
    hints: [
      { id: 'hint-3', homework_id: 'hw-2', order_index: 1, content: 'Use express.json() middleware to parse body payloads.' },
    ],
    submissions: [],
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    user_id: 'demo-student-id',
    title: 'New Homework Assigned',
    message: 'Prof. Ananya Roy assigned "Implement Binary Search Tree operations".',
    read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'notif-2',
    user_id: 'demo-student-id',
    title: 'Homework Graded',
    message: 'Your submission for BST operations has been graded. Final score: 95/100.',
    read: true,
    created_at: new Date().toISOString(),
  },
];

// Helper to get or initialize LocalStorage store for Demo Mode
export function getMockStore(key, initialData) {
  const existing = localStorage.getItem(`mca_demo_${key}`);
  if (existing) {
    try {
      return JSON.parse(existing);
    } catch {
      // Fallback
    }
  }
  localStorage.setItem(`mca_demo_${key}`, JSON.stringify(initialData));
  return initialData;
}

export function setMockStore(key, data) {
  localStorage.setItem(`mca_demo_${key}`, JSON.stringify(data));
}
