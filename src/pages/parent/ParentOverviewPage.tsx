import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Baby,
  MapPin,
  Phone,
  CalendarCheck,
  Utensils,
  Bell,
  Info,
  Clock,
  MessageSquareWarning,
  UserCheck
} from 'lucide-react';
import { useParentData } from './useParentData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { updateOwnUserProfile } from '../../services/dataService';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentOverviewPage: React.FC = () => {
  const {
    students,
    selectedStudent,
    selectedStudentId,
    setSelectedStudentId,
    centre,
    attendance,
    distributions,
    loading,
    error
  } = useParentData();
  const { notifications, unreadCount, resolveNotificationText } = useNotifications();
  const { userProfile } = useAuth();
  const { t, formatDate, formatNumber } = useLanguage();
  const navigate = useNavigate();

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(userProfile?.displayName || '');
  const [profilePhone, setProfilePhone] = useState(userProfile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.uid || !profileName.trim()) {
      setProfileFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await updateOwnUserProfile(userProfile.uid, {
        displayName: profileName.trim(),
        phone: profilePhone.trim()
      });
      setEditingProfile(false);
      setProfileFeedback({ type: 'success', message: t('dashboard.parent.profileSaved') });
    } catch (err) {
      setProfileFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-white rounded-2xl border border-stone-200" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-950 space-y-2">
        <h2 className="text-base font-bold">{t('dashboard.parent.title')}</h2>
        <p>{t('dashboard.parent.noLinkedChildren')}</p>
      </div>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysMeals = distributions.filter((d) => d.distributionDate === todayStr);
  const presentDays = attendance.filter((a) => a.status === 'present').length;

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      {/* Header & Linked Child Switcher */}
      <div className="bg-gradient-to-r from-amber-700 via-orange-600 to-amber-800 text-white p-6 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">{t('dashboard.parent.title')}</h2>
          <p className="text-xs text-amber-100 mt-1 max-w-xl">{t('dashboard.parent.subtitle')}</p>
        </div>

        {students.length > 0 && (
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 text-xs">
            <label className="block text-amber-200 text-[11px] font-semibold mb-1">
              {t('dashboard.parent.selectChild')}
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="bg-white text-stone-900 font-bold px-3 py-2 rounded-lg text-xs w-full sm:w-60 focus:outline-hidden"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.poshanId})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Assigned Centre Details */}
      {centre && (
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs text-stone-700">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-bold text-stone-900">{centre.name}:</span>
            <span className="text-stone-500">{centre.address}</span>
          </div>
          {centre.contactPhone && (
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-1.5 text-stone-700 font-medium">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span>{centre.contactPhone}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/parent/complaints')}
                className="inline-flex items-center space-x-1.5 bg-orange-700 hover:bg-orange-800 text-white px-3 py-1.5 rounded-lg font-semibold"
              >
                <MessageSquareWarning className="w-3.5 h-3.5" />
                <span>{t('complaints.actions.raisePrivateGrievance')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick KPIs for Linked Child */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('/parent/child')}
          className="text-left bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.parent.childProfile')}
            </span>
            <Baby className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-lg font-bold text-stone-900">{selectedStudent?.name}</div>
          <div className="text-[11px] text-stone-500 mt-1">
            {selectedStudent?.weightKg} kg • {selectedStudent?.heightCm} cm
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/parent/attendance')}
          className="text-left bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.parent.attendanceRate')}
            </span>
            <CalendarCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(presentDays)} / {formatNumber(attendance.length)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">
            {t('dashboard.parent.daysPresent')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/parent/notifications')}
          className="text-left bg-white p-4 rounded-xl border border-stone-200 hover:border-amber-400 shadow-2xs transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('nav.parent.notifications')}
            </span>
            <Bell className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(unreadCount)}</div>
          <div className="text-[11px] text-stone-500 mt-1">{t('dashboard.parent.unread')}</div>
        </button>
      </div>

      {/* Today's Meals */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Utensils className="w-4 h-4 text-amber-700" />
            <h3 className="text-sm font-bold text-stone-900">
              {t('dashboard.parent.todaysMenu')} ({formatDate(todayStr)})
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
            {todaysMeals.length > 0
              ? t('dashboard.parent.mealServedToday')
              : t('dashboard.parent.mealPending')}
          </span>
        </div>

        <div className="p-5">
          {todaysMeals.length === 0 ? (
            <div className="text-center py-6 text-xs text-stone-500">
              <Clock className="w-7 h-7 text-stone-300 mx-auto mb-2" />
              <p>{t('dashboard.parent.mealPending')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {todaysMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-amber-900">
                    <span>{t(`stock.mealTypes.${meal.mealType}`, meal.mealType)}</span>
                    <span>
                      {meal.childrenServed} {t('stock.childrenServed')}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1">
                    {meal.foodItem} ({meal.quantityDistributed} {meal.unit})
                  </div>
                  {meal.remarks && <p className="text-stone-600 mt-1">{meal.remarks}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Notifications Preview */}
      {notifications.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900">
              {t('dashboard.parent.notificationsTitle')}
            </h3>
            <button
              type="button"
              onClick={() => navigate('/parent/notifications')}
              className="text-xs font-semibold text-amber-800 hover:underline"
            >
              {t('common.view')}
            </button>
          </div>
          <div className="space-y-2">
            {notifications.slice(0, 3).map((n) => {
              const { title, message } = resolveNotificationText(n);
              return (
                <div key={n.id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                  <div className="font-bold text-stone-900">{title}</div>
                  <p className="text-stone-600 mt-0.5">{message}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ICDS Entitlements */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-xs text-emerald-950">
        <div className="flex items-center space-x-2 font-bold text-sm mb-1">
          <Info className="w-4 h-4 text-emerald-700" />
          <span>{t('dashboard.parent.entitlementsTitle')}</span>
        </div>
        <p className="text-emerald-900 leading-relaxed">{t('dashboard.parent.entitlementsDesc')}</p>
      </div>

      {/* Permitted Parent Contact Details Card */}
      {userProfile && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-bold text-stone-900">
                {t('dashboard.parent.profileTitle')}
              </h3>
            </div>
            {!editingProfile && (
              <button
                type="button"
                onClick={() => {
                  setProfileName(userProfile.displayName || '');
                  setProfilePhone(userProfile.phone || '');
                  setProfileFeedback(null);
                  setEditingProfile(true);
                }}
                className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold"
              >
                {t('dashboard.parent.editProfile')}
              </button>
            )}
          </div>

          {profileFeedback && (
            <ToastBanner
              type={profileFeedback.type}
              message={profileFeedback.message}
              onDismiss={() => setProfileFeedback(null)}
            />
          )}

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  {t('common.name')} *
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                  className="w-full border border-stone-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  {t('dashboard.parent.phoneLabel')}
                </label>
                <input
                  type="text"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold disabled:opacity-60"
                >
                  {savingProfile ? t('common.saving') : t('common.save')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-3 py-2 rounded-lg border border-stone-300 text-stone-700"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-6 text-stone-600">
              <span>
                <strong>{t('common.name')}:</strong> {userProfile.displayName}
              </span>
              <span>
                <strong>{t('common.email')}:</strong> {userProfile.email}
              </span>
              <span>
                <strong>{t('dashboard.parent.phoneLabel')}:</strong> {userProfile.phone || '—'}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
