import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, AlertTriangle, Info, Clock, ChevronRight, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { AppNotification } from '../../types';

export const NotificationBell: React.FC = () => {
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

  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    notifications.forEach((n) => {
      set.add(n.category || n.type);
    });
    return Array.from(set);
  }, [notifications]);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const readState = isRead(n);
      if (statusFilter === 'unread' && readState) return false;
      if (statusFilter === 'read' && !readState) return false;
      const cat = n.category || n.type;
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      return true;
    });
  }, [notifications, statusFilter, categoryFilter, isRead]);

  const roleBase = userProfile?.role ? `/${userProfile.role}` : '';

  const handleOpenNotification = async (n: AppNotification) => {
    await markAsRead(n);
    setOpen(false);
    if (n.complaintId && roleBase) {
      navigate(`${roleBase}/complaints?complaintId=${encodeURIComponent(n.complaintId)}`);
    } else if (roleBase) {
      navigate(`${roleBase}/notifications`);
    }
  };

  const priorityBadgeClass = (priority?: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-stone-100 text-stone-700 border-stone-200';
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
        aria-label={t('notifications.centreTitle')}
        title={t('notifications.centreTitle')}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-18 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 max-w-md bg-white rounded-2xl shadow-2xl border border-stone-200 z-50 overflow-hidden text-xs">
          {/* Header */}
          <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-stone-900 text-sm flex items-center space-x-2">
                <span>{t('notifications.centreTitle')}</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {unreadCount} {t('notifications.unread')}
                  </span>
                )}
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('notifications.markAllRead')}</span>
              </button>
            )}
          </div>

          {/* Filter Strip */}
          <div className="px-3 py-2 border-b border-stone-100 flex items-center justify-between gap-2 bg-white">
            <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50">
              {(['all', 'unread', 'read'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                    statusFilter === st
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {t(`notifications.filters.${st}`)}
                </button>
              ))}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-stone-200 rounded-lg px-2 py-1 text-[11px] bg-stone-50 text-stone-700 max-w-[150px]"
            >
              <option value="all">{t('common.all')}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`complaints.categories.${cat}`, t(`notifications.types.${cat}`, cat))}
                </option>
              ))}
            </select>
          </div>

          {/* List Body */}
          <div className="max-h-96 overflow-y-auto divide-y divide-stone-100">
            {loading ? (
              <div className="p-8 text-center text-stone-500">{t('common.loading')}</div>
            ) : error ? (
              <div className="p-6 text-center text-red-700 bg-red-50">{error}</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-stone-400 space-y-1">
                <Bell className="w-6 h-6 mx-auto text-stone-300" />
                <div className="font-semibold text-stone-600">{t('notifications.emptyTitle')}</div>
                <div className="text-[11px]">{t('notifications.emptySubtitle')}</div>
              </div>
            ) : (
              filtered.slice(0, 15).map((n) => {
                const readState = isRead(n);
                const { title, message } = resolveNotificationText(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void handleOpenNotification(n)}
                    className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 hover:bg-stone-50 transition-colors ${
                      readState ? 'bg-white' : 'bg-emerald-50/40'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!readState && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                        {n.priority && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase ${priorityBadgeClass(
                              n.priority
                            )}`}
                          >
                            {t(`complaints.priorities.${n.priority}`, n.priority)}
                          </span>
                        )}
                        {n.isPrivateToParent && (
                          <span className="inline-flex items-center space-x-0.5 text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.5 rounded">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{t('complaints.privateBadge')}</span>
                          </span>
                        )}
                      </div>

                      <div className="font-bold text-stone-900 truncate">{title}</div>
                      <p className="text-[11px] text-stone-600 line-clamp-2">{message}</p>

                      <div className="flex items-center space-x-2 text-[10px] text-stone-400">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatDateTime(n.createdAt)}</span>
                        {n.centreName && <span>• {n.centreName}</span>}
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-stone-400 shrink-0 mt-1" />
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
            <span className="text-[11px] text-stone-500">
              {notifications.length} {t('notifications.totalLabel')}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (roleBase) navigate(`${roleBase}/notifications`);
              }}
              className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center space-x-1"
            >
              <span>{t('notifications.viewAll')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
