import { useEffect, useState } from 'react';
import { LineChart as ChartIcon } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { listPerformance, getStudentSubmissionHistory } from '@/services/performanceService';
import { scoreColor } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';
import StudentProgressLLMView from '@/components/StudentProgressLLMView';

export default function StudentPerformancePage() {
  const { user, profile } = useAuth();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [performance, setPerformance] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([listPerformance(user.id), getStudentSubmissionHistory(user.id)])
      .then(([p, h]) => { setPerformance(p); setHistory(h); })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Progress Analytics"
        subtitle="AI-calculated academic evaluation powered by llama-8.1-3b-instant."
        icon={ChartIcon}
      />

      {/* Main LLM Progress & Charts View */}
      <StudentProgressLLMView studentInfo={profile} submissions={history} />

      {/* Subject Breakdown Table */}
      <Card>
        <CardHeader><CardTitle>Subject-wise Coursework Log</CardTitle></CardHeader>
        <CardBody className="!p-0">
          {performance.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No coursework submissions logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Subject</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Avg Score</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Submissions</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-slate-500">Graded</th>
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
                      <td className="px-4 py-3 text-sm text-right text-slate-600">{p.graded_count}</td>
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
