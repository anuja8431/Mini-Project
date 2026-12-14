import React from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { useParentData } from './useParentData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { markNotificationAsRead } from '../../services/dataService';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentNotificationsPage: React.FC = () => {
  const { notifications, centre, loading, error } = useParentData();
  const { userProfile } = useAuth();
  const { t, language, formatDateTime } = useLanguage();

  const uid = userProfile?.uid || '';

  const handleMarkAllRead = async () => {
    if (!uid) return;
    const unread = notifications.filter(
      (n) => !n.read && !(n.readBy && n.readBy.includes(uid))
    );
    await Promise.all(unread.map((n) => markNotificationAsRead(n.id, uid)));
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
            <Bell className="w-5 h-5 text-amber-700" />
            <span>{t('dashboard.parent.notificationsTitle')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {t('dashboard.parent.notificationsSubtitle')} {centre?.name ? `• ${centre.name}` : ''}
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center space-x-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('dashboard.parent.markAllRead')}</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">{t('common.noData')}</div>
        ) : (
          notifications.map((n) => {
            const isRead = n.read || (n.readBy && n.readBy.includes(uid));
            const title =
              language === 'kn' && n.titleKn
                ? n.titleKn
                : language === 'hi' && n.titleHi
                ? n.titleHi
                : n.title;
            const message =
              language === 'kn' && n.messageKn
                ? n.messageKn
                : language === 'hi' && n.messageHi
                ? n.messageHi
                : n.message;

            return (
              <div
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 text-xs ${
                  isRead ? 'bg-white' : 'bg-amber-50/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-stone-900">{title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isRead
                          ? 'bg-stone-100 text-stone-500'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {isRead ? t('dashboard.parent.read') : t('dashboard.parent.unread')}
                    </span>
                  </div>
                  <p className="text-stone-600">{message}</p>
                  <div className="text-[11px] text-stone-400">{formatDateTime(n.createdAt)}</div>
                </div>

                {!isRead && uid && (
                  <button
                    type="button"
                    onClick={() => markNotificationAsRead(n.id, uid)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-amber-300 text-amber-900 hover:bg-amber-50 shrink-0 font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('dashboard.parent.markRead')}</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
