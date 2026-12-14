import React, { useState } from 'react';
import {
  Building2,
  ShieldCheck,
  AlertCircle,
  Lock,
  CheckCircle2,
  Mail,
  Eye,
  EyeOff,
  LogIn
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from '../components/LanguageSelector';

export const LoginPage: React.FC = () => {
  const { signInWithGoogle, signInWithEmail, authError, clearAuthError } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);

    if (!email.trim() || !password) {
      setLocalError(t('validation.requiredField'));
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    clearAuthError();
    setLocalError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-between">
      {/* Top Tricolor Accent & Header */}
      <div>
        <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-white to-emerald-600" />
        <header className="bg-white border-b border-stone-200 px-4 sm:px-8 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shadow-xs shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {t('app.scheme')}
                  </span>
                  <span className="text-xs text-stone-500 hidden sm:inline">
                    {t('app.govtPortal')}
                  </span>
                </div>
                <h1 className="text-base sm:text-lg font-bold text-stone-900 leading-tight">
                  {t('app.name')}
                </h1>
              </div>
            </div>
            <LanguageSelector />
          </div>
        </header>
      </div>

      {/* Main Centered Login Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-stone-200 overflow-hidden">
          <div className="bg-emerald-900 text-white px-6 py-6">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-800 border border-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6 text-emerald-200" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">{t('auth.loginTitle')}</h2>
                <p className="text-xs text-emerald-200 mt-0.5">{t('auth.loginSubtitle')}</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-xs text-stone-600 leading-relaxed">{t('auth.loginPrompt')}</p>

            {displayError && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start space-x-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{displayError}</span>
              </div>
            )}

            {/* Email & Password Sign-In Form */}
            <form onSubmit={handleEmailLogin} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  {t('auth.emailLabel')} *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@gmail.com"
                    autoComplete="email"
                    required
                    className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-xl text-xs bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  {t('auth.passwordLabel')} *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full pl-9 pr-10 py-2.5 border border-stone-300 rounded-xl text-xs bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600 p-0.5"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{submitting ? t('auth.signingIn') : t('auth.signInButton')}</span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-stone-200" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold text-stone-400">
                <span className="bg-white px-2.5">{t('auth.orContinueWith')}</span>
              </div>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="w-full flex items-center justify-center space-x-3 bg-white hover:bg-stone-50 active:bg-stone-100 text-stone-800 font-bold text-xs py-2.5 px-4 rounded-xl border-2 border-stone-300 hover:border-emerald-600 transition-all shadow-2xs disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{t('auth.signInWithGoogle')}</span>
            </button>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-stone-800">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>{t('auth.securityNoticeTitle')}</span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t('auth.securityNoticeDesc')}
              </p>
              <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-stone-700">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{t('roles.admin')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>{t('roles.teacher')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{t('roles.parent')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{t('roles.officer')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-4 px-4 text-center text-[11px] text-stone-500">
        <span>
          {t('app.footerTitle')} • {t('app.footerVerified')}
        </span>
      </footer>
    </div>
  );
};
