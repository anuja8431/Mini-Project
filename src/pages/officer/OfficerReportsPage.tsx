import React from 'react';
import { TrendingUp, Printer } from 'lucide-react';
import { useOfficerData } from './useOfficerData';
import { useLanguage } from '../../context/LanguageContext';
import { DistributionTrendsChart } from '../../components/DistributionTrendsChart';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const OfficerReportsPage: React.FC = () => {
  const { centres, distributions, inventory, stockEntries, loading, error } = useOfficerData();
  const { t } = useLanguage();

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-blue-800" />
            <span>{t('dashboard.officer.trendsTab')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{t('dashboard.officer.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center space-x-2 bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
        >
          <Printer className="w-4 h-4" />
          <span>{t('common.printReport')}</span>
        </button>
      </div>

      <DistributionTrendsChart
        centres={centres}
        distributions={distributions}
        inventory={inventory}
        stockEntries={stockEntries}
      />
    </div>
  );
};
