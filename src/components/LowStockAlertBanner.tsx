import React, { useState, useMemo } from 'react';
import { AnganwadiCentre, InventoryItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  AlertTriangle,
  AlertCircle,
  Package,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  Building2,
  Phone,
  Clock,
  ShieldAlert,
  Send,
  Plus
} from 'lucide-react';

export interface LowStockAlertItem extends InventoryItem {
  centre?: AnganwadiCentre;
  centreName: string;
  centreCode: string;
  district: string;
  taluka: string;
  supervisorName: string;
  contactPhone?: string;
  effectiveThreshold: number;
  deficit: number;
  deficitPercentage: number;
  daysRemaining: number;
  severity: 'out_of_stock' | 'critical' | 'low';
}

export interface LowStockAlertBannerProps {
  inventory: InventoryItem[];
  centres: AnganwadiCentre[];
  onDispatchStock: (centre: AnganwadiCentre, foodItem: string) => void;
  onViewCentre?: (centre: AnganwadiCentre) => void;
}

export const LowStockAlertBanner: React.FC<LowStockAlertBannerProps> = ({
  inventory,
  centres,
  onDispatchStock,
  onViewCentre
}) => {
  const { t, formatNumber } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<'ALL' | 'out_of_stock' | 'critical'>('ALL');

  // Compute all low stock items from the inventory collection
  const alertItems: LowStockAlertItem[] = useMemo(() => {
    const list: LowStockAlertItem[] = [];

    inventory.forEach((item) => {
      // Determine effective critical threshold
      const effectiveThreshold =
        item.minimumThreshold !== undefined && item.minimumThreshold > 0
          ? item.minimumThreshold
          : item.unit === 'kg'
          ? 15
          : item.unit === 'litres'
          ? 5
          : 20;

      // Check if stock has fallen below or equal to threshold
      if (item.currentStock <= effectiveThreshold) {
        const centre = centres.find((c) => c.id === item.centreId);
        const deficit = Math.max(0, effectiveThreshold - item.currentStock);
        const deficitPercentage =
          effectiveThreshold > 0 ? Math.round((deficit / effectiveThreshold) * 100) : 100;

        // Estimated daily grain consumption based on enrolled children (~100g / child / day for HCM)
        const enrolled = centre?.childrenCount || 40;
        const dailyBurnEstimate = item.unit === 'kg' ? enrolled * 0.1 : 3;
        const daysRemaining =
          item.currentStock <= 0
            ? 0
            : dailyBurnEstimate > 0
            ? Math.round((item.currentStock / dailyBurnEstimate) * 10) / 10
            : 1;

        const severity: 'out_of_stock' | 'critical' | 'low' =
          item.currentStock <= 0
            ? 'out_of_stock'
            : item.currentStock <= effectiveThreshold * 0.5
            ? 'critical'
            : 'low';

        list.push({
          ...item,
          centre,
          centreName: centre?.name || 'Anganwadi Centre',
          centreCode: centre?.code || 'AWC',
          district: centre?.district || 'District',
          taluka: centre?.taluka || 'Block',
          supervisorName: centre?.supervisorName || 'Sector Supervisor',
          contactPhone: centre?.contactPhone,
          effectiveThreshold,
          deficit,
          deficitPercentage,
          daysRemaining,
          severity
        });
      }
    });

    // Sort by severity (out of stock first, then highest deficit)
    return list.sort((a, b) => {
      if (a.severity === 'out_of_stock' && b.severity !== 'out_of_stock') return -1;
      if (b.severity === 'out_of_stock' && a.severity !== 'out_of_stock') return 1;
      if (a.severity === 'critical' && b.severity === 'low') return -1;
      if (b.severity === 'critical' && a.severity === 'low') return 1;
      return b.deficitPercentage - a.deficitPercentage;
    });
  }, [inventory, centres]);

  const affectedCentresCount = useMemo(() => {
    return new Set(alertItems.map((item) => item.centreId)).size;
  }, [alertItems]);

  const outOfStockCount = useMemo(() => {
    return alertItems.filter((i) => i.severity === 'out_of_stock').length;
  }, [alertItems]);

  const criticalCount = useMemo(() => {
    return alertItems.filter((i) => i.severity === 'critical').length;
  }, [alertItems]);

  const filteredAlerts = useMemo(() => {
    if (filterSeverity === 'ALL') return alertItems;
    return alertItems.filter((item) => item.severity === filterSeverity);
  }, [alertItems, filterSeverity]);

  // Export Requisition Indent CSV
  const handleExportRequisitionCSV = () => {
    const headers = [
      'Urgency Severity',
      'Centre Code',
      'Centre Name',
      'District',
      'Block / Taluka',
      'Food Commodity',
      'Category',
      'Current Pantry Stock',
      'Minimum Buffer Threshold',
      'Deficit Required (Indent Qty)',
      'Unit',
      'Estimated Days of Meals Remaining',
      'Sector Supervisor',
      'Supervisor Contact Phone'
    ];

    const escapeCSV = (val: unknown): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = alertItems.map((item) => [
      escapeCSV(
        item.severity === 'out_of_stock'
          ? 'OUT OF STOCK (IMMEDIATE)'
          : item.severity === 'critical'
          ? 'CRITICAL DEFICIT'
          : 'LOW BUFFER'
      ),
      escapeCSV(item.centreCode),
      escapeCSV(item.centreName),
      escapeCSV(item.district),
      escapeCSV(item.taluka),
      escapeCSV(item.foodItem),
      escapeCSV(item.category),
      escapeCSV(item.currentStock),
      escapeCSV(item.effectiveThreshold),
      escapeCSV(item.deficit),
      escapeCSV(item.unit),
      escapeCSV(item.daysRemaining),
      escapeCSV(item.supervisorName),
      escapeCSV(item.contactPhone || 'N/A')
    ].join(','));

    const todayStr = new Date().toISOString().slice(0, 10);
    const content = [
      '# EMERGENCY DEPOT GRAIN REQUISITION INDENT - ICDS POSHAN ABHIYAAN',
      `# Date Generated: ${new Date().toLocaleString()}`,
      `# Critical Low Stock Centres Affected: ${affectedCentresCount} | Total Commodities Below Threshold: ${alertItems.length}`,
      '',
      headers.map(escapeCSV).join(','),
      ...rows
    ].join('\r\n');

    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `urgent_low_stock_indent_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // If no items are below threshold, show reassurance badge or null
  if (alertItems.length === 0) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 flex items-center justify-between text-xs text-emerald-900 shadow-2xs">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-emerald-950 block">
              {t('lowStock.normalTitle')}
            </span>
            <p className="text-[11px] text-emerald-700">
              {t('lowStock.normalSubtitle')}
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase bg-white text-emerald-800 border border-emerald-300 px-2 py-1 rounded">
          {t('lowStock.bufferHealthy')}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-amber-50/90 border border-amber-300/90 rounded-2xl p-4 text-xs shadow-xs animate-in fade-in duration-150 space-y-3">
      {/* Alert Header Summary Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start space-x-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-black text-amber-950 text-sm tracking-tight">
                {t('lowStock.alertTitle')}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded">
                {t('lowStock.actionRequired')}
              </span>
            </div>
            <p className="text-amber-900/90 text-xs mt-0.5">
              {t('lowStock.itemsBelowThreshold', {
                items: formatNumber(alertItems.length),
                centres: formatNumber(affectedCentresCount)
              })}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportRequisitionCSV}
            className="inline-flex items-center space-x-1.5 bg-white hover:bg-amber-100 text-amber-900 font-semibold px-3 py-1.5 rounded-lg border border-amber-300 text-xs shadow-2xs transition-colors"
            title={t('lowStock.requisitionTooltip')}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('lowStock.requisitionCsv')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center space-x-1.5 bg-amber-800 hover:bg-amber-900 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-2xs transition-colors"
          >
            <span>
              {isExpanded
                ? t('lowStock.hideItems')
                : t('lowStock.reviewShortages', { count: formatNumber(alertItems.length) })}
            </span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Breakdown Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200/80 text-[11px]">
        <span className="text-amber-900 font-medium">{t('lowStock.classification')}</span>
        {outOfStockCount > 0 && (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-300 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
            <span>{t('lowStock.outOfStockCount', { count: formatNumber(outOfStockCount) })}</span>
          </span>
        )}
        {criticalCount > 0 && (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
            <span>{t('lowStock.criticalDeficitCount', { count: formatNumber(criticalCount) })}</span>
          </span>
        )}
        <span className="text-amber-800 font-normal">
          {t('lowStock.replenishNotice')}
        </span>
      </div>

      {/* Expandable Alert Details Panel */}
      {isExpanded && (
        <div className="pt-3 border-t border-amber-200/80 space-y-3 animate-in fade-in zoom-in-95 duration-100">
          {/* Filter Bar */}
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-950 text-xs">
              {t('lowStock.affectedTitle')}
            </span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setFilterSeverity('ALL')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  filterSeverity === 'ALL'
                    ? 'bg-amber-800 text-white'
                    : 'bg-white text-amber-900 border border-amber-200'
                }`}
              >
                {t('lowStock.all', { count: formatNumber(alertItems.length) })}
              </button>
              {outOfStockCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterSeverity('out_of_stock')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    filterSeverity === 'out_of_stock'
                      ? 'bg-red-700 text-white'
                      : 'bg-white text-red-800 border border-red-200'
                  }`}
                >
                  {t('lowStock.outOfStock', { count: formatNumber(outOfStockCount) })}
                </button>
              )}
              {criticalCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterSeverity('critical')}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    filterSeverity === 'critical'
                      ? 'bg-amber-700 text-white'
                      : 'bg-white text-amber-900 border border-amber-200'
                  }`}
                >
                  {t('lowStock.critical', { count: formatNumber(criticalCount) })}
                </button>
              )}
            </div>
          </div>

          {/* Cards Grid of Depleted Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredAlerts.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border bg-white flex flex-col justify-between shadow-2xs space-y-3 ${
                  item.severity === 'out_of_stock'
                    ? 'border-red-300 ring-1 ring-red-200'
                    : item.severity === 'critical'
                    ? 'border-amber-300 ring-1 ring-amber-200'
                    : 'border-stone-200'
                }`}
              >
                <div className="space-y-2">
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-stone-700 bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200">
                      {item.centreCode}
                    </span>
                    {item.severity === 'out_of_stock' ? (
                      <span className="text-[10px] uppercase font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded border border-red-200 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                        <span>{t('lowStock.outOfStockBadge')}</span>
                      </span>
                    ) : item.severity === 'critical' ? (
                      <span className="text-[10px] uppercase font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                        {t('lowStock.criticalDeficitBadge')}
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                        {t('lowStock.lowBufferBadge')}
                      </span>
                    )}
                  </div>

                  {/* Centre Name */}
                  <div>
                    <h5 className="font-bold text-stone-900 text-xs leading-snug line-clamp-1">
                      {item.centreName}
                    </h5>
                    <p className="text-[10px] text-stone-400">
                      {item.taluka}, {item.district}
                    </p>
                  </div>

                  {/* Food Item & Stock Balance Progress Meter */}
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-800">{item.foodItem}</span>
                      <span className="font-extrabold text-red-700 text-sm">
                        {formatNumber(item.currentStock)} {t(`stock.units.${item.unit}`, item.unit)}
                      </span>
                    </div>

                    {/* Progress Bar of Stock vs Threshold */}
                    <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          item.severity === 'out_of_stock'
                            ? 'bg-red-600 w-0'
                            : item.severity === 'critical'
                            ? 'bg-amber-600'
                            : 'bg-emerald-600'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(4, Math.round((item.currentStock / item.effectiveThreshold) * 100))
                          )}%`
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-stone-500 pt-0.5">
                      <span>
                        {t('lowStock.threshold')}: {formatNumber(item.effectiveThreshold)} {t(`stock.units.${item.unit}`, item.unit)}
                      </span>
                      <span className="font-semibold text-red-700">
                        {t('lowStock.deficit')}: -{formatNumber(item.deficit)} {t(`stock.units.${item.unit}`, item.unit)}
                      </span>
                    </div>
                  </div>

                  {/* Days of Feeding Left & Supervisor Info */}
                  <div className="flex items-center justify-between text-[11px] text-stone-600 px-0.5">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-stone-400" />
                      <span>{t('lowStock.supply')}: </span>
                      <strong className={item.daysRemaining <= 1 ? 'text-red-700' : 'text-amber-700'}>
                        {item.daysRemaining <= 0
                          ? t('lowStock.depleted')
                          : t('lowStock.daysLeft', { days: formatNumber(item.daysRemaining) })}
                      </strong>
                    </div>

                    {item.contactPhone && (
                      <a
                        href={`tel:${item.contactPhone}`}
                        className="text-emerald-700 hover:text-emerald-900 font-medium flex items-center space-x-1"
                        title={item.supervisorName}
                      >
                        <Phone className="w-3 h-3" />
                        <span className="text-[10px]">{t('lowStock.call')}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1.5">
                  {onViewCentre && item.centre && (
                    <button
                      type="button"
                      onClick={() => onViewCentre(item.centre!)}
                      className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 bg-stone-50 hover:bg-stone-100 px-2.5 py-1.5 rounded-lg border border-stone-200 transition-colors"
                    >
                      {t('lowStock.inspect')}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (item.centre) {
                        onDispatchStock(item.centre, item.foodItem);
                      }
                    }}
                    className="flex-1 inline-flex items-center justify-center space-x-1 text-[11px] font-bold text-white bg-emerald-800 hover:bg-emerald-900 px-2.5 py-1.5 rounded-lg shadow-2xs transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('lowStock.dispatchStock')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
