import { useEffect, useState } from 'react';
import { ClipboardList, Plus, Trash2, Pencil, Lightbulb, Calendar } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import {
  listHomework, createHomework, updateHomework, deleteHomework,
  addHint, deleteHint,
} from '@/services/homeworkService';
import { listSubjects } from '@/services/subjectService';
import { listClasses } from '@/services/classService';
import { validateHomeworkForm } from '@/lib/validation';
import { getErrorMessage, formatDate, daysUntil, isOverdue, calcFinalScore } from '@/lib/utils';

export default function TeacherHomeworkPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [homework, setHomework] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [hintsTarget, setHintsTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', subjectId: '', classId: '', dueDate: '', maxScore: 100, penaltyPerHint: 0.1 });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [newHint, setNewHint] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([listHomework({ teacherId: user.id }), listSubjects(), listClasses()])
      .then(([hw, s, c]) => { setHomework(hw); setSubjects(s); setClasses(c); })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (user?.id) load(); }, [user?.id]);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ title: '', description: '', subjectId: '', classId: '', dueDate: '', maxScore: 100, penaltyPerHint: 0.1 });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditTarget(h);
    setForm({
      title: h.title, description: h.description, subjectId: h.subject_id, classId: h.class_id,
      dueDate: h.due_date, maxScore: h.max_score, penaltyPerHint: Number(h.penalty_per_hint),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateHomeworkForm(form);
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        subject_id: form.subjectId,
        class_id: form.classId,
        teacher_id: user.id,
        due_date: form.dueDate,
        max_score: Number(form.maxScore),
        penalty_per_hint: Number(form.penaltyPerHint),
      };
      if (editTarget) {
        await updateHomework(editTarget.id, payload);
        success('Homework updated');
      } else {
        await createHomework(payload);
        success('Homework created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteHomework(deleteTarget.id);
      success('Homework deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleAddHint = async () => {
    if (!newHint.trim()) return;
    try {
      const nextIndex = (hintsTarget.hints?.length || 0) + 1;
      await addHint(hintsTarget.id, { orderIndex: nextIndex, content: newHint.trim() });
      const updated = { ...hintsTarget, hints: [...(hintsTarget.hints || []), { id: Date.now(), order_index: nextIndex, content: newHint.trim() }] };
      setHintsTarget(updated);
      setNewHint('');
      success('Hint added');
      load();
    } catch (err) {
      error(getErrorMessage(err));
    }
  };

  const handleDeleteHint = async (hintId) => {
    try {
      await deleteHint(hintId);
      const updated = { ...hintsTarget, hints: hintsTarget.hints.filter((h) => h.id !== hintId) };
      setHintsTarget(updated);
      success('Hint removed');
      load();
    } catch (err) {
      error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'title', header: 'Homework', sortable: true,
      render: (h) => (
        <div>
          <p className="font-medium text-slate-900">{h.title}</p>
          <p className="text-xs text-slate-500 line-clamp-1">{h.description}</p>
        </div>
      ),
    },
    { key: 'subject', header: 'Subject', render: (h) => <Badge color="sky">{h.subject?.name}</Badge> },
    { key: 'class', header: 'Class', render: (h) => <Badge color="violet">{h.class?.name}</Badge> },
    {
      key: 'due', header: 'Due Date', sortable: true,
      render: (h) => (
        <div>
          <p className="text-sm text-slate-700">{formatDate(h.due_date)}</p>
          <p className={`text-xs ${isOverdue(h.due_date) ? 'text-rose-500' : 'text-slate-400'}`}>
            {isOverdue(h.due_date) ? 'Overdue' : `${daysUntil(h.due_date)} days left`}
          </p>
        </div>
      ),
    },
    {
      key: 'hints', header: 'Hints',
      render: (h) => (
        <button onClick={() => setHintsTarget(h)} className="inline-flex items-center gap-1 text-amber-600 hover:text-amber-700">
          <Lightbulb className="h-4 w-4" />
          <span className="text-sm font-medium">{h.hints?.length || 0}</span>
        </button>
      ),
    },
    {
      key: 'submissions', header: 'Subs',
      render: (h) => <span className="text-sm text-slate-600">{h.submissions?.length || 0}</span>,
    },
    {
      key: 'actions', header: '', align: 'right',
      render: (h) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => openEdit(h)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteTarget(h)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Homework"
        subtitle="Create homework, add hints, and track submissions."
        icon={ClipboardList}
        action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Homework</Button>}
      />

      <DataTable
        columns={columns}
        data={homework}
        loading={loading}
        searchFields={['title', 'description']}
        searchPlaceholder="Search homework…"
        sortable={['title', 'due']}
        filters={[
          {
            key: 'subject_id', label: 'All subjects',
            options: subjects.map((s) => ({ value: s.id, label: s.name })),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Homework' : 'Add Homework'}
        size="lg"
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>{editTarget ? 'Save' : 'Create'}</Button>
        </>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Input label="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={formErrors.title} placeholder="Assignment title" />
          </div>
          <div className="sm:col-span-2">
            <Textarea label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} placeholder="Instructions for students…" />
          </div>
          <Select label="Subject" value={form.subjectId} onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))} error={formErrors.subjectId}>
            <option value="">Select subject…</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select label="Class" value={form.classId} onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))} error={formErrors.classId}>
            <option value="">Select class…</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Input label="Due date" type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} error={formErrors.dueDate} />
          <Input label="Max score" type="number" min="1" value={form.maxScore} onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))} error={formErrors.maxScore} />
          <div className="sm:col-span-2">
            <Input
              label="Penalty per hint used"
              type="number" step="0.05" min="0" max="1"
              value={form.penaltyPerHint}
              onChange={(e) => setForm((f) => ({ ...f, penaltyPerHint: e.target.value }))}
              error={formErrors.penaltyPerHint}
              hint="e.g. 0.1 means each hint used reduces the score by 10%."
            />
          </div>
          {form.maxScore && form.penaltyPerHint && (
            <div className="sm:col-span-2 rounded-lg bg-sky-50 ring-1 ring-sky-100 p-3 text-xs text-sky-800">
              Score preview: 0 hints = {calcFinalScore(Number(form.maxScore), Number(form.penaltyPerHint), 0)} pts ·
              1 hint = {calcFinalScore(Number(form.maxScore), Number(form.penaltyPerHint), 1)} pts ·
              3 hints = {calcFinalScore(Number(form.maxScore), Number(form.penaltyPerHint), 3)} pts
            </div>
          )}
        </div>
      </Modal>

      {/* Hints modal */}
      <Modal
        open={!!hintsTarget}
        onClose={() => setHintsTarget(null)}
        title={`Hints — ${hintsTarget?.title || ''}`}
        size="lg"
      >
        <div className="space-y-3">
          {hintsTarget?.hints?.length ? (
            [...hintsTarget.hints].sort((a, b) => a.order_index - b.order_index).map((h, i) => (
              <div key={h.id} className="flex items-start gap-3 rounded-lg bg-amber-50 ring-1 ring-amber-100 p-3">
                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-amber-500 text-white text-xs font-bold shrink-0">{i + 1}</span>
                <p className="flex-1 text-sm text-amber-900">{h.content}</p>
                <button onClick={() => handleDeleteHint(h.id)} className="text-amber-400 hover:text-rose-600 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400 text-center py-4">No hints added yet. Students who use no hints get the full score.</p>
          )}
          <div className="flex gap-2 pt-2 border-t border-slate-100">
            <Input
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="Type a hint and press Add…"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddHint())}
            />
            <Button onClick={handleAddHint} disabled={!newHint.trim()}><Plus className="h-4 w-4" /> Add</Button>
          </div>
          {hintsTarget && (
            <p className="text-xs text-slate-500 pt-2">
              Each hint a student reveals reduces their score by {Math.round(Number(hintsTarget.penalty_per_hint) * 100)}%.
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Homework"
        message={`Delete "${deleteTarget?.title}"? All hints and submissions will be removed.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
