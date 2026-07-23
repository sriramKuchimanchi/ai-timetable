import { useEffect, useState } from 'react';
import { FileText, Lightbulb, Send, Eye, CheckCircle2, Clock, XCircle, ChevronLeft, Sparkles, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { listHomework, listSubmissions, getSubmissionForStudent, submitHomework } from '@/services/homeworkService';
import { formatDate, daysUntil, isOverdue, calcFinalScore, scoreColor } from '@/lib/utils';

export default function StudentHomeworkPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [homework, setHomework] = useState([]);
  const [allSubmissions, setAllSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [subLoading, setSubLoading] = useState(false);
  const [submitModal, setSubmitModal] = useState(false);
  const [submitForm, setSubmitForm] = useState({ submissionText: '', hintsUsed: 0, revealedHints: [] });
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([listHomework(), listSubmissions({ studentId: user.id })])
      .then(([hw, subs]) => {
        setHomework(hw);
        setAllSubmissions(subs);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openHomework = async (h) => {
    setSelected(h);
    setSubLoading(true);
    setSubmitForm({ submissionText: '', hintsUsed: 0, revealedHints: [] });
    try {
      const sub = await getSubmissionForStudent(h.id, user.id);
      setSubmission(sub);
      if (sub) {
        setSubmitForm({
          submissionText: sub.submission_text || '',
          hintsUsed: sub.hints_used || 0,
          revealedHints: (h.hints || []).slice(0, sub.hints_used || 0).map((x) => x.id),
        });
      }
    } catch (err) {
      error(err.message);
    } finally {
      setSubLoading(false);
    }
  };

  const revealHint = (hint) => {
    if (submitForm.revealedHints.includes(hint.id)) return;
    const newRevealed = [...submitForm.revealedHints, hint.id];
    setSubmitForm((f) => ({
      ...f,
      revealedHints: newRevealed,
      hintsUsed: newRevealed.length,
    }));
  };

  const handleQuickComplete = async (e, h) => {
    if (e) e.stopPropagation();

    const existingSub = allSubmissions.find((s) => s.homework_id === h.id);
    if (existingSub) return;

    setTogglingId(h.id);
    try {
      const newSubm = await submitHomework({
        homeworkId: h.id,
        submissionText: 'Completed via quick action',
        hintsUsed: 0,
      });

      // Subtle celebratory animation
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'],
      });

      // Update state in real-time
      setAllSubmissions((prev) => [newSubm, ...prev.filter((s) => s.homework_id !== h.id)]);
      if (selected && selected.id === h.id) {
        setSubmission(newSubm);
      }

      success('🎉 Assignment marked as complete! Great job!');
    } catch (err) {
      error(err.message || 'Failed to complete assignment');
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async () => {
    if (!submitForm.submissionText.trim()) {
      error('Please write your submission before submitting.');
      return;
    }
    setSaving(true);
    try {
      await submitHomework({
        homeworkId: selected.id,
        submissionText: submitForm.submissionText,
        hintsUsed: submitForm.hintsUsed,
      });

      // Celebratory animation
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });

      success('🎉 Homework submitted successfully!');
      setSubmitModal(false);
      openHomework(selected);
      load();
    } catch (err) {
      error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const penaltyPerHint = Number(selected?.penalty_per_hint || 0.1);
  const projectedScore = calcFinalScore(selected?.max_score, penaltyPerHint, submitForm.hintsUsed);

  if (selected) {
    const sortedHints = [...(selected.hints || [])].sort((a, b) => a.order_index - b.order_index);
    const submitted = !!submission;
    const graded = submission?.graded;

    return (
      <div>
        <button onClick={() => setSelected(null)} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 mb-4">
          <ChevronLeft className="h-4 w-4" /> Back to homework list
        </button>

        <PageHeader
          title={selected.title}
          subtitle={`${selected.subject?.name} · ${selected.class?.name} · Due ${formatDate(selected.due_date)}`}
          icon={FileText}
          action={
            submission?.graded ? (
              <Badge color="emerald"><CheckCircle2 className="h-3.5 w-3.5" /> Graded: {submission.final_score}/{selected.max_score}</Badge>
            ) : submission ? (
              <Badge color="amber"><Clock className="h-3.5 w-3.5" /> Submitted — awaiting grading</Badge>
            ) : isOverdue(selected.due_date) ? (
              <Badge color="rose"><XCircle className="h-3.5 w-3.5" /> Overdue</Badge>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={(e) => handleQuickComplete(e, selected)}
                  loading={togglingId === selected.id}
                  className="!text-emerald-700 !bg-emerald-50 hover:!bg-emerald-100 !border-emerald-200"
                >
                  <Sparkles className="h-4 w-4 text-emerald-600" /> Quick Complete
                </Button>
                <Button onClick={() => setSubmitModal(true)}><Send className="h-4 w-4" /> Submit</Button>
              </div>
            )
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle>Instructions</CardTitle></CardHeader>
              <CardBody>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{selected.description || 'No additional instructions.'}</p>
                <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-500">
                  <span>Max score: <strong className="text-slate-700">{selected.max_score}</strong></span>
                  <span>Penalty per hint: <strong className="text-slate-700">{Math.round(penaltyPerHint * 100)}%</strong></span>
                  <span>Hints available: <strong className="text-slate-700">{sortedHints.length}</strong></span>
                </div>
              </CardBody>
            </Card>

            {submission && (
              <Card>
                <CardHeader><CardTitle>Your Submission</CardTitle></CardHeader>
                <CardBody>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{submission.submission_text || '(no text)'}</p>
                  <div className="flex gap-4 mt-4 text-xs text-slate-500">
                    <span>Hints used: <strong className="text-slate-700">{submission.hints_used}</strong></span>
                    <span>Submitted: <strong className="text-slate-700">{formatDate(submission.submitted_at)}</strong></span>
                    {graded && <span className={scoreColor(Number(submission.final_score), selected.max_score)}>Score: <strong>{submission.final_score}</strong></span>}
                  </div>
                  {graded && submission.teacher_feedback && (
                    <div className="mt-4 rounded-lg bg-emerald-50 p-3">
                      <p className="text-xs font-medium text-emerald-700 mb-1">Teacher Feedback</p>
                      <p className="text-sm text-emerald-800">{submission.teacher_feedback}</p>
                    </div>
                  )}
                </CardBody>
              </Card>
            )}
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-500" /> Hints</CardTitle>
              </CardHeader>
              <CardBody className="space-y-3">
                <p className="text-xs text-slate-500">
                  Using hints reduces your final score by {Math.round(penaltyPerHint * 100)}% each. Use them wisely!
                </p>
                {subLoading ? (
                  <p className="text-sm text-slate-400 text-center py-4">Loading…</p>
                ) : sortedHints.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No hints for this homework.</p>
                ) : (
                  sortedHints.map((hint, i) => {
                    const revealed = submitForm.revealedHints.includes(hint.id);
                    return (
                      <div key={hint.id} className={`rounded-lg p-3 ring-1 ${revealed ? 'bg-amber-50 ring-amber-200' : 'bg-slate-50 ring-slate-200'}`}>
                        {revealed ? (
                          <>
                            <p className="text-xs font-medium text-amber-700 mb-1">Hint {i + 1}</p>
                            <p className="text-sm text-amber-900">{hint.content}</p>
                          </>
                        ) : (
                          <button
                            onClick={() => revealHint(hint)}
                            disabled={graded}
                            className="w-full flex items-center gap-2 text-sm text-slate-500 hover:text-amber-700 disabled:opacity-50"
                          >
                            <Eye className="h-4 w-4" /> Reveal hint {i + 1} (-{Math.round(penaltyPerHint * 100)}%)
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                {submitForm.hintsUsed > 0 && !graded && (
                  <div className="rounded-lg bg-sky-50 p-3 text-center">
                    <p className="text-xs text-slate-600">Projected score</p>
                    <p className="text-2xl font-bold text-sky-700">{projectedScore}/{selected.max_score}</p>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>

        <Modal
          open={submitModal}
          onClose={() => setSubmitModal(false)}
          title="Submit Homework"
          size="lg"
          footer={<>
            <Button variant="secondary" onClick={() => setSubmitModal(false)}>Cancel</Button>
            <Button onClick={handleSubmit} loading={saving}><Send className="h-4 w-4" /> Submit</Button>
          </>}
        >
          <div className="space-y-4">
            <div className="rounded-lg bg-sky-50 p-3 flex items-center justify-between text-sm">
              <span className="text-slate-600">Hints used: <strong className="text-slate-900">{submitForm.hintsUsed}</strong></span>
              <span className="text-slate-600">Projected score: <strong className="text-sky-700">{projectedScore}/{selected.max_score}</strong></span>
            </div>
            <Textarea
              label="Your answer"
              value={submitForm.submissionText}
              onChange={(e) => setSubmitForm((f) => ({ ...f, submissionText: e.target.value }))}
              rows={6}
              placeholder="Write your submission here…"
            />
            <p className="text-xs text-slate-500">
              You can resubmit until the teacher grades your work. Once graded, the submission is locked.
            </p>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Homework" subtitle="Your assigned homework. Click to view and submit." icon={FileText} />

      {loading ? (
        <Card><CardBody><div className="py-16 text-center text-sm text-slate-400">Loading…</div></CardBody></Card>
      ) : homework.length === 0 ? (
        <Card><CardBody><p className="py-8 text-center text-sm text-slate-400">No homework assigned to your class yet.</p></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {homework.map((h) => {
            const sub = allSubmissions.find((s) => s.homework_id === h.id);
            const due = daysUntil(h.due_date);
            const isCompleted = !!sub;

            return (
              <Card key={h.id} className="hover:shadow-md transition-shadow cursor-pointer relative group" onClick={() => openHomework(h)}>
                <CardBody className="flex flex-col h-full justify-between">
                  <div>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {/* Quick-action checkbox */}
                        <button
                          type="button"
                          onClick={(e) => handleQuickComplete(e, h)}
                          disabled={isCompleted || togglingId === h.id}
                          title={isCompleted ? 'Assignment completed' : 'Quick check as complete'}
                          className={`relative flex items-center justify-center h-6 w-6 rounded-full border-2 transition-all ${
                            isCompleted
                              ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                              : 'border-slate-300 hover:border-emerald-500 hover:bg-emerald-50 text-slate-300 hover:text-emerald-500'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                          {togglingId === h.id && (
                            <span className="absolute inset-0 rounded-full animate-ping bg-emerald-400 opacity-75"></span>
                          )}
                        </button>
                        <Badge color="sky">{h.subject?.name}</Badge>
                      </div>

                      {sub?.graded ? (
                        <Badge color="emerald"><CheckCircle2 className="h-3 w-3" /> {sub.final_score}/{h.max_score}</Badge>
                      ) : sub ? (
                        <Badge color="amber"><Clock className="h-3 w-3" /> Submitted</Badge>
                      ) : isOverdue(h.due_date) ? (
                        <Badge color="rose"><XCircle className="h-3 w-3" /> Overdue</Badge>
                      ) : (
                        <Badge color={due <= 1 ? 'rose' : 'slate'}>{due === 0 ? 'Today' : `${due}d left`}</Badge>
                      )}
                    </div>

                    <h3 className="font-semibold text-slate-900 mb-1">{h.title}</h3>
                    <p className="text-sm text-slate-500 line-clamp-2 mb-3">{h.description || 'No description'}</p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                      <span className="inline-flex items-center gap-1"><Lightbulb className="h-3.5 w-3.5" /> {h.hints?.length || 0} hints</span>
                      <span>Due {formatDate(h.due_date)}</span>
                    </div>

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={(e) => handleQuickComplete(e, h)}
                        disabled={togglingId === h.id}
                        className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium text-xs transition-colors border border-emerald-200/60"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Quick Mark Complete
                      </button>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
