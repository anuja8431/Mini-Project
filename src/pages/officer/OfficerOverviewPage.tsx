import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Package, Clock, AlertTriangle, Printer, Users, ClipboardCheck } from 'lucide-react';
import { useOfficerData } from './useOfficerData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';
import { BelagaviCentresMap } from '../../components/BelagaviCentresMap';
import { CentreDetailModal } from '../../components/CentreDetailModal';
import { AnganwadiCentre } from '../../types';

export const OfficerOverviewPage: React.FC = () => {
  const {
    officerDistrict,
    centres,
    stockEntries,
    distributions,
    inventory,
    students,
    attendance,
    anomalies,
    loading,
    error
  } = useOfficerData();
  const { t, formatNumber } = useLanguage();
  const navigate = useNavigate();
  const [detailCentre, setDetailCentre] = useState<AnganwadiCentre | null>(null);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-white rounded-2xl border border-stone-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  const totalChildren =
    students.length > 0
      ? students.filter((s) => s.active).length
      : centres.reduce((sum, c) => sum + (c.childrenCount || 0), 0);
  const totalPresent = attendance.filter((a) => a.status === 'present').length;
  const attendancePct =
    attendance.length > 0 ? Math.round((totalPresent / attendance.length) * 100) : 0;
  const totalInflowKg = stockEntries
    .filter((s) => s.unit === 'kg')
    .reduce((sum, s) => sum + s.quantity, 0);
  const totalDistKg = distributions
    .filter((d) => d.unit === 'kg')
    .reduce((sum, d) => sum + d.quantityDistributed, 0);
  const totalReserveKg = inventory
    .filter((i) => i.unit === 'kg')
    .reduce((sum, i) => sum + i.currentStock, 0);

  const missingUpdatesCount = anomalies.filter((a) => a.type === 'missing_update').length;
  const lowStockCount = anomalies.filter((a) => a.type === 'critical_low_stock').length;

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
            {t('dashboard.officer.badge')} {officerDistrict ? `• ${officerDistrict}` : ''}
          </span>
          <h2 className="text-xl font-bold text-stone-900 mt-1">{t('dashboard.officer.title')}</h2>
          <p className="text-xs text-stone-500 mt-0.5">{t('dashboard.officer.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center space-x-2 bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs self-start md:self-auto"
        >
          <Printer className="w-4 h-4" />
          <span>{t('common.printReport')}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.officer.monitoredCentres')}
            </span>
            <Building2 className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(centres.length)}</div>
          <div className="text-[11px] text-stone-400 mt-1">
            {formatNumber(totalChildren)} {t('dashboard.admin.totalChildren')}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.admin.totalChildren')}
            </span>
            <Users className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(totalChildren)}</div>
          <div className="text-[11px] text-stone-400 mt-1">
            {attendance.length > 0 ? (
              <span className="inline-flex items-center space-x-1 text-emerald-700 font-medium">
                <ClipboardCheck className="w-3 h-3" />
                <span>{attendancePct}% {t('dashboard.teacher.present')}</span>
              </span>
            ) : (
              t('common.active')
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.officer.grainsReserve')}
            </span>
            <Package className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(Number(totalReserveKg.toFixed(2)))}{' '}
            <span className="text-xs font-normal">{t('stock.units.kg')}</span>
          </div>
          <div className="text-[11px] text-stone-400 mt-1">
            {formatNumber(Number(totalInflowKg.toFixed(2)))} /{' '}
            {formatNumber(Number(totalDistKg.toFixed(2)))} {t('stock.units.kg')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/officer/anomalies')}
          className={`text-left p-4 rounded-xl border shadow-2xs ${
            missingUpdatesCount > 0
              ? 'bg-red-50/70 border-red-200'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700">
              {t('dashboard.officer.missingUpdates')}
            </span>
            <Clock className={`w-4 h-4 ${missingUpdatesCount > 0 ? 'text-red-700' : 'text-stone-400'}`} />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(missingUpdatesCount)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/officer/anomalies')}
          className={`text-left p-4 rounded-xl border shadow-2xs ${
            lowStockCount > 0
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-white border-stone-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700">
              {t('dashboard.officer.lowStockFlags')}
            </span>
            <AlertTriangle className={`w-4 h-4 ${lowStockCount > 0 ? 'text-amber-700' : 'text-stone-400'}`} />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(lowStockCount)}</div>
        </button>
      </div>

      {/* Map-based Monitoring */}
      <BelagaviCentresMap
        centres={centres}
        students={students}
        onOpenCentreDetails={(c) => setDetailCentre(c)}
      />

      {/* Quick Anomalies Summary */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900">
            {t('dashboard.officer.anomaliesTab')} ({anomalies.length})
          </h3>
          <button
            type="button"
            onClick={() => navigate('/officer/anomalies')}
            className="text-xs font-semibold text-blue-800 hover:underline"
          >
            {t('common.view')}
          </button>
        </div>

        {anomalies.length === 0 ? (
          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            {t('dashboard.officer.noAnomalies')}
          </div>
        ) : (
          <div className="space-y-2">
            {anomalies.slice(0, 5).map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl border text-xs ${
                  a.severity === 'high'
                    ? 'bg-red-50/60 border-red-200 text-red-900'
                    : 'bg-amber-50/60 border-amber-200 text-amber-900'
                }`}
              >
                <div className="font-bold">{a.centreName}</div>
                <div className="mt-0.5">
                  {a.messageKey
                    ? t(a.messageKey, {
                        ...a.messageParams,
                        unit: a.messageParams?.unit
                          ? t(`stock.units.${a.messageParams.unit}`, String(a.messageParams.unit))
                          : ''
                      })
                    : a.message}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <CentreDetailModal
        isOpen={Boolean(detailCentre)}
        centre={detailCentre}
        onClose={() => setDetailCentre(null)}
      />
    </div>
  );
};
