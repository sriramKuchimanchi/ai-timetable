import { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2, Pencil } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { listSubjects, createSubject, updateSubject, deleteSubject } from '@/services/subjectService';
import { listTeachers } from '@/services/teacherService';
import { validateRequired, getErrorMessage } from '@/lib/utils';

export default function AdminSubjectsPage() {
  const { success, error } = useToast();
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '', teacher_id: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([listSubjects(), listTeachers()])
      .then(([s, t]) => { setSubjects(s); setTeachers(t); })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ name: '', code: '', description: '', teacher_id: '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditTarget(s);
    setForm({ name: s.name, code: s.code, description: s.description, teacher_id: s.teacher_id ?? '' });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    const n = validateRequired(form.name, 'Subject name');
    if (n) errs.name = n;
    const c = validateRequired(form.code, 'Subject code');
    if (c) errs.code = c;
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        code: form.code,
        description: form.description,
        teacher_id: form.teacher_id || null,
      };
      if (editTarget) {
        await updateSubject(editTarget.id, payload);
        success('Subject updated');
      } else {
        await createSubject(payload);
        success('Subject created');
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
      await deleteSubject(deleteTarget.id);
      success('Subject deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name', header: 'Subject', sortable: true,
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900">{s.name}</p>
          <p className="text-xs text-slate-500">{s.description}</p>
        </div>
      ),
    },
    { key: 'code', header: 'Code', sortable: true, render: (s) => <Badge color="sky">{s.code}</Badge> },
    { key: 'teacher', header: 'Assigned Teacher', render: (s) => s.teacher?.full_name || <span className="text-slate-400">Unassigned</span> },
    {
      key: 'actions', header: '', align: 'right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteTarget(s)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Subjects"
        subtitle="Create and assign subjects to teachers."
        icon={BookOpen}
        action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Subject</Button>}
      />

      <DataTable
        columns={columns}
        data={subjects}
        loading={loading}
        searchFields={['name', 'code']}
        searchPlaceholder="Search subjects…"
        sortable={['name', 'code']}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Subject' : 'Add Subject'}
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>{editTarget ? 'Save' : 'Create'}</Button>
        </>}
      >
        <div className="space-y-4">
          <Input label="Subject name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={formErrors.name} placeholder="Data Structures" />
          <Input label="Subject code" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} error={formErrors.code} placeholder="DS101" />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} placeholder="Brief description…" />
          <Select label="Assigned teacher" value={form.teacher_id} onChange={(e) => setForm((f) => ({ ...f, teacher_id: e.target.value }))}>
            <option value="">Unassigned</option>
            {teachers.map((t) => <option key={t.id} value={t.profile_id}>{t.profile?.full_name}</option>)}
          </Select>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Subject"
        message={`Delete ${deleteTarget?.name}? Homework and timetable entries for this subject will also be removed.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
