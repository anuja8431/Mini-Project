import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { authStatus, userProfile } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-6">
        <div className="w-11 h-11 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-bold text-stone-800">{t('auth.verifyingProfile')}</p>
        <p className="text-xs text-stone-500 mt-1">{t('common.loading')}</p>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (
    authStatus === 'unauthorized_unknown' ||
    authStatus === 'unauthorized_inactive' ||
    authStatus === 'unauthorized_unverified' ||
    authStatus === 'unauthorized_role' ||
    authStatus === 'unauthorized_permission' ||
    authStatus === 'auth_network_error' ||
    !userProfile ||
    !userProfile.active
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (!allowedRoles.includes(userProfile.role)) {
    return <Navigate to={getRoleDashboardPath(userProfile.role)} replace />;
  }

  return <Outlet />;
};
