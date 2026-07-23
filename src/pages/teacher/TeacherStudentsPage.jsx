import { useEffect, useState } from 'react';
import { GraduationCap, Mail, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { getTeacherByProfile } from '@/services/teacherService';
import { listStudents, createStudent, deleteStudent } from '@/services/studentService';
import { listParents } from '@/services/parentService';
import { createAccount, deleteAccount } from '@/services/adminService';
import { validateAccountForm } from '@/lib/validation';
import { initials, getErrorMessage } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function TeacherStudentsPage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [students, setStudents] = useState([]);
  const [parents, setParents] = useState([]);
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', rollNumber: '', parentId: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!user?.id) return;
    setLoading(true);
    getTeacherByProfile(user.id)
      .then((t) => {
        setTeacher(t);
        const classId = t?.class_id || 'class-1';
        return Promise.all([
          listStudents({ classId }),
          listParents(),
        ]);
      })
      .then(([sList, pList]) => {
        setStudents(sList);
        setParents(pList);
      })
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    const errs = validateAccountForm({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      role: 'student',
    });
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
        roll_number: form.rollNumber || `MCA2026-${Math.floor(Math.random() * 900 + 100)}`,
        class_id: teacher?.class_id || 'class-1',
        parent_id: form.parentId || null,
      });

      success('Student account created successfully! The student can now sign in with these credentials.');
      setModalOpen(false);
      setForm({ fullName: '', email: '', password: '', rollNumber: '', parentId: '' });
      load();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget.id, deleteTarget.profile_id);
      await deleteAccount(deleteTarget.profile_id);
      success('Student account removed');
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
            <p className="text-xs text-slate-500">{s.roll_number || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email', header: 'Email', render: (s) => (
        <span className="inline-flex items-center gap-1.5 text-slate-600"><Mail className="h-3.5 w-3.5" />{s.profile?.email}</span>
      ),
    },
    { key: 'phone', header: 'Phone', render: (s) => s.profile?.phone || '—' },
    { key: 'parent', header: 'Parent', render: (s) => s.parent?.profile?.full_name || '—' },
    {
      key: 'actions', header: '', align: 'right',
      render: (s) => (
        <button
          onClick={() => setDeleteTarget(s)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
          title="Delete student"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Students"
        subtitle={`Students in ${teacher?.class?.name || 'your class'}. Create and manage student credentials.`}
        icon={GraduationCap}
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Student
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        searchFields={['profile.full_name', 'profile.email', 'roll_number', 'class.name', 'class.section', 'class_id', 'class.id']}
        searchPlaceholder="Search students by name, roll number, or class ID…"
        sortable={['name', 'email']}
        emptyMessage="No students created yet. Click 'Add Student' to create an account."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Student Account"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateStudent} loading={saving}>Create Account</Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full name"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            error={formErrors.fullName}
            placeholder="Aarav Sharma"
          />
          <Input
            label="Email address"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={formErrors.email}
            placeholder="aarav@mca.edu"
          />
          <Input
            label="Password (set for student)"
            type="password"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            error={formErrors.password}
            placeholder="Min 6 characters"
          />
          <Input
            label="Roll Number"
            value={form.rollNumber}
            onChange={(e) => setForm((f) => ({ ...f, rollNumber: e.target.value }))}
            placeholder="MCA2026-050"
          />
          <Select
            label="Parent Link (optional)"
            value={form.parentId}
            onChange={(e) => setForm((f) => ({ ...f, parentId: e.target.value }))}
            className="sm:col-span-2"
          >
            <option value="">No parent linked</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.profile?.full_name} ({p.profile?.email})
              </option>
            ))}
          </Select>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteStudent}
        loading={deleting}
        title="Remove Student"
        message={`Remove ${deleteTarget?.profile?.full_name}? The student will no longer be able to sign in.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
