import React, { useState } from 'react';
import { ChefHat, CheckCircle2 } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { addFoodPreparationRecord } from '../../services/dataService';
import { FoodPreparationRecord } from '../../types';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherPreparationPage: React.FC = () => {
  const { centreId, centre, centreName, preparations, error } = useTeacherData();
  const { userProfile } = useAuth();
  const { t, formatDate } = useLanguage();

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mealType, setMealType] = useState<FoodPreparationRecord['mealType']>(
    'Hot Cooked Meal (Lunch)'
  );
  const [menuTitle, setMenuTitle] = useState('');
  const [ingredientsSummary, setIngredientsSummary] = useState('');
  const [plannedChildrenCount, setPlannedChildrenCount] = useState(
    String(centre?.childrenCount || 40)
  );
  const [hygieneVerified, setHygieneVerified] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const count = parseInt(plannedChildrenCount, 10);
    if (!menuTitle.trim() || !ingredientsSummary.trim() || isNaN(count) || count < 0) {
      setFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }

    setSaving(true);
    try {
      await addFoodPreparationRecord(
        {
          centreId,
          centreName,
          district: centre?.district,
          date,
          mealType,
          menuTitle: menuTitle.trim(),
          ingredientsSummary: ingredientsSummary.trim(),
          plannedChildrenCount: count,
          hygieneVerified,
          remarks: remarks.trim() || undefined,
          recordedBy: userProfile?.uid || '',
          recordedByName: userProfile?.displayName || 'Teacher'
        },
        userProfile?.email || ''
      );
      setMenuTitle('');
      setIngredientsSummary('');
      setRemarks('');
      setFeedback({ type: 'success', message: t('dashboard.teacher.prepSaved') });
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
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />
      {feedback && (
        <ToastBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
          <ChefHat className="w-5 h-5 text-teal-700" />
          <span>{t('dashboard.teacher.prepTitle')}</span>
        </h2>
        <p className="text-xs text-stone-500 mt-1">{t('dashboard.teacher.prepSubtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold mb-1">{t('common.date')} *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">{t('stock.mealType')} *</label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value as FoodPreparationRecord['mealType'])}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="Hot Cooked Meal (Lunch)">
                {t('stock.mealTypes.Hot Cooked Meal (Lunch)')}
              </option>
              <option value="Morning Snack">{t('stock.mealTypes.Morning Snack')}</option>
              <option value="Evening Snack">{t('stock.mealTypes.Evening Snack')}</option>
              <option value="Take Home Ration (THR)">
                {t('stock.mealTypes.Take Home Ration (THR)')}
              </option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">
              {t('dashboard.teacher.plannedChildren')} *
            </label>
            <input
              type="number"
              min="0"
              value={plannedChildrenCount}
              onChange={(e) => setPlannedChildrenCount(e.target.value)}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">{t('dashboard.teacher.menuTitle')} *</label>
            <input
              type="text"
              value={menuTitle}
              onChange={(e) => setMenuTitle(e.target.value)}
              placeholder={t('dashboard.teacher.menuPlaceholder')}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">{t('common.remarks')}</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={t('common.optional')}
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">{t('dashboard.teacher.ingredientsLabel')} *</label>
          <textarea
            rows={2}
            value={ingredientsSummary}
            onChange={(e) => setIngredientsSummary(e.target.value)}
            placeholder={t('dashboard.teacher.ingredientsPlaceholder')}
            required
            className="w-full border border-stone-300 rounded-lg px-3 py-2"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <label className="inline-flex items-center space-x-2 cursor-pointer font-medium text-stone-800">
            <input
              type="checkbox"
              checked={hygieneVerified}
              onChange={(e) => setHygieneVerified(e.target.checked)}
              className="w-4 h-4 rounded border-stone-300 text-teal-700"
            />
            <span>{t('dashboard.teacher.hygieneVerified')}</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="bg-teal-800 hover:bg-teal-900 text-white font-semibold px-4 py-2.5 rounded-xl shadow-xs disabled:opacity-60"
          >
            {saving ? t('common.saving') : t('dashboard.teacher.logPreparation')}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 text-xs font-bold text-stone-800">
          {t('dashboard.teacher.prepTitle')} ({preparations.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{t('stock.mealType')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.menuTitle')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.plannedChildren')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {preparations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                preparations.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(p.date)}</td>
                    <td className="px-4 py-3">{t(`stock.mealTypes.${p.mealType}`, p.mealType)}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-stone-900">{p.menuTitle}</div>
                      <div className="text-[11px] text-stone-500">{p.ingredientsSummary}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{p.plannedChildrenCount}</td>
                    <td className="px-4 py-3">
                      {p.hygieneVerified && (
                        <span className="inline-flex items-center space-x-1 text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t('common.yes')}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
