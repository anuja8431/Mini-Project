import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LogOut,
  Menu,
  X,
  LucideIcon,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSelector } from '../LanguageSelector';
import { NotificationBell } from '../notifications/NotificationBell';
import { NotificationToastStack } from '../notifications/NotificationToastStack';

export interface RoleNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
}

export interface RoleShellTheme {
  accentBg: string; // e.g. 'bg-emerald-900'
  accentText: string; // e.g. 'text-emerald-900'
  activeNavBg: string; // e.g. 'bg-emerald-50 text-emerald-900 border-emerald-700'
  badgeClasses: string; // e.g. 'bg-emerald-100 text-emerald-900 border-emerald-300'
}

interface RoleShellProps {
  roleLabel: string;
  contextBadge?: string;
  navItems: RoleNavItem[];
  theme: RoleShellTheme;
}

export const RoleShell: React.FC<RoleShellProps> = ({
  roleLabel,
  contextBadge,
  navItems,
  theme
}) => {
  const { userProfile, signOut } = useAuth();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials =
    userProfile?.displayName?.trim().charAt(0).toUpperCase() ||
    userProfile?.email?.charAt(0).toUpperCase() ||
    'U';

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col text-stone-900 overflow-x-clip">
      {/* Top Tricolor Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-orange-500 via-white to-emerald-600 sticky top-0 z-50" />

      {/* Top Header */}
      <header className="sticky top-1 z-40 bg-white border-b border-stone-200 shadow-2xs">
        <div className="px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100 shrink-0"
              aria-label={t('common.toggleNavigation')}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white border border-stone-200 p-1 flex items-center justify-center shrink-0 shadow-2xs">
              <img
                src="/images/yogya-aahar-mark.png"
                alt={t('app.name')}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 truncate">
                  {t('app.scheme')}
                </span>
                <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${theme.badgeClasses}`}>
                  {roleLabel}
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-stone-900 truncate">
                {t('app.name')}
                {contextBadge ? ` • ${contextBadge}` : ''}
              </h1>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <NotificationBell />
            <LanguageSelector />

            <div className="hidden md:flex items-center space-x-2 pl-2 border-l border-stone-200">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt={userProfile.displayName}
                  className="w-8 h-8 rounded-full border border-stone-200 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={`w-8 h-8 rounded-full ${theme.accentBg} text-white text-xs font-bold flex items-center justify-center`}>
                  {initials}
                </div>
              )}
              <div className="text-left leading-tight max-w-[160px]">
                <div className="text-xs font-semibold text-stone-900 truncate">
                  {userProfile?.displayName}
                </div>
                <div className="text-[10px] text-stone-500 truncate">{userProfile?.email}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-700 hover:text-red-700 hover:bg-red-50 border border-stone-200 transition-colors cursor-pointer"
              title={t('common.signOut')}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('common.signOut')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Body with Independent Sidebar + Content */}
      <div className="flex-1 flex relative">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-stone-200 shrink-0">
          <div className="p-4 border-b border-stone-100">
            <div className="flex items-center space-x-2 text-xs font-bold text-stone-800">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="truncate">{roleLabel}</span>
            </div>
            {contextBadge && (
              <p className="text-[11px] text-stone-500 mt-1 truncate">{contextBadge}</p>
            )}
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                      isActive
                        ? `${theme.activeNavBg} shadow-2xs`
                        : 'border-transparent text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                    }`
                  }
                >
                  <span className="flex items-center space-x-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && Number(item.badge) > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-stone-100 text-[11px] text-stone-500">
            <div className="font-semibold text-stone-700">{t('app.footerVerified')}</div>
            <div className="text-[10px] text-stone-400 mt-0.5">{t('app.footerRbac')}</div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-stone-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="w-72 max-w-[85vw] h-full bg-white shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`p-4 ${theme.accentBg} text-white flex items-center justify-between`}>
                <div>
                  <div className="text-sm font-bold">{t('app.name')}</div>
                  <div className="text-[11px] opacity-85">{roleLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                          isActive
                            ? `${theme.activeNavBg}`
                            : 'border-transparent text-stone-600 hover:bg-stone-50'
                        }`
                      }
                    >
                      <span className="flex items-center space-x-2.5">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && Number(item.badge) > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 text-rose-800">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
            <Outlet />
          </main>

          <footer className="bg-white border-t border-stone-200 py-4 px-4 sm:px-8 text-[11px] text-stone-500">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="font-semibold text-stone-700">{t('app.footerTitle')}</span>
              <span className="text-emerald-700 font-semibold">{t('app.footerAntiDiversion')}</span>
            </div>
          </footer>
        </div>
      </div>

      {/* Real-time Role-Isolated Notification Toast Popups */}
      <NotificationToastStack />
    </div>
  );
};
