import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Package,
  ChefHat,
  Utensils,
  FileCheck,
  MessageSquareWarning,
  Bell,
  HelpCircle
} from 'lucide-react';
import { RoleShell, RoleNavItem } from '../../components/shared/RoleShell';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';

export const TeacherLayout: React.FC = () => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const { unreadCount } = useNotifications();

  const navItems: RoleNavItem[] = [
    { to: '/teacher/dashboard', label: t('nav.teacher.overview'), icon: LayoutDashboard },
    { to: '/teacher/students', label: t('nav.teacher.students'), icon: Users },
    { to: '/teacher/attendance', label: t('nav.teacher.attendance'), icon: ClipboardCheck },
    { to: '/teacher/stock', label: t('nav.teacher.stock'), icon: Package },
    { to: '/teacher/preparation', label: t('nav.teacher.preparation'), icon: ChefHat },
    { to: '/teacher/distributions', label: t('nav.teacher.distributions'), icon: Utensils },
    { to: '/teacher/corrections', label: t('nav.teacher.corrections'), icon: FileCheck },
    { to: '/teacher/complaints', label: t('nav.teacher.complaints'), icon: MessageSquareWarning },
    { to: '/teacher/notifications', label: t('nav.teacher.notifications'), icon: Bell, badge: unreadCount },
    { to: '/teacher/help', label: t('nav.teacher.help'), icon: HelpCircle }
  ];

  return (
    <RoleShell
      roleLabel={t('roles.teacher')}
      contextBadge={userProfile?.centreName || userProfile?.centreId}
      navItems={navItems}
      theme={{
        accentBg: 'bg-teal-800',
        accentText: 'text-teal-900',
        activeNavBg: 'bg-teal-50 text-teal-950 border-teal-600',
        badgeClasses: 'bg-teal-50 text-teal-900 border-teal-300'
      }}
    />
  );
};
