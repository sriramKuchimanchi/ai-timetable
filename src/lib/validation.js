export function validateEmail(email) {
  if (!email) return 'Email is required';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return 'Enter a valid email address';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'Password is required';
  if (password.length < 6) return 'Password must be at least 6 characters';
  return null;
}

export function validateRequired(value, label = 'This field') {
  if (value === '' || value == null) return `${label} is required`;
  return null;
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  const e = validateEmail(email);
  if (e) errors.email = e;
  const p = validatePassword(password);
  if (p) errors.password = p;
  return errors;
}

export function validateRegisterForm({ fullName, email, password, role }) {
  const errors = {};
  const n = validateRequired(fullName, 'Full name');
  if (n) errors.fullName = n;
  const e = validateEmail(email);
  if (e) errors.email = e;
  const p = validatePassword(password);
  if (p) errors.password = p;
  const r = validateRequired(role, 'Role');
  if (r) errors.role = r;
  return errors;
}

export function validateHomeworkForm({ title, subjectId, classId, dueDate, maxScore, penaltyPerHint }) {
  const errors = {};
  if (!title?.trim()) errors.title = 'Title is required';
  if (!subjectId) errors.subjectId = 'Subject is required';
  if (!classId) errors.classId = 'Class is required';
  if (!dueDate) errors.dueDate = 'Due date is required';
  if (!maxScore || Number(maxScore) <= 0) errors.maxScore = 'Max score must be greater than 0';
  const pph = Number(penaltyPerHint);
  if (isNaN(pph) || pph < 0 || pph > 1) errors.penaltyPerHint = 'Penalty must be between 0 and 1';
  return errors;
}

export function validateTimetableForm({ classId, subjectId, teacherId, dayOfWeek, startTime, endTime }) {
  const errors = {};
  if (!classId) errors.classId = 'Class is required';
  if (!subjectId) errors.subjectId = 'Subject is required';
  if (!teacherId) errors.teacherId = 'Teacher is required';
  if (dayOfWeek == null) errors.dayOfWeek = 'Day is required';
  if (!startTime) errors.startTime = 'Start time is required';
  if (!endTime) errors.endTime = 'End time is required';
  if (startTime && endTime && endTime <= startTime) errors.endTime = 'End time must be after start time';
  return errors;
}

export function validateAccountForm({ fullName, email, password, role }) {
  const errors = {};
  if (!fullName?.trim()) errors.fullName = 'Full name is required';
  const e = validateEmail(email);
  if (e) errors.email = e;
  const p = validatePassword(password);
  if (p) errors.password = p;
  if (!role) errors.role = 'Role is required';
  return errors;
}
