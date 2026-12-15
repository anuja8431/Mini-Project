import React, { useState } from 'react';
import { Users, Plus, Edit3, Search, X } from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { createOrUpdateStudent } from '../../services/dataService';
import { Student } from '../../types';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherStudentsPage: React.FC = () => {
  const { centreId, centre, centreName, students, loading, error } = useTeacherData();
  const { userProfile } = useAuth();
  const { t, formatDate } = useLanguage();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);

  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Boy' | 'Girl' | 'Other'>('Boy');
  const [poshanId, setPoshanId] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [dietaryPreference, setDietaryPreference] = useState<'All (With Egg)' | 'Vegetarian'>(
    'All (With Egg)'
  );
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const openModal = (student?: Student) => {
    setFeedback(null);
    setModalError(null);
    if (student) {
      setEditing(student);
      setName(student.name);
      setDateOfBirth(student.dateOfBirth);
      setGender(student.gender);
      setPoshanId(student.poshanId);
      setWeightKg(String(student.weightKg));
      setHeightCm(String(student.heightCm));
      setParentName(student.parentName || '');
      setParentEmail(student.parentEmail || '');
      setParentPhone(student.parentPhone || '');
      setBloodGroup(student.bloodGroup || '');
      setDietaryPreference(student.dietaryPreference || 'All (With Egg)');
    } else {
      setEditing(null);
      setName('');
      setDateOfBirth('');
      setGender('Boy');
      setPoshanId('');
      setWeightKg('');
      setHeightCm('');
      setParentName('');
      setParentEmail('');
      setParentPhone('');
      setBloodGroup('');
      setDietaryPreference('All (With Egg)');
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setModalError(null);
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);

    if (!name.trim() || !dateOfBirth || isNaN(w) || w <= 0 || isNaN(h) || h <= 0) {
      setModalError(t('validation.requiredField'));
      return;
    }

    setSaving(true);
    try {
      await createOrUpdateStudent(
        {
          id: editing?.id,
          name: name.trim(),
          dateOfBirth,
          gender,
          poshanId: poshanId.trim() || undefined,
          centreId,
          centreName,
          district: centre?.district,
          parentUid: editing?.parentUid,
          parentName: parentName.trim() || undefined,
          parentEmail: parentEmail.trim().toLowerCase() || undefined,
          parentPhone: parentPhone.trim() || undefined,
          weightKg: w,
          heightCm: h,
          bloodGroup: bloodGroup.trim() || undefined,
          dietaryPreference,
          growthHistory: editing?.growthHistory,
          active: true
        },
        userProfile?.uid || '',
        userProfile?.email || '',
        'teacher'
      );

      setModalOpen(false);
      setModalError(null);
      setFeedback({
        type: 'success',
        message: editing ? t('dashboard.teacher.studentUpdated') : t('dashboard.teacher.studentSaved')
      });
    } catch (err) {
      setModalError(getReadableFirestoreError(err));
    } finally {
      setSaving(false);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.poshanId.toLowerCase().includes(q) ||
      (s.parentName && s.parentName.toLowerCase().includes(q))
    );
  });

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
            <Users className="w-5 h-5 text-teal-700" />
            <span>{t('nav.teacher.students')}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">{centreName}</p>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center space-x-2 bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{t('dashboard.teacher.registerStudent')}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-stone-800">
            {t('dashboard.teacher.enrolledStudents')} ({filtered.length})
          </span>
          <div className="relative w-64">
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

        {loading ? (
          <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
                <tr>
                  <th className="px-4 py-3">{t('dashboard.teacher.studentName')}</th>
                  <th className="px-4 py-3">{t('dashboard.teacher.poshanId')}</th>
                  <th className="px-4 py-3">{t('dashboard.teacher.studentDob')}</th>
                  <th className="px-4 py-3">{t('dashboard.teacher.weightKg')}</th>
                  <th className="px-4 py-3">{t('dashboard.teacher.heightCm')}</th>
                  <th className="px-4 py-3">{t('dashboard.teacher.parentName')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-stone-400">
                      {t('common.noData')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-stone-900">{s.name}</div>
                        <div className="text-[10px] text-stone-500">
                          {t(`dashboard.teacher.${(s.gender || 'other').toLowerCase()}`, s.gender)} • {t('dashboard.teacher.ageFormatted', { years: Math.floor((s.ageMonths || 0) / 12), months: (s.ageMonths || 0) % 12 })}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">{s.poshanId}</td>
                      <td className="px-4 py-3">{formatDate(s.dateOfBirth)}</td>
                      <td className="px-4 py-3 font-semibold">{s.weightKg} {t('stock.units.kg')}</td>
                      <td className="px-4 py-3 font-semibold">{s.heightCm} cm</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-stone-900">{s.parentName || '—'}</div>
                        <div className="text-[10px] text-stone-500">{s.parentEmail || ''}</div>
                        {s.parentPhone && (
                          <div className="text-[10px] font-mono text-stone-400">{s.parentPhone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(s)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded border border-stone-300 hover:bg-stone-100 text-stone-700 font-medium"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{t('common.edit')}</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Register / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden text-xs"
          >
            <div className="bg-teal-800 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {editing ? t('common.edit') : t('dashboard.teacher.registerStudent')}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {modalError && (
                <ToastBanner
                  type="error"
                  message={modalError}
                  onDismiss={() => setModalError(null)}
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.studentName')} *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.poshanId')}
                  </label>
                  <input
                    type="text"
                    value={poshanId}
                    onChange={(e) => setPoshanId(e.target.value)}
                    placeholder="POSHAN-..."
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.studentDob')} *
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.studentGender')} *
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'Boy' | 'Girl' | 'Other')}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="Boy">{t('dashboard.teacher.boy')}</option>
                    <option value="Girl">{t('dashboard.teacher.girl')}</option>
                    <option value="Other">{t('dashboard.teacher.other')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.weightKg')} *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.heightCm')} *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.parentName')}
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.parentEmail')}
                  </label>
                  <input
                    type="email"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="parent@gmail.com"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.parentPhone')}
                  </label>
                  <input
                    type="text"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.teacher.bloodGroup')}
                  </label>
                  <input
                    type="text"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    placeholder="O+"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-teal-800 text-white font-semibold"
                >
                  {saving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
