import { Bell, BellOff, CheckCheck, Trash2, X } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import { unreadCount } from '../lib/notifications.js';
import { timeAgo, formatDate } from '../lib/utils.js';

const TYPE_ICONS = {
  badge: '🏅', like: '❤️', bookmark: '🔖', follow: '👥',
  draft: '📝', data: '💾', milestone: '🎉', info: 'ℹ️', answer: '💬',
  question: '❓',
};

export default function NotificationsPage({ data, actions }) {
  const notifications = data.notifications;
  const unread = unreadCount(notifications);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            Generated locally from activity in this browser — badges, follows,
            drafts and data events. Nothing is sent from a server.
            {unread > 0 && <> <strong>{unread} unread.</strong></>}
          </p>
        </div>
        {notifications.length > 0 && (
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={actions.markAllNotificationsRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all read
            </button>
            <button
              type="button"
              className="btn-outline !text-red-600 hover:!bg-red-50 dark:hover:!bg-red-500/10"
              onClick={actions.requestClearNotifications}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear all
            </button>
          </div>
        )}
      </div>

      <div className="mt-5">
        {notifications.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="No notifications yet"
            message="Earn a badge, follow a topic, or save a draft and it will show up here."
            action={<a href="#/" className="btn-primary">Browse questions</a>}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`card animate-fade-up flex items-start gap-3 p-4 ${n.read ? 'opacity-75' : 'ring-1 ring-brand-100 dark:ring-brand-500/30'}`}
              >
                <span className="text-xl" aria-hidden="true">
                  {TYPE_ICONS[n.type] || '🔔'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-800 dark:text-stone-100">
                    {n.title}
                    {!n.read && (
                      <span className="chip !bg-brand-500 !text-white">New</span>
                    )}
                  </p>
                  {n.message && (
                    <p className="mt-0.5 text-sm text-stone-600 dark:text-stone-300">{n.message}</p>
                  )}
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    {timeAgo(n.createdAt)} · {formatDate(n.createdAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {n.link && (
                      <button
                        type="button"
                        className="btn-ghost !px-2 !py-1 !text-brand-600 dark:!text-brand-200"
                        onClick={() => actions.openNotification(n)}
                      >
                        <Bell className="h-3.5 w-3.5" aria-hidden="true" /> Open
                      </button>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        className="btn-ghost !px-2 !py-1"
                        onClick={() => actions.markNotificationRead(n.id)}
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-ghost !px-2"
                  aria-label="Delete this notification"
                  title="Delete"
                  onClick={() => actions.deleteNotification(n.id)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
