import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, UserCog, Users, BookOpen, School,
  CalendarDays, FileText, ClipboardCheck,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { BarChart, DonutChart } from '@/components/ui/Charts';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { getAdminStats } from '@/services/adminService';
import { listHomework } from '@/services/homeworkService';
import { formatDate } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function AdminDashboardPage() {
  const { error } = useToast();
  const [stats, setStats] = useState(null);
  const [recentHomework, setRecentHomework] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAdminStats(), listHomework()])
      .then(([s, hw]) => {
        setStats(s);
        setRecentHomework(hw.slice(0, 5));
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <FullPageSpinner />;

  const donutData = [
    { label: 'Students', value: stats?.students ?? 0 },
    { label: 'Teachers', value: stats?.teachers ?? 0 },
    { label: 'Parents', value: stats?.parents ?? 0 },
  ];

  const barData = [
    { label: 'Classes', value: stats?.classes ?? 0 },
    { label: 'Subjects', value: stats?.subjects ?? 0 },
    { label: 'Homework', value: stats?.homework ?? 0 },
    { label: 'Slots', value: stats?.timetable_slots ?? 0 },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Institution overview and quick stats." icon={LayoutDashboard} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Link to="/admin/students"><StatCard label="Students" value={stats?.students ?? 0} icon={GraduationCap} color="emerald" /></Link>
        <Link to="/admin/teachers"><StatCard label="Teachers" value={stats?.teachers ?? 0} icon={UserCog} color="sky" /></Link>
        <Link to="/admin/parents"><StatCard label="Parents" value={stats?.parents ?? 0} icon={Users} color="amber" /></Link>
        <Link to="/admin/classes"><StatCard label="Classes" value={stats?.classes ?? 0} icon={School} color="violet" /></Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Subjects" value={stats?.subjects ?? 0} icon={BookOpen} color="slate" />
        <StatCard label="Homework" value={stats?.homework ?? 0} icon={FileText} color="sky" />
        <StatCard label="Submissions" value={stats?.submissions ?? 0} icon={ClipboardCheck} color="emerald" subtitle={`${stats?.graded ?? 0} graded`} />
        <StatCard label="Pending Grading" value={stats?.pending_grading ?? 0} icon={ClipboardCheck} color="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>User Distribution</CardTitle></CardHeader>
          <CardBody>
            <DonutChart data={donutData} centerValue={stats?.students + stats?.teachers + stats?.parents || 0} centerLabel="Total Users" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Academic Resources</CardTitle></CardHeader>
          <CardBody>
            <BarChart data={barData} />
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent Homework</CardTitle>
          <Link to="/admin/reports" className="text-sm font-medium text-sky-600 hover:text-sky-700">View all</Link>
        </CardHeader>
        <CardBody className="!p-0">
          {recentHomework.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No homework assigned yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentHomework.map((hw) => (
                <li key={hw.id} className="flex items-center justify-between px-6 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{hw.title}</p>
                    <p className="text-xs text-slate-500">{hw.subject?.name} · {hw.class?.name}</p>
                  </div>
                  <span className="text-xs text-slate-400">Due {formatDate(hw.due_date)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
