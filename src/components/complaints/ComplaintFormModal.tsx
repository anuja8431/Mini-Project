import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, PackageX, Lock, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  AdminComplaintCategory,
  AnganwadiCentre,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintType,
  FoodUnit,
  ParentComplaintCategory,
  Student,
  TeacherComplaintCategory
} from '../../types';
import { submitComplaintReport } from '../../services/complaintService';
import { getReadableFirestoreError } from '../../firebase';
import { ToastBanner } from '../shared/ToastBanner';

export type ComplaintFormMode = 'stock_shortage' | 'teacher_complaint' | 'parent_grievance' | 'admin_escalation';

interface Props {
  isOpen: boolean;
  mode: ComplaintFormMode;
  onClose: () => void;
  onSuccess: (complaintId: string) => void;
  centres?: AnganwadiCentre[];
  linkedStudents?: Student[];
}

const TEACHER_SHORTAGE_CATEGORIES: TeacherComplaintCategory[] = [
  'rice_shortage',
  'wheat_shortage',
  'dal_shortage',
  'oil_shortage',
  'other_grain_shortage',
  'insufficient_stock',
  'delayed_supply',
  'damaged_expired_stock'
];

const TEACHER_GENERAL_CATEGORIES: TeacherComplaintCategory[] = [
  'distribution_irregularity',
  'infrastructure_problem',
  'other_operational',
  ...TEACHER_SHORTAGE_CATEGORIES
];

const PARENT_CATEGORIES: ParentComplaintCategory[] = [
  'poor_food_quality',
  'food_not_received',
  'irregular_distribution',
  'teacher_conduct',
  'attendance_concern',
  'centre_cleanliness',
  'child_safety',
  'incorrect_child_records',
  'other_service'
];

const ADMIN_CATEGORIES: AdminComplaintCategory[] = [
  'repeated_stock_shortage',
  'serious_irregularity',
  'distribution_irregularity',
  'financial_admin_concern',
  'centre_violation',
  'serious_parent_grievance',
  'government_monitoring_issue'
];

const STOCK_RELATED_CATEGORIES = new Set<string>([
  'rice_shortage',
  'wheat_shortage',
  'dal_shortage',
  'oil_shortage',
  'other_grain_shortage',
  'insufficient_stock',
  'delayed_supply',
  'damaged_expired_stock',
  'repeated_stock_shortage'
]);

const CATEGORY_DEFAULT_FOOD: Record<string, { item: string; unit: FoodUnit }> = {
  rice_shortage: { item: 'Fortified Rice', unit: 'kg' },
  wheat_shortage: { item: 'Fortified Wheat / Atta', unit: 'kg' },
  dal_shortage: { item: 'Arhar / Toor Dal', unit: 'kg' },
  oil_shortage: { item: 'Fortified Soybean Oil', unit: 'litres' }
};

