import React, { useMemo, useState } from 'react';
import { Building2, Search, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useOfficerData } from './useOfficerData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';
import { BelagaviCentresMap } from '../../components/BelagaviCentresMap';
import { CentreDetailModal } from '../../components/CentreDetailModal';
import { AnganwadiCentre } from '../../types';

export const OfficerCentresPage: React.FC = () => {
  const { centres, stockEntries, distributions, inventory, students, attendance, anomalies, loading, error } =
    useOfficerData();
  const { t, formatNumber } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('ALL');
  const [detailCentre, setDetailCentre] = useState<AnganwadiCentre | null>(null);

  const talukas = useMemo(
    () => Array.from(new Set(centres.map((c) => c.taluka).filter(Boolean))).sort(),
    [centres]
  );

  const filteredCentres = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return centres.filter((c) => {
      const matchesSearch =
        !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
      const matchesBlock = selectedBlock === 'ALL' || c.taluka === selectedBlock;
      return matchesSearch && matchesBlock;
    });
  }, [centres, searchQuery, selectedBlock]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
          <Building2 className="w-5 h-5 text-blue-800" />
          <span>{t('dashboard.officer.centreMatrix')}</span>
        </h2>
      </div>

      <BelagaviCentresMap
        centres={filteredCentres}
        students={students}
        onOpenCentreDetails={(c) => setDetailCentre(c)}
      />

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('common.search')}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden"
            />
          </div>

          <select
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value)}
            className="bg-white border border-stone-300 rounded-lg px-3 py-1.5 text-xs"
          >
            <option value="ALL">{t('dashboard.officer.allBlocks')}</option>
            {talukas.map((tal) => (
              <option key={tal} value={tal}>
                {tal}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.centre')}</th>
                <th className="px-4 py-3">{t('common.taluka')}</th>
                <th className="px-4 py-3 text-center">{t('map.studentCount')}</th>
                <th className="px-4 py-3 text-center">{t('nav.teacher.attendance')}</th>
                <th className="px-4 py-3">{t('stock.totalReceived')}</th>
                <th className="px-4 py-3">{t('stock.totalDistributed')}</th>
                <th className="px-4 py-3">{t('stock.currentStock')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredCentres.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                filteredCentres.map((c) => {
                  const cStudents = students.filter((s) => s.centreId === c.id && s.active);
                  const cAttendance = attendance.filter((a) => a.centreId === c.id);
                  const cPresent = cAttendance.filter((a) => a.status === 'present').length;
                  const recv = stockEntries
                    .filter((s) => s.centreId === c.id && s.unit === 'kg')
                    .reduce((sum, s) => sum + s.quantity, 0);
                  const dist = distributions
                    .filter((d) => d.centreId === c.id && d.unit === 'kg')
                    .reduce((sum, d) => sum + d.quantityDistributed, 0);
                  const bal = inventory
                    .filter((i) => i.centreId === c.id && i.unit === 'kg')
                    .reduce((sum, i) => sum + i.currentStock, 0);
                  const hasFlag = anomalies.some((a) => a.centreId === c.id);

                  return (
                    <tr
                      key={c.id}
                      onClick={() => setDetailCentre(c)}
                      className="hover:bg-stone-50 cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="font-bold text-stone-900">{c.name}</div>
                        <div className="text-[11px] font-mono text-stone-500">
                          {c.code} • {c.locality || c.taluka}
                        </div>
                      </td>
                      <td className="px-4 py-3">{c.taluka}</td>
                      <td className="px-4 py-3 text-center font-bold text-amber-800">
                        {formatNumber(cStudents.length)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {cAttendance.length > 0
                          ? `${formatNumber(cPresent)} / ${formatNumber(cAttendance.length)}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatNumber(Number(recv.toFixed(2)))} {t('stock.units.kg')}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {formatNumber(Number(dist.toFixed(2)))} {t('stock.units.kg')}
                      </td>
                      <td className="px-4 py-3 font-bold text-blue-900">
                        {formatNumber(Number(bal.toFixed(2)))} {t('stock.units.kg')}
                      </td>
                      <td className="px-4 py-3">
                        {hasFlag ? (
                          <span className="inline-flex items-center space-x-1 text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{t('dashboard.officer.attentionNeeded')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{t('dashboard.officer.compliant')}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CentreDetailModal
        isOpen={Boolean(detailCentre)}
        centre={detailCentre}
        onClose={() => setDetailCentre(null)}
      />
    </div>
  );
};
