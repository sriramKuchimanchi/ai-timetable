import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, GraduationCap, FileText, CalendarDays, TrendingUp, ClipboardCheck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getParentByProfile } from '@/services/parentService';
import { listHomework } from '@/services/homeworkService';
import { listSubmissions } from '@/services/homeworkService';
import { formatDate, daysUntil, isOverdue, initials } from '@/lib/utils';

export default function ParentDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [parent, setParent] = useState(null);
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    getParentByProfile(user.id)
      .then((p) => {
        setParent(p);
        if (p?.students?.length) {
          const classIds = p.students.map((s) => s.class_id).filter(Boolean);
          return Promise.all(classIds.map((cid) => listHomework({ classId: cid })));
        }
        return [];
      })
      .then((hwArrays) => {
        const allHw = hwArrays.flat();
        setHomework(allHw);
        const studentIds = parent?.students?.map((s) => s.profile_id) || [];
        return Promise.all(studentIds.map((sid) => listSubmissions({ studentId: sid })));
      })
      .then((subArrays) => setSubmissions(subArrays.flat()))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  const children = parent?.students || [];
  const graded = submissions.filter((s) => s.graded);
  const avgScore = graded.length ? Math.round(graded.reduce((a, s) => a + Number(s.final_score), 0) / graded.length) : 0;
  const pending = homework.length - submissions.length;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Monitor your child's academic progress." icon={LayoutDashboard} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Children" value={children.length} icon={GraduationCap} color="emerald" />
        <StatCard label="Homework" value={homework.length} icon={FileText} color="sky" />
        <StatCard label="Submissions" value={submissions.length} icon={ClipboardCheck} color="violet" />
        <StatCard label="Avg Score" value={avgScore} icon={TrendingUp} color="amber" />
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>My Children</CardTitle></CardHeader>
        <CardBody className="!p-0">
          {children.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No children linked to your account yet. Contact the administrator.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {children.map((child) => (
                <li key={child.id} className="flex items-center justify-between px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 text-sm font-semibold">
                      {initials(child.profile?.full_name)}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{child.profile?.full_name}</p>
                      <p className="text-xs text-slate-500">{child.class?.name} · {child.roll_number}</p>
                    </div>
                  </div>
                  <Link to="/parent/child" className="text-sm font-medium text-sky-600 hover:text-sky-700">View profile</Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Homework</CardTitle>
            <Link to="/parent/homework" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
          </CardHeader>
          <CardBody className="!p-0">
            {homework.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No homework assigned.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {homework.slice(0, 5).map((h) => (
                  <li key={h.id} className="flex items-center justify-between px-6 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{h.title}</p>
                      <p className="text-xs text-slate-500">{h.subject?.name}</p>
                    </div>
                    <Badge color={isOverdue(h.due_date) ? 'rose' : 'slate'}>{formatDate(h.due_date)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Results</CardTitle>
            <Link to="/parent/performance" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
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
                      <p className="text-xs text-slate-500">{s.student?.full_name}</p>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600">{s.final_score}/{s.homework?.max_score}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
