import React from 'react';
import { Baby, Scale, Ruler, Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { useParentData } from './useParentData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentChildPage: React.FC = () => {
  const {
    students,
    selectedStudent,
    selectedStudentId,
    setSelectedStudentId,
    centre,
    loading,
    error
  } = useParentData();
  const { t, formatDate } = useLanguage();

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  if (!selectedStudent) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-950">
        {t('dashboard.parent.noLinkedChildren')}
      </div>
    );
  }

  const sdUnit = selectedStudent.whoSdUnitKg || 1.05;
  const medianW = selectedStudent.whoMedianWeightKg || selectedStudent.weightKg;
  const zScore = Number(((selectedStudent.weightKg - medianW) / sdUnit).toFixed(2));
  const mamCutoff = Number((medianW - 2 * sdUnit).toFixed(1));
  const samCutoff = Number((medianW - 3 * sdUnit).toFixed(1));

  const growthPoints =
    selectedStudent.growthHistory && selectedStudent.growthHistory.length > 0
      ? selectedStudent.growthHistory.map((pt) => ({
          date: formatDate(pt.date),
          weightKg: pt.weightKg,
          heightCm: pt.heightCm,
          whoMedianWeight: medianW,
          whoMamCutoff: mamCutoff,
          whoSamCutoff: samCutoff
        }))
      : [
          {
            date: formatDate(selectedStudent.updatedAt || selectedStudent.createdAt),
            weightKg: selectedStudent.weightKg,
            heightCm: selectedStudent.heightCm,
            whoMedianWeight: medianW,
            whoMamCutoff: mamCutoff,
            whoSamCutoff: samCutoff
          }
        ];

  const zoneLabel =
    zScore <= -3
      ? t('nutrition.samZone')
      : zScore <= -2
      ? t('nutrition.mamZone')
      : t('nutrition.normalGreenZone');

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <Baby className="w-5 h-5 text-amber-700" />
            <span>{t('nav.parent.child')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{centre?.name}</p>
        </div>

        {students.length > 1 && (
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="border border-stone-300 rounded-lg px-3 py-2 text-xs font-semibold bg-white"
          >
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Child Profile Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-xs text-stone-500">{t('dashboard.teacher.studentName')}</span>
          <div className="mt-1 text-lg font-bold text-stone-900">{selectedStudent.name}</div>
          <div className="text-[11px] font-mono text-stone-500 mt-1">{selectedStudent.poshanId}</div>
          <div className="text-[11px] text-stone-500">
            {t('dashboard.teacher.studentDob')}: {formatDate(selectedStudent.dateOfBirth)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-500">{t('dashboard.teacher.weightKg')}</span>
            <Scale className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {selectedStudent.weightKg} {t('stock.units.kg')}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">{t('nutrition.whoMedian')}: {medianW} {t('stock.units.kg')}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-500">{t('dashboard.teacher.heightCm')}</span>
            <Ruler className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {selectedStudent.heightCm} cm
          </div>
          <div className="text-[11px] text-stone-500 mt-1">
            {t('nutrition.whoMedian')}: {selectedStudent.whoMedianHeightCm} cm
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-500">{t('nutrition.whoZScore')}</span>
            <Activity className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{zScore} SD</div>
          <div className="mt-1 inline-flex items-center space-x-1 text-[11px] font-semibold">
            {zScore <= -2 ? (
              <span className="text-red-700 inline-flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{zoneLabel}</span>
              </span>
            ) : (
              <span className="text-emerald-700 inline-flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{zoneLabel}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Real-Data WHO Growth Trajectory Chart */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h3 className="text-sm font-bold text-stone-900 mb-4">
          {t('nav.parent.child')} — {t('nutrition.whoGrowthRef')}
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={growthPoints}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} unit={` ${t('stock.units.kg')}`} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="weightKg"
                name={t('dashboard.teacher.weightKg')}
                stroke="#047857"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="whoMedianWeight"
                name={t('nutrition.whoMedianWeightLegend')}
                stroke="#2563eb"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="whoMamCutoff"
                name={t('nutrition.mamCutoffLegend')}
                stroke="#d97706"
                strokeDasharray="3 3"
              />
              <Line
                type="monotone"
                dataKey="whoSamCutoff"
                name={t('nutrition.samCutoffLegend')}
                stroke="#dc2626"
                strokeDasharray="2 2"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
