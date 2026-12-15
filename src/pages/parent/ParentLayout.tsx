import React from 'react';
import {
  Home,
  Baby,
  CalendarCheck,
  Utensils,
  HeartPulse,
  MessageSquareWarning,
  Bell,
  HelpCircle
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '../../components/shared/RoleShell';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';

export const ParentLayout: React.FC = () => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const { unreadCount } = useNotifications();

  const navItems: RoleNavItem[] = [
    { to: '/parent/dashboard', label: t('nav.parent.overview'), icon: Home },
    { to: '/parent/child', label: t('nav.parent.child'), icon: Baby },
    { to: '/parent/attendance', label: t('nav.parent.attendance'), icon: CalendarCheck },
    { to: '/parent/distributions', label: t('nav.parent.distributions'), icon: Utensils },
    { to: '/parent/nutrition', label: t('nav.parent.nutrition'), icon: HeartPulse },
    { to: '/parent/complaints', label: t('nav.parent.complaints'), icon: MessageSquareWarning },
    { to: '/parent/notifications', label: t('nav.parent.notifications'), icon: Bell, badge: unreadCount },
    { to: '/parent/help', label: t('nav.parent.help'), icon: HelpCircle }
  ];

  return (
    <RoleShell
      roleLabel={t('roles.parent')}
      contextBadge={userProfile?.centreName || userProfile?.centreId}
      navItems={navItems}
      theme={{
        accentBg: 'bg-amber-700',
        accentText: 'text-amber-900',
        activeNavBg: 'bg-amber-50 text-amber-950 border-amber-600',
        badgeClasses: 'bg-amber-50 text-amber-900 border-amber-300'
      }}
    />
  );
};
