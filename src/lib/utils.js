import { format, parseISO, isPast, differenceInDays } from 'date-fns';

export function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(dateStr, fmt = 'MMM d, yyyy') {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), fmt);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy h:mm a');
  } catch {
    return dateStr;
  }
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  try {
    const [h, m] = timeStr.split(':');
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  } catch {
    return timeStr;
  }
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  try {
    return differenceInDays(parseISO(dateStr), new Date());
  } catch {
    return null;
  }
}

export function isOverdue(dateStr) {
  if (!dateStr) return false;
  try {
    return isPast(parseISO(dateStr));
  } catch {
    return false;
  }
}

export function initials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function paginate(items, page, perPage) {
  const start = (page - 1) * perPage;
  return items.slice(start, start + perPage);
}

export function sortItems(items, key, direction = 'asc') {
  const sorted = [...items].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string') {
      return direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return direction === 'asc' ? aVal - bVal : bVal - aVal;
  });
  return sorted;
}

export function filterItems(items, filters) {
  return items.filter((item) =>
    Object.entries(filters).every(([key, value]) => {
      if (value === '' || value === null || value === undefined || value === 'all') return true;
      return String(item[key] ?? '').toLowerCase() === String(value).toLowerCase();
    })
  );
}

export function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function searchItems(items, query, fields) {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter((item) =>
    fields.some((field) => {
      const val = field.includes('.') ? getNestedValue(item, field) : item[field];
      return String(val ?? '').toLowerCase().includes(q);
    })
  );
}

export function calcFinalScore(maxScore, penaltyPerHint, hintsUsed) {
  if (maxScore == null) return 0;
  const penalty = Number(penaltyPerHint) || 0;
  const used = Number(hintsUsed) || 0;
  const score = maxScore * (1 - penalty * used);
  return Math.max(0, Math.round(score * 100) / 100);
}

export function scoreColor(score, max = 100) {
  const pct = max > 0 ? (score / max) * 100 : 0;
  if (pct >= 80) return 'text-emerald-600';
  if (pct >= 60) return 'text-sky-600';
  if (pct >= 40) return 'text-amber-600';
  return 'text-rose-600';
}

export function getErrorMessage(error) {
  if (!error) return 'An unexpected error occurred';
  if (typeof error === 'string') {
    if (error.includes('Failed to fetch') || error.includes('fetch')) {
      return 'Failed to connect to Supabase backend. Please check your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.';
    }
    return error;
  }
  if (error.message) {
    if (error.message.includes('Failed to fetch') || error.message.includes('fetch')) {
      return 'Failed to connect to Supabase backend. Please check your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.';
    }
    return error.message;
  }
  if (error.error) return error.error;
  return 'An unexpected error occurred';
}

export function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => {
        const val = row[h] ?? '';
        const escaped = String(val).replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Re-export validation helpers for convenience (used across pages)
export {
  validateEmail,
  validatePassword,
  validateRequired,
  validateLoginForm,
  validateRegisterForm,
  validateHomeworkForm,
  validateTimetableForm,
  validateAccountForm,
} from '@/lib/validation';
