import { useEffect, useState } from 'react';
import { FileText, CheckCircle2, Clock, XCircle, Lightbulb } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Input';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getParentByProfile } from '@/services/parentService';
import { listHomework, listSubmissions } from '@/services/homeworkService';
import { formatDate, daysUntil, isOverdue } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function ParentHomeworkPage() {
  const { user } = useAuth();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState('');
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    getParentByProfile(user.id)
      .then((p) => {
        setChildren(p?.students || []);
        if (p?.students?.length) setSelectedChild(p.students[0].id);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    if (!selectedChild) return;
    const child = children.find((c) => c.id === selectedChild);
    if (!child?.class_id) { setHomework([]); setSubmissions([]); return; }
    Promise.all([
      listHomework({ classId: child.class_id }),
      listSubmissions({ studentId: child.profile_id }),
    ])
      .then(([hw, subs]) => { setHomework(hw); setSubmissions(subs); })
      .catch((err) => error(err.message));
  }, [selectedChild, children]);

  if (loading) return <FullPageSpinner />;

  const subMap = new Map(submissions.map((s) => [s.homework_id, s]));

  const columns = [
    {
      key: 'title', header: 'Homework', sortable: true,
      render: (h) => (
        <div>
          <p className="font-medium text-slate-900">{h.title}</p>
          <p className="text-xs text-slate-500">{h.subject?.name}</p>
        </div>
      ),
    },
    {
      key: 'due_date', header: 'Due Date', sortable: true,
      render: (h) => <span className="text-slate-600">{formatDate(h.due_date)}</span>,
    },
    {
      key: 'hints', header: 'Hints',
      render: (h) => (
        <span className="inline-flex items-center gap-1 text-slate-600">
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> {h.hints?.length || 0}
        </span>
      ),
    },
    {
      key: 'status', header: 'Status',
      render: (h) => {
        const sub = subMap.get(h.id);
        if (sub?.graded) return <Badge color="emerald"><CheckCircle2 className="h-3 w-3" /> {sub.final_score}/{h.max_score}</Badge>;
        if (sub) return <Badge color="amber"><Clock className="h-3 w-3" /> Submitted</Badge>;
        if (isOverdue(h.due_date)) return <Badge color="rose"><XCircle className="h-3 w-3" /> Overdue</Badge>;
        return <Badge color="slate">{daysUntil(h.due_date) === 0 ? 'Today' : `${daysUntil(h.due_date)}d left`}</Badge>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Homework"
        subtitle="Track your child's homework and submissions."
        icon={FileText}
        action={
          children.length > 1 ? (
            <Select value={selectedChild} onChange={(e) => setSelectedChild(e.target.value)} className="w-48">
              {children.map((c) => <option key={c.id} value={c.id}>{c.profile?.full_name}</option>)}
            </Select>
          ) : undefined
        }
      />

      <DataTable
        columns={columns}
        data={homework}
        loading={false}
        searchFields={['title', 'subject.name']}
        searchPlaceholder="Search homework…"
        sortable={['title', 'due_date']}
        emptyMessage="No homework assigned."
      />
    </div>
  );
}
