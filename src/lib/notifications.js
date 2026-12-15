/**
 * Locally generated notifications. Every notification corresponds to an
 * event that actually happened in this browser (badge earned, your post
 * liked/bookmarked by you, follow, import/export/reset, draft restored).
 * Nothing is fetched from a server — there is no server.
 */
import { makeId } from './utils.js';

export const MAX_NOTIFICATIONS = 100;

export function makeNotification({ type, title, message, link = '' }) {
  return {
    id: makeId('notif'),
    type: String(type || 'info').slice(0, 40),
    title: String(title || '').slice(0, 120),
    message: String(message || '').slice(0, 300),
    link: typeof link === 'string' && link.startsWith('#/') ? link.slice(0, 200) : '',
    read: false,
    createdAt: new Date().toISOString(),
  };
}

/** Prepend a notification, capped so storage cannot grow unbounded. */
export function addNotification(notifications, notification) {
  return [notification, ...(notifications || [])].slice(0, MAX_NOTIFICATIONS);
}

export function unreadCount(notifications) {
  return (notifications || []).filter((n) => !n.read).length;
}

export function markRead(notifications, id) {
  return (notifications || []).map((n) => (n.id === id ? { ...n, read: true } : n));
}

export function markAllRead(notifications) {
  return (notifications || []).map((n) => ({ ...n, read: true }));
}

export function clearNotifications() {
  return [];
}

export function removeNotification(notifications, id) {
  return (notifications || []).filter((n) => n.id !== id);
}
