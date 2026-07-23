import { useEffect, useState } from 'react';
import { UserCog, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { listTeachers, createTeacher, deleteTeacher } from '@/services/teacherService';
import { listClasses } from '@/services/classService';
import { createAccount, deleteAccount } from '@/services/adminService';
import { validateAccountForm } from '@/lib/validation';
import { getErrorMessage, initials } from '@/lib/utils';

export default function AdminTeachersPage() {
  const { success, error } = useToast();
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', employeeCode: '', classId: '', qualification: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([listTeachers(), listClasses()])
      .then(([t, c]) => { setTeachers(t); setClasses(c); })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = validateAccountForm({ fullName: form.fullName, email: form.email, password: form.password, role: 'teacher' });
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const account = await createAccount({
        email: form.email, password: form.password, fullName: form.fullName, role: 'teacher',
      });
      await createTeacher({
        profile_id: account.user?.id,
        employee_code: form.employeeCode,
        class_id: form.classId || null,
        qualification: form.qualification,
      });
      success('Teacher account created');
      setModalOpen(false);
      setForm({ fullName: '', email: '', password: '', employeeCode: '', classId: '', qualification: '' });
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
      await deleteTeacher(deleteTarget.id);
      await deleteAccount(deleteTarget.profile_id);
      success('Teacher removed');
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
      key: 'name', header: 'Teacher', sortable: true,
      render: (t) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold shrink-0">
            {initials(t.profile?.full_name)}
          </div>
          <div>
            <p className="font-medium text-slate-900">{t.profile?.full_name}</p>
            <p className="text-xs text-slate-500">{t.employee_code || 'No employee code'}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (t) => <span className="text-slate-600">{t.profile?.email}</span> },
    { key: 'class', header: 'Homeroom', render: (t) => <Badge color="violet">{t.class?.name || '—'}</Badge> },
    { key: 'qualification', header: 'Qualification', render: (t) => t.qualification || '—' },
    {
      key: 'actions', header: '', align: 'right',
      render: (t) => (
        <button onClick={() => setDeleteTarget(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors">
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Teachers"
        subtitle="Create and manage teacher accounts."
        icon={UserCog}
        action={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Teacher</Button>}
      />

      <DataTable
        columns={columns}
        data={teachers}
        loading={loading}
        searchFields={['profile.full_name', 'profile.email', 'employee_code']}
        searchPlaceholder="Search teachers…"
        sortable={['name', 'email']}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Teacher"
        size="lg"
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} loading={saving}>Create Teacher</Button>
        </>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full name" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} error={formErrors.fullName} placeholder="John Smith" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={formErrors.email} placeholder="john@mca.edu" />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={formErrors.password} placeholder="Min 6 characters" />
          <Input label="Employee code" value={form.employeeCode} onChange={(e) => setForm((f) => ({ ...f, employeeCode: e.target.value }))} placeholder="EMP-001" />
          <Select label="Homeroom class (optional)" value={form.classId} onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))}>
            <option value="">No homeroom</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
          </Select>
          <Input label="Qualification" value={form.qualification} onChange={(e) => setForm((f) => ({ ...f, qualification: e.target.value }))} placeholder="M.Tech, Ph.D" />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Teacher"
        message={`Remove ${deleteTarget?.profile?.full_name}? This deletes the account and associated data.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
