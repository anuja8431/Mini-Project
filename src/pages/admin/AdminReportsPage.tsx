import React, { useState } from 'react';
import { Download, Utensils, CheckCircle2 } from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useLanguage } from '../../context/LanguageContext';
import { DistributionTrendsChart } from '../../components/DistributionTrendsChart';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const AdminReportsPage: React.FC = () => {
  const { centres, distributions, inventory, stockEntries, error } = useAdminData();
  const { t, formatDate, formatNumber } = useLanguage();
  const [exported, setExported] = useState(false);

  const escapeCSV = (val: unknown) =>
    val === null || val === undefined ? '""' : `"${String(val).replace(/"/g, '""')}"`;

  const handleExportDistributions = () => {
    const headers = [
      'Date',
      'Centre',
      'Meal Type',
      'Food Item',
      'Quantity',
      'Unit',
      'Children Served',
      'Teacher'
    ];
    const rows = distributions.map((d) =>
      [
        escapeCSV(d.distributionDate),
        escapeCSV(d.centreName),
        escapeCSV(d.mealType),
        escapeCSV(d.foodItem),
        escapeCSV(d.quantityDistributed),
        escapeCSV(d.unit),
        escapeCSV(d.childrenServed),
        escapeCSV(d.teacherName)
      ].join(',')
    );
    const csv = [headers.map(escapeCSV).join(','), ...rows].join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Yogya_Aahar_Distributions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 3000);
  };

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{t('nav.admin.reports')}</h2>
          <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleExportDistributions}
          className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
        >
          {exported ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>
            {exported ? t('dashboard.admin.exportSuccess') : t('dashboard.admin.distributionReport')}
          </span>
        </button>
      </div>

      <DistributionTrendsChart
        centres={centres}
        distributions={distributions}
        inventory={inventory}
        stockEntries={stockEntries}
      />

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center space-x-2 text-xs font-semibold text-stone-800">
          <Utensils className="w-4 h-4 text-amber-700" />
          <span>{t('nav.admin.reports')} ({distributions.length})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('stock.distributionDate')}</th>
                <th className="px-4 py-3">{t('common.centre')}</th>
                <th className="px-4 py-3">{t('stock.mealType')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.quantity')}</th>
                <th className="px-4 py-3 text-center">{t('stock.childrenServed')}</th>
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
                    <td className="px-4 py-3 font-medium text-stone-900">{d.centreName}</td>
                    <td className="px-4 py-3">
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[11px] font-medium">
                        {t(`stock.mealTypes.${d.mealType}`, d.mealType)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{d.foodItem}</td>
                    <td className="px-4 py-3 font-semibold">
                      {formatNumber(d.quantityDistributed)} {t(`stock.units.${d.unit}`, d.unit)}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-800">
                      {formatNumber(d.childrenServed)}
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
