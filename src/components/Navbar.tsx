import React, { useState } from 'react';
import { useAuth, DEMO_PERSONAS } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  ShieldCheck,
  Building2,
  Users,
  GraduationCap,
  Eye,
  LogIn,
  LogOut,
  ChevronDown,
  Sparkles,
  MapPin,
  RefreshCw,
  KeyRound,
  HelpCircle,
  BookOpen
} from 'lucide-react';
import { AuthModal } from './AuthModal';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from './LanguageSelector';

export const Navbar: React.FC = () => {
  const {
    firebaseUser,
    userProfile,
    activeRole,
    isDemoMode,
    switchRole,
    signInWithGoogle,
    signOut,
    availableCentres,
    selectedCentre,
    setSelectedCentre,
    refreshData,
    isHelpOpen,
    toggleHelp
  } = useAuth();

  const { t } = useLanguage();

  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [centreDropdownOpen, setCentreDropdownOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return {
          label: t('role.admin', 'Administrator'),
          icon: ShieldCheck,
          bg: 'bg-emerald-900 text-emerald-100 border-emerald-700'
        };
      case 'teacher':
        return {
          label: t('role.teacher', 'Anganwadi Teacher'),
          icon: GraduationCap,
          bg: 'bg-teal-800 text-teal-100 border-teal-600'
        };
      case 'parent':
        return {
          label: t('role.parent', 'Parent / Community'),
          icon: Users,
          bg: 'bg-amber-800 text-amber-100 border-amber-600'
        };
      case 'officer':
        return {
          label: t('role.officer', 'Government Officer'),
          icon: Eye,
          bg: 'bg-blue-900 text-blue-100 border-blue-700'
        };
    }
  };

  const currentBadge = getRoleBadge(activeRole);
  const BadgeIcon = currentBadge.icon;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-stone-200 shadow-xs">
      {/* National Tricolor Subtle Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-orange-500 via-white to-emerald-600" />

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Emblem Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-700 flex items-center justify-center text-white font-bold shadow-xs flex-shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold tracking-wider uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {t('portal.scheme', 'ICDS • Poshan Abhiyaan')}
                </span>
                <span className="text-xs text-stone-500 hidden sm:inline">{t('portal.subtitle', 'Govt of India / State Portal')}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight leading-tight">
                {t('portal.title', 'Smart Anganwadi Food Distribution')}
              </h1>
            </div>
          </div>

          {/* Centre Switcher & Role Selector */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Centre Selector for Parent & Officer or quick inspect */}
            {(activeRole === 'parent' || activeRole === 'officer' || activeRole === 'admin') && availableCentres.length > 0 && (
              <div className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setCentreDropdownOpen(!centreDropdownOpen)}
                  className="flex items-center space-x-2 text-xs font-medium text-stone-700 bg-stone-50 hover:bg-stone-100 border border-stone-300 rounded-md px-3 py-1.5 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="max-w-[140px] truncate">
                    {selectedCentre ? selectedCentre.name : 'Select Centre'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                </button>

                {centreDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-stone-200 py-1.5 z-50 text-xs">
                    <div className="px-3 py-1 font-semibold text-stone-500 uppercase tracking-wider text-[10px]">
                      Select Anganwadi Centre
                    </div>
                    {availableCentres.map((centre) => (
                      <button
                        key={centre.id}
                        onClick={() => {
                          setSelectedCentre(centre);
                          setCentreDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 hover:bg-emerald-50 transition-colors flex flex-col ${
                          selectedCentre?.id === centre.id ? 'bg-emerald-50 font-semibold text-emerald-900' : 'text-stone-700'
                        }`}
                      >
                        <span className="truncate">{centre.name}</span>
                        <span className="text-[10px] text-stone-500">{centre.code} • {centre.taluka}, {centre.district}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Demo Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors shadow-xs ${currentBadge.bg}`}
                title="Switch Role / Persona to test permissions"
              >
                <BadgeIcon className="w-3.5 h-3.5" />
                <span>{currentBadge.label}</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-stone-200 py-2 z-50">
                  <div className="px-3 py-1 text-[11px] font-semibold text-stone-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Role-Based Views</span>
                    <span className="text-[9px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded">Live Demo</span>
                  </div>

                  {(['admin', 'teacher', 'parent', 'officer'] as UserRole[]).map((role) => {
                    const badge = getRoleBadge(role);
                    const Icon = badge.icon;
                    const isSelected = activeRole === role;
                    return (
                      <button
                        key={role}
                        onClick={() => {
                          switchRole(role);
                          setRoleDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center space-x-2.5 text-xs transition-colors ${
                          isSelected ? 'bg-emerald-50 font-semibold text-emerald-950' : 'text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <div className={`p-1 rounded ${isSelected ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div>{badge.label}</div>
                          <div className="text-[10px] text-stone-400 font-normal">
                            {role === 'admin' && 'Manage centres, teachers, audit'}
                            {role === 'teacher' && 'Log stock & daily distribution'}
                            {role === 'parent' && 'Public transparency & meals'}
                            {role === 'officer' && 'District inspection & anomaly flags'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Language Selector */}
            <LanguageSelector />

            {/* Help Center Link */}
            <button
              type="button"
              onClick={toggleHelp}
              className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors shadow-2xs ${
                isHelpOpen
                  ? 'bg-emerald-900 text-white border-emerald-950 ring-2 ring-emerald-500/40'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
              }`}
              title="Help Center: Tutorials & FAQs for Teachers & Parents"
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>{t('nav.helpCenter', 'Help Center')}</span>
              {isHelpOpen && (
                <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>

            {/* Refresh button */}
            <button
              onClick={handleRefresh}
              className="p-1.5 text-stone-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-700' : ''}`} />
            </button>

            {/* Firebase Auth Status / Login */}
            {firebaseUser ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-stone-200">
                <div
                  className="w-7 h-7 rounded-full bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center shadow-xs"
                  title={firebaseUser.email || firebaseUser.displayName || 'User'}
                >
                  {firebaseUser.displayName?.charAt(0) || firebaseUser.email?.charAt(0) || 'U'}
                </div>
                <div className="hidden lg:flex flex-col text-left text-[11px] leading-tight">
                  <span className="font-semibold text-stone-900 max-w-[120px] truncate">
                    {firebaseUser.displayName || firebaseUser.email?.split('@')[0]}
                  </span>
                  <span className="text-stone-400 text-[10px] truncate max-w-[120px]">
                    {firebaseUser.email}
                  </span>
                </div>
                <button
                  onClick={signOut}
                  className="text-stone-500 hover:text-red-700 p-1.5 rounded-md hover:bg-red-50 transition-colors"
                  title="Sign out of Firebase Auth"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 pl-2 border-l border-stone-200">
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="flex items-center space-x-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-md px-2.5 py-1.5 transition-colors shadow-2xs"
                  title="Sign in with Email or Register"
                >
                  <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t('nav.signIn', 'Sign In')}</span>
                </button>
                <button
                  onClick={signInWithGoogle}
                  className="hidden sm:flex items-center space-x-1 text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 border border-stone-300 rounded-md px-2.5 py-1.5 transition-colors shadow-2xs"
                  title="Sign in with Google"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Google</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Role Banner / Context Notification */}
      <div className="bg-stone-50 border-t border-stone-200 px-4 py-1.5 text-xs text-stone-600">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-stone-900">Current Persona:</span>
            <span className="text-stone-700">{userProfile?.displayName}</span>
            {userProfile?.centreName && (
              <span className="text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded text-[11px] font-medium">
                {userProfile.centreName}
              </span>
            )}
          </div>
          <div className="text-[11px] text-stone-500 flex items-center space-x-2">
            <span>Role Permissions Active</span>
            <span className="text-stone-300">•</span>
            <span className="text-emerald-700 font-medium">
              {activeRole === 'admin' && 'Full Administrative Access'}
              {activeRole === 'teacher' && 'Centre Stock & Distribution Authorized'}
              {activeRole === 'parent' && 'Public Transparency Read-Only Access'}
              {activeRole === 'officer' && 'District Monitoring & Inspection Read-Only'}
            </span>
          </div>
        </div>
      </div>

      {/* Email / Password Sign In & Registration Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </header>
  );
};
