import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Save } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  subscribeToCentreAttendanceByDate,
  saveBatchAttendance,
  BatchAttendanceItem
} from '../../services/dataService';
import { AttendanceStatus } from '../../types';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherAttendancePage: React.FC = () => {
  const { centreId, centre, centreName, students, attendanceHistory, error } = useTeacherData();
  const { userProfile } = useAuth();
  const { t, formatDate } = useLanguage();

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [drafts, setDrafts] = useState<
    Record<string, { status: AttendanceStatus; mealServed: boolean; notes: string }>
  >({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Sync draft rows from Firestore for the selected date + enrolled students
  useEffect(() => {
    if (!centreId || !selectedDate) return;

    const unsub = subscribeToCentreAttendanceByDate(centreId, selectedDate, (existing) => {
      const byStudent = new Map(existing.map((r) => [r.studentId, r]));
      const next: Record<
        string,
        { status: AttendanceStatus; mealServed: boolean; notes: string }
      > = {};

      students.forEach((st) => {
        const rec = byStudent.get(st.id);
        next[st.id] = {
          status: rec?.status || 'present',
          mealServed: rec ? rec.mealServed : true,
          notes: rec?.notes || ''
        };
      });

      setDrafts(next);
    });

    return () => unsub();
  }, [centreId, selectedDate, students]);

  const handleSave = async () => {
    if (!centreId || students.length === 0) return;
    setSaving(true);
    setFeedback(null);

    try {
      const entries: BatchAttendanceItem[] = students.map((st) => {
        const row = drafts[st.id] || { status: 'present', mealServed: true, notes: '' };
        return {
          studentId: st.id,
          studentName: st.name,
          status: row.status,
          mealServed: row.status === 'present' ? row.mealServed : false,
          notes: row.notes
        };
      });

      await saveBatchAttendance(
        centreId,
        centreName,
        centre?.district,
        selectedDate,
        entries,
        userProfile?.uid || '',
        userProfile?.email || '',
        userProfile?.displayName || 'Teacher'
      );

      setFeedback({
        type: 'success',
        message: t('dashboard.teacher.attendanceSaved', { count: entries.length })
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSaving(false);
    }
  };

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
      {feedback && (
        <ToastBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <ClipboardCheck className="w-5 h-5 text-teal-700" />
            <span>{t('nav.teacher.attendance')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{centreName}</p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-stone-700">
            {t('dashboard.teacher.attendanceDate')}:
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-stone-300 rounded-lg px-3 py-1.5 text-xs bg-white"
          />
        </div>
      </div>

      {/* Mark Attendance Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('dashboard.teacher.studentName')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.poshanId')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.mealServed')}</th>
                <th className="px-4 py-3">{t('common.remarks')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-stone-400">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                students.map((st) => {
                  const row = drafts[st.id] || { status: 'present', mealServed: true, notes: '' };
                  return (
                    <tr key={st.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-bold text-stone-900">{st.name}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{st.poshanId}</td>
                      <td className="px-4 py-3">
                        <div className="inline-flex rounded-lg border border-stone-200 overflow-hidden">
                          {(['present', 'absent', 'excused'] as AttendanceStatus[]).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [st.id]: {
                                    ...row,
                                    status,
                                    mealServed: status === 'present' ? row.mealServed : false
                                  }
                                }))
                              }
                              className={`px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                row.status === status
                                  ? status === 'present'
                                    ? 'bg-emerald-700 text-white'
                                    : status === 'absent'
                                    ? 'bg-red-700 text-white'
                                    : 'bg-amber-600 text-white'
                                  : 'bg-white text-stone-600 hover:bg-stone-100'
                              }`}
                            >
                              {t(`dashboard.teacher.${status}`)}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={row.status === 'present' && row.mealServed}
                          disabled={row.status !== 'present'}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [st.id]: { ...row, mealServed: e.target.checked }
                            }))
                          }
                          className="w-4 h-4 rounded border-stone-300 text-teal-700"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={row.notes}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [st.id]: { ...row, notes: e.target.value }
                            }))
                          }
                          placeholder={t('common.optional')}
                          className="w-full border border-stone-200 rounded px-2 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {students.length > 0 && (
          <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center space-x-2 bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('common.saving') : t('dashboard.teacher.markAttendance')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Recent Attendance History */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 text-xs font-bold text-stone-800">
          {t('dashboard.teacher.attendanceHistory')} ({attendanceHistory.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.studentName')}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3">{t('dashboard.teacher.mealServed')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {attendanceHistory.slice(0, 30).map((rec) => (
                <tr key={rec.id} className="hover:bg-stone-50">
                  <td className="px-4 py-2.5 font-mono">{formatDate(rec.date)}</td>
                  <td className="px-4 py-2.5 font-semibold">{rec.studentName}</td>
                  <td className="px-4 py-2.5">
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
                  <td className="px-4 py-2.5">{rec.mealServed ? t('common.yes') : t('common.no')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
