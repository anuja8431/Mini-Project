import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Shield,
  Baby,
  X
} from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserProfile, UserRole } from '../../types';
import {
  createOrUpdateUserInvite,
  deleteUserInvite,
  updateUserAssignment
} from '../../services/adminUserService';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const AdminUsersPage: React.FC = () => {
  const { users, invites, centres, students } = useAdminData();
  const { userProfile } = useAuth();
  const { t, formatDate } = useLanguage();

  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [tab, setTab] = useState<'users' | 'invites'>('users');

  // Invite Form State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('teacher');
  const [inviteCentreId, setInviteCentreId] = useState('');
  const [inviteDistrict, setInviteDistrict] = useState('');
  const [inviteStudentIds, setInviteStudentIds] = useState<string[]>([]);
  const [submittingInvite, setSubmittingInvite] = useState(false);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('teacher');
  const [editCentreId, setEditCentreId] = useState('');
  const [editDistrict, setEditDistrict] = useState('');
  const [editStudentIds, setEditStudentIds] = useState<string[]>([]);
  const [savingUser, setSavingUser] = useState(false);

  // Confirmation Dialog State
  const [confirmToggleUser, setConfirmToggleUser] = useState<UserProfile | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const districts = useMemo(
    () => Array.from(new Set(centres.map((c) => c.district).filter(Boolean))).sort(),
    [centres]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesSearch =
        !q ||
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.centreName && u.centreName.toLowerCase().includes(q));
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, searchQuery]);

  const studentsInInviteCentre = useMemo(() => {
    if (!inviteCentreId) return students;
    return students.filter((s) => s.centreId === inviteCentreId);
  }, [students, inviteCentreId]);

  const studentsInEditCentre = useMemo(() => {
    if (!editCentreId) return students;
    return students.filter((s) => s.centreId === editCentreId);
  }, [students, editCentreId]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const emailLower = inviteEmail.trim().toLowerCase();
    if (!emailLower || !emailLower.includes('@') || !inviteName.trim()) {
      setFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }

    if ((inviteRole === 'teacher' || inviteRole === 'parent') && !inviteCentreId) {
      setFeedback({ type: 'error', message: t('validation.selectCentre') });
      return;
    }

    const existingUser = users.find((u) => u.email.toLowerCase() === emailLower);
    if (existingUser) {
      setFeedback({ type: 'error', message: t('dashboard.admin.inviteDuplicate') });
      return;
    }

    const selectedCentre = centres.find((c) => c.id === inviteCentreId);

    setSubmittingInvite(true);
    try {
      await createOrUpdateUserInvite(
        {
          email: emailLower,
          displayName: inviteName.trim(),
          assignedRole: inviteRole,
          centreId:
            inviteRole === 'teacher' || inviteRole === 'parent' ? inviteCentreId : undefined,
          centreName:
            inviteRole === 'teacher' || inviteRole === 'parent' ? selectedCentre?.name : undefined,
          district: inviteRole === 'officer' ? inviteDistrict || undefined : selectedCentre?.district,
          linkedStudentIds: inviteRole === 'parent' ? inviteStudentIds : [],
          active: true
        },
        userProfile?.uid || '',
        userProfile?.email || ''
      );
      setInviteEmail('');
      setInviteName('');
      setInviteStudentIds([]);
      setFeedback({ type: 'success', message: t('dashboard.admin.inviteSuccess') });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSubmittingInvite(false);
    }
  };

  const openEditUser = (u: UserProfile) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditCentreId(u.centreId || '');
    setEditDistrict(u.district || '');
    setEditStudentIds(u.linkedStudentIds || []);
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingUser(true);
    setFeedback(null);

    const centreObj = centres.find((c) => c.id === editCentreId);
    try {
      await updateUserAssignment(
        editingUser,
        {
          role: editRole,
          centreId: editRole === 'teacher' || editRole === 'parent' ? editCentreId || null : null,
          centreName:
            editRole === 'teacher' || editRole === 'parent' ? centreObj?.name || null : null,
          district: editRole === 'officer' ? editDistrict || null : centreObj?.district || null,
          linkedStudentIds: editRole === 'parent' ? editStudentIds : []
        },
        userProfile?.uid || '',
        userProfile?.email || ''
      );
      setEditingUser(null);
      setFeedback({ type: 'success', message: t('dashboard.admin.userUpdated') });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSavingUser(false);
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!confirmToggleUser) return;
    setFeedback(null);
    try {
      await updateUserAssignment(
        confirmToggleUser,
        { active: !confirmToggleUser.active },
        userProfile?.uid || '',
        userProfile?.email || ''
      );
      setFeedback({ type: 'success', message: t('dashboard.admin.userUpdated') });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setConfirmToggleUser(null);
    }
  };

  const toggleStudentSelection = (
    studentId: string,
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId]
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="text-xl font-bold text-stone-900">{t('dashboard.admin.usersTitle')}</h2>
        <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.usersSubtitle')}</p>
      </div>

      {feedback && (
        <ToastBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Pre-register / Invite User Form */}
      <form
        onSubmit={handleCreateInvite}
        className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-4 text-xs"
      >
        <div className="flex items-center space-x-2 text-sm font-bold text-stone-900">
          <UserPlus className="w-4 h-4 text-emerald-700" />
          <span>{t('dashboard.admin.inviteUser')}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t('dashboard.admin.inviteEmail')} *
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="name@gmail.com"
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t('dashboard.admin.inviteName')} *
            </label>
            <input
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder={t('dashboard.admin.inviteName')}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {t('dashboard.admin.inviteRole')} *
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            >
              <option value="teacher">{t('roles.teacher')}</option>
              <option value="parent">{t('roles.parent')}</option>
              <option value="officer">{t('roles.officer')}</option>
              <option value="admin">{t('roles.admin')}</option>
            </select>
          </div>

          {(inviteRole === 'teacher' || inviteRole === 'parent') && (
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                {t('dashboard.admin.inviteCentre')} *
              </label>
              <select
                value={inviteCentreId}
                onChange={(e) => setInviteCentreId(e.target.value)}
                required
                className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="">{t('common.centre')}</option>
                {centres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {inviteRole === 'officer' && (
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                {t('dashboard.admin.inviteDistrict')}
              </label>
              <select
                value={inviteDistrict}
                onChange={(e) => setInviteDistrict(e.target.value)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="">{t('common.all')}</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Link Children when inviting a Parent */}
        {inviteRole === 'parent' && studentsInInviteCentre.length > 0 && (
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
            <div className="font-semibold text-amber-950 mb-2 flex items-center space-x-1.5">
              <Baby className="w-4 h-4 text-amber-700" />
              <span>{t('dashboard.admin.linkStudents')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {studentsInInviteCentre.map((st) => {
                const selected = inviteStudentIds.includes(st.id);
                return (
                  <label
                    key={st.id}
                    className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] font-medium ${
                      selected
                        ? 'bg-amber-700 text-white border-amber-700'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() =>
                        toggleStudentSelection(st.id, inviteStudentIds, setInviteStudentIds)
                      }
                      className="sr-only"
                    />
                    <span>
                      {st.name} ({st.poshanId})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submittingInvite}
            className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold px-4 py-2 rounded-xl shadow-xs disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{submittingInvite ? t('common.saving') : t('dashboard.admin.inviteUser')}</span>
          </button>
        </div>
      </form>

      {/* Tabs: Registered Users vs Invitations */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="px-5 pt-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex space-x-6 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`pb-3 border-b-2 ${
                tab === 'users'
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-stone-500'
              }`}
            >
              {t('dashboard.admin.tabUsers')} ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('invites')}
              className={`pb-3 border-b-2 ${
                tab === 'invites'
                  ? 'border-emerald-700 text-emerald-900'
                  : 'border-transparent text-stone-500'
              }`}
            >
              {t('dashboard.admin.tabInvites')} ({invites.length})
            </button>
          </div>

          {tab === 'users' && (
            <div className="flex flex-wrap items-center gap-2 pb-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('common.search')}
                  className="pl-8 pr-3 py-1.5 border border-stone-300 rounded-lg text-xs focus:outline-hidden"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                <option value="all">{t('common.all')}</option>
                <option value="teacher">{t('dashboard.admin.tabTeachers')}</option>
                <option value="parent">{t('dashboard.admin.tabParents')}</option>
                <option value="officer">{t('dashboard.admin.tabOfficers')}</option>
                <option value="admin">{t('roles.admin')}</option>
              </select>
            </div>
          )}
        </div>

        {tab === 'users' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 border-b border-stone-200 font-semibold">
                <tr>
                  <th className="px-4 py-3">{t('common.name')}</th>
                  <th className="px-4 py-3">{t('common.email')}</th>
                  <th className="px-4 py-3">{t('common.role')}</th>
                  <th className="px-4 py-3">{t('common.centre')} / {t('common.district')}</th>
                  <th className="px-4 py-3">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                      {t('dashboard.admin.noUsers')}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        <div>{u.displayName}</div>
                        {u.phone && (
                          <div className="text-[10px] font-mono text-stone-400">{u.phone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-stone-100 border border-stone-200 font-semibold">
                          <Shield className="w-3 h-3 text-emerald-700" />
                          <span>{t(`roles.${u.role}`)}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div>{u.centreName || u.monitoringScope || u.district || '—'}</div>
                        {u.role === 'parent' && u.linkedStudentIds && u.linkedStudentIds.length > 0 && (
                          <div className="text-[10px] text-amber-800 font-medium space-y-0.5 mt-0.5">
                            {u.linkedStudentIds.map((sid) => {
                              const st = students.find((item) => item.id === sid);
                              return (
                                <div key={sid}>
                                  {st ? `${st.name} (${st.poshanId})` : sid}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {u.role === 'teacher' && u.centreId && (
                          <div className="text-[10px] text-teal-800 font-medium mt-0.5">
                            {students.filter((st) => st.centreId === u.centreId).length}{' '}
                            {t('dashboard.admin.totalChildren')}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {u.active ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{t('common.active')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 text-red-800 bg-red-50 border border-red-200 px-2 py-0.5 rounded font-semibold">
                            <XCircle className="w-3 h-3" />
                            <span>{t('common.inactive')}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded border border-stone-300 hover:bg-stone-100 text-stone-700 font-medium"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{t('common.edit')}</span>
                        </button>
                        {u.uid !== userProfile?.uid && (
                          <button
                            type="button"
                            onClick={() => setConfirmToggleUser(u)}
                            className={`inline-flex items-center px-2.5 py-1 rounded border font-semibold ${
                              u.active
                                ? 'border-red-300 text-red-700 hover:bg-red-50'
                                : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.active ? t('common.deactivate') : t('common.activate')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 border-b border-stone-200 font-semibold">
                <tr>
                  <th className="px-4 py-3">{t('common.email')}</th>
                  <th className="px-4 py-3">{t('common.name')}</th>
                  <th className="px-4 py-3">{t('common.role')}</th>
                  <th className="px-4 py-3">{t('common.centre')} / {t('common.district')}</th>
                  <th className="px-4 py-3">{t('common.status')}</th>
                  <th className="px-4 py-3">{t('common.date')}</th>
                  <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {invites.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-stone-400">
                      {t('dashboard.admin.noInvites')}
                    </td>
                  </tr>
                ) : (
                  invites.map((inv) => (
                    <tr key={inv.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-mono text-[11px]">{inv.email}</td>
                      <td className="px-4 py-3 font-semibold">{inv.displayName}</td>
                      <td className="px-4 py-3">{t(`roles.${inv.assignedRole}`)}</td>
                      <td className="px-4 py-3">{inv.centreName || inv.district || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                            inv.status === 'claimed'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {t(`common.${inv.status}`, inv.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-500">
                        {inv.createdAt ? formatDate(inv.createdAt) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteUserInvite(
                                inv.id,
                                userProfile?.uid || '',
                                userProfile?.email || ''
                              );
                            } catch (err) {
                              setFeedback({
                                type: 'error',
                                message: getReadableFirestoreError(err)
                              });
                            }
                          }}
                          className="inline-flex items-center space-x-1 text-red-700 hover:bg-red-50 px-2 py-1 rounded border border-red-200"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{t('common.delete')}</span>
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

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveUserEdit}
            className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto text-xs my-auto"
          >
            <div className="bg-emerald-900 text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{editingUser.displayName}</h3>
                <p className="text-[11px] text-emerald-200">{editingUser.email}</p>
              </div>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block font-semibold mb-1">{t('dashboard.admin.inviteRole')}</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="teacher">{t('roles.teacher')}</option>
                  <option value="parent">{t('roles.parent')}</option>
                  <option value="officer">{t('roles.officer')}</option>
                  <option value="admin">{t('roles.admin')}</option>
                </select>
              </div>

              {(editRole === 'teacher' || editRole === 'parent') && (
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.admin.inviteCentre')}
                  </label>
                  <select
                    value={editCentreId}
                    onChange={(e) => setEditCentreId(e.target.value)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="">{t('common.centre')}</option>
                    {centres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {editRole === 'officer' && (
                <div>
                  <label className="block font-semibold mb-1">
                    {t('dashboard.admin.inviteDistrict')}
                  </label>
                  <select
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="">{t('common.all')}</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {editRole === 'parent' && (
                <div>
                  <label className="block font-semibold mb-1.5">
                    {t('dashboard.admin.linkStudents')}
                  </label>
                  <div className="max-h-40 overflow-y-auto border border-stone-200 rounded-lg p-2.5 space-y-1.5 bg-stone-50">
                    {studentsInEditCentre.length === 0 ? (
                      <div className="text-stone-400">{t('common.noData')}</div>
                    ) : (
                      studentsInEditCentre.map((st) => {
                        const checked = editStudentIds.includes(st.id);
                        return (
                          <label
                            key={st.id}
                            className="flex items-center space-x-2 cursor-pointer p-1 rounded hover:bg-white"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                toggleStudentSelection(st.id, editStudentIds, setEditStudentIds)
                              }
                            />
                            <span className="font-medium text-stone-800">
                              {st.name} ({st.poshanId})
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-lg border border-stone-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-4 py-2 rounded-lg bg-emerald-800 text-white font-semibold"
                >
                  {savingUser ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Activate / Deactivate Dialog */}
      {confirmToggleUser && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-sm w-full p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-stone-900">{t('common.confirmAction')}</h3>
            <p className="text-stone-600 leading-relaxed">
              {confirmToggleUser.active
                ? t('dashboard.admin.confirmDeactivate', { email: confirmToggleUser.email })
                : t('dashboard.admin.confirmActivate', { email: confirmToggleUser.email })}
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setConfirmToggleUser(null)}
                className="px-3.5 py-2 rounded-lg border border-stone-300 font-medium"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleActive}
                className={`px-3.5 py-2 rounded-lg text-white font-semibold ${
                  confirmToggleUser.active ? 'bg-red-700 hover:bg-red-800' : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
