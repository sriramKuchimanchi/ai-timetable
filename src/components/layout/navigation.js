import {
  LayoutDashboard, Users, GraduationCap, UserCog, BookOpen, CalendarDays,
  FileText, ClipboardList, BarChart3, User, BookCopy, School, LineChart,
  FolderKanban, ClipboardCheck, Bell,
} from 'lucide-react';
import { ROLES } from '@/lib/constants';

/**
 * Role-based navigation config. Each role sees only the menu items relevant
 * to them. The `to` path is used by React Router's NavLink.
 */
export const NAV_ITEMS = {
  [ROLES.SUPER_ADMIN]: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: GraduationCap },
    { to: '/admin/teachers', label: 'Teachers', icon: UserCog },
    { to: '/admin/parents', label: 'Parents', icon: Users },
    { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
    { to: '/admin/classes', label: 'Classes', icon: School },
    { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  ],
  [ROLES.TEACHER]: [
    { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/teacher/homework', label: 'Manage Homework', icon: ClipboardList },
    { to: '/teacher/students', label: 'View Students', icon: GraduationCap },
    { to: '/teacher/grading', label: 'Grade Homework', icon: ClipboardCheck },
    { to: '/teacher/timetable', label: 'Timetable', icon: CalendarDays },
  ],
  [ROLES.STUDENT]: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
    { to: '/student/homework', label: 'Homework', icon: FileText },
    { to: '/student/history', label: 'Submission History', icon: FolderKanban },
    { to: '/student/performance', label: 'Performance', icon: LineChart },
    { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/student/profile', label: 'My Profile', icon: User },
  ],
  [ROLES.PARENT]: [
    { to: '/parent', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/parent/child', label: 'Child Profile', icon: User },
    { to: '/parent/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/parent/homework', label: 'Homework', icon: FileText },
    { to: '/parent/performance', label: 'Performance', icon: LineChart },
  ],
};
