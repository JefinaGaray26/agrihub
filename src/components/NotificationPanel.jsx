import { useNavigate } from 'react-router-dom';
import { formatNotificationTime, notificationMeta } from '../lib/notificationUi.js';

// Dropdown shown under the bell in AppShell. All data and actions come from
// useNotifications(), so this component only renders and handles clicks.
export default function NotificationPanel({
  items,
  unreadCount,
  loading,
  error,
  busy,
  live,
  onClose,
  onRetry,
  onMarkRead,
  onMarkAllRead,
  onDelete,
}) {
  const navigate = useNavigate();

  function handleOpen(item) {
    if (!item.read_at) {
      onMarkRead(item.id);
    }

    if (item.link) {
      onClose();
      navigate(item.link);
    }
  }

  return (
    <div
      className="notification-dropdown"
      role="dialog"
      aria-label="Notifications"
    >
      <div className="notification-dropdown-header">
        <div className="notification-header-title">
          <strong>Notifications</strong>
          <span className={`notification-unread-pill ${unreadCount > 0 ? 'has-unread' : ''}`}>
            {unreadCount > 0
              ? `${unreadCount} unread`
              : 'All caught up'}
          </span>
        </div>

        <button
          type="button"
          className="notification-mark-all"
          onClick={onMarkAllRead}
          disabled={busy || unreadCount === 0}
        >
          {busy ? 'Working…' : 'Mark all as read'}
        </button>
      </div>

      <div className="notification-dropdown-body">
        {error && (
          <div className="notification-inline-error" role="alert">
            <span>{error}</span>
            <button type="button" className="notification-retry" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <div className="notification-loading" role="status">
            <span className="notification-spinner" aria-hidden="true" />
            <span>Loading notifications…</span>
          </div>
        ) : items.length === 0 ? (
          <div className="notification-empty">
            <span className="notification-empty-icon" aria-hidden="true">✦</span>
            <strong>No notifications to show</strong>
            <p>Order updates and stock alerts will appear here.</p>
          </div>
        ) : (
          <ul className="notification-list">
            {items.map((item) => {
              const meta = notificationMeta(item.type);
              const unread = !item.read_at;

              return (
                <li
                  key={item.id}
                  className={`notification-item ${unread ? 'is-unread' : ''}`}
                >
                  <button
                    type="button"
                    className="notification-item-main"
                    onClick={() => handleOpen(item)}
                  >
                    <span className="notification-item-icon" aria-hidden="true">
                      {meta.icon}
                    </span>

                    <span className="notification-item-copy">
                      <span className="notification-item-top">
                        <strong>{item.title}</strong>
                        {unread && (
                          <span
                            className="notification-unread-dot"
                            aria-label="Unread"
                          />
                        )}
                      </span>

                      {item.body && (
                        <span className="notification-item-body">{item.body}</span>
                      )}

                      <span className="notification-item-meta">
                        {meta.label} · {formatNotificationTime(item.created_at)}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="notification-item-delete"
                    aria-label={`Delete notification: ${item.title}`}
                    title="Delete"
                    disabled={busy}
                    onClick={() => onDelete(item.id)}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="notification-dropdown-footer">
        <span
          className={`notification-live-dot ${live ? 'is-live' : ''}`}
          aria-hidden="true"
        />
        <span>{live ? 'Live updates on' : 'Updates refresh automatically'}</span>
      </div>
    </div>
  );
}
