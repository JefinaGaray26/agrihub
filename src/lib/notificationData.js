// Supabase calls for the notification center.
// Row Level Security on public.notifications makes sure a signed-in user can only
// read, mark as read or delete their own rows.
import { supabase } from './supabaseClient.js';
import { NOTIFICATION_LIMIT } from './notificationUi.js';

const NOTIFICATION_COLUMNS =
  'id, user_id, type, title, body, link, order_id, product_id, metadata, read_at, created_at';

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

// Newest notifications for the bell list, plus the exact unread count.
export async function listNotifications(userId, limit = NOTIFICATION_LIMIT) {
  const client = requireClient();

  if (!userId) {
    return { items: [], unreadCount: 0 };
  }

  const [listResult, countResult] = await Promise.all([
    client
      .from('notifications')
      .select(NOTIFICATION_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit),
    client
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null),
  ]);

  if (listResult.error) throw listResult.error;
  if (countResult.error) throw countResult.error;

  return {
    items: listResult.data || [],
    unreadCount: countResult.count ?? 0,
  };
}

export async function markNotificationRead(userId, notificationId) {
  const { error } = await requireClient()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', userId)
    .is('read_at', null);

  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  const { error } = await requireClient()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null);

  if (error) throw error;
}

export async function deleteNotification(userId, notificationId) {
  const { error } = await requireClient()
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) throw error;
}

// Live updates through Supabase Realtime. The server still enforces RLS, so only
// this user's rows are delivered. Returns a function that stops the subscription.
export function subscribeToNotifications(
  userId,
  { onInsert, onUpdate, onDelete, onStatus } = {},
) {
  const client = requireClient();

  const channel = client
    .channel(`agrihub-notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onInsert?.(payload.new),
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => onUpdate?.(payload.new),
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'notifications',
      },
      (payload) => {
        if (payload.old && payload.old.user_id && payload.old.user_id !== userId) return;
        onDelete?.(payload.old);
      },
    )
    .subscribe((status) => onStatus?.(status));

  return () => {
    client.removeChannel(channel);
  };
}
