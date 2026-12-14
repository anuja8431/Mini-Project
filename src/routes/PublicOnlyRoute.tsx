import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const PublicOnlyRoute: React.FC = () => {
  const { authStatus, userProfile } = useAuth();
  const { t } = useLanguage();

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-6">
        <div className="w-11 h-11 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-stone-800">{t('auth.verifyingProfile')}</p>
      </div>
    );
  }

  if (authStatus === 'authenticated' && userProfile?.active) {
    return <Navigate to={getRoleDashboardPath(userProfile.role)} replace />;
  }

  if (
    authStatus === 'unauthorized_unknown' ||
    authStatus === 'unauthorized_inactive' ||
    authStatus === 'unauthorized_unverified'
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};
