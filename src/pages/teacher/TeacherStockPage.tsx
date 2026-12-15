import React, { useState } from 'react';
import { PackagePlus, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useLanguage } from '../../context/LanguageContext';
import { RecordStockModal } from '../../components/RecordStockModal';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherStockPage: React.FC = () => {
  const { centreId, centre, centreName, inventory, stockEntries, error } = useTeacherData();
  const { t, formatDate, formatNumber } = useLanguage();
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);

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
            <Layers className="w-5 h-5 text-emerald-700" />
            <span>{t('nav.teacher.stock')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{centreName}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsStockModalOpen(true)}
          className="inline-flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
        >
          <PackagePlus className="w-4 h-4" />
          <span>{t('dashboard.teacher.recordStock')}</span>
        </button>
      </div>

      {/* Inventory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {inventory.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
            {t('common.noData')}
          </div>
        ) : (
          inventory.map((item) => {
            const isLow = item.currentStock <= item.minimumThreshold;
            const isDepleted = item.currentStock <= 0;
            return (
              <div
                key={item.id}
                className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t(`stock.categories.${item.category}`, item.category)}
                    </span>
                    <h4 className="text-sm font-bold text-stone-900">{item.foodItem}</h4>
                  </div>

                  {isDepleted ? (
                    <span className="text-[10px] font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded">
                      {t('stock.depleted')}
                    </span>
                  ) : isLow ? (
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded inline-flex items-center space-x-1">
                      <AlertTriangle className="w-3 h-3" />
                      <span>{t('stock.low')}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded inline-flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{t('stock.adequate')}</span>
                    </span>
                  )}
                </div>

                <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                  <div className="text-[10px] text-stone-500 flex justify-between">
                    <span>{t('stock.currentStock')}</span>
                    <span>
                      {t('stock.threshold')}: {item.minimumThreshold} {t(`stock.units.${item.unit}`, item.unit)}
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-stone-900 mt-0.5">
                    {formatNumber(item.currentStock)}{' '}
                    <span className="text-xs font-medium text-stone-500">{t(`stock.units.${item.unit}`, item.unit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-500 border-t border-stone-100 pt-2">
                  <div>
                    <span className="text-stone-400 block">{t('stock.totalReceived')}</span>
                    <span className="font-semibold text-stone-700">
                      {formatNumber(item.totalReceived)} {t(`stock.units.${item.unit}`, item.unit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">{t('stock.totalDistributed')}</span>
                    <span className="font-semibold text-stone-700">
                      {formatNumber(item.totalDistributed)} {t(`stock.units.${item.unit}`, item.unit)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Stock Received History */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-bold text-stone-800">
          {t('dashboard.admin.stockReport')} ({stockEntries.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('stock.dateReceived')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.quantity')}</th>
                <th className="px-4 py-3">{t('stock.supplyReference')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {stockEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                stockEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(entry.dateReceived)}</td>
                    <td className="px-4 py-3 font-semibold">{entry.foodItem}</td>
                    <td className="px-4 py-3 font-bold text-emerald-800">
                      +{formatNumber(entry.quantity)} {t(`stock.units.${entry.unit}`, entry.unit)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">{entry.supplyReference}</td>
                    <td className="px-4 py-3 text-stone-500">{entry.remarks || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RecordStockModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onSuccess={() => setIsStockModalOpen(false)}
        centreId={centreId}
        centreName={centreName}
        district={centre?.district}
      />
    </div>
  );
};
