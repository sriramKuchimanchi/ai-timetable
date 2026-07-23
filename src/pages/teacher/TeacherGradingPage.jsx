import { useEffect, useState } from 'react';
import { ClipboardCheck, Check, Star, Search } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { Textarea, Input } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { listSubmissions, gradeSubmission } from '@/services/homeworkService';
import { recomputePerformance } from '@/services/performanceService';
import { getErrorMessage, formatDate, scoreColor, calcFinalScore } from '@/lib/utils';

export default function TeacherGradingPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeTarget, setGradeTarget] = useState(null);
  const [gradeForm, setGradeForm] = useState({ finalScore: 0, teacherFeedback: '' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    listSubmissions()
      .then((subs) => {
        // Only submissions for homework I own — RLS already filters, but be safe
        setSubmissions(subs);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openGrade = (s) => {
    setGradeTarget(s);
    setGradeForm({
      finalScore: Number(s.final_score) ?? calcFinalScore(s.homework?.max_score, 0.1, s.hints_used),
      teacherFeedback: s.teacher_feedback || '',
    });
  };

  const handleGrade = async () => {
    setSaving(true);
    try {
      await gradeSubmission(gradeTarget.id, {
        finalScore: Number(gradeForm.finalScore),
        teacherFeedback: gradeForm.teacherFeedback,
      });
      await recomputePerformance(gradeTarget.student_id);
      success('Submission graded and performance updated');
      setGradeTarget(null);
      load();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = submissions.filter((s) => {
    const matchesFilter = filter === 'pending' ? !s.graded : filter === 'graded' ? s.graded : true;
    if (!matchesFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const studentName = (s.student?.full_name || '').toLowerCase();
    const rollNumber = (s.student?.roll_number || '').toLowerCase();
    const hwTitle = (s.homework?.title || '').toLowerCase();
    const subjectName = (s.homework?.subject?.name || '').toLowerCase();
    return studentName.includes(q) || rollNumber.includes(q) || hwTitle.includes(q) || subjectName.includes(q);
  });

  return (
    <div>
      <PageHeader title="Grade Homework" subtitle="Review submissions and assign scores." icon={ClipboardCheck} />

      <div className="flex flex-col sm:flex-row gap-3 mb-4 items-stretch sm:items-center justify-between">
        <div className="flex gap-2">
          {[
            { key: 'pending', label: 'Pending' },
            { key: 'graded', label: 'Graded' },
            { key: 'all', label: 'All' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name or assignment…"
            className="block w-full rounded-lg border-0 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-sky-600"
          />
        </div>
      </div>

      {loading ? (
        <Card><CardBody><div className="py-16 text-center text-sm text-slate-400">Loading…</div></CardBody></Card>
      ) : filtered.length === 0 ? (
        <Card><CardBody><div className="py-16 text-center text-sm text-slate-400">No submissions to {filter}.</div></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((s) => (
            <Card key={s.id}>
              <CardBody>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-slate-900">{s.student?.full_name}</p>
                    <p className="text-sm text-slate-500">{s.homework?.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {s.homework?.subject?.name} · Submitted {formatDate(s.submitted_at)}
                    </p>
                  </div>
                  <Badge color={s.graded ? 'emerald' : 'amber'}>
                    {s.graded ? <><Check className="h-3 w-3" /> Graded</> : 'Pending'}
                  </Badge>
                </div>

                {s.submission_text && (
                  <div className="rounded-lg bg-slate-50 p-3 mb-3">
                    <p className="text-xs font-medium text-slate-500 mb-1">Submission</p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{s.submission_text}</p>
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                  <span>Hints used: <strong className="text-slate-700">{s.hints_used}</strong></span>
                  <span>Max score: <strong className="text-slate-700">{s.homework?.max_score}</strong></span>
                  {s.graded && (
                    <span className={scoreColor(Number(s.final_score), s.homework?.max_score || 100)}>
                      Score: <strong>{s.final_score}</strong>
                    </span>
                  )}
                </div>

                {s.graded && s.teacher_feedback && (
                  <div className="rounded-lg bg-emerald-50 p-3 mb-3">
                    <p className="text-xs font-medium text-emerald-700 mb-1">Feedback</p>
                    <p className="text-sm text-emerald-800">{s.teacher_feedback}</p>
                  </div>
                )}

                {!s.graded && (
                  <Button size="sm" onClick={() => openGrade(s)}>
                    <Star className="h-4 w-4" /> Grade Now
                  </Button>
                )}
                {s.graded && (
                  <Button size="sm" variant="secondary" onClick={() => openGrade(s)}>
                    Update Grade
                  </Button>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!gradeTarget}
        onClose={() => setGradeTarget(null)}
        title="Grade Submission"
        footer={<>
          <Button variant="secondary" onClick={() => setGradeTarget(null)}>Cancel</Button>
          <Button onClick={handleGrade} loading={saving}>Save Grade</Button>
        </>}
      >
        {gradeTarget && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-sm font-medium text-slate-900">{gradeTarget.student?.full_name}</p>
              <p className="text-xs text-slate-500">{gradeTarget.homework?.title} · Max {gradeTarget.homework?.max_score}</p>
              <p className="text-xs text-slate-500 mt-1">Hints used: {gradeTarget.hints_used} (auto-score: {calcFinalScore(gradeTarget.homework?.max_score, 0.1, gradeTarget.hints_used)})</p>
            </div>
            {gradeTarget.submission_text && (
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-500 mb-1">Submission text</p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{gradeTarget.submission_text}</p>
              </div>
            )}
            <Input
              label="Final score"
              type="number"
              min="0"
              max={gradeTarget.homework?.max_score || 100}
              value={gradeForm.finalScore}
              onChange={(e) => setGradeForm((f) => ({ ...f, finalScore: e.target.value }))}
            />
            <Textarea
              label="Teacher feedback"
              value={gradeForm.teacherFeedback}
              onChange={(e) => setGradeForm((f) => ({ ...f, teacherFeedback: e.target.value }))}
              rows={3}
              placeholder="Optional feedback for the student…"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
