import { useEffect, useState } from 'react';
import { School, Plus, Trash2, Pencil } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { listClasses, createClass, updateClass, deleteClass } from '@/services/classService';
import { validateRequired, getErrorMessage } from '@/lib/utils';

export default function AdminClassesPage() {
  const { success, error } = useToast();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ name: '', section: '', academic_year: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    listClasses().then(setClasses).catch((err) => error(err.message)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ name: '', section: '', academic_year: '2025-2026' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditTarget(c);
    setForm({ name: c.name, section: c.section, academic_year: c.academic_year });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    const n = validateRequired(form.name, 'Class name');
    if (n) errs.name = n;
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      if (editTarget) {
        await updateClass(editTarget.id, form);
        success('Class updated');
      } else {
        await createClass(form);
        success('Class created');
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
      await deleteClass(deleteTarget.id);
      success('Class deleted');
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
      key: 'name', header: 'Class', sortable: true,
      render: (c) => (
        <div>
          <p className="font-medium text-slate-900">{c.name}</p>
          <p className="text-xs text-slate-500">Section {c.section || '—'}</p>
        </div>
      ),
    },
    { key: 'academic_year', header: 'Academic Year', sortable: true, render: (c) => c.academic_year || '—' },
    {
      key: 'actions', header: '', align: 'right',
      render: (c) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteTarget(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Classes"
        subtitle="Create and manage academic classes."
        icon={School}
        action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Class</Button>}
      />

      <DataTable columns={columns} data={classes} loading={loading} searchFields={['name']} searchPlaceholder="Search classes…" sortable={['name', 'academic_year']} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Class' : 'Add Class'}
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>{editTarget ? 'Save' : 'Create'}</Button>
        </>}
      >
        <div className="space-y-4">
          <Input label="Class name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} error={formErrors.name} placeholder="MCA-1" />
          <Input label="Section" value={form.section} onChange={(e) => setForm((f) => ({ ...f, section: e.target.value }))} placeholder="A" />
          <Input label="Academic year" value={form.academic_year} onChange={(e) => setForm((f) => ({ ...f, academic_year: e.target.value }))} placeholder="2025-2026" />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Class"
        message={`Delete ${deleteTarget?.name}? Students and timetable entries for this class will be affected.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
