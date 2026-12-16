import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyDbError } from '../lib/dbErrors.js';
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from '../lib/notificationData.js';
import { mergeNotification, NOTIFICATION_LIMIT } from '../lib/notificationUi.js';

const EMPTY_STATE = { items: [], unreadCount: 0, loading: true, error: '' };

// One shared state for the bell: list, unread count, loading/error, plus the
// actions the panel needs. Live updates arrive through Supabase Realtime.
export function useNotifications(userId) {
  const [state, setState] = useState(EMPTY_STATE);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);

  const requestRef = useRef(0);
  const userIdRef = useRef(userId);
  userIdRef.current = userId;

  const refresh = useCallback(async () => {
    const currentUserId = userIdRef.current;
    if (!currentUserId) return;

    const requestId = ++requestRef.current;

    try {
      const result = await listNotifications(currentUserId, NOTIFICATION_LIMIT);
      if (requestRef.current !== requestId) return;

      setState({
        items: result.items,
        unreadCount: result.unreadCount,
        loading: false,
        error: '',
      });
    } catch (error) {
      if (requestRef.current !== requestId) return;
      setState((prev) => ({
        ...prev,
        loading: false,
        error: friendlyDbError(error),
      }));
    }
  }, []);

  // Load when the user changes and keep a realtime subscription open.
  useEffect(() => {
    if (!userId) {
      setState(EMPTY_STATE);
      setLive(false);
      return undefined;
    }

    let active = true;

    setState(EMPTY_STATE);
    refresh();

    const unsubscribe = subscribeToNotifications(userId, {
      onInsert: (row) => {
        if (!active || !row || !row.id) return;

        setState((prev) => {
          // A reconnect can resend an event. Ignore ids we already show.
          if (prev.items.some((item) => item.id === row.id)) return prev;

          return {
            ...prev,
            items: mergeNotification(prev.items, row, NOTIFICATION_LIMIT),
            unreadCount: row.read_at ? prev.unreadCount : prev.unreadCount + 1,
            error: '',
          };
        });
      },
      onUpdate: (row) => {
        if (!active || !row || !row.id) return;

        setState((prev) => {
          const existing = prev.items.find((item) => item.id === row.id);
          if (!existing) return prev;

          const wasUnread = !existing.read_at;
          const isUnread = !row.read_at;
          let unreadCount = prev.unreadCount;

          if (wasUnread && !isUnread) unreadCount = Math.max(0, unreadCount - 1);
          if (!wasUnread && isUnread) unreadCount += 1;

          return {
            ...prev,
            items: prev.items.map((item) =>
              item.id === row.id ? { ...item, ...row } : item,
            ),
            unreadCount,
          };
        });
      },
      onDelete: (row) => {
        if (!active || !row || !row.id) return;

        setState((prev) => {
          const existing = prev.items.find((item) => item.id === row.id);
          if (!existing) return prev;

          return {
            ...prev,
            items: prev.items.filter((item) => item.id !== row.id),
            unreadCount: existing.read_at
              ? prev.unreadCount
              : Math.max(0, prev.unreadCount - 1),
          };
        });
      },
      onStatus: (status) => {
        if (active) setLive(status === 'SUBSCRIBED');
      },
    });

    return () => {
      active = false;
      setLive(false);
      unsubscribe();
    };
  }, [userId, refresh]);

  // Catch up when the tab comes back to the front.
  useEffect(() => {
    if (!userId) return undefined;

    function handleFocus() {
      refresh();
    }

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [userId, refresh]);

  const markRead = useCallback(
    async (notificationId) => {
      const currentUserId = userIdRef.current;
      if (!currentUserId || !notificationId) return;

      try {
        await markNotificationRead(currentUserId, notificationId);

        setState((prev) => {
          const target = prev.items.find((item) => item.id === notificationId);
          if (!target || target.read_at) return prev;

          const readAt = new Date().toISOString();
          return {
            ...prev,
            items: prev.items.map((item) =>
              item.id === notificationId ? { ...item, read_at: readAt } : item,
            ),
            unreadCount: Math.max(0, prev.unreadCount - 1),
            error: '',
          };
        });
      } catch (error) {
        setState((prev) => ({ ...prev, error: friendlyDbError(error) }));
      }
    },
    [],
  );

  const markAllRead = useCallback(async () => {
    const currentUserId = userIdRef.current;
    if (!currentUserId) return;

    setBusy(true);

    try {
      await markAllNotificationsRead(currentUserId);
      const readAt = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.read_at ? item : { ...item, read_at: readAt },
        ),
        unreadCount: 0,
        error: '',
      }));
    } catch (error) {
      setState((prev) => ({ ...prev, error: friendlyDbError(error) }));
    } finally {
      setBusy(false);
    }
  }, []);

  const remove = useCallback(async (notificationId) => {
    const currentUserId = userIdRef.current;
    if (!currentUserId || !notificationId) return;

    setBusy(true);

    try {
      await deleteNotification(currentUserId, notificationId);

      setState((prev) => {
        const target = prev.items.find((item) => item.id === notificationId);

        return {
          ...prev,
          items: prev.items.filter((item) => item.id !== notificationId),
          unreadCount:
            target && !target.read_at
              ? Math.max(0, prev.unreadCount - 1)
              : prev.unreadCount,
          error: '',
        };
      });
    } catch (error) {
      setState((prev) => ({ ...prev, error: friendlyDbError(error) }));
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    ...state,
    busy,
    live,
    refresh,
    markRead,
    markAllRead,
    remove,
  };
}
