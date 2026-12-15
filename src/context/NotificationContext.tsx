import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { AppNotification, Complaint } from '../types';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import { getReadableFirestoreError } from '../firebase';
import {
  isNotificationReadByUser,
  subscribeToComplaints,
  subscribeToRoleNotifications
} from '../services/complaintService';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead
} from '../services/dataService';

interface NotificationContextType {
  notifications: AppNotification[];
  complaints: Complaint[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  activeToasts: AppNotification[];
  dismissToast: (id: string) => void;
  markAsRead: (notification: AppNotification) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  isRead: (notification: AppNotification) => boolean;
  resolveNotificationText: (
    notification: AppNotification,
    options?: { maskSensitive?: boolean }
  ) => { title: string; message: string };
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authStatus, userProfile } = useAuth();
  const { language, t } = useLanguage();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeToasts, setActiveToasts] = useState<AppNotification[]>([]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialSettledRef = useRef(false);
  const uidRef = useRef<string>('');

  const uid = authStatus === 'authenticated' && userProfile?.active ? userProfile.uid : '';

  useEffect(() => {
    if (uidRef.current !== uid) {
      uidRef.current = uid;
      seenIdsRef.current = new Set();
      initialSettledRef.current = false;
      setActiveToasts([]);
    }

    if (!uid || !userProfile) {
      setNotifications([]);
      setComplaints([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubNotifs = subscribeToRoleNotifications(
      userProfile,
      (list) => {
        setNotifications(list);
        setLoading(false);

        if (!initialSettledRef.current) {
          // Record initial snapshot IDs without popping toasts on login / refresh / reconnect
          list.forEach((n) => seenIdsRef.current.add(n.id));
          initialSettledRef.current = true;
          return;
        }

        const freshUnread: AppNotification[] = [];
        for (const n of list) {
          if (!seenIdsRef.current.has(n.id)) {
            seenIdsRef.current.add(n.id);
            if (!isNotificationReadByUser(n, uid)) {
              freshUnread.push(n);
            }
          }
        }

        if (freshUnread.length > 0) {
          setActiveToasts((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const merged = [...freshUnread.filter((f) => !existingIds.has(f.id)), ...prev];
            return merged.slice(0, 3);
          });
        }
      },
      (err) => {
        setError(getReadableFirestoreError(err));
        setLoading(false);
      }
    );

    const unsubComplaints = subscribeToComplaints(
      userProfile,
      (list) => {
        setComplaints(list);
      },
      (err) => {
        console.warn('Complaints subscription warning:', err.message);
      }
    );

    return () => {
      unsubNotifs();
      unsubComplaints();
    };
  }, [uid, userProfile?.role, userProfile?.centreId, userProfile?.district, (userProfile?.linkedStudentIds || []).join(',')]);

  // Auto-dismiss toasts after 8 seconds
  useEffect(() => {
    if (activeToasts.length === 0) return;
    const timer = setTimeout(() => {
      setActiveToasts((prev) => prev.slice(0, -1));
    }, 8000);
    return () => clearTimeout(timer);
  }, [activeToasts]);

  const dismissToast = useCallback((id: string) => {
    setActiveToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const isRead = useCallback(
    (notification: AppNotification) => isNotificationReadByUser(notification, uid),
    [uid]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !isNotificationReadByUser(n, uid)).length,
    [notifications, uid]
  );

  const markAsRead = useCallback(
    async (notification: AppNotification) => {
      if (!uid) return;
      const isDirect =
        notification.recipientUid === uid || notification.recipientUserId === uid;
      await markNotificationAsRead(notification.id, uid, isDirect);
      setActiveToasts((prev) => prev.filter((item) => item.id !== notification.id));
    },
    [uid]
  );

  const markAllAsRead = useCallback(async () => {
    if (!uid) return;
    await markAllNotificationsAsRead(notifications, uid);
    setActiveToasts([]);
  }, [notifications, uid]);

  const resolveNotificationText = useCallback(
    (notification: AppNotification, options?: { maskSensitive?: boolean }) => {
      const maskSensitive = Boolean(options?.maskSensitive && (notification.isPrivateToParent || notification.isSensitive));
      const params: Record<string, string | number> = { ...(notification.messageParams || {}) };

      if (typeof params.category === 'string' && params.category) {
        params.categoryLabel = t(`complaints.categories.${params.category}`, params.category);
      }
      if (typeof params.status === 'string' && params.status) {
        params.statusLabel = t(`complaints.statuses.${params.status}`, params.status);
      }
      if (typeof params.priority === 'string' && params.priority) {
        params.priorityLabel = t(`complaints.priorities.${params.priority}`, params.priority);
      }
      if (typeof params.unit === 'string' && params.unit) {
        params.unitLabel = t(`stock.units.${params.unit}`, params.unit);
      }
      if (typeof params.mealType === 'string' && params.mealType) {
        params.mealTypeLabel = t(`stock.mealTypes.${params.mealType}`, params.mealType);
      }

      let title = '';
      if (notification.titleKey) {
        title = t(notification.titleKey, params);
      } else if (language === 'kn' && notification.titleKn) {
        title = notification.titleKn;
      } else if (language === 'hi' && notification.titleHi) {
        title = notification.titleHi;
      } else if (language === 'mr' && notification.titleMr) {
        title = notification.titleMr;
      } else {
        title = notification.title;
      }

      if (maskSensitive) {
        return {
          title,
          message: t('notifications.sensitiveMask', {
            centreName: notification.centreName || t('common.centre')
          })
        };
      }

      let message = '';
      if (notification.messageKey) {
        message = t(notification.messageKey, params);
      } else if (language === 'kn' && notification.messageKn) {
        message = notification.messageKn;
      } else if (language === 'hi' && notification.messageHi) {
        message = notification.messageHi;
      } else if (language === 'mr' && notification.messageMr) {
        message = notification.messageMr;
      } else {
        message = notification.message;
      }

      return { title, message };
    },
    [language, t]
  );

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        complaints,
        unreadCount,
        loading,
        error,
        activeToasts,
        dismissToast,
        markAsRead,
        markAllAsRead,
        isRead,
        resolveNotificationText
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
};
