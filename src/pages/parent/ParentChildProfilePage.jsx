import { useEffect, useState } from 'react';
import { User, Mail, Phone, GraduationCap, Calendar } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getParentByProfile } from '@/services/parentService';
import { initials, formatDate } from '@/lib/utils';

export default function ParentChildProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [parent, setParent] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    getParentByProfile(user.id)
      .then(setParent)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  const children = parent?.students || [];

  return (
    <div>
      <PageHeader title="Child Profile" subtitle="View your child's academic information." icon={User} />

      {children.length === 0 ? (
        <Card><CardBody><p className="py-8 text-center text-sm text-slate-400">No children linked to your account.</p></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {children.map((child) => (
            <Card key={child.id}>
              <CardHeader><CardTitle>{child.profile?.full_name}</CardTitle></CardHeader>
              <CardBody>
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white text-2xl font-bold shadow-lg">
                    {initials(child.profile?.full_name)}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">{child.profile?.full_name}</h3>
                    <Badge color="emerald" className="mt-1">{child.class?.name || 'No class'}</Badge>
                  </div>
                </div>

                <dl className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500">Email</span>
                    <span className="text-slate-900 ml-auto">{child.profile?.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500">Phone</span>
                    <span className="text-slate-900 ml-auto">{child.profile?.phone || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500">Roll No</span>
                    <span className="text-slate-900 ml-auto">{child.roll_number || '—'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500">Admitted</span>
                    <span className="text-slate-900 ml-auto">{formatDate(child.admission_date)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <User className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-500">Class</span>
                    <span className="text-slate-900 ml-auto">{child.class?.name} {child.class?.section}</span>
                  </div>
                </dl>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
