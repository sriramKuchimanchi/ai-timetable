import { ROLES } from './constants';
import { DEMO_PROFILES, INITIAL_CLASSES } from './mockData';

const ACCOUNTS_KEY = 'mca_user_accounts_v2';
const TEACHERS_KEY = 'mca_teachers_list_v2';
const PARENTS_KEY = 'mca_parents_list_v2';
const STUDENTS_KEY = 'mca_students_list_v2';

// Default initial accounts setup
const DEFAULT_ACCOUNTS = [
  {
    id: 'demo-admin-id',
    email: 'admin@gmail.com',
    password: 'admin123',
    role: ROLES.SUPER_ADMIN,
    full_name: 'System Administrator',
    phone: '+91 98765 00000',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-teacher-id',
    email: 'teacher@mca.edu',
    password: 'teacher123',
    role: ROLES.TEACHER,
    full_name: 'Prof. Ananya Roy',
    phone: '+91 98765 43211',
    department: 'Computer Science',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-parent-id',
    email: 'parent@mca.edu',
    password: 'parent123',
    role: ROLES.PARENT,
    full_name: 'Suresh Verma',
    phone: '+91 98765 43213',
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-student-id',
    email: 'student@mca.edu',
    password: 'student123',
    role: ROLES.STUDENT,
    full_name: 'Rahul Verma',
    phone: '+91 98765 43212',
    roll_number: 'MCA2026-042',
    class_id: 'class-1',
    created_at: new Date().toISOString(),
  },
];

const DEFAULT_TEACHERS = [
  {
    id: 'teacher-row-1',
    profile_id: 'demo-teacher-id',
    employee_code: 'EMP-MCA-001',
    class_id: 'class-1',
    qualification: 'M.Tech in CS, Ph.D',
    profile: {
      id: 'demo-teacher-id',
      email: 'teacher@mca.edu',
      full_name: 'Prof. Ananya Roy',
      phone: '+91 98765 43211',
      role: ROLES.TEACHER,
    },
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
  },
];

const DEFAULT_PARENTS = [
  {
    id: 'parent-row-1',
    profile_id: 'demo-parent-id',
    occupation: 'Senior Engineer',
    address: '42 MG Road, Bangalore',
    profile: {
      id: 'demo-parent-id',
      email: 'parent@mca.edu',
      full_name: 'Suresh Verma',
      phone: '+91 98765 43213',
      role: ROLES.PARENT,
    },
    students: [
      {
        id: 'student-row-1',
        profile_id: 'demo-student-id',
        roll_number: 'MCA2026-042',
        class_id: 'class-1',
        profile: { id: 'demo-student-id', full_name: 'Rahul Verma', email: 'student@mca.edu' },
        class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
      },
    ],
  },
];

const DEFAULT_STUDENTS = [
  {
    id: 'student-row-1',
    profile_id: 'demo-student-id',
    roll_number: 'MCA2026-042',
    class_id: 'class-1',
    parent_id: 'parent-row-1',
    admission_date: '2026-01-10',
    profile: {
      id: 'demo-student-id',
      email: 'student@mca.edu',
      full_name: 'Rahul Verma',
      phone: '+91 98765 43212',
      role: ROLES.STUDENT,
    },
    class: { id: 'class-1', name: 'MCA 1st Semester', section: 'Section A' },
    parent: {
      id: 'parent-row-1',
      profile: { id: 'demo-parent-id', full_name: 'Suresh Verma', email: 'parent@mca.edu' },
    },
  },
];

// LocalStorage helpers
export function getStoredAccounts() {
  const existing = localStorage.getItem(ACCOUNTS_KEY);
  if (existing) {
    try {
      return JSON.parse(existing);
    } catch {
      // Fallback
    }
  }
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
  return DEFAULT_ACCOUNTS;
}

export function saveStoredAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function findAccountByEmail(email) {
  if (!email) return null;
  const accounts = getStoredAccounts();
  return accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase()) || null;
}

export function validateAccountCredentials(email, password) {
  const account = findAccountByEmail(email);
  if (!account) return { success: false, message: 'No account found with this email address.' };
  if (account.password !== password) return { success: false, message: 'Incorrect password. Please try again.' };
  return { success: true, account };
}

