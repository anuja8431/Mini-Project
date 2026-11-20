/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { AdminDashboard } from './components/AdminDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { ParentDashboard } from './components/ParentDashboard';
import { OfficerDashboard } from './components/OfficerDashboard';
import { HelpCenter } from './components/HelpCenter';
import { Building2, ShieldCheck, Heart, Sparkles } from 'lucide-react';

const AppContent: React.FC = () => {
  const { activeRole, loading, userProfile, isDemoMode, isHelpOpen } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-emerald-700 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-base font-bold text-stone-800">
          Loading Anganwadi Food Monitoring Portal...
        </h2>
        <p className="text-xs text-stone-500 mt-1">Connecting to Cloud Firestore database</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col text-stone-900 font-sans selection:bg-emerald-200">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isHelpOpen ? (
          <HelpCenter />
        ) : (
          <>
            {activeRole === 'admin' && <AdminDashboard />}
            {activeRole === 'teacher' && <TeacherDashboard />}
            {activeRole === 'parent' && <ParentDashboard />}
            {activeRole === 'officer' && <OfficerDashboard />}
          </>
        )}
      </main>

      {/* Official Government Footer */}
      <footer className="bg-white border-t border-stone-200 py-6 mt-12 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
              A
            </div>
            <div>
              <span className="font-semibold text-stone-800">
                {t('portal.footer.title', 'Smart Anganwadi Food Distribution and Monitoring System')}
              </span>
              <p className="text-[11px] text-stone-400">
                {t('portal.footer.subtitle', 'Integrated Child Development Services (ICDS) • PM POSHAN National Welfare Initiative')}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-[11px]">
            <span>{t('portal.footer.verified', 'Cloud Firestore Verified')}</span>
            <span>•</span>
            <span>{t('portal.footer.rbac', 'Role-Based Access Control')}</span>
            <span>•</span>
            <span className="text-emerald-700 font-semibold">
              {t('portal.footer.antidiversion', 'Anti-Diversion Protocol Active')}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </AuthProvider>
  );
}
