import React from 'react';
import {
  BarChart3,
  Building2,
  Users,
  Package,
  FileSpreadsheet,
  ShieldAlert,
  Bell,
  MessageSquareWarning,
  HelpCircle
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '../../components/shared/RoleShell';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';

export const AdminLayout: React.FC = () => {
  const { t } = useLanguage();
  const { unreadCount, complaints } = useNotifications();
  const openComplaintsCount = complaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  ).length;

  const navItems: RoleNavItem[] = [
    { to: '/admin/dashboard', label: t('nav.admin.overview'), icon: BarChart3 },
    { to: '/admin/centres', label: t('nav.admin.centres'), icon: Building2 },
    { to: '/admin/users', label: t('nav.admin.users'), icon: Users },
    { to: '/admin/stock', label: t('nav.admin.stock'), icon: Package },
    { to: '/admin/reports', label: t('nav.admin.reports'), icon: FileSpreadsheet },
    {
      to: '/admin/complaints',
      label: t('nav.admin.complaints'),
      icon: MessageSquareWarning,
      badge: openComplaintsCount
    },
    {
      to: '/admin/notifications',
      label: t('nav.admin.notifications'),
      icon: Bell,
      badge: unreadCount
    },
    { to: '/admin/audit', label: t('nav.admin.audit'), icon: ShieldAlert },
    { to: '/admin/help', label: t('nav.admin.help'), icon: HelpCircle }
  ];

  return (
    <RoleShell
      roleLabel={t('roles.admin')}
      navItems={navItems}
      theme={{
        accentBg: 'bg-emerald-900',
        accentText: 'text-emerald-900',
        activeNavBg: 'bg-emerald-50 text-emerald-950 border-emerald-600',
        badgeClasses: 'bg-emerald-50 text-emerald-900 border-emerald-300'
      }}
    />
  );
};
