import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Lock,
  Search
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { ToastBanner } from '../shared/ToastBanner';
import { AppNotification } from '../../types';

export const NotificationCenterPage: React.FC = () => {
  const { userProfile } = useAuth();
  const { t, formatDateTime } = useLanguage();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    isRead,
    markAsRead,
    markAllAsRead,
    resolveNotificationText
  } = useNotifications();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    notifications.forEach((n) => set.add(n.category || n.type));
    return Array.from(set);
  }, [notifications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      const readState = isRead(n);
      if (statusFilter === 'unread' && readState) return false;
      if (statusFilter === 'read' && !readState) return false;
      const cat = n.category || n.type;
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (q) {
        const { title, message } = resolveNotificationText(n);
        return (
          title.toLowerCase().includes(q) ||
          message.toLowerCase().includes(q) ||
          (n.centreName && n.centreName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [notifications, statusFilter, categoryFilter, search, isRead, resolveNotificationText]);

  const roleBase = userProfile?.role ? `/${userProfile.role}` : '';

  const handleOpenComplaint = async (n: AppNotification) => {
    await markAsRead(n);
    if (n.complaintId && roleBase) {
      navigate(`${roleBase}/complaints?complaintId=${encodeURIComponent(n.complaintId)}`);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <Bell className="w-5 h-5 text-emerald-700" />
            <span>{t('notifications.centreTitle')}</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                {unreadCount} {t('notifications.unread')}
              </span>
            )}
          </h2>
          <p className="text-xs text-stone-500 mt-1">{t('notifications.centreSubtitle')}</p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllAsRead()}
            className="inline-flex items-center space-x-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
          >
            <CheckCheck className="w-4 h-4" />
            <span>{t('notifications.markAllRead')}</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'unread', 'read'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                statusFilter === st
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {t(`notifications.filters.${st}`)}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-stone-300 rounded-lg px-3 py-1.5 bg-white text-xs"
          >
            <option value="all">{t('common.all')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {t(`complaints.categories.${cat}`, t(`notifications.types.${cat}`, cat))}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.search')}
            className="w-full pl-8 pr-3 py-1.5 border border-stone-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-400 space-y-1">
            <Bell className="w-8 h-8 mx-auto text-stone-300" />
            <div className="font-semibold text-stone-600">{t('notifications.emptyTitle')}</div>
            <div>{t('notifications.emptySubtitle')}</div>
          </div>
        ) : (
          filtered.map((n) => {
            const readState = isRead(n);
            const { title, message } = resolveNotificationText(n);
            const cat = n.category || n.type;

            return (
              <div
                key={n.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
                  readState ? 'bg-white' : 'bg-emerald-50/35'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-stone-900 text-sm">{title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        readState
                          ? 'bg-stone-100 text-stone-500'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {readState ? t('notifications.read') : t('notifications.unread')}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                      {t(`complaints.categories.${cat}`, t(`notifications.types.${cat}`, cat))}
                    </span>
                    {n.priority && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-50 text-amber-900 border border-amber-200">
                        {t(`complaints.priorities.${n.priority}`, n.priority)}
                      </span>
                    )}
                    {n.isPrivateToParent && (
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                        <Lock className="w-3 h-3" />
                        <span>{t('complaints.privateBadge')}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-stone-700 leading-relaxed">{message}</p>

                  <div className="text-[11px] text-stone-400 flex flex-wrap gap-3">
                    <span>{formatDateTime(n.createdAt)}</span>
                    {n.centreName && <span>• {n.centreName}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.complaintId && (
                    <button
                      type="button"
                      onClick={() => void handleOpenComplaint(n)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('notifications.openComplaint')}</span>
                    </button>
                  )}
                  {!readState && (
                    <button
                      type="button"
                      onClick={() => void markAsRead(n)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t('notifications.markRead')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
