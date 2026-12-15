import React, { useMemo, useState } from 'react';
import { ShieldAlert, AlertTriangle, Clock, Search } from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useLanguage } from '../../context/LanguageContext';
import { isSuspiciousAuditActivity } from '../../services/dataService';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const AdminAuditPage: React.FC = () => {
  const { auditLogs, centres, error } = useAdminData();
  const { t, formatDateTime } = useLanguage();

  const [filter, setFilter] = useState<'all' | 'suspicious' | 'stock' | 'distribution' | 'users'>(
    'all'
  );
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (filter === 'suspicious' && !isSuspiciousAuditActivity(log)) return false;
      if (filter === 'stock' && !log.action.includes('STOCK')) return false;
      if (filter === 'distribution' && !log.action.includes('DISTRIBUTION')) return false;
      if (
        filter === 'users' &&
        !log.action.includes('USER') &&
        !log.action.includes('CENTRE') &&
        !log.action.includes('STUDENT')
      ) {
        return false;
      }
      if (q) {
        return (
          log.action.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q) ||
          log.userEmail.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, filter, search]);

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-rose-700" />
          <h2 className="text-xl font-bold text-stone-900">{t('dashboard.admin.auditTitle')}</h2>
        </div>
        <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.auditSubtitle')}</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['all', t('dashboard.admin.auditFilterAll')],
                ['suspicious', t('dashboard.admin.auditFilterSuspicious')],
                ['stock', t('dashboard.admin.auditFilterStock')],
                ['distribution', t('dashboard.admin.auditFilterDistribution')],
                ['users', t('dashboard.admin.auditFilterUsers')]
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  filter === key
                    ? 'bg-emerald-800 text-white'
                    : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
              className="w-full pl-8 pr-3 py-1.5 border border-stone-300 rounded-lg text-xs bg-white focus:outline-hidden"
            />
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-400">{t('common.noData')}</div>
          ) : (
            filteredLogs.map((log) => {
              const suspicious = isSuspiciousAuditActivity(log);
              const centre = centres.find((c) => c.id === log.centreId);
              return (
                <div
                  key={log.id}
                  className={`p-4 flex items-start space-x-3 text-xs ${
                    suspicious ? 'bg-rose-50/40 border-l-4 border-rose-500' : ''
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-md mt-0.5 shrink-0 ${
                      suspicious ? 'bg-rose-100 text-rose-800' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {suspicious ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-stone-100 text-stone-900">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {formatDateTime(log.timestamp)}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {t(`roles.${log.userRole}`, log.userRole)}
                      </span>
                    </div>
                    <p className="text-stone-800 font-medium">{log.details}</p>
                    <div className="text-[11px] text-stone-500 flex flex-wrap gap-3">
                      <span>{log.userEmail}</span>
                      {centre && <span>{centre.name}</span>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
