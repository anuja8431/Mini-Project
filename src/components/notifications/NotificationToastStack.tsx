import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, X, ExternalLink, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { AppNotification } from '../../types';

export const NotificationToastStack: React.FC = () => {
  const { userProfile } = useAuth();
  const { t, formatDateTime } = useLanguage();
  const { activeToasts, dismissToast, markAsRead, resolveNotificationText } = useNotifications();
  const navigate = useNavigate();

  if (activeToasts.length === 0) return null;

  const roleBase = userProfile?.role ? `/${userProfile.role}` : '';

  const handleView = async (n: AppNotification) => {
    await markAsRead(n);
    if (n.complaintId && roleBase) {
      navigate(`${roleBase}/complaints?complaintId=${encodeURIComponent(n.complaintId)}`);
    } else if (roleBase) {
      navigate(`${roleBase}/notifications`);
    }
  };

  return (
    <div
      aria-live="polite"
      className="fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2.5rem)]"
    >
      {activeToasts.map((n) => {
        // Mask sensitive private grievance details in popups on potentially shared devices
        const { title, message } = resolveNotificationText(n, { maskSensitive: true });
        const isHigh = n.priority === 'critical' || n.priority === 'high';

        return (
          <div
            key={n.id}
            className={`rounded-xl shadow-2xl border-2 bg-white overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200 ${
              isHigh ? 'border-amber-400' : 'border-emerald-500'
            }`}
          >
            <div
              className={`px-3.5 py-2 text-white flex items-center justify-between text-[11px] font-bold ${
                isHigh ? 'bg-amber-800' : 'bg-emerald-800'
              }`}
            >
              <span className="inline-flex items-center space-x-1.5">
                {isHigh ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : n.type === 'admin_escalation' ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : (
                  <Bell className="w-3.5 h-3.5" />
                )}
                <span>{t('notifications.liveAlertBadge')}</span>
              </span>
              <button
                type="button"
                onClick={() => dismissToast(n.id)}
                className="p-0.5 rounded hover:bg-white/15"
                aria-label={t('common.close')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3.5 text-xs space-y-2">
              <div className="font-bold text-stone-900">{title}</div>
              <p className="text-[11px] text-stone-600 line-clamp-2">{message}</p>
              <div className="flex items-center justify-between pt-1 border-t border-stone-100">
                <span className="text-[10px] text-stone-400">{formatDateTime(n.createdAt)}</span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => dismissToast(n.id)}
                    className="text-[11px] text-stone-500 hover:text-stone-800 font-medium"
                  >
                    {t('notifications.dismiss')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleView(n)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-semibold"
                  >
                    <span>{t('common.view')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
