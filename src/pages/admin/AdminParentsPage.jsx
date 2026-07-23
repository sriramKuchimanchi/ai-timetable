import { useEffect, useState } from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import DataTable from '@/components/ui/DataTable';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { listParents, createParent, deleteParent } from '@/services/parentService';
import { createAccount, deleteAccount } from '@/services/adminService';
import { validateAccountForm } from '@/lib/validation';
import { getErrorMessage, initials } from '@/lib/utils';

export default function AdminParentsPage() {
  const { success, error } = useToast();
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', occupation: '', address: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    listParents()
      .then(setParents)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = validateAccountForm({ fullName: form.fullName, email: form.email, password: form.password, role: 'parent' });
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const account = await createAccount({
        email: form.email, password: form.password, fullName: form.fullName, role: 'parent',
      });
      await createParent({
        profile_id: account.user?.id,
        occupation: form.occupation,
        address: form.address,
      });
      success('Parent account created');
      setModalOpen(false);
      setForm({ fullName: '', email: '', password: '', occupation: '', address: '' });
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
      await deleteParent(deleteTarget.id);
      await deleteAccount(deleteTarget.profile_id);
      success('Parent removed');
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
      key: 'name', header: 'Parent', sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold shrink-0">
            {initials(p.profile?.full_name)}
          </div>
          <div>
            <p className="font-medium text-slate-900">{p.profile?.full_name}</p>
            <p className="text-xs text-slate-500">{p.occupation || '—'}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (p) => <span className="text-slate-600">{p.profile?.email}</span> },
    {
      key: 'children', header: 'Children',
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.students?.length ? p.students.map((s) => (
            <Badge key={s.id} color="emerald">{s.profile?.full_name}</Badge>
          )) : <span className="text-slate-400">No children linked</span>}
        </div>
      ),
    },
    {
      key: 'actions', header: '', align: 'right',
      render: (p) => (
        <button onClick={() => setDeleteTarget(p)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors">
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Parents"
        subtitle="Create and manage parent accounts."
        icon={Users}
        action={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Parent</Button>}
      />

      <DataTable
        columns={columns}
        data={parents}
        loading={loading}
        searchFields={['profile.full_name', 'profile.email']}
        searchPlaceholder="Search parents…"
        sortable={['name', 'email']}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Parent"
        size="lg"
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} loading={saving}>Create Parent</Button>
        </>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Full name" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} error={formErrors.fullName} placeholder="Mary Doe" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} error={formErrors.email} placeholder="mary@example.com" />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={formErrors.password} placeholder="Min 6 characters" />
          <Input label="Occupation" value={form.occupation} onChange={(e) => setForm((f) => ({ ...f, occupation: e.target.value }))} placeholder="Engineer" />
          <Input label="Address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="123 Main St" />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Parent"
        message={`Remove ${deleteTarget?.profile?.full_name}? This deletes the account.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
