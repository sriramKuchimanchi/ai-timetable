import { useEffect, useState } from 'react';
import { BarChart3, Download, FileText, Users, TrendingUp } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { BarChart, DonutChart, LineChart } from '@/components/ui/Charts';
import { FullPageSpinner } from '@/components/ui/Spinner';
import Badge from '@/components/ui/Badge';
import { getAdminStats } from '@/services/adminService';
import { listHomework } from '@/services/homeworkService';
import { listSubmissions } from '@/services/homeworkService';
import { listSubjects } from '@/services/subjectService';
import { listStudents } from '@/services/studentService';
import { downloadCSV, formatDate, scoreColor } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function AdminReportsPage() {
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    Promise.all([getAdminStats(), listHomework(), listSubmissions(), listSubjects(), listStudents()])
      .then(([s, hw, sub, subj, st]) => {
        setStats(s);
        setHomework(hw);
        setSubmissions(sub);
        setSubjects(subj);
        setStudents(st);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <FullPageSpinner />;

  // Homework per subject
  const hwPerSubject = subjects.map((s) => ({
    label: s.code,
    value: homework.filter((h) => h.subject_id === s.id).length,
  }));

  // Submissions over time (last 7 entries)
  const submissionTrend = [...submissions]
    .sort((a, b) => a.submitted_at?.localeCompare(b.submitted_at))
    .slice(-7)
    .map((s) => ({
      label: formatDate(s.submitted_at, 'MMM d'),
      value: Number(s.final_score) || 0,
    }));

  // Grade distribution
  const graded = submissions.filter((s) => s.graded);
  const gradeBuckets = {
    'A (80+)': graded.filter((s) => Number(s.final_score) >= 80).length,
    'B (60-79)': graded.filter((s) => Number(s.final_score) >= 60 && Number(s.final_score) < 80).length,
    'C (40-59)': graded.filter((s) => Number(s.final_score) >= 40 && Number(s.final_score) < 60).length,
    'F (<40)': graded.filter((s) => Number(s.final_score) < 40).length,
  };
  const gradeData = Object.entries(gradeBuckets).map(([label, value]) => ({ label, value }));

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Institution-wide performance insights."
        icon={BarChart3}
        action={
          <Button variant="secondary" onClick={() => downloadCSV('submissions_report.csv', submissions.map((s) => ({
            student: s.student?.full_name,
            homework: s.homework?.title,
            score: s.final_score,
            graded: s.graded,
            submitted: formatDate(s.submitted_at),
          })))}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatMini icon={FileText} label="Total Homework" value={stats?.homework ?? 0} color="sky" />
        <StatMini icon={Users} label="Total Submissions" value={stats?.submissions ?? 0} color="emerald" />
        <StatMini icon={TrendingUp} label="Avg Score" value={graded.length ? Math.round(graded.reduce((a, s) => a + Number(s.final_score), 0) / graded.length) : 0} color="amber" />
        <StatMini icon={FileText} label="Pending Grading" value={stats?.pending_grading ?? 0} color="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader><CardTitle>Homework per Subject</CardTitle></CardHeader>
          <CardBody><BarChart data={hwPerSubject} /></CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Grade Distribution</CardTitle></CardHeader>
          <CardBody><DonutChart data={gradeData} centerValue={graded.length} centerLabel="Graded" /></CardBody>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader><CardTitle>Score Trend (Recent Submissions)</CardTitle></CardHeader>
        <CardBody><LineChart data={submissionTrend} /></CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Recent Submissions</CardTitle></CardHeader>
        <CardBody className="!p-0">
          {submissions.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Student</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Homework</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Submitted</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Score</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.slice(0, 12).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm text-slate-700">{s.student?.full_name}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{s.homework?.title}</td>
                      <td className="px-4 py-3 text-sm text-slate-500">{formatDate(s.submitted_at)}</td>
                      <td className={`px-4 py-3 text-sm text-right font-semibold ${scoreColor(Number(s.final_score), s.homework?.max_score || 100)}`}>
                        {s.final_score != null ? `${s.final_score}/${s.homework?.max_score}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge color={s.graded ? 'emerald' : 'amber'}>{s.graded ? 'Graded' : 'Pending'}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function StatMini({ icon: Icon, label, value, color }) {
  const colors = {
    sky: 'bg-sky-50 text-sky-600', emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600', rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <Card>
      <CardBody className="flex items-center gap-3">
        <div className={`rounded-xl p-2.5 ${colors[color]}`}><Icon className="h-5 w-5" /></div>
        <div>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
          <p className="text-xs text-slate-500">{label}</p>
        </div>
      </CardBody>
    </Card>
  );
}
