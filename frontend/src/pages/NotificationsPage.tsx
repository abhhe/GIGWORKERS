import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { ApiError, apiRequest } from '../api/client';
import { NotificationItem } from '../types';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    apiRequest<{ items: NotificationItem[]; unreadCount: number }>('/api/v1/notifications')
      .then((res) => {
        setItems(res.items);
        setUnreadCount(res.unreadCount);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load notifications'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await apiRequest(`/api/v1/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiRequest('/api/v1/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-600" />
            Notifications ({unreadCount} unread)
          </h1>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading...</div>
      ) : items.length === 0 ? (
        <div className="p-8 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-xl border ${
                n.isRead ? 'bg-white border-slate-200' : 'bg-indigo-50/50 border-indigo-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900 text-sm">{n.title}</h2>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-xs">
                {n.linkUrl && (
                  <Link to={n.linkUrl} className="text-indigo-600 font-medium hover:underline">
                    View Details
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
