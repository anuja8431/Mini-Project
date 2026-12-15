import React, { useState } from 'react';
import { Utensils } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useLanguage } from '../../context/LanguageContext';
import { RecordDistributionModal } from '../../components/RecordDistributionModal';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherDistributionPage: React.FC = () => {
  const { centreId, centre, centreName, distributions, error } = useTeacherData();
  const { t, formatDate, formatNumber } = useLanguage();
  const [isDistModalOpen, setIsDistModalOpen] = useState(false);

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

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <Utensils className="w-5 h-5 text-amber-700" />
            <span>{t('nav.teacher.distributions')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{centreName}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsDistModalOpen(true)}
          className="inline-flex items-center space-x-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
        >
          <Utensils className="w-4 h-4" />
          <span>{t('dashboard.teacher.logDistribution')}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-bold text-stone-800">
          {t('nav.teacher.distributions')} ({distributions.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('stock.distributionDate')}</th>
                <th className="px-4 py-3">{t('stock.mealType')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.quantity')}</th>
                <th className="px-4 py-3 text-center">{t('stock.childrenServed')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {distributions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(d.distributionDate)}</td>
                    <td className="px-4 py-3">
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[11px] font-medium">
                        {t(`stock.mealTypes.${d.mealType}`, d.mealType)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{d.foodItem}</td>
                    <td className="px-4 py-3 font-bold">
                      {formatNumber(d.quantityDistributed)} {t(`stock.units.${d.unit}`, d.unit)}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-teal-800">
                      {formatNumber(d.childrenServed)}
                    </td>
                    <td className="px-4 py-3 text-stone-500">{d.remarks || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RecordDistributionModal
        isOpen={isDistModalOpen}
        onClose={() => setIsDistModalOpen(false)}
        onSuccess={() => setIsDistModalOpen(false)}
        centreId={centreId}
        centreName={centreName}
        district={centre?.district}
      />
    </div>
  );
};
