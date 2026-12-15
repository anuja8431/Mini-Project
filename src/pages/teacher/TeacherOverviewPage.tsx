import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PackagePlus,
  Utensils,
  AlertTriangle,
  Layers,
  Users,
  ClipboardCheck,
  PackageX,
  MessageSquareWarning
} from 'lucide-react';
import { useTeacherData } from './useTeacherData';
import { useLanguage } from '../../context/LanguageContext';
import { RecordStockModal } from '../../components/RecordStockModal';
import { RecordDistributionModal } from '../../components/RecordDistributionModal';
import { ComplaintFormModal, ComplaintFormMode } from '../../components/complaints/ComplaintFormModal';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const TeacherOverviewPage: React.FC = () => {
  const {
    centreId,
    centre,
    centreName,
    students,
    inventory,
    distributions,
    attendanceHistory,
    loading,
    error
  } = useTeacherData();
  const { t, formatNumber } = useLanguage();
  const navigate = useNavigate();

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isDistModalOpen, setIsDistModalOpen] = useState(false);
  const [complaintMode, setComplaintMode] = useState<ComplaintFormMode | null>(null);
  const [complaintSuccess, setComplaintSuccess] = useState<string | null>(null);

  if (!centreId) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-900">
        {t('dashboard.teacher.noCentreAssigned')}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-white rounded-2xl border border-stone-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const totalStockKg = inventory
    .filter((i) => i.unit === 'kg')
    .reduce((sum, i) => sum + i.currentStock, 0);
  const todaysDistributions = distributions.filter((d) => d.distributionDate === todayStr);
  const todaysAttendance = attendanceHistory.filter((a) => a.date === todayStr);
  const presentToday = todaysAttendance.filter((a) => a.status === 'present').length;
  const lowStockItems = inventory.filter((i) => i.currentStock <= i.minimumThreshold);

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />
      <ToastBanner
        type="success"
        message={complaintSuccess}
        onDismiss={() => setComplaintSuccess(null)}
      />

      {/* Centre Profile & Quick Actions */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
              {t('dashboard.teacher.assignedCentreBadge')}
            </span>
            {centre?.code && (
              <span className="text-[11px] text-stone-500 font-mono">{centre.code}</span>
            )}
          </div>
          <h2 className="text-xl font-bold text-stone-900">{centreName}</h2>
          <p className="text-xs text-stone-500">
            {centre?.address || t('dashboard.teacher.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/teacher/attendance')}
            className="inline-flex items-center space-x-1.5 bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{t('dashboard.teacher.markAttendance')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsStockModalOpen(true)}
            className="inline-flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{t('dashboard.teacher.recordStock')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDistModalOpen(true)}
            className="inline-flex items-center space-x-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs"
          >
            <Utensils className="w-4 h-4" />
            <span>{t('dashboard.teacher.logDistribution')}</span>
          </button>

          <button
            type="button"
            onClick={() => setComplaintMode('stock_shortage')}
            className="inline-flex items-center space-x-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs"
          >
            <PackageX className="w-4 h-4" />
            <span>{t('complaints.actions.reportShortage')}</span>
          </button>

          <button
            type="button"
            onClick={() => setComplaintMode('teacher_complaint')}
            className="inline-flex items-center space-x-1.5 bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs"
          >
            <MessageSquareWarning className="w-4 h-4" />
            <span>{t('complaints.actions.raiseComplaint')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.teacher.enrolledStudents')}
            </span>
            <Users className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(students.length)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.teacher.todaysAttendance')}
            </span>
            <ClipboardCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(presentToday)} / {formatNumber(students.length)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.teacher.availableGrain')}
            </span>
            <Layers className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(totalStockKg)} <span className="text-xs font-normal">{t('stock.units.kg')}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.teacher.todaysFeeding')}
            </span>
            <Utensils className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(todaysDistributions.length)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t('dashboard.teacher.stockAlerts')}
            </span>
            <AlertTriangle
              className={`w-4 h-4 ${lowStockItems.length > 0 ? 'text-red-600' : 'text-emerald-600'}`}
            />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(lowStockItems.length)}
          </div>
        </div>
      </div>

      {/* Current Inventory Snapshot */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-stone-900">{t('nav.teacher.stock')}</h3>
          <button
            type="button"
            onClick={() => navigate('/teacher/stock')}
            className="text-xs font-semibold text-teal-800 hover:underline"
          >
            {t('common.view')}
          </button>
        </div>
        {inventory.length === 0 ? (
          <div className="text-xs text-stone-400 py-4 text-center">{t('common.noData')}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {inventory.map((item) => {
              const isLow = item.currentStock <= item.minimumThreshold;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-stone-900">{item.foodItem}</div>
                    <div className="text-[11px] text-stone-500">{item.category}</div>
                  </div>
                  <div className="text-right">
                    <div className={`text-base font-extrabold ${isLow ? 'text-amber-700' : 'text-emerald-900'}`}>
                      {formatNumber(item.currentStock)} {item.unit}
                    </div>
                    <span className="text-[10px] font-semibold text-stone-500">
                      {isLow ? t('stock.low') : t('stock.adequate')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RecordStockModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onSuccess={() => setIsStockModalOpen(false)}
        centreId={centreId}
        centreName={centreName}
        district={centre?.district}
      />

      <RecordDistributionModal
        isOpen={isDistModalOpen}
        onClose={() => setIsDistModalOpen(false)}
        onSuccess={() => setIsDistModalOpen(false)}
        centreId={centreId}
        centreName={centreName}
        district={centre?.district}
      />

      {complaintMode && (
        <ComplaintFormModal
          isOpen={Boolean(complaintMode)}
          mode={complaintMode}
          onClose={() => setComplaintMode(null)}
          onSuccess={() => setComplaintSuccess(t('complaints.submittedSuccess'))}
        />
      )}
    </div>
  );
};
