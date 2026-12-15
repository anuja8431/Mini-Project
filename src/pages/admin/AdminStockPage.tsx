import React, { useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useLanguage } from '../../context/LanguageContext';
import { AnganwadiCentre } from '../../types';
import { LowStockAlertBanner } from '../../components/LowStockAlertBanner';
import { RecordStockModal } from '../../components/RecordStockModal';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const AdminStockPage: React.FC = () => {
  const { centres, inventory, stockEntries, error } = useAdminData();
  const { t, formatDate, formatNumber } = useLanguage();

  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [dispatchCentre, setDispatchCentre] = useState<AnganwadiCentre | null>(null);
  const [dispatchFoodItem, setDispatchFoodItem] = useState('Fortified Rice');

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{t('nav.admin.stock')}</h2>
          <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDispatchCentre(centres[0] || null);
            setDispatchFoodItem('Fortified Rice');
            setDispatchOpen(true);
          }}
          disabled={centres.length === 0}
          className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{t('dashboard.teacher.recordStock')}</span>
        </button>
      </div>

      <LowStockAlertBanner
        inventory={inventory}
        centres={centres}
        onDispatchStock={(centre, item) => {
          setDispatchCentre(centre);
          setDispatchFoodItem(item);
          setDispatchOpen(true);
        }}
      />

      {/* Current Inventory Across Centres */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between text-xs font-semibold text-stone-800">
          <span className="flex items-center space-x-2">
            <Package className="w-4 h-4 text-emerald-700" />
            <span>{t('stock.currentStock')} ({inventory.length})</span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.centre')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.totalReceived')}</th>
                <th className="px-4 py-3">{t('stock.totalDistributed')}</th>
                <th className="px-4 py-3">{t('stock.currentStock')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                inventory.map((item) => {
                  const centreName =
                    centres.find((c) => c.id === item.centreId)?.name || item.centreId;
                  const isLow = item.currentStock <= item.minimumThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-medium text-stone-900">{centreName}</td>
                      <td className="px-4 py-3 font-semibold">{item.foodItem}</td>
                      <td className="px-4 py-3">
                        {formatNumber(item.totalReceived)} {item.unit}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(item.totalDistributed)} {item.unit}
                      </td>
                      <td className="px-4 py-3 font-bold text-stone-900">
                        {formatNumber(item.currentStock)} {t(`stock.units.${item.unit}`, item.unit)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.currentStock <= 0
                              ? 'bg-red-100 text-red-800'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {item.currentStock <= 0
                            ? t('stock.depleted')
                            : isLow
                            ? t('stock.low')
                            : t('stock.adequate')}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Receipts Ledger */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-800">
          {t('dashboard.admin.stockReport')} ({stockEntries.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('stock.dateReceived')}</th>
                <th className="px-4 py-3">{t('common.centre')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.quantity')}</th>
                <th className="px-4 py-3">{t('stock.supplyReference')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {stockEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                stockEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(entry.dateReceived)}</td>
                    <td className="px-4 py-3 font-medium text-stone-900">{entry.centreName}</td>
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
        isOpen={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        onSuccess={() => setDispatchOpen(false)}
        presetCentre={dispatchCentre}
        presetFoodItem={dispatchFoodItem}
      />
    </div>
  );
};
