import React, { useEffect, useState, useCallback } from 'react';
import {
  Database,
  Play,
  RotateCcw,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  X,
  Info
} from 'lucide-react';
import {
  checkDemoDatasetStatus,
  DemoDatasetStatus,
  getBelagaviDemoPreview,
  initializeBelagaviDemoDataset,
  resetBelagaviDemoDataset
} from '../services/demoSeedService';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getReadableFirestoreError } from '../firebase';

export const DemoDatasetPanel: React.FC = () => {
  const { userProfile } = useAuth();
  const { t, formatNumber } = useLanguage();

  const [status, setStatus] = useState<DemoDatasetStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [prodConfirmed, setProdConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const preview = getBelagaviDemoPreview();

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const s = await checkDemoDatasetStatus();
      setStatus(s);
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  if (userProfile?.role !== 'admin') {
    return null;
  }

  const handleInitialize = async () => {
    if (!userProfile?.uid || !userProfile?.email) return;
    setBusy(true);
    setFeedback(null);
    try {
      await initializeBelagaviDemoDataset(userProfile.uid, userProfile.email);
      setShowPreviewModal(false);
      setProdConfirmed(false);
      setFeedback({ type: 'success', message: t('demo.initSuccess') });
      await refreshStatus();
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!userProfile?.uid || !userProfile?.email) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await resetBelagaviDemoDataset(userProfile.uid, userProfile.email);
      setShowResetModal(false);
      setFeedback({
        type: 'success',
        message: t('demo.resetSuccess', { count: res.deletedCount })
      });
      await refreshStatus();
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setBusy(false);
    }
  };

  const hasDemo = Boolean(status?.exists);

  return (
    <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3 text-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-amber-900 text-white text-[10px] font-extrabold uppercase tracking-wider">
              <Database className="w-3 h-3" />
              <span>{t('demo.badge')}</span>
            </span>
            <span className="font-bold text-amber-950 text-sm">{t('demo.panelTitle')}</span>
            {status && (
              <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-amber-200 text-stone-700">
                {status.firebaseProjectId}
              </span>
            )}
          </div>
          <p className="text-amber-900 leading-relaxed">{t('demo.panelSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loadingStatus || hasDemo || busy}
            onClick={() => {
              setProdConfirmed(false);
              setShowPreviewModal(true);
            }}
            className="inline-flex items-center space-x-1.5 bg-emerald-800 hover:bg-emerald-900 disabled:bg-stone-300 disabled:text-stone-500 text-white font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{t('demo.initButton')}</span>
          </button>

          {hasDemo && (
            <button
              type="button"
              disabled={loadingStatus || busy}
              onClick={() => setShowResetModal(true)}
              className="inline-flex items-center space-x-1.5 bg-white hover:bg-red-50 text-red-700 border border-red-300 font-semibold px-3.5 py-2 rounded-xl shadow-2xs transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('demo.resetButton')}</span>
            </button>
          )}
        </div>
      </div>

      {status && (
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-amber-200/80 text-[11px] text-amber-950">
          <span className="inline-flex items-center space-x-1 font-semibold">
            {hasDemo ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Info className="w-3.5 h-3.5 text-amber-700" />
            )}
            <span>{hasDemo ? t('demo.statusActive') : t('demo.statusNotSeeded')}</span>
          </span>
          <span>
            {t('demo.countsSummary', {
              centres: formatNumber(status.demoCentresCount),
              users: formatNumber(status.demoUsersCount),
              students: formatNumber(status.demoStudentsCount)
            })}
          </span>
          {status.nonDemoCentresCount > 0 && (
            <span className="text-stone-700 font-medium">
              ({t('demo.nonDemoProtected', { count: formatNumber(status.nonDemoCentresCount) })})
            </span>
          )}
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="ml-2 font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Preview & Confirm Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto text-xs my-auto">
            <div className="bg-emerald-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Database className="w-5 h-5 text-emerald-200" />
                <div>
                  <h3 className="font-bold text-sm">{t('demo.previewTitle')}</h3>
                  <p className="text-[11px] text-emerald-200">{status?.firebaseProjectId}</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowPreviewModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-stone-600 leading-relaxed">{t('demo.previewDesc')}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('nav.admin.centres')}</span>
                  <strong className="text-base text-stone-900">{preview.centres}</strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('dashboard.admin.tabTeachers')}</span>
                  <strong className="text-base text-stone-900">{preview.teachers}</strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('dashboard.admin.totalChildren')}</span>
                  <strong className="text-base text-stone-900">{preview.children}</strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('dashboard.admin.tabParents')}</span>
                  <strong className="text-base text-stone-900">{preview.parents}</strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('dashboard.admin.tabOfficers')}</span>
                  <strong className="text-base text-stone-900">{preview.officers}</strong>
                </div>
                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-200">
                  <span className="text-stone-500 block">{t('roles.admin')}</span>
                  <strong className="text-base text-stone-900">{preview.admins}</strong>
                </div>
              </div>

              <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1">
                <div className="font-bold text-stone-800">{t('demo.belagaviLocalities')}</div>
                <ul className="list-disc list-inside text-stone-600 space-y-0.5">
                  {preview.centreNames.map((cn) => (
                    <li key={cn}>{cn}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start space-x-2 text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p>{t('demo.safetyNotice')}</p>
                  <label className="inline-flex items-center space-x-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={prodConfirmed}
                      onChange={(e) => setProdConfirmed(e.target.checked)}
                      className="rounded border-amber-400"
                    />
                    <span>
                      {t('demo.confirmEnvCheckbox', {
                        projectId: status?.firebaseProjectId || ''
                      })}
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300 font-medium"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  disabled={!prodConfirmed || busy}
                  onClick={handleInitialize}
                  className="px-4 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-semibold"
                >
                  {busy ? t('common.saving') : t('demo.confirmSeedButton')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Safe Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-red-200 max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-center space-x-2 text-red-800 font-bold text-sm">
              <ShieldAlert className="w-5 h-5" />
              <span>{t('demo.resetTitle')}</span>
            </div>
            <p className="text-stone-600 leading-relaxed">{t('demo.resetWarning')}</p>
            <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 font-medium"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleReset}
                className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-semibold"
              >
                {busy ? t('common.saving') : t('demo.confirmResetButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
