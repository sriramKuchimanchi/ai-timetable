import { useEffect, useState } from 'react';
import { GraduationCap, Plus, Trash2, Mail } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { listStudents, createStudent, deleteStudent } from '@/services/studentService';
import { listClasses } from '@/services/classService';
import { listParents } from '@/services/parentService';
import { createAccount, deleteAccount } from '@/services/adminService';
import { validateAccountForm } from '@/lib/validation';
import { getErrorMessage, initials, formatDate } from '@/lib/utils';

export default function AdminStudentsPage() {
  const { success, error } = useToast();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', rollNumber: '', classId: '', parentId: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([listStudents(), listClasses(), listParents()])
      .then(([s, c, p]) => {
        setStudents(s);
        setClasses(c);
        setParents(p);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = validateAccountForm({ fullName: form.fullName, email: form.email, password: form.password, role: 'student' });
    if (!form.classId) errs.classId = 'Class is required';
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const account = await createAccount({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
        role: 'student',
      });
      await createStudent({
        profile_id: account.user?.id,
        roll_number: form.rollNumber,
        class_id: form.classId,
        parent_id: form.parentId || null,
      });
      success('Student account created');
      setModalOpen(false);
      setForm({ fullName: '', email: '', password: '', rollNumber: '', classId: '', parentId: '' });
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
      await deleteStudent(deleteTarget.id);
      await deleteAccount(deleteTarget.profile_id);
      success('Student removed');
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
      key: 'name', header: 'Student', sortable: true,
      render: (s) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold shrink-0">
            {initials(s.profile?.full_name)}
          </div>
          <div>
            <p className="font-medium text-slate-900">{s.profile?.full_name}</p>
            <p className="text-xs text-slate-500">{s.roll_number || 'No roll number'}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (s) => <span className="text-slate-600">{s.profile?.email}</span> },
    { key: 'class', header: 'Class', render: (s) => <Badge color="violet">{s.class?.name || '—'}</Badge> },
    { key: 'parent', header: 'Parent', render: (s) => s.parent?.profile?.full_name || '—' },
    { key: 'admission', header: 'Admitted', render: (s) => formatDate(s.admission_date) },
    {
      key: 'actions', header: '', align: 'right',
      render: (s) => (
        <button
          onClick={() => setDeleteTarget(s)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Students"
        subtitle="Create and manage student accounts."
        icon={GraduationCap}
        action={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Student</Button>}
      />

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        searchFields={['profile.full_name', 'profile.email', 'roll_number', 'class.name', 'class.section', 'class_id', 'class.id']}
        searchPlaceholder="Search students by name, roll number, or class ID…"
        sortable={['name', 'email']}
        emptyMessage="No students yet. Click 'Add Student' to create one."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Student"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} loading={saving}>Create Student</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full name" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} error={formErrors.fullName} placeholder="Jane Doe" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={formErrors.email} placeholder="jane@mca.edu" />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={formErrors.password} placeholder="Min 6 characters" />
          <Input label="Roll number" value={form.rollNumber} onChange={(e) => setForm((f) => ({ ...f, rollNumber: e.target.value }))} placeholder="MCA-2025-001" />
          <Select label="Class" value={form.classId} onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))} error={formErrors.classId}>
            <option value="">Select class…</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
          </Select>
          <Select label="Parent (optional)" value={form.parentId} onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}>
            <option value="">No parent linked</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.profile?.full_name}</option>)}
          </Select>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Student"
        message={`Are you sure you want to remove ${deleteTarget?.profile?.full_name}? This will delete their account and all associated data.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
