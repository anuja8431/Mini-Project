import React, { useEffect, useState } from 'react';
import {
  X,
  Clock,
  ShieldCheck,
  Building2,
  User,
  Lock,
  CheckCircle2,
  Send,
  Package
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Complaint,
  ComplaintHistoryEntry,
  ComplaintStatus
} from '../../types';
import {
  subscribeToComplaintHistory,
  updateComplaintStatusAction
} from '../../services/complaintService';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../shared/ToastBanner';

interface Props {
  complaint: Complaint | null;
  onClose: () => void;
}

const ALL_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Acknowledged',
  'Under Review',
  'Action Required',
  'Escalated',
  'Resolved',
  'Closed'
];

export const ComplaintDetailDrawer: React.FC<Props> = ({ complaint, onClose }) => {
  const { userProfile } = useAuth();
  const { t, formatDateTime } = useLanguage();

  const [history, setHistory] = useState<ComplaintHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Under Review');
  const [actionNote, setActionNote] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [additionalInfoRequested, setAdditionalInfoRequested] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [notifyReporter, setNotifyReporter] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (!complaint || !userProfile) {
      setHistory([]);
      return;
    }
    setLoadingHistory(true);
    setFeedback(null);
    setNextStatus(
      complaint.status === 'Submitted'
        ? 'Acknowledged'
        : complaint.status
    );
    setActionNote('');
    setEscalationReason(complaint.escalationReason || '');
    setAdditionalInfoRequested(complaint.additionalInfoRequested || '');
    setResolutionDetails(complaint.resolutionDetails || '');
    setIsInternalNote(false);
    setNotifyReporter(true);

    const unsub = subscribeToComplaintHistory(
      complaint.id,
      userProfile.role,
      (entries) => {
        setHistory(entries);
        setLoadingHistory(false);
      },
      () => setLoadingHistory(false)
    );
    return () => unsub();
  }, [complaint?.id, userProfile?.role]);

  if (!complaint || !userProfile) return null;

  const canManageStatus = userProfile.role === 'admin' || userProfile.role === 'officer';

  const statusColorClass = (status: ComplaintStatus) => {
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

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!actionNote.trim()) {
      setFeedback({ type: 'error', message: t('validation.requiredField') });
      return;
    }
    if (nextStatus === 'Escalated' && !escalationReason.trim()) {
      setFeedback({
        type: 'error',
        message: t('complaints.validation.escalationReasonRequired')
      });
      return;
    }

    setSaving(true);
    try {
      await updateComplaintStatusAction(
        {
          complaint,
          newStatus: nextStatus,
          actionNote: actionNote.trim(),
          isInternalNote,
          notifyReporter: !isInternalNote && notifyReporter,
          escalationReason: nextStatus === 'Escalated' ? escalationReason.trim() : undefined,
          additionalInfoRequested:
            nextStatus === 'Action Required' ? additionalInfoRequested.trim() : undefined,
          resolutionDetails:
            nextStatus === 'Resolved' || nextStatus === 'Closed'
              ? resolutionDetails.trim()
              : undefined
        },
        userProfile
      );
      setActionNote('');
      setFeedback({ type: 'success', message: t('complaints.statusUpdatedSuccess') });
    } catch (err) {
      setFeedback({ type: 'error', message: getReadableFirestoreError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-3xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-stone-900 text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] bg-white/10 px-2 py-0.5 rounded">
                #{complaint.complaintId.slice(0, 10)}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold border ${statusColorClass(
                  complaint.status
                )}`}
              >
                {t(`complaints.statuses.${complaint.status}`, complaint.status)}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-200 border border-amber-400/30">
                {t(`complaints.priorities.${complaint.priority}`, complaint.priority)}
              </span>
              {complaint.isPrivateToParent && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-200 border border-rose-400/30">
                  <Lock className="w-3 h-3" />
                  <span>{t('complaints.privateBadge')}</span>
                </span>
              )}
            </div>
            <h3 className="text-base font-bold">{complaint.title}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-stone-300 hover:text-white hover:bg-white/10"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-5 text-xs text-stone-700">
          {feedback && (
            <ToastBanner
              type={feedback.type}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          )}

          {/* Metadata Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
              <div className="text-[10px] uppercase font-bold text-stone-400 flex items-center space-x-1">
                <Building2 className="w-3 h-3" />
                <span>{t('common.centre')}</span>
              </div>
              <div className="font-bold text-stone-900 mt-1">{complaint.centreName}</div>
              <div className="text-[11px] font-mono text-stone-500">
                {complaint.centreId} {complaint.district ? `• ${complaint.district}` : ''}
              </div>
            </div>

            <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
              <div className="text-[10px] uppercase font-bold text-stone-400 flex items-center space-x-1">
                <User className="w-3 h-3" />
                <span>{t('complaints.fields.submittedBy')}</span>
              </div>
              <div className="font-bold text-stone-900 mt-1">{complaint.submittedByName}</div>
              <div className="text-[11px] text-stone-500">
                {t(`roles.${complaint.submittedByRole}`, complaint.submittedByRole)}
                {complaint.relatedChildName ? ` • ${complaint.relatedChildName}` : ''}
              </div>
            </div>

            <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
              <div className="text-[10px] uppercase font-bold text-stone-400 flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>{t('complaints.fields.submittedAt')}</span>
              </div>
              <div className="font-semibold text-stone-900 mt-1">
                {formatDateTime(complaint.createdAt)}
              </div>
              <div className="text-[11px] text-stone-500">
                {t(`complaints.categories.${complaint.category}`, complaint.category)}
              </div>
            </div>
          </div>

          {/* Stock Shortage Specifics */}
          {complaint.stockItem && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <Package className="w-4 h-4 text-amber-800" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-800 block">
                    {t('stock.foodItem')}
                  </span>
                  <span className="font-bold text-stone-900 text-sm">{complaint.stockItem}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {complaint.availableQuantity !== undefined && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-500 block">
                      {t('complaints.fields.availableQuantity')}
                    </span>
                    <span className="font-bold text-stone-900">
                      {complaint.availableQuantity}{' '}
                      {t(`stock.units.${complaint.unit || 'kg'}`, complaint.unit || 'kg')}
                    </span>
                  </div>
                )}
                {complaint.requiredQuantity !== undefined && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-red-700 block">
                      {t('complaints.fields.requiredQuantity')}
                    </span>
                    <span className="font-bold text-red-800">
                      {complaint.requiredQuantity}{' '}
                      {t(`stock.units.${complaint.unit || 'kg'}`, complaint.unit || 'kg')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase text-stone-500">
              {t('complaints.fields.description')}
            </div>
            <p className="text-stone-800 leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
            {complaint.attachmentName && (
              <div className="pt-2 border-t border-stone-200 text-[11px] text-stone-500">
                {t('complaints.fields.attachment')}:{' '}
                <span className="font-mono font-semibold text-stone-700">
                  {complaint.attachmentName}
                </span>
              </div>
            )}
            {complaint.escalationReason && (
              <div className="pt-2 border-t border-stone-200 text-[11px] text-rose-800">
                <strong>{t('complaints.fields.escalationReason')}:</strong>{' '}
                {complaint.escalationReason}
              </div>
            )}
            {complaint.additionalInfoRequested && (
              <div className="pt-2 border-t border-stone-200 text-[11px] text-amber-900">
                <strong>{t('complaints.fields.additionalInfoRequested')}:</strong>{' '}
                {complaint.additionalInfoRequested}
              </div>
            )}
            {complaint.resolutionDetails && (
              <div className="pt-2 border-t border-stone-200 text-[11px] text-emerald-900">
                <strong>{t('complaints.fields.resolutionDetails')}:</strong>{' '}
                {complaint.resolutionDetails}
              </div>
            )}
          </div>

          {/* Status History Timeline */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-stone-900 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>{t('complaints.historyTitle')}</span>
            </h4>

            {loadingHistory ? (
              <div className="text-stone-400 py-3">{t('common.loading')}</div>
            ) : history.length === 0 ? (
              <div className="text-stone-400 py-3">{t('common.noData')}</div>
            ) : (
              <div className="space-y-2">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-xl border ${
                      entry.isInternalNote
                        ? 'bg-amber-50/60 border-amber-200'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {entry.previousStatus && (
                          <>
                            <span className="text-[10px] font-semibold text-stone-500">
                              {t(`complaints.statuses.${entry.previousStatus}`, entry.previousStatus)}
                            </span>
                            <span className="text-stone-400">→</span>
                          </>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusColorClass(
                            entry.newStatus
                          )}`}
                        >
                          {t(`complaints.statuses.${entry.newStatus}`, entry.newStatus)}
                        </span>
                        {entry.isInternalNote && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">
                            {t('complaints.internalNoteBadge')}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-400">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="text-stone-700 mt-1.5">{entry.actionNote}</p>
                    <div className="text-[10px] text-stone-400 mt-1">
                      {entry.updatedByName} ({t(`roles.${entry.updatedByRole}`, entry.updatedByRole)})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Authorized Official Action Form (Admin / Officer Only) */}
          {canManageStatus && (
            <form
              onSubmit={handleUpdateStatus}
              className="bg-blue-50/50 border border-blue-200 rounded-2xl p-4 space-y-3"
            >
              <div className="font-bold text-blue-950 text-sm flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-blue-800" />
                <span>
                  {userProfile.role === 'officer'
                    ? t('complaints.officerActionTitle')
                    : t('complaints.adminActionTitle')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    {t('complaints.fields.statusUpdate')} *
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t(`complaints.statuses.${st}`, st)}
                      </option>
                    ))}
                  </select>
                </div>

                {nextStatus === 'Escalated' && (
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">
                      {t('complaints.fields.escalationReason')} *
                    </label>
                    <input
                      type="text"
                      value={escalationReason}
                      onChange={(e) => setEscalationReason(e.target.value)}
                      placeholder={t('complaints.placeholders.escalationReason')}
                      required
                      className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                    />
                  </div>
                )}

                {nextStatus === 'Action Required' && (
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">
                      {t('complaints.fields.additionalInfoRequested')}
                    </label>
                    <input
                      type="text"
                      value={additionalInfoRequested}
                      onChange={(e) => setAdditionalInfoRequested(e.target.value)}
                      placeholder={t('complaints.placeholders.additionalInfo')}
                      className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                    />
                  </div>
                )}

                {(nextStatus === 'Resolved' || nextStatus === 'Closed') && (
                  <div>
                    <label className="block font-semibold text-stone-800 mb-1">
                      {t('complaints.fields.resolutionDetails')}
                    </label>
                    <input
                      type="text"
                      value={resolutionDetails}
                      onChange={(e) => setResolutionDetails(e.target.value)}
                      placeholder={t('complaints.placeholders.resolutionDetails')}
                      className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-stone-800 mb-1">
                  {t('complaints.fields.actionNote')} *
                </label>
                <textarea
                  rows={3}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder={t('complaints.placeholders.actionNote')}
                  required
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="w-4 h-4 rounded border-stone-300"
                    />
                    <span>{t('complaints.fields.internalConfidentialNote')}</span>
                  </label>

                  {!isInternalNote && (
                    <label className="inline-flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyReporter}
                        onChange={(e) => setNotifyReporter(e.target.checked)}
                        className="w-4 h-4 rounded border-stone-300"
                      />
                      <span>{t('complaints.fields.notifyReporter')}</span>
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center space-x-1.5 bg-blue-900 hover:bg-blue-950 text-white font-semibold px-4 py-2 rounded-xl shadow-xs disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{saving ? t('common.saving') : t('complaints.updateStatusBtn')}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
