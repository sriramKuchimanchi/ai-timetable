import { useEffect, useState } from 'react';
import { FolderKanban, CheckCircle2, Clock, XCircle, Lightbulb } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import { useAuth } from '@/context/AuthContext';
import { getStudentSubmissionHistory } from '@/services/performanceService';
import { formatDate, scoreColor } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function StudentHistoryPage() {
  const { user } = useAuth();
  const { error } = useToast();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    getStudentSubmissionHistory(user.id)
      .then(setHistory)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const columns = [
    {
      key: 'title', header: 'Homework', sortable: true,
      render: (h) => (
        <div>
          <p className="font-medium text-slate-900">{h.homework?.title}</p>
          <p className="text-xs text-slate-500">{h.homework?.subject?.name}</p>
        </div>
      ),
    },
    {
      key: 'submitted_at', header: 'Submitted', sortable: true,
      render: (h) => <span className="text-slate-600">{formatDate(h.submitted_at)}</span>,
    },
    {
      key: 'hints_used', header: 'Hints',
      render: (h) => (
        <span className="inline-flex items-center gap-1 text-slate-600">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> {h.hints_used}
        </span>
      ),
    },
    {
      key: 'final_score', header: 'Score', sortable: true, align: 'right',
      render: (h) => h.graded ? (
        <span className={`font-semibold ${scoreColor(Number(h.final_score), h.homework?.max_score || 100)}`}>
          {h.final_score}/{h.homework?.max_score}
        </span>
      ) : <span className="text-slate-400">—</span>,
    },
    {
      key: 'status', header: 'Status',
      render: (h) => h.graded ? (
        <Badge color="emerald"><CheckCircle2 className="h-3 w-3" /> Graded</Badge>
      ) : (
        <Badge color="amber"><Clock className="h-3 w-3" /> Pending</Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Submission History" subtitle="All your homework submissions and results." icon={FolderKanban} />
      <DataTable
        columns={columns}
        data={history}
        loading={loading}
        searchFields={['homework.title', 'homework.subject.name']}
        searchPlaceholder="Search submissions…"
        sortable={['title', 'submitted_at', 'final_score']}
        emptyMessage="You haven't submitted any homework yet."
      />
    </div>
  );
}