export function registerAccount({ email, password, fullName, role, phone = '', extra = {} }) {
  const accounts = getStoredAccounts();
  const existing = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (existing) {
    throw new Error(`An account with email ${email} already exists.`);
  }

  const id = `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const newAccount = {
    id,
    email: email.trim(),
    password,
    role,
    full_name: fullName,
    phone,
    created_at: new Date().toISOString(),
    ...extra,
  };

  accounts.push(newAccount);
  saveStoredAccounts(accounts);
  return newAccount;
}

// Teacher store methods
export function getTeachersList() {
  const existing = localStorage.getItem(TEACHERS_KEY);
  if (existing) {
    try { return JSON.parse(existing); } catch {}
  }
  localStorage.setItem(TEACHERS_KEY, JSON.stringify(DEFAULT_TEACHERS));
  return DEFAULT_TEACHERS;
}

export function saveTeachersList(teachers) {
  localStorage.setItem(TEACHERS_KEY, JSON.stringify(teachers));
}

export function addTeacherRecord(payload) {
  const list = getTeachersList();
  const accounts = getStoredAccounts();
  const acc = accounts.find((a) => a.id === payload.profile_id);

  const matchedClass = INITIAL_CLASSES.find((c) => c.id === payload.class_id) || null;

  const newTeacher = {
    id: `teacher-${Date.now()}`,
    profile_id: payload.profile_id,
    employee_code: payload.employee_code || `EMP-${Date.now().toString().slice(-4)}`,
    class_id: payload.class_id || null,
    qualification: payload.qualification || '',
    created_at: new Date().toISOString(),
    profile: acc ? {
      id: acc.id,
      email: acc.email,
      full_name: acc.full_name,
      phone: acc.phone,
      role: acc.role,
    } : null,
    class: matchedClass,
  };

  list.unshift(newTeacher);
  saveTeachersList(list);
  return newTeacher;
}

export function deleteTeacherRecord(teacherId, profileId) {
  let list = getTeachersList();
  list = list.filter((t) => t.id !== teacherId && t.profile_id !== profileId);
  saveTeachersList(list);

  let accounts = getStoredAccounts();
  accounts = accounts.filter((a) => a.id !== profileId);
  saveStoredAccounts(accounts);
}

// Parent store methods
export function getParentsList() {
  const existing = localStorage.getItem(PARENTS_KEY);
  if (existing) {
    try { return JSON.parse(existing); } catch {}
  }
  localStorage.setItem(PARENTS_KEY, JSON.stringify(DEFAULT_PARENTS));
  return DEFAULT_PARENTS;
}

export function saveParentsList(parents) {
  localStorage.setItem(PARENTS_KEY, JSON.stringify(parents));
}

export function addParentRecord(payload) {
  const list = getParentsList();
  const accounts = getStoredAccounts();
  const acc = accounts.find((a) => a.id === payload.profile_id);

  const newParent = {
    id: `parent-${Date.now()}`,
    profile_id: payload.profile_id,
    occupation: payload.occupation || '',
    address: payload.address || '',
    created_at: new Date().toISOString(),
    profile: acc ? {
      id: acc.id,
      email: acc.email,
      full_name: acc.full_name,
      phone: acc.phone,
      role: acc.role,
    } : null,
    students: [],
  };

  list.unshift(newParent);
  saveParentsList(list);
  return newParent;
}

export function deleteParentRecord(parentId, profileId) {
  let list = getParentsList();
  list = list.filter((p) => p.id !== parentId && p.profile_id !== profileId);
  saveParentsList(list);

  let accounts = getStoredAccounts();
  accounts = accounts.filter((a) => a.id !== profileId);
  saveStoredAccounts(accounts);
}

// Student store methods
export function getStudentsList() {
  const existing = localStorage.getItem(STUDENTS_KEY);
  if (existing) {
    try { return JSON.parse(existing); } catch {}
  }
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(DEFAULT_STUDENTS));
  return DEFAULT_STUDENTS;
}

export function saveStudentsList(students) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
}

export function addStudentRecord(payload) {
  const list = getStudentsList();
  const accounts = getStoredAccounts();
  const acc = accounts.find((a) => a.id === payload.profile_id);
  const matchedClass = INITIAL_CLASSES.find((c) => c.id === payload.class_id) || null;
  const parentsList = getParentsList();
  const parentObj = parentsList.find((p) => p.id === payload.parent_id || p.profile_id === payload.parent_id) || null;

  const newStudent = {
    id: `student-${Date.now()}`,
    profile_id: payload.profile_id,
    roll_number: payload.roll_number || `MCA2026-${Math.floor(Math.random() * 900 + 100)}`,
    class_id: payload.class_id || 'class-1',
    parent_id: parentObj?.id || payload.parent_id || null,
    admission_date: new Date().toISOString().split('T')[0],
    created_at: new Date().toISOString(),
    profile: acc ? {
      id: acc.id,
      email: acc.email,
      full_name: acc.full_name,
      phone: acc.phone,
      role: acc.role,
    } : null,
    class: matchedClass,
    parent: parentObj ? { id: parentObj.id, profile: parentObj.profile } : null,
  };

  list.unshift(newStudent);
  saveStudentsList(list);

  // Link student to parent if parent found
  if (parentObj) {
    parentObj.students = parentObj.students || [];
    parentObj.students.push({
      id: newStudent.id,
      profile_id: newStudent.profile_id,
      roll_number: newStudent.roll_number,
      class_id: newStudent.class_id,
      profile: { id: acc?.id, full_name: acc?.full_name, email: acc?.email },
      class: matchedClass,
    });
    saveParentsList(parentsList);
  }

  return newStudent;
}

export function deleteStudentRecord(studentId, profileId) {
  let list = getStudentsList();
  list = list.filter((s) => s.id !== studentId && s.profile_id !== profileId);
  saveStudentsList(list);

  let accounts = getStoredAccounts();
  accounts = accounts.filter((a) => a.id !== profileId);
  saveStoredAccounts(accounts);
}
