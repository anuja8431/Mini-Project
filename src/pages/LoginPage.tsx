import React, { useState } from 'react';
import {
  Sprout,
  Leaf,
  AlertCircle,
  Lock,
  CheckCircle2,
  Mail,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck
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
    <div className="min-h-screen bg-[#FAF7F1] text-stone-900 flex flex-col justify-between overflow-x-hidden selection:bg-[#0D3B26] selection:text-white">
      {/* Subtle Top Forest-Green & Warm Gold Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0B3522] via-[#C88A2B] to-[#14532D]" />

      {/* Main Split-Screen Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
        <div className="w-full max-w-6xl bg-white rounded-3xl shadow-[0_24px_70px_-20px_rgba(11,53,34,0.18)] border border-[#E7E0D3] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT SIDE: Photographic Storytelling & Natural Forest-Green Editorial Panel */}
          <section className="lg:col-span-7 relative bg-[#0B3522] text-[#FAF7F1] flex flex-col overflow-hidden">
            {/* Photograph Container */}
            <div className="relative h-56 sm:h-72 lg:h-[60%] w-full overflow-hidden">
              <img
                src="/images/anganwadi-children.jpg"
                alt="Happy children sharing a warm nutritious meal at an Anganwadi centre"
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.015]"
              />

              {/* Subtle Top & Bottom Forest-Green Edge Integration (preserves subjects clearly) */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B3522] via-[#0B3522]/15 to-black/20 pointer-events-none" />

              {/* Top-Left Yogya Aahar Logo Lockup */}
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 bg-white/95 backdrop-blur-md border border-white/60 px-3.5 py-2 rounded-2xl shadow-lg">
                <img
                  src="/images/yogya-aahar-logo.png"
                  alt={t('app.name')}
                  className="h-9 sm:h-11 w-auto object-contain"
                />
              </div>
            </div>

            {/* Editorial Nourishment & Growth Content Block */}
            <div className="relative flex-1 px-6 py-6 sm:px-8 sm:py-7 lg:px-10 lg:py-8 flex flex-col justify-between bg-gradient-to-b from-[#0B3522] to-[#08291A]">
              {/* Subtle Botanical Watermark Accent */}
              <Leaf
                className="w-44 h-44 text-emerald-300/[0.04] absolute -right-8 -bottom-10 rotate-12 pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 space-y-3 max-w-xl">
                <div className="inline-flex items-center space-x-2">
                  <span className="w-7 h-0.5 bg-[#E0A94F] rounded-full" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E6C384]">
                    {t('app.scheme')}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-tight text-[#FAF7F1] leading-[1.18]">
                  {t('auth.heroHeadline')}
                </h1>

                <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
                  {t('auth.heroSubtitle')}
                </p>
              </div>

              {/* Minimalist Trust Strip */}
              <div className="relative z-10 mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-200/80">
                <span className="inline-flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{t('app.govtPortal')}</span>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <Sprout className="w-3.5 h-3.5 text-[#E0A94F]" />
                  <span>{t('app.footerVerified')}</span>
                </span>
              </div>
            </div>
          </section>

          {/* RIGHT SIDE: Minimalist Ivory Sign-In Card */}
          <section className="lg:col-span-5 bg-[#FFFDF9] p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              {/* Top Row: Yogya Aahar Branding + Compact Language Selector */}
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-[#EFEAE0]">
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src="/images/yogya-aahar-logo.png"
                    alt={t('app.name')}
                    className="h-11 sm:h-12 w-auto object-contain shrink-0"
                  />
                </div>
                <div className="shrink-0">
                  <LanguageSelector variant="light" />
                </div>
              </div>

              {/* Welcome Heading & Subtitle */}
              <div className="mt-6 mb-5">
                <h2 className="text-2xl font-bold text-[#0B3522] tracking-tight">
                  {t('auth.welcomeBack')}
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 mt-1">
                  {t('auth.welcomeSubtitle')}
                </p>
              </div>

              {/* Error / Validation Message Banner */}
              {displayError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 bg-red-50/90 border border-red-200 rounded-xl text-xs text-red-800 flex items-start space-x-2.5 shadow-2xs"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{displayError}</span>
                </div>
              )}

              {/* Primary Google Sign-In Action */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={submitting}
                className="w-full flex items-center justify-center space-x-3 bg-white hover:bg-[#FAF7F1] active:bg-[#F2ECE0] text-stone-800 font-semibold text-xs sm:text-sm py-3 px-4 rounded-xl border border-[#DDD5C7] hover:border-[#0B3522]/40 transition-all shadow-2xs disabled:opacity-60 cursor-pointer"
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

              {/* Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#EAE3D5]" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider text-stone-400">
                  <span className="bg-[#FFFDF9] px-3">{t('auth.orContinueWith')}</span>
                </div>
              </div>

              {/* Email & Password Sign-In Form */}
              <form onSubmit={handleEmailLogin} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1.5">
                    {t('auth.emailLabel')} *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 border border-[#DDD5C7] rounded-xl text-xs sm:text-sm bg-white text-stone-900 placeholder:text-stone-400 focus:border-[#0B3522] focus:ring-2 focus:ring-[#0B3522]/15 focus:outline-hidden transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1.5">
                    {t('auth.passwordLabel')} *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 border border-[#DDD5C7] rounded-xl text-xs sm:text-sm bg-white text-stone-900 placeholder:text-stone-400 focus:border-[#0B3522] focus:ring-2 focus:ring-[#0B3522]/15 focus:outline-hidden transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700 p-0.5 rounded-md transition-colors cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center space-x-2 bg-[#0B3522] hover:bg-[#114A2F] active:bg-[#08291A] text-white font-semibold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{submitting ? t('auth.signingIn') : t('auth.signInButton')}</span>
                </button>
              </form>
            </div>

            {/* Minimalist Security & Role Routing Notice */}
            <div className="mt-6 bg-[#F7F3EA] border border-[#E7E0D3] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center space-x-2 text-xs font-bold text-[#0B3522]">
                <Lock className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                <span>{t('auth.securityNoticeTitle')}</span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                {t('auth.securityNoticeDesc')}
              </p>
              <div className="grid grid-cols-2 gap-1.5 pt-0.5 text-[11px] text-stone-700">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                  <span className="truncate">{t('roles.admin')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span className="truncate">{t('roles.teacher')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="truncate">{t('roles.parent')}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="truncate">{t('roles.officer')}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Minimalist Footer */}
      <footer className="py-4 px-4 text-center text-[11px] text-stone-500">
        <span>
          {t('app.footerTitle')} • {t('app.footerVerified')}
        </span>
      </footer>
    </div>
  );
};
