import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, FileText, ClipboardCheck, CalendarDays, TrendingUp, AlertCircle, Bell, Award } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getStudentByProfile } from '@/services/studentService';
import { listHomework, listSubmissions } from '@/services/homeworkService';
import { listNotifications } from '@/services/notificationService';
import { formatDate, daysUntil, isOverdue } from '@/lib/utils';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      getStudentByProfile(user.id),
      listHomework(),
      listSubmissions({ studentId: user.id }),
      listNotifications(user.id),
    ])
      .then(([s, hw, sub, notifs]) => {
        setStudent(s);
        setHomework(hw);
        setSubmissions(sub);
        setNotifications(notifs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  const submittedIds = new Set(submissions.map((s) => s.homework_id));
  const pending = homework.filter((h) => !submittedIds.has(h.id) && !isOverdue(h.due_date));
  const overdue = homework.filter((h) => !submittedIds.has(h.id) && isOverdue(h.due_date));
  const graded = submissions.filter((s) => s.graded);
  const avgScore = graded.length
    ? Math.round(graded.reduce((a, s) => a + Number(s.final_score), 0) / graded.length)
    : 0;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${student?.profile?.full_name || 'Student'}!`} icon={LayoutDashboard} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Pending Homework" value={pending.length} icon={FileText} color="sky" />
        <StatCard label="Overdue" value={overdue.length} icon={AlertCircle} color="rose" />
        <StatCard label="Submissions" value={submissions.length} icon={ClipboardCheck} color="emerald" />
        <StatCard label="Avg Score" value={avgScore} icon={TrendingUp} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Homework</CardTitle>
            <Link to="/student/homework" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {pending.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No pending homework. You're all caught up!</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pending.slice(0, 5).map((h) => (
                  <li key={h.id} className="flex items-center justify-between px-6 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{h.title}</p>
                      <p className="text-xs text-slate-500">{h.subject?.name} · {h.hints?.length || 0} hints</p>
                    </div>
                    <Badge color={daysUntil(h.due_date) <= 1 ? 'rose' : 'amber'}>
                      {daysUntil(h.due_date) === 0 ? 'Today' : `${daysUntil(h.due_date)}d`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Results</CardTitle>
            <Link to="/student/performance" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {graded.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No graded work yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {graded.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-6 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{s.homework?.title}</p>
                      <p className="text-xs text-slate-500">{s.homework?.subject?.name}</p>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600">{s.final_score}/{s.homework?.max_score}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-sky-600" /> Recent Alerts & Notifications
            </CardTitle>
            <Link to="/student/notifications" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No recent notifications.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.slice(0, 4).map((n) => {
                  const isGrade = n.type === 'grade' || n.title?.toLowerCase().includes('grade');
                  return (
                    <li key={n.id} className="flex items-start gap-3 px-6 py-3.5 hover:bg-slate-50/50 transition-colors">
                      <div className={`p-2 rounded-lg mt-0.5 shrink-0 ${isGrade ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}`}>
                        {isGrade ? <Award className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900 truncate">{n.title}</p>
                          {!n.read && <Badge color="sky">New</Badge>}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{n.message}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quick Links</CardTitle></CardHeader>
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              <Link to="/student/notifications" className="flex flex-col items-center gap-2 rounded-xl bg-sky-50 p-3.5 hover:bg-sky-100 transition-colors">
                <Bell className="h-5 w-5 text-sky-600" />
                <span className="text-xs font-medium text-sky-900">Alerts</span>
              </Link>
              <Link to="/student/homework" className="flex flex-col items-center gap-2 rounded-xl bg-violet-50 p-3.5 hover:bg-violet-100 transition-colors">
                <FileText className="h-5 w-5 text-violet-600" />
                <span className="text-xs font-medium text-violet-900">Homework</span>
              </Link>
              <Link to="/student/timetable" className="flex flex-col items-center gap-2 rounded-xl bg-indigo-50 p-3.5 hover:bg-indigo-100 transition-colors">
                <CalendarDays className="h-5 w-5 text-indigo-600" />
                <span className="text-xs font-medium text-indigo-900">Timetable</span>
              </Link>
              <Link to="/student/performance" className="flex flex-col items-center gap-2 rounded-xl bg-amber-50 p-3.5 hover:bg-amber-100 transition-colors">
                <TrendingUp className="h-5 w-5 text-amber-600" />
                <span className="text-xs font-medium text-amber-900">Performance</span>
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
