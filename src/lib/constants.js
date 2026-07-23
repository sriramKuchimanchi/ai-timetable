export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
  PARENT: 'parent',
};

export const ROLE_HOME = {
  super_admin: '/admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

export const ROLE_BADGE_STYLES = {
  super_admin: 'bg-rose-100 text-rose-700 ring-rose-200',
  teacher: 'bg-sky-100 text-sky-700 ring-sky-200',
  student: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  parent: 'bg-amber-100 text-amber-700 ring-amber-200',
};

export const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAYS = DAYS_OF_WEEK.slice(1, 6);

export const TIME_SLOTS = [
  '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00',
];

export const NOTIFICATION_TYPES = {
  info: { icon: 'Info', color: 'sky' },
  success: { icon: 'CheckCircle2', color: 'emerald' },
  warning: { icon: 'AlertTriangle', color: 'amber' },
  error: { icon: 'XCircle', color: 'rose' },
};

export const HOMEWORK_STATUS = {
  PENDING: 'pending',
  SUBMITTED: 'submitted',
  GRADED: 'graded',
  OVERDUE: 'overdue',
};

export const PAGE_SIZE = 8;

export const APP_NAME = 'AI Homework & Timetable';
export const APP_TAGLINE = 'AI Management Platform';
