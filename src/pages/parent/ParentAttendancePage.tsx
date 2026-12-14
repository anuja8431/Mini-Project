import React from 'react';
import { CalendarCheck } from 'lucide-react';
import { useParentData } from './useParentData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentAttendancePage: React.FC = () => {
  const {
    students,
    selectedStudent,
    selectedStudentId,
    setSelectedStudentId,
    attendance,
    loading,
    error
  } = useParentData();
  const { t, formatDate, formatNumber } = useLanguage();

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

  const presentCount = attendance.filter((a) => a.status === 'present').length;
  const absentCount = attendance.filter((a) => a.status === 'absent').length;

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <CalendarCheck className="w-5 h-5 text-emerald-700" />
            <span>{t('nav.parent.attendance')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{selectedStudent.name}</p>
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">{t('dashboard.parent.daysPresent')}</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatNumber(presentCount)}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">{t('dashboard.parent.daysAbsent')}</div>
          <div className="text-2xl font-bold text-red-700 mt-1">{formatNumber(absentCount)}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">{t('dashboard.parent.attendanceRate')}</div>
          <div className="text-2xl font-bold text-stone-900 mt-1">
            {attendance.length > 0
              ? `${Math.round((presentCount / attendance.length) * 100)}%`
              : '—'}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.mealServed')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                attendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{formatDate(rec.date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          rec.status === 'present'
                            ? 'bg-emerald-100 text-emerald-800'
                            : rec.status === 'absent'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t(`dashboard.teacher.${rec.status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{rec.mealServed ? t('common.yes') : t('common.no')}</td>
                    <td className="px-4 py-3 text-stone-500">{rec.notes || '—'}</td>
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
