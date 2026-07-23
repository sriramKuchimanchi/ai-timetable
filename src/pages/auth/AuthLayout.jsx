import { GraduationCap, BookOpen, CalendarDays, ClipboardCheck } from 'lucide-react';
import { APP_NAME, APP_TAGLINE } from '@/lib/constants';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950" />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-sky-600/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-emerald-600/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-600 p-2.5 shadow-lg">
              <GraduationCap className="h-7 w-7 text-white" />
            </div>
            <div>
              <p className="text-xl font-bold text-white">{APP_NAME}</p>
              <p className="text-xs text-slate-400">{APP_TAGLINE}</p>
            </div>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="text-3xl font-bold text-white leading-tight">
            Manage homework, timetables & performance — all in one place.
          </h2>
          <p className="text-slate-300 leading-relaxed">
            A complete AI platform for academic institutions: Super Admins run the school,
            teachers assign and grade work with hint penalties, students submit work, and parents
            stay informed.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4">
            {[
              { icon: BookOpen, label: 'Homework & Hints' },
              { icon: CalendarDays, label: 'Smart Timetables' },
              { icon: ClipboardCheck, label: 'Grading & Scores' },
              { icon: GraduationCap, label: 'Performance Analytics' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2.5 text-slate-200">
                <f.icon className="h-5 w-5 text-sky-400" />
                <span className="text-sm">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">© 2026 AI Homework & Timetable Management. All rights reserved.</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <div className="rounded-xl bg-sky-600 p-2.5">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">{APP_NAME}</p>
              <p className="text-xs text-slate-500">{APP_TAGLINE}</p>
            </div>
          </div>
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
