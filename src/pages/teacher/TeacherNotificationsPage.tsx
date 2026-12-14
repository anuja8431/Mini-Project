import React from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { markNotificationAsRead } from '../../services/dataService';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherNotificationsPage: React.FC = () => {
  const { notifications, centreName, error } = useTeacherData();
  const { userProfile } = useAuth();
  const { t, language, formatDateTime } = useLanguage();

  const uid = userProfile?.uid || '';

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
          <Bell className="w-5 h-5 text-teal-700" />
          <span>{t('nav.teacher.notifications')}</span>
        </h2>
        <p className="text-xs text-stone-500 mt-1">{centreName}</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">{t('common.noData')}</div>
        ) : (
          notifications.map((n) => {
            const isRead = n.read || (n.readBy && n.readBy.includes(uid));
            const localizedTitle =
              language === 'kn' && n.titleKn
                ? n.titleKn
                : language === 'hi' && n.titleHi
                ? n.titleHi
                : n.title;
            const localizedMsg =
              language === 'kn' && n.messageKn
                ? n.messageKn
                : language === 'hi' && n.messageHi
                ? n.messageHi
                : n.message;

            return (
              <div
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 text-xs ${
                  isRead ? 'bg-white' : 'bg-teal-50/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-stone-900">{localizedTitle}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isRead
                          ? 'bg-stone-100 text-stone-500'
                          : 'bg-teal-100 text-teal-800 border border-teal-200'
                      }`}
                    >
                      {isRead ? t('dashboard.parent.read') : t('dashboard.parent.unread')}
                    </span>
                  </div>
                  <p className="text-stone-600">{localizedMsg}</p>
                  <div className="text-[11px] text-stone-400">{formatDateTime(n.createdAt)}</div>
                </div>

                {!isRead && uid && (
                  <button
                    type="button"
                    onClick={() => markNotificationAsRead(n.id, uid)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-teal-300 text-teal-800 hover:bg-teal-50 shrink-0 font-semibold"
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
