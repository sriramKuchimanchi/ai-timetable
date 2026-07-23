import { useEffect, useState } from 'react';
import { LineChart as ChartIcon } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getParentByProfile } from '@/services/parentService';
import { listPerformance, getStudentSubmissionHistory } from '@/services/performanceService';
import { scoreColor } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import StudentProgressLLMView from '@/components/StudentProgressLLMView';

export default function ParentPerformancePage() {
  const { user } = useAuth();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState('');
  const [selectedChildObj, setSelectedChildObj] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    getParentByProfile(user.id)
      .then((p) => {
        setChildren(p?.students || []);
        if (p?.students?.length) {
          setSelectedChild(p.students[0].profile_id);
          setSelectedChildObj(p.students[0]);
        }
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    if (!selectedChild) return;
    const match = children.find((c) => c.profile_id === selectedChild);
    if (match) setSelectedChildObj(match);

    Promise.all([listPerformance(selectedChild), getStudentSubmissionHistory(selectedChild)])
      .then(([p, h]) => { setPerformance(p); setHistory(h); })
      .catch((err) => error(err.message));
  }, [selectedChild]);

  if (loading) return <FullPageSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Child Performance & LLM Analytics"
        subtitle="Detailed progress and text/chart evaluation calculated by llama-8.1-3b-instant."
        icon={ChartIcon}
        action={
          children.length > 1 ? (
            <Select value={selectedChild} onChange={(e) => setSelectedChild(e.target.value)} className="w-56">
              {children.map((c) => <option key={c.profile_id} value={c.profile_id}>{c.profile?.full_name}</option>)}
            </Select>
          ) : undefined
        }
      />

      {/* Main LLM Progress View */}
      <StudentProgressLLMView
        studentInfo={selectedChildObj?.profile || { full_name: 'Student' }}
        submissions={history}
      />

      <Card>
        <CardHeader><CardTitle>Subject Coursework History</CardTitle></CardHeader>
        <CardBody className="!p-0">
          {performance.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No performance data available yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Subject</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Avg</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Submissions</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Hints Used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performance.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{p.subject?.name}</td>
                      <td className={`px-4 py-3 text-sm text-right font-semibold ${scoreColor(Number(p.average_score), 100)}`}>
                        {Math.round(Number(p.average_score) || 0)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{p.submission_count}</td>
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{p.hints_used_total}</td>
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
