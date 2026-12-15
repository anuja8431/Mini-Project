import React from 'react';
import {
  Eye,
  Building2,
  ShieldAlert,
  TrendingUp,
  MessageSquareWarning,
  Bell,
  HelpCircle
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '../../components/shared/RoleShell';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';

export const OfficerLayout: React.FC = () => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const { unreadCount, complaints } = useNotifications();
  const escalatedCount = complaints.filter(
    (c) => c.escalatedToOfficer || c.assignedToRole === 'officer'
  ).filter((c) => c.status !== 'Resolved' && c.status !== 'Closed').length;

  const navItems: RoleNavItem[] = [
    { to: '/officer/dashboard', label: t('nav.officer.overview'), icon: Eye },
    { to: '/officer/centres', label: t('nav.officer.centres'), icon: Building2 },
    { to: '/officer/anomalies', label: t('nav.officer.anomalies'), icon: ShieldAlert },
    { to: '/officer/reports', label: t('nav.officer.reports'), icon: TrendingUp },
    {
      to: '/officer/complaints',
      label: t('nav.officer.complaints'),
      icon: MessageSquareWarning,
      badge: escalatedCount
    },
    {
      to: '/officer/notifications',
      label: t('nav.officer.notifications'),
      icon: Bell,
      badge: unreadCount
    },
    { to: '/officer/help', label: t('nav.officer.help'), icon: HelpCircle }
  ];

  return (
    <RoleShell
      roleLabel={t('roles.officer')}
      contextBadge={userProfile?.district}
      navItems={navItems}
      theme={{
        accentBg: 'bg-blue-900',
        accentText: 'text-blue-900',
        activeNavBg: 'bg-blue-50 text-blue-950 border-blue-700',
        badgeClasses: 'bg-blue-50 text-blue-900 border-blue-300'
      }}
    />
  );
};
