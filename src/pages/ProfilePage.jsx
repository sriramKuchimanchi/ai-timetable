import { useState } from 'react';
import { User, Mail, Phone, Save } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { ROLE_LABELS, ROLE_BADGE_STYLES } from '@/lib/constants';
import { getErrorMessage, initials, classNames } from '@/lib/utils';

export default function ProfilePage() {
  const { profile, updateProfile } = useAuth();
  const { success, error } = useToast();
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    avatar_url: profile?.avatar_url ?? '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      error('Full name is required');
      return;
    }
    setLoading(true);
    try {
      await updateProfile({
        full_name: form.full_name,
        phone: form.phone,
        avatar_url: form.avatar_url,
      });
      success('Profile updated successfully');
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="My Profile" subtitle="Update your personal information." icon={User} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardBody className="flex flex-col items-center text-center py-8">
            <div className="flex items-center justify-center h-24 w-24 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 text-white text-3xl font-bold shadow-lg">
              {initials(profile?.full_name)}
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">{profile?.full_name}</h3>
            <p className="text-sm text-slate-500">{profile?.email}</p>
            <span
              className={classNames(
                'mt-3 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                ROLE_BADGE_STYLES[profile?.role]
              )}
            >
              {ROLE_LABELS[profile?.role]}
            </span>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Full name"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="Your full name"
              />
              <Input
                label="Email address"
                value={profile?.email ?? ''}
                disabled
                hint="Email cannot be changed here."
                className="bg-slate-50"
              />
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+1 555 000 0000"
              />
              <Input
                label="Avatar URL"
                value={form.avatar_url}
                onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value }))}
                placeholder="https://…"
              />
              <div className="flex justify-end">
                <Button type="submit" loading={loading} size="md">
                  <Save className="h-4 w-4" /> Save changes
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
