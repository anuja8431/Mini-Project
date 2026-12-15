import React from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useOfficerData } from './useOfficerData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const OfficerAnomaliesPage: React.FC = () => {
  const { anomalies, loading, error } = useOfficerData();
  const { t, formatDate } = useLanguage();

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-700" />
          <span>{t('dashboard.officer.anomaliesTab')} ({anomalies.length})</span>
        </h2>
      </div>

      {anomalies.length === 0 ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-xs text-emerald-900 flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{t('dashboard.officer.noAnomalies')}</span>
        </div>
      ) : (
        <div className="space-y-3">
          {anomalies.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-4 ${
                alert.severity === 'high'
                  ? 'bg-red-50/70 border-red-200 text-red-950'
                  : 'bg-amber-50/70 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex items-start space-x-3">
                <AlertTriangle
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    alert.severity === 'high' ? 'text-red-600' : 'text-amber-600'
                  }`}
                />
                <div>
                  <div className="font-bold text-sm">{alert.centreName}</div>
                  <p className="mt-0.5">
                    {alert.messageKey
                      ? t(alert.messageKey, {
                          ...alert.messageParams,
                          unit: alert.messageParams?.unit
                            ? t(`stock.units.${alert.messageParams.unit}`, String(alert.messageParams.unit))
                            : ''
                        })
                      : alert.message}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] shrink-0">{formatDate(alert.date)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
