import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { getMockStore, setMockStore, INITIAL_NOTIFICATIONS } from '@/lib/mockData';

export async function listNotifications(userId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    return getMockStore('notifications', INITIAL_NOTIFICATIONS);
  }
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function markNotificationRead(id) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('notifications', INITIAL_NOTIFICATIONS);
    const updated = list.map((n) => (n.id === id ? { ...n, read: true } : n));
    setMockStore('notifications', updated);
    return updated.find((n) => n.id === id);
  }
  const { data, error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markAllRead(userId) {
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('notifications', INITIAL_NOTIFICATIONS);
    setMockStore(
      'notifications',
      list.map((n) => ({ ...n, read: true }))
    );
    return;
  }
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

export async function createNotification({ userId, title, message, type = 'info' }) {
  let newNotif = null;
  if (!isSupabaseConfigured || localStorage.getItem('mca_demo_role')) {
    const list = getMockStore('notifications', INITIAL_NOTIFICATIONS);
    newNotif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      user_id: userId,
      title,
      message,
      type,
      read: false,
      created_at: new Date().toISOString(),
    };
    setMockStore('notifications', [newNotif, ...list]);
  } else {
    const { data, error } = await supabase
      .from('notifications')
      .insert({ user_id: userId, title, message, type })
      .select()
      .single();
    if (error) throw error;
    newNotif = data;
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mca_notification_created', { detail: newNotif }));
  }

  return newNotif;
}