export const ComplaintFormModal: React.FC<Props> = ({
  isOpen,
  mode,
  onClose,
  onSuccess,
  centres = [],
  linkedStudents = []
}) => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();

  const role = userProfile?.role || 'teacher';

  const defaultCategory: ComplaintCategory =
    mode === 'stock_shortage'
      ? 'rice_shortage'
      : mode === 'parent_grievance'
      ? 'poor_food_quality'
      : mode === 'admin_escalation'
      ? 'repeated_stock_shortage'
      : 'distribution_irregularity';

  const [category, setCategory] = useState<ComplaintCategory>(defaultCategory);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('high');
  const [stockItem, setStockItem] = useState('Fortified Rice');
  const [availableQty, setAvailableQty] = useState('');
  const [requiredQty, setRequiredQty] = useState('');
  const [unit, setUnit] = useState<FoodUnit>('kg');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [selectedCentreId, setSelectedCentreId] = useState('');
  const [escalateToOfficer, setEscalateToOfficer] = useState(true);
  const [escalationReason, setEscalationReason] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCategory(defaultCategory);
    setTitle('');
    setDescription('');
    setPriority(mode === 'stock_shortage' || mode === 'admin_escalation' ? 'high' : 'medium');
    setStockItem(defaultCategory === 'rice_shortage' ? 'Fortified Rice' : '');
    setAvailableQty('');
    setRequiredQty('');
    setUnit('kg');
    setSelectedChildId(linkedStudents[0]?.id || '');
    setSelectedCentreId(centres[0]?.id || 'CENTRAL');
    setEscalateToOfficer(true);
    setEscalationReason('');
    setAttachmentName('');
    setError(null);
    setSubmitting(false);
  }, [isOpen, mode, defaultCategory, linkedStudents, centres]);

  useEffect(() => {
    const preset = CATEGORY_DEFAULT_FOOD[category];
    if (preset) {
      setStockItem(preset.item);
      setUnit(preset.unit);
    }
  }, [category]);

  if (!isOpen || !userProfile) return null;

  const isStockRelevant =
    mode === 'stock_shortage' || STOCK_RELATED_CATEGORIES.has(category);

  const categoryOptions: ComplaintCategory[] =
    mode === 'stock_shortage'
      ? TEACHER_SHORTAGE_CATEGORIES
      : mode === 'teacher_complaint'
      ? TEACHER_GENERAL_CATEGORIES
      : mode === 'parent_grievance'
      ? PARENT_CATEGORIES
      : ADMIN_CATEGORIES;

  const selectedChild = linkedStudents.find((s) => s.id === selectedChildId);
  const selectedCentre = centres.find((c) => c.id === selectedCentreId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError(t('validation.requiredField'));
      return;
    }

    if (role === 'parent' && linkedStudents.length > 0 && !selectedChildId) {
      setError(t('validation.selectStudent'));
      return;
    }

    if (role === 'admin' && !selectedCentreId) {
      setError(t('validation.selectCentre'));
      return;
    }

    if (role === 'admin' && escalateToOfficer && !escalationReason.trim()) {
      setError(t('complaints.validation.escalationReasonRequired'));
      return;
    }

    let parsedAvail: number | undefined;
    let parsedReq: number | undefined;
    if (isStockRelevant) {
      if (!stockItem.trim()) {
        setError(t('validation.requiredField'));
        return;
      }
      if (availableQty.trim()) {
        parsedAvail = parseFloat(availableQty);
        if (isNaN(parsedAvail) || parsedAvail < 0) {
          setError(t('validation.positiveNumber'));
          return;
        }
      }
      if (requiredQty.trim()) {
        parsedReq = parseFloat(requiredQty);
        if (isNaN(parsedReq) || parsedReq <= 0) {
          setError(t('validation.positiveNumber'));
          return;
        }
      } else if (mode === 'stock_shortage') {
        setError(t('validation.positiveNumber'));
        return;
      }
    }

    const resolvedTitle =
      title.trim() ||
      (isStockRelevant && stockItem.trim()
        ? `${t(`complaints.categories.${category}`, category)}: ${stockItem.trim()}${
            parsedReq ? ` (${parsedReq} ${unit})` : ''
          }`
        : t(`complaints.categories.${category}`, category));

    const complaintType: ComplaintType =
      mode === 'stock_shortage'
        ? 'stock_shortage'
        : role === 'parent'
        ? 'parent_grievance'
        : role === 'admin'
        ? 'admin_escalation'
        : 'teacher_complaint';

    setSubmitting(true);
    try {
      const res = await submitComplaintReport(
        {
          type: complaintType,
          category,
          title: resolvedTitle.slice(0, 180),
          description: description.trim(),
          priority,
          centreId:
            role === 'admin'
              ? selectedCentreId
              : selectedChild?.centreId || userProfile.centreId,
          centreName:
            role === 'admin'
              ? selectedCentre?.name || t('complaints.centralScope')
              : selectedChild?.centreName || userProfile.centreName,
          district:
            role === 'admin'
              ? selectedCentre?.district || userProfile.district
              : userProfile.district,
          relatedChildId: role === 'parent' ? selectedChildId || undefined : undefined,
          relatedChildName: role === 'parent' ? selectedChild?.name : undefined,
          stockItem: isStockRelevant ? stockItem.trim() : undefined,
          availableQuantity: isStockRelevant ? parsedAvail : undefined,
          requiredQuantity: isStockRelevant ? parsedReq : undefined,
          unit: isStockRelevant ? unit : undefined,
          attachmentName: attachmentName.trim() || undefined,
          escalatedToOfficer: role === 'admin' ? escalateToOfficer : false,
          escalationReason: role === 'admin' ? escalationReason.trim() || undefined : undefined
        },
        userProfile
      );
      onSuccess(res.complaintId);
      onClose();
    } catch (err) {
      setError(getReadableFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-xl w-full overflow-hidden">
        <div
          className={`px-5 py-4 text-white flex items-center justify-between ${
            mode === 'stock_shortage'
              ? 'bg-amber-800'
              : role === 'parent'
              ? 'bg-orange-800'
              : role === 'admin'
              ? 'bg-emerald-900'
              : 'bg-teal-800'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {mode === 'stock_shortage' ? (
              <PackageX className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
            <div>
              <h3 className="text-sm font-bold">
                {mode === 'stock_shortage'
                  ? t('complaints.forms.reportShortageTitle')
                  : mode === 'parent_grievance'
                  ? t('complaints.forms.parentTitle')
                  : mode === 'admin_escalation'
                  ? t('complaints.forms.adminTitle')
                  : t('complaints.forms.teacherTitle')}
              </h3>
              <p className="text-[11px] opacity-85">
                {role === 'parent'
                  ? t('complaints.forms.parentPrivacyNote')
                  : userProfile.centreName || userProfile.centreId || t('complaints.centralScope')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs text-stone-700 max-h-[80vh] overflow-y-auto">
          <ToastBanner type="error" message={error} onDismiss={() => setError(null)} />

          {/* Locked Identity & Centre Scope */}
          {(role === 'teacher' || role === 'parent') && (
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold text-stone-400 block">
                  {t('common.centre')}
                </span>
                <span className="font-bold text-stone-900">
                  {selectedChild?.centreName || userProfile.centreName || userProfile.centreId}
                </span>
              </div>
              {role === 'parent' && (
                <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                  <Lock className="w-3 h-3" />
                  <span>{t('complaints.privateBadge')}</span>
                </span>
              )}
            </div>
          )}

          {/* Category & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('complaints.fields.category')} *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`complaints.categories.${cat}`, cat)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('complaints.fields.priority')} *
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
              >
                {(['low', 'medium', 'high', 'critical'] as ComplaintPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {t(`complaints.priorities.${p}`, p)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Parent: Linked Child Selector */}
          {role === 'parent' && (
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('complaints.fields.relatedChild')} *
              </label>
              {linkedStudents.length === 0 ? (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  {t('dashboard.parent.noLinkedChildren')}
                </div>
              ) : (
                <select
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                  required
                  className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                >
                  {linkedStudents.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.poshanId})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Admin: Affected Centre Selector */}
          {role === 'admin' && (
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('complaints.fields.affectedCentre')} *
              </label>
              <select
                value={selectedCentreId}
                onChange={(e) => setSelectedCentreId(e.target.value)}
                required
                className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
              >
                {centres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) — {c.district}
                  </option>
                ))}
                <option value="CENTRAL">{t('complaints.centralScope')}</option>
              </select>
            </div>
          )}

          {/* Stock Shortage Details */}
          {isStockRelevant && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    {t('stock.foodItem')} *
                  </label>
                  <input
                    type="text"
                    value={stockItem}
                    onChange={(e) => setStockItem(e.target.value)}
                    placeholder={t('complaints.placeholders.stockItem')}
                    required
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    {t('stock.unit')} *
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as FoodUnit)}
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  >
                    {(['kg', 'litres', 'packets', 'quintals', 'units'] as FoodUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {t(`stock.units.${u}`, u)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    {t('complaints.fields.availableQuantity')}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={availableQty}
                    onChange={(e) => setAvailableQty(e.target.value)}
                    placeholder="0"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-800 mb-1">
                    {t('complaints.fields.requiredQuantity')} {mode === 'stock_shortage' ? '*' : ''}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.1"
                    value={requiredQty}
                    onChange={(e) => setRequiredQty(e.target.value)}
                    required={mode === 'stock_shortage'}
                    placeholder="25"
                    className="w-full border border-stone-300 rounded-lg px-3 py-2 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Subject / Title */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('complaints.fields.subject')} ({t('common.optional')})
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('complaints.placeholders.subject')}
              maxLength={180}
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('complaints.fields.description')} *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('complaints.placeholders.description')}
              maxLength={2000}
              required
              className="w-full border border-stone-300 rounded-lg px-3 py-2"
            />
          </div>

          {/* Admin Escalation Option */}
          {role === 'admin' && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-2.5">
              <label className="inline-flex items-center space-x-2 cursor-pointer font-semibold text-blue-950">
                <input
                  type="checkbox"
                  checked={escalateToOfficer}
                  onChange={(e) => setEscalateToOfficer(e.target.checked)}
                  className="w-4 h-4 rounded border-blue-300 text-blue-800"
                />
                <span>{t('complaints.fields.escalateToOfficer')}</span>
              </label>

              {escalateToOfficer && (
                <div>
                  <label className="block font-semibold text-blue-950 mb-1">
                    {t('complaints.fields.escalationReason')} *
                  </label>
                  <input
                    type="text"
                    value={escalationReason}
                    onChange={(e) => setEscalationReason(e.target.value)}
                    placeholder={t('complaints.placeholders.escalationReason')}
                    required
                    className="w-full border border-blue-200 rounded-lg px-3 py-2 bg-white"
                  />
                </div>
              )}
            </div>
          )}

          {/* Optional Attachment Reference */}
          {(role === 'teacher' || role === 'parent') && (
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('complaints.fields.attachment')} ({t('common.optional')})
              </label>
              <input
                type="file"
                onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                className="w-full text-xs text-stone-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-stone-300 file:text-xs file:font-semibold file:bg-stone-50 file:text-stone-700 hover:file:bg-stone-100"
              />
              {attachmentName && (
                <p className="text-[11px] text-emerald-700 mt-1">
                  {t('complaints.attachmentSelected', { name: attachmentName })}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end space-x-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-stone-300 font-semibold text-stone-700 hover:bg-stone-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting || (role === 'parent' && linkedStudents.length === 0)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold shadow-xs disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? t('common.saving') : t('common.submit')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
