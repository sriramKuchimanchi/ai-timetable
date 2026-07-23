import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, FileText, ClipboardCheck, GraduationCap, CalendarDays, Plus, Lightbulb } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { FullPageSpinner } from '@/components/ui/Spinner';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { listHomework } from '@/services/homeworkService';
import { listSubmissions } from '@/services/homeworkService';
import { getTeacherByProfile } from '@/services/teacherService';
import { formatDate, daysUntil, isOverdue } from '@/lib/utils';

export default function TeacherDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [teacher, setTeacher] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      getTeacherByProfile(user.id),
      listHomework({ teacherId: user.id }),
      listSubmissions(),
    ])
      .then(([t, hw, sub]) => {
        // Only my students' submissions
        const myHwIds = new Set(hw.map((h) => h.id));
        setTeacher(t);
        setHomework(hw);
        setSubmissions(sub.filter((s) => myHwIds.has(s.homework_id)));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  const pendingGrading = submissions.filter((s) => !s.graded);
  const graded = submissions.filter((s) => s.graded);
  const dueSoon = homework.filter((h) => {
    const d = daysUntil(h.due_date);
    return d != null && d >= 0 && d <= 3;
  });

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${teacher?.profile?.full_name || 'Teacher'}!`} icon={LayoutDashboard} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="My Homework" value={homework.length} icon={FileText} color="sky" />
        <StatCard label="Submissions" value={submissions.length} icon={ClipboardCheck} color="emerald" />
        <StatCard label="Pending Grading" value={pendingGrading.length} icon={ClipboardCheck} color="rose" />
        <StatCard label="Due Soon" value={dueSoon.length} icon={CalendarDays} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Homework Due Soon</CardTitle>
            <Link to="/teacher/homework" className="text-sm font-medium text-sky-600 hover:text-sky-700">Manage</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {dueSoon.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Nothing due in the next 3 days.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {dueSoon.slice(0, 5).map((h) => (
                  <li key={h.id} className="flex items-center justify-between px-6 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{h.title}</p>
                      <p className="text-xs text-slate-500">{h.subject?.name} · {h.class?.name}</p>
                    </div>
                    <Badge color={isOverdue(h.due_date) ? 'rose' : 'amber'}>
                      {daysUntil(h.due_date) === 0 ? 'Today' : `${daysUntil(h.due_date)}d left`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Grading</CardTitle>
            <Link to="/teacher/grading" className="text-sm font-medium text-sky-600 hover:text-sky-700">Grade now</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {pendingGrading.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">All caught up!</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingGrading.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-6 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{s.student?.full_name}</p>
                      <p className="text-xs text-slate-500">{s.homework?.title}</p>
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(s.submitted_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link to="/teacher/homework" className="flex flex-col items-center gap-2 rounded-xl bg-sky-50 p-4 hover:bg-sky-100 transition-colors">
              <Plus className="h-6 w-6 text-sky-600" />
              <span className="text-sm font-medium text-sky-900">Add Homework</span>
            </Link>
            <Link to="/teacher/grading" className="flex flex-col items-center gap-2 rounded-xl bg-emerald-50 p-4 hover:bg-emerald-100 transition-colors">
              <ClipboardCheck className="h-6 w-6 text-emerald-600" />
              <span className="text-sm font-medium text-emerald-900">Grade</span>
            </Link>
            <Link to="/teacher/students" className="flex flex-col items-center gap-2 rounded-xl bg-amber-50 p-4 hover:bg-amber-100 transition-colors">
              <GraduationCap className="h-6 w-6 text-amber-600" />
              <span className="text-sm font-medium text-amber-900">Students</span>
            </Link>
            <Link to="/teacher/timetable" className="flex flex-col items-center gap-2 rounded-xl bg-violet-50 p-4 hover:bg-violet-100 transition-colors">
              <CalendarDays className="h-6 w-6 text-violet-600" />
              <span className="text-sm font-medium text-violet-900">Timetable</span>
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
