import React, { useState } from 'react';
import { Utensils, Package, Wheat, Calendar, ChefHat } from 'lucide-react';
import { useParentData } from './useParentData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentDistributionsPage: React.FC = () => {
  const {
    centre,
    inventory,
    stockEntries,
    distributions,
    preparations,
    students,
    loading,
    error
  } = useParentData();
  const { t, formatDate, formatNumber } = useLanguage();
  const [dateFilter, setDateFilter] = useState('');

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  if (students.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-950">
        {t('dashboard.parent.noLinkedChildren')}
      </div>
    );
  }

  const filteredDistributions = dateFilter
    ? distributions.filter((d) => d.distributionDate === dateFilter)
    : distributions;

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
          <Utensils className="w-5 h-5 text-amber-700" />
          <span>{t('nav.parent.distributions')}</span>
        </h2>
        <p className="text-xs text-stone-500 mt-1">{centre?.name}</p>
      </div>

      {/* Prepared Meals */}
      {preparations.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center space-x-2 text-xs font-bold text-stone-800">
            <ChefHat className="w-4 h-4 text-teal-700" />
            <span>{t('dashboard.teacher.prepTitle')}</span>
          </div>
          <div className="divide-y divide-stone-100">
            {preparations.slice(0, 5).map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-stone-900">
                    {p.menuTitle} ({t(`stock.mealTypes.${p.mealType}`, p.mealType)})
                  </div>
                  <div className="text-stone-500 mt-0.5">{p.ingredientsSummary}</div>
                </div>
                <span className="font-mono text-[11px] text-stone-500">{formatDate(p.date)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Pantry Stock */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5">
        <div className="flex items-center space-x-2 mb-4">
          <Package className="w-5 h-5 text-emerald-700" />
          <h3 className="text-sm font-bold text-stone-900">{t('dashboard.parent.pantryStock')}</h3>
        </div>
        {inventory.length === 0 ? (
          <div className="text-xs text-stone-400 text-center py-4">{t('common.noData')}</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {inventory.map((item) => (
              <div key={item.id} className="bg-stone-50 border border-stone-200 rounded-xl p-3">
                <div className="text-[10px] uppercase font-bold text-stone-400">
                  {t(`stock.categories.${item.category}`, item.category)}
                </div>
                <div className="text-xs font-bold text-stone-900 mt-0.5">{item.foodItem}</div>
                <div className="mt-2 text-base font-extrabold text-emerald-900">
                  {formatNumber(item.currentStock)}{' '}
                  <span className="text-[11px] font-normal text-stone-500">{t(`stock.units.${item.unit}`, item.unit)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Supplies Received */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center space-x-2 text-xs font-bold text-stone-800">
          <Wheat className="w-4 h-4 text-amber-700" />
          <span>{t('dashboard.parent.recentSupplies')}</span>
        </div>
        <div className="divide-y divide-stone-100">
          {stockEntries.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-400">{t('common.noData')}</div>
          ) : (
            stockEntries.slice(0, 6).map((entry) => (
              <div key={entry.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-stone-900">
                    {entry.foodItem} (+{formatNumber(entry.quantity)} {t(`stock.units.${entry.unit}`, entry.unit)})
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5">
                    {entry.supplyReference} • {formatDate(entry.dateReceived)}
                  </div>
                </div>
                <span className="text-[11px] text-stone-500">{entry.teacherName}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Date-wise Feeding History */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 font-bold text-stone-900">
            <Calendar className="w-4 h-4 text-stone-600" />
            <span>{t('dashboard.parent.feedingHistory')}</span>
          </div>
          <div className="flex items-center space-x-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="border border-stone-300 rounded-lg px-2.5 py-1 text-xs bg-white"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="text-amber-800 hover:underline font-semibold"
              >
                {t('common.all')}
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{t('stock.mealType')}</th>
                <th className="px-4 py-3">{t('stock.foodItem')}</th>
                <th className="px-4 py-3">{t('stock.childrenServed')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredDistributions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                filteredDistributions.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(d.distributionDate)}</td>
                    <td className="px-4 py-3">{t(`stock.mealTypes.${d.mealType}`, d.mealType)}</td>
                    <td className="px-4 py-3 font-semibold">
                      {d.foodItem} ({formatNumber(d.quantityDistributed)} {t(`stock.units.${d.unit}`, d.unit)})
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-800">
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
    </div>
  );
};
