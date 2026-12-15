import React, { useState } from 'react';
import { FileCheck } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { addAuditLogStrict } from '../../services/dataService';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherCorrectionsPage: React.FC = () => {
  const { centreId, centreName } = useTeacherData();
  const { userProfile } = useAuth();
  const { t } = useLanguage();

  const [target, setTarget] = useState<'distribution' | 'stock'>('distribution');
  const [item, setItem] = useState('');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreId || !item.trim() || !reason.trim()) {
      setFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await addAuditLogStrict({
        centreId,
        action: 'CORRECTION_REQUESTED',
        details: `Teacher requested correction for ${target} on "${item.trim()}" at ${centreName}. Reason: ${reason.trim()}. Intended qty: ${qty.trim()}`,
        collection: target === 'stock' ? 'stockEntries' : 'distributionRecords',
        userId: userProfile?.uid || '',
        userEmail: userProfile?.email || '',
        userRole: 'teacher',
        timestamp: new Date().toISOString()
      });

      setItem('');
      setQty('');
      setReason('');
      setFeedback({ type: 'success', message: t('dashboard.teacher.correctionSubmitted') });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSaving(false);
    }
  };

  if (!centreId) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-900">
        {t('dashboard.teacher.noCentreAssigned')}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {feedback && (
        <ToastBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex items-center space-x-2 text-teal-800 mb-2">
          <FileCheck className="w-5 h-5" />
          <h2 className="text-lg font-bold text-stone-900">
            {t('dashboard.teacher.correctionTitle')}
          </h2>
        </div>
        <p className="text-xs text-stone-500 mb-5 leading-relaxed">
          {t('dashboard.teacher.correctionSubtitle')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-800 mb-1.5">
              {t('dashboard.teacher.correctionType')} *
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={target === 'distribution'}
                  onChange={() => setTarget('distribution')}
                />
                <span>{t('nav.teacher.distributions')}</span>
              </label>
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={target === 'stock'}
                  onChange={() => setTarget('stock')}
                />
                <span>{t('nav.teacher.stock')}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('dashboard.teacher.correctionItem')} *
            </label>
            <input
              type="text"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('dashboard.teacher.correctionQty')}
            </label>
            <input
              type="text"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('dashboard.teacher.correctionReason')} *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-teal-800 hover:bg-teal-900 text-white font-semibold px-4 py-2.5 rounded-xl shadow-xs disabled:opacity-60"
          >
            {saving ? t('common.saving') : t('common.submit')}
          </button>
        </form>
      </div>
    </div>
  );
};
