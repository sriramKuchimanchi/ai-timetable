import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, FileText, Award, CheckCircle2, Search, CheckCheck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { listNotifications, markNotificationRead, markAllRead } from '@/services/notificationService';
import { formatDate } from '@/lib/utils';

export default function StudentNotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, homework, grade
  const [searchQuery, setSearchQuery] = useState('');

  const loadNotifs = () => {
    if (!user?.id) return;
    setLoading(true);
    listNotifications(user.id)
      .then(setNotifications)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifs();

    const handleNewNotif = () => {
      loadNotifs();
    };

    window.addEventListener('mca_notification_created', handleNewNotif);
    return () => window.removeEventListener('mca_notification_created', handleNewNotif);
  }, [user?.id]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      success('All notifications marked as read');
    } catch (err) {
      error('Failed to mark all as read');
    }
  };

  const handleNotificationClick = async (n) => {
    if (!n.read) {
      await handleMarkRead(n.id);
    }
    if (n.type === 'homework' || n.title?.toLowerCase().includes('homework')) {
      navigate('/student/homework');
    } else if (n.type === 'grade' || n.title?.toLowerCase().includes('grade')) {
      navigate('/student/history');
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'unread' && n.read) return false;
    if (filter === 'homework' && n.type !== 'homework' && !n.title?.toLowerCase().includes('homework')) return false;
    if (filter === 'grade' && n.type !== 'grade' && !n.title?.toLowerCase().includes('grade')) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (n.title || '').toLowerCase().includes(q);
      const matchMsg = (n.message || '').toLowerCase().includes(q);
      return matchTitle || matchMsg;
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications & Alerts"
        subtitle="Stay notified when new homework is assigned or grades are posted."
        icon={Bell}
        action={
          unreadCount > 0 && (
            <Button variant="secondary" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" /> Mark All Read ({unreadCount})
            </Button>
          )
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-6 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `All (${notifications.length})` },
            { key: 'unread', label: `Unread (${unreadCount})` },
            { key: 'homework', label: 'Homework Assigned' },
            { key: 'grade', label: 'Grades Posted' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts…"
            className="block w-full rounded-lg border-0 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-sky-600"
          />
        </div>
      </div>

      {loading ? (
        <Card><CardBody><p className="py-12 text-center text-sm text-slate-400">Loading notifications…</p></CardBody></Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardBody>
            <div className="py-12 text-center">
              <Bell className="mx-auto h-8 w-8 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-600">No notifications found</p>
              <p className="text-xs text-slate-400 mt-1">
                {filter !== 'all' ? 'Try changing your filter settings.' : 'You will be alerted when new homework is assigned or grades are posted.'}
              </p>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const isGrade = n.type === 'grade' || n.title?.toLowerCase().includes('grade');
            const isHw = n.type === 'homework' || n.title?.toLowerCase().includes('homework');

            return (
              <Card
                key={n.id}
                className={`transition-all cursor-pointer hover:border-sky-300 ${
                  !n.read ? 'bg-sky-50/50 border-sky-200 ring-1 ring-sky-100' : ''
                }`}
                onClick={() => handleNotificationClick(n)}
              >
                <CardBody className="!p-4 flex items-start gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${
                      isGrade ? 'bg-emerald-100 text-emerald-700' : isHw ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isGrade ? <Award className="h-5 w-5" /> : isHw ? <FileText className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <p className={`text-sm ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-800'}`}>
                          {n.title}
                        </p>
                        {!n.read && <Badge color="sky">New</Badge>}
                      </div>
                      <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(n.created_at)}</span>
                    </div>

                    <p className="text-sm text-slate-600 mb-2">{n.message}</p>

                    <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-100/60">
                      <span className="text-sky-600 hover:underline font-medium">
                        {isHw ? 'Click to view assigned homework →' : isGrade ? 'Click to view grade & feedback →' : 'View details →'}
                      </span>
                      {!n.read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkRead(n.id);
                          }}
                          className="text-slate-400 hover:text-slate-600 flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mark read
                        </button>
                      )}
                    </div>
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
