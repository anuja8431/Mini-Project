import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, LogOut, ArrowRight } from 'lucide-react';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';

export const UnauthorizedPage: React.FC = () => {
  const { authStatus, firebaseUser, userProfile, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const email = firebaseUser?.email || userProfile?.email || t('common.unknown');

  let message = t('auth.unauthorizedRole');
  if (authStatus === 'unauthorized_inactive') {
    message = t('auth.unauthorizedInactive', { email });
  } else if (authStatus === 'unauthorized_unknown') {
    message = t('auth.unauthorizedUnknown', { email });
  } else if (authStatus === 'unauthorized_unverified') {
    message = t('auth.unverifiedEmail');
  } else if (authStatus === 'unauthorized_permission') {
    message = t('auth.permissionError');
  } else if (authStatus === 'auth_network_error') {
    message = t('auth.networkError');
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col">
      <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-white to-emerald-600" />
      <header className="bg-white border-b border-stone-200 px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <img
            src="/images/yogya-aahar-logo.png"
            alt={t('app.name')}
            className="h-9 w-auto object-contain"
          />
        </div>
        <LanguageSelector />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-red-200 overflow-hidden">
          <div className="bg-red-800 text-white px-6 py-5 flex items-center space-x-3">
            <div className="p-2 bg-red-700 rounded-xl">
              <ShieldAlert className="w-6 h-6 text-red-100" />
            </div>
            <div>
              <h1 className="text-base font-bold">{t('auth.unauthorizedTitle')}</h1>
              <p className="text-xs text-red-200">{email}</p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">{message}</p>

            <div className="flex flex-col gap-2.5">
              {authStatus === 'authenticated' && userProfile?.active && (
                <button
                  type="button"
                  onClick={() => navigate(getRoleDashboardPath(userProfile.role), { replace: true })}
                  className="w-full inline-flex items-center justify-center space-x-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>{t('auth.goToMyDashboard')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center space-x-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('auth.signOutAndReturn')}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
