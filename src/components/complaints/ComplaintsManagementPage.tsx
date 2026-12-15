import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  PackageX,
  Plus,
  Search,
  Lock,
  Eye,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNotifications } from '../../context/NotificationContext';
import { AnganwadiCentre, Complaint, ComplaintStatus, Student } from '../../types';
import { subscribeToCentres, subscribeToLinkedStudents } from '../../services/dataService';
import { ComplaintFormModal, ComplaintFormMode } from './ComplaintFormModal';
import { ComplaintDetailDrawer } from './ComplaintDetailDrawer';
import { ToastBanner } from '../shared/ToastBanner';

export const ComplaintsManagementPage: React.FC = () => {
  const { userProfile } = useAuth();
  const { t, formatDateTime } = useLanguage();
  const { complaints } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();

  const role = userProfile?.role || 'teacher';

  const [centres, setCentres] = useState<AnganwadiCentre[]>([]);
  const [linkedStudents, setLinkedStudents] = useState<Student[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [search, setSearch] = useState('');
  const [formModalMode, setFormModalMode] = useState<ComplaintFormMode | null>(null);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (role === 'admin') {
      return subscribeToCentres((list) => setCentres(list));
    }
    if (role === 'parent' && userProfile?.uid) {
      return subscribeToLinkedStudents(
        userProfile.linkedStudentIds || [],
        userProfile.uid,
        (list) => setLinkedStudents(list)
      );
    }
  }, [role, userProfile?.uid, (userProfile?.linkedStudentIds || []).join(',')]);

  // Auto-open complaint from ?complaintId=... query param
  useEffect(() => {
    const targetId = searchParams.get('complaintId');
    if (!targetId) return;
    const match = complaints.find((c) => c.id === targetId || c.complaintId === targetId);
    if (match) {
      setSelectedComplaint(match);
    }
  }, [searchParams, complaints]);

  // Keep selectedComplaint fresh when live Firestore updates arrive
  useEffect(() => {
    if (!selectedComplaint) return;
    const updated = complaints.find((c) => c.id === selectedComplaint.id);
    if (updated) {
      setSelectedComplaint(updated);
    }
  }, [complaints, selectedComplaint?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q) {
        return (
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.centreName.toLowerCase().includes(q) ||
          c.complaintId.toLowerCase().includes(q) ||
          (c.stockItem && c.stockItem.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [complaints, statusFilter, search]);

  const handleCloseDrawer = () => {
    setSelectedComplaint(null);
    if (searchParams.has('complaintId')) {
      searchParams.delete('complaintId');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const statusBadgeClass = (status: ComplaintStatus) => {
    switch (status) {
      case 'Submitted':
        return 'bg-stone-100 text-stone-800 border-stone-300';
      case 'Acknowledged':
        return 'bg-sky-100 text-sky-900 border-sky-200';
      case 'Under Review':
        return 'bg-blue-100 text-blue-900 border-blue-200';
      case 'Action Required':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Escalated':
        return 'bg-rose-100 text-rose-900 border-rose-300';
      case 'Resolved':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Closed':
        return 'bg-teal-100 text-teal-900 border-teal-300';
    }
  };

  return (
    <div className="space-y-6">
      <ToastBanner
        type="success"
        message={successMsg}
        onDismiss={() => setSuccessMsg(null)}
      />

      {/* Header & Role Action Buttons */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-emerald-700" />
            <span>{t(`complaints.pageTitle.${role}`, t('complaints.title'))}</span>
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {t(`complaints.pageSubtitle.${role}`, t('complaints.subtitle'))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === 'teacher' && (
            <>
              <button
                type="button"
                onClick={() => setFormModalMode('stock_shortage')}
                className="inline-flex items-center space-x-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xs"
              >
                <PackageX className="w-4 h-4" />
                <span>{t('complaints.actions.reportShortage')}</span>
              </button>
              <button
                type="button"
                onClick={() => setFormModalMode('teacher_complaint')}
                className="inline-flex items-center space-x-1.5 bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xs"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{t('complaints.actions.raiseComplaint')}</span>
              </button>
            </>
          )}

          {role === 'parent' && (
            <button
              type="button"
              onClick={() => setFormModalMode('parent_grievance')}
              className="inline-flex items-center space-x-1.5 bg-orange-700 hover:bg-orange-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{t('complaints.actions.raisePrivateGrievance')}</span>
            </button>
          )}

          {role === 'admin' && (
            <button
              type="button"
              onClick={() => setFormModalMode('admin_escalation')}
              className="inline-flex items-center space-x-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{t('complaints.actions.reportOrEscalate')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Parent Privacy Notice */}
      {role === 'parent' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 flex items-center space-x-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{t('complaints.forms.parentPrivacyNote')}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              'all',
              'Submitted',
              'Acknowledged',
              'Under Review',
              'Action Required',
              'Escalated',
              'Resolved',
              'Closed'
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold border transition-colors ${
                statusFilter === st
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {st === 'all' ? t('common.all') : t(`complaints.statuses.${st}`, st)}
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
            className="w-full pl-8 pr-3 py-1.5 border border-stone-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Complaints List */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-400 space-y-1">
            <ShieldAlert className="w-8 h-8 mx-auto text-stone-300" />
            <div className="font-semibold text-stone-600">{t('complaints.emptyTitle')}</div>
            <div>{t('complaints.emptySubtitle')}</div>
          </div>
        ) : (
          filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedComplaint(c)}
              className="p-4 hover:bg-stone-50 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs transition-colors"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded">
                    #{c.complaintId.slice(0, 8)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadgeClass(
                      c.status
                    )}`}
                  >
                    {t(`complaints.statuses.${c.status}`, c.status)}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                    {t(`complaints.priorities.${c.priority}`, c.priority)}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 text-stone-700">
                    {t(`complaints.categories.${c.category}`, c.category)}
                  </span>
                  {c.isPrivateToParent && (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{t('complaints.privateBadge')}</span>
                    </span>
                  )}
                </div>

                <div className="font-bold text-stone-900 text-sm">{c.title}</div>
                <p className="text-stone-600 line-clamp-2">{c.description}</p>

                <div className="text-[11px] text-stone-400 flex flex-wrap gap-3">
                  <span>{c.centreName}</span>
                  <span>• {c.submittedByName} ({t(`roles.${c.submittedByRole}`, c.submittedByRole)})</span>
                  <span>• {formatDateTime(c.createdAt)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedComplaint(c);
                }}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-100 font-semibold shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{t('common.view')}</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Form Modal */}
      {formModalMode && (
        <ComplaintFormModal
          isOpen={Boolean(formModalMode)}
          mode={formModalMode}
          onClose={() => setFormModalMode(null)}
          onSuccess={() => setSuccessMsg(t('complaints.submittedSuccess'))}
          centres={centres}
          linkedStudents={linkedStudents}
        />
      )}

      {/* Detail / Action Drawer */}
      <ComplaintDetailDrawer complaint={selectedComplaint} onClose={handleCloseDrawer} />
    </div>
  );
};
