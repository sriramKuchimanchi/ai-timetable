import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS, ROLE_BADGE_STYLES } from '@/lib/constants';
import { classNames, initials } from '@/lib/utils';
import { listNotifications, markNotificationRead, markAllRead } from '@/services/notificationService';
import { useToast } from '@/components/ui/Toast';

export default function TopBar({ onMenuClick }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { info, error } = useToast();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);
  const userRef = useRef(null);

  const unread = notifications.filter((n) => !n.read).length;

  const refreshNotifs = () => {
    if (!profile?.id) return;
    listNotifications(profile.id).then(setNotifications).catch(() => {});
  };

  useEffect(() => {
    if (!profile?.id) return;
    refreshNotifs();

    // Poll every 5 seconds for new notifications
    const timer = setInterval(refreshNotifs, 5000);

    const handleNewNotif = (e) => {
      const notif = e.detail;
      if (notif && (notif.user_id === profile.id || notif.user_id === 'demo-student-id')) {
        refreshNotifs();
        if (profile.role === 'student' || profile.role === 'parent') {
          info(`🔔 Alert: ${notif.title}`);
        }
      }
    };

    window.addEventListener('mca_notification_created', handleNewNotif);
    return () => {
      clearInterval(timer);
      window.removeEventListener('mca_notification_created', handleNewNotif);
    };
  }, [profile?.id, profile?.role]);

  useEffect(() => {
    const onClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await markAllRead(profile.id);
      setNotifications((n) => n.map((x) => ({ ...x, read: true })));
    } catch (err) {
      error('Failed to mark notifications as read');
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)));
    } catch (err) {
      error('Failed to update notification');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200 h-16 flex items-center px-4 sm:px-6 gap-4">
      <button onClick={onMenuClick} className="lg:hidden text-slate-600 hover:text-slate-900">
        <Menu className="h-6 w-6" />
      </button>

      <div className="flex-1" />

      {/* Notifications */}
      <div className="relative" ref={notifRef}>
        <button
          onClick={() => setNotifOpen((o) => !o)}
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white px-1">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
        {notifOpen && (
          <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white ring-1 ring-slate-200 shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              {unread > 0 && (
                <button onClick={handleMarkAllRead} className="text-xs text-sky-600 hover:text-sky-700 font-medium">
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">No notifications</p>
              ) : (
                notifications.slice(0, 10).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      handleMarkRead(n.id);
                      if (n.type === 'homework' && profile?.role === 'student') navigate('/student/homework');
                      else if (n.type === 'grade' && profile?.role === 'student') navigate('/student/history');
                    }}
                    className={classNames(
                      'w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-3',
                      !n.read && 'bg-sky-50/40'
                    )}
                  >
                    {!n.read && <span className="mt-1.5 h-2 w-2 rounded-full bg-sky-500 shrink-0" />}
                    <div className={classNames('flex-1', n.read && 'pl-5')}>
                      <p className="text-sm font-medium text-slate-800">{n.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
            {profile?.role === 'student' && (
              <div className="p-2.5 border-t border-slate-100 bg-slate-50 text-center">
                <button
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/student/notifications');
                  }}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                >
                  View all notifications →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* User menu */}
      <div className="relative" ref={userRef}>
        <button
          onClick={() => setUserOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 transition-colors"
        >
          <div className="flex items-center justify-center h-8 w-8 rounded-full bg-sky-600 text-white text-sm font-semibold">
            {initials(profile?.full_name)}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-medium text-slate-800 leading-tight">{profile?.full_name}</p>
            <span
              className={classNames(
                'inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset',
                ROLE_BADGE_STYLES[profile?.role]
              )}
            >
              {ROLE_LABELS[profile?.role]}
            </span>
          </div>
        </button>
        {userOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white ring-1 ring-slate-200 shadow-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-sm font-medium text-slate-800">{profile?.full_name}</p>
              <p className="text-xs text-slate-500 truncate">{profile?.email}</p>
            </div>
            <button
              onClick={() => {
                setUserOpen(false);
                navigate('/profile');
              }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 border-b border-slate-100"
            >
              <UserIcon className="h-4 w-4" /> Edit Profile
            </button>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
