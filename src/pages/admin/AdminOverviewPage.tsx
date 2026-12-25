import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  Package,
  Utensils,
  AlertTriangle,
  UserCheck,
  MailPlus,
  Download,
  ChevronDown,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AnganwadiCentre, AuditLog } from '../../types';
import { LowStockAlertBanner } from '../../components/LowStockAlertBanner';
import { DistributionTrendsChart } from '../../components/DistributionTrendsChart';
import { RecordStockModal } from '../../components/RecordStockModal';
import { RecentAuditToast } from '../../components/RecentAuditToast';
import { ToastBanner } from '../../components/shared/ToastBanner';
import { DemoDatasetPanel } from '../../components/DemoDatasetPanel';
import { BelagaviCentresMap } from '../../components/BelagaviCentresMap';
import { CentreDetailModal } from '../../components/CentreDetailModal';
import { CentreModal } from '../../components/CentreModal';

export const AdminOverviewPage: React.FC = () => {
  const {
    centres,
    inventory,
    stockEntries,
    distributions,
    auditLogs,
    users,
    invites,
    students,
    attendance,
    loading,
    error
  } = useAdminData();
  const { userProfile } = useAuth();
  const { t, formatNumber } = useLanguage();
  const navigate = useNavigate();

  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [dispatchCentre, setDispatchCentre] = useState<AnganwadiCentre | null>(null);
  const [dispatchFoodItem, setDispatchFoodItem] = useState('Fortified Rice');
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [detailCentre, setDetailCentre] = useState<AnganwadiCentre | null>(null);
  const [editCentre, setEditCentre] = useState<AnganwadiCentre | null>(null);

  const totalChildren =
    students.length > 0
      ? students.filter((s) => s.active).length
      : centres.reduce((sum, c) => sum + (c.childrenCount || 0), 0);
  const teachersList = users.filter((u) => u.role === 'teacher');
  const parentsList = users.filter((u) => u.role === 'parent');
  const officersList = users.filter((u) => u.role === 'officer');
  const adminsList = users.filter((u) => u.role === 'admin');
  const totalStockKg = stockEntries
    .filter((s) => s.unit === 'kg')
    .reduce((sum, s) => sum + (s.quantity || 0), 0);
  const totalDistKg = distributions
    .filter((d) => d.unit === 'kg')
    .reduce((sum, d) => sum + (d.quantityDistributed || 0), 0);

  const lowStockCount = inventory.filter((i) => {
    const threshold =
      i.minimumThreshold !== undefined && i.minimumThreshold > 0
        ? i.minimumThreshold
        : i.unit === 'kg'
        ? 15
        : i.unit === 'litres'
        ? 5
        : 20;
    return i.currentStock <= threshold;
  }).length;

  const activeUsersCount = users.filter((u) => u.active).length;
  const pendingInvitesCount = invites.filter((i) => i.status === 'pending').length;

  const escapeCSV = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    return `"${String(val).replace(/"/g, '""')}"`;
  };

  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  const exportMasterCSV = () => {
    setExportDropdownOpen(false);
    const headers = [
      'Centre Code',
      'Centre Name',
      'District',
      'Taluka',
      'Status',
      'Children Enrolled',
      'Stock Balances',
      'Total Received (kg)',
      'Total Distributed (kg)'
    ];
    const rows = centres.map((c) => {
      const cInv = inventory.filter((i) => i.centreId === c.id);
      const stockSummary = cInv.map((i) => `${i.foodItem}: ${i.currentStock} ${i.unit}`).join('; ');
      const recvKg = stockEntries
        .filter((s) => s.centreId === c.id && s.unit === 'kg')
        .reduce((sum, s) => sum + s.quantity, 0);
      const distKg = distributions
        .filter((d) => d.centreId === c.id && d.unit === 'kg')
        .reduce((sum, d) => sum + d.quantityDistributed, 0);
      return [
        escapeCSV(c.code),
        escapeCSV(c.name),
        escapeCSV(c.district),
        escapeCSV(c.taluka),
        escapeCSV(c.active ? 'ACTIVE' : 'INACTIVE'),
        escapeCSV(c.childrenCount),
        escapeCSV(stockSummary || 'None'),
        escapeCSV(recvKg),
        escapeCSV(distKg)
      ].join(',');
    });
    const csv = [
      `# Yogya Aahar Master Report - Generated by ${userProfile?.email}`,
      headers.map(escapeCSV).join(','),
      ...rows
    ].join('\r\n');
    downloadCSV(csv, `Yogya_Aahar_Master_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const handleInvestigate = (_log: AuditLog) => {
    navigate('/admin/audit');
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-white rounded-2xl border border-stone-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-stone-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{t('dashboard.admin.title')}</h2>
          <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportDropdownOpen((prev) => !prev)}
              className="inline-flex items-center space-x-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-2xs"
            >
              {exportSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-800">{t('dashboard.admin.exportSuccess')}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-emerald-700" />
                  <span>{t('common.exportCsv')}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                </>
              )}
            </button>
            {exportDropdownOpen && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-60 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-stone-200 py-1.5 z-40 text-xs">
                <button
                  type="button"
                  onClick={exportMasterCSV}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50 flex items-center space-x-2 text-stone-800 font-medium"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>{t('dashboard.admin.masterReport')}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin/users')}
            className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-colors"
          >
            <MailPlus className="w-4 h-4" />
            <span>{t('dashboard.admin.inviteUser')}</span>
          </button>
        </div>
      </div>

      {/* Controlled Demonstration Dataset Controls & Badge */}
      <DemoDatasetPanel />

      {/* Low Stock Banner */}
      <LowStockAlertBanner
        inventory={inventory}
        centres={centres}
        onDispatchStock={(centre, foodItem) => {
          setDispatchCentre(centre);
          setDispatchFoodItem(foodItem);
          setDispatchOpen(true);
        }}
        onViewCentre={() => navigate('/admin/centres')}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.totalCentres')}</span>
            <Building2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(centres.length)}</div>
          <div className="text-[11px] text-emerald-700 mt-1">
            {formatNumber(centres.filter((c) => c.active).length)} {t('common.active')}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.totalChildren')}</span>
            <Users className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(totalChildren)}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.totalStockInflow')}</span>
            <Package className="w-4 h-4 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(totalStockKg)} <span className="text-xs font-normal text-stone-500">{t('stock.units.kg')}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.totalDistributed')}</span>
            <Utensils className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatNumber(totalDistKg)} <span className="text-xs font-normal text-stone-500">{t('stock.units.kg')}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.lowStockAlerts')}</span>
            <AlertTriangle className={`w-4 h-4 ${lowStockCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(lowStockCount)}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">{t('dashboard.admin.activeUsers')}</span>
            <UserCheck className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(activeUsersCount)}</div>
          <div className="text-[11px] text-stone-500 mt-1">
            {formatNumber(pendingInvitesCount)} {t('dashboard.admin.pendingInvites')}
          </div>
        </div>
      </div>

      {/* Role Breakdown Summary Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('nav.admin.centres')}</span>
          <strong className="text-lg text-stone-900">{formatNumber(centres.length)}</strong>
        </div>
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('dashboard.admin.tabTeachers')}</span>
          <strong className="text-lg text-teal-800">{formatNumber(teachersList.length)}</strong>
        </div>
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('dashboard.admin.totalChildren')}</span>
          <strong className="text-lg text-amber-800">{formatNumber(totalChildren)}</strong>
        </div>
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('dashboard.admin.tabParents')}</span>
          <strong className="text-lg text-orange-800">{formatNumber(parentsList.length)}</strong>
        </div>
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('dashboard.admin.tabOfficers')}</span>
          <strong className="text-lg text-blue-800">{formatNumber(officersList.length)}</strong>
        </div>
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200">
          <span className="text-stone-500 block">{t('roles.admin')}</span>
          <strong className="text-lg text-emerald-800">{formatNumber(adminsList.length)}</strong>
        </div>
      </div>

      {/* Centre-wise Live Firestore Statistics */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between text-xs font-bold text-stone-800">
          <span>{t('dashboard.admin.centreStatsTitle')}</span>
          <span className="text-[11px] font-medium text-stone-500">
            {formatNumber(centres.length)} {t('nav.admin.centres')}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-100 border-b border-stone-200 font-semibold">
              <tr>
                <th className="px-4 py-3">{t('common.centre')}</th>
                <th className="px-4 py-3">{t('map.assignedTeacher')}</th>
                <th className="px-4 py-3 text-center">{t('map.studentCount')}</th>
                <th className="px-4 py-3 text-center">{t('nav.teacher.attendance')}</th>
                <th className="px-4 py-3">{t('stock.currentStock')}</th>
                <th className="px-4 py-3">{t('stock.totalDistributed')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {centres.map((c) => {
                const cTeacher = teachersList.find(
                  (u) => u.centreId === c.id || u.uid === c.assignedTeacherId
                );
                const cStudents = students.filter((s) => s.centreId === c.id && s.active);
                const cAttendance = attendance.filter((a) => a.centreId === c.id);
                const cPresent = cAttendance.filter((a) => a.status === 'present').length;
                const cStockKg = inventory
                  .filter((i) => i.centreId === c.id && i.unit === 'kg')
                  .reduce((sum, i) => sum + i.currentStock, 0);
                const cDistKg = distributions
                  .filter((d) => d.centreId === c.id && d.unit === 'kg')
                  .reduce((sum, d) => sum + d.quantityDistributed, 0);
                return (
                  <tr
                    key={c.id}
                    onClick={() => setDetailCentre(c)}
                    className="hover:bg-emerald-50/40 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-stone-900">{c.name}</div>
                      <div className="text-[11px] font-mono text-stone-500">
                        {c.code} • {c.locality || c.taluka}, {c.district}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {cTeacher?.displayName || c.assignedTeacherName || '—'}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-amber-800">
                      {formatNumber(cStudents.length)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {cAttendance.length > 0
                        ? `${formatNumber(cPresent)} / ${formatNumber(cAttendance.length)}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-900">
                      {formatNumber(Number(cStockKg.toFixed(2)))} {t('stock.units.kg')}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatNumber(Number(cDistKg.toFixed(2)))} {t('stock.units.kg')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Belagavi Regional Map */}
      <BelagaviCentresMap
        centres={centres}
        students={students}
        teachers={teachersList}
        onOpenCentreDetails={(c) => setDetailCentre(c)}
      />

      {/* Trends Chart */}
      <DistributionTrendsChart
        centres={centres}
        distributions={distributions}
        inventory={inventory}
        stockEntries={stockEntries}
      />

      <RecordStockModal
        isOpen={dispatchOpen}
        onClose={() => setDispatchOpen(false)}
        onSuccess={() => setDispatchOpen(false)}
        presetCentre={dispatchCentre}
        presetFoodItem={dispatchFoodItem}
      />

      <RecentAuditToast
        auditLogs={auditLogs}
        centres={centres}
        onInvestigate={handleInvestigate}
      />

      <CentreDetailModal
        isOpen={Boolean(detailCentre)}
        centre={detailCentre}
        onClose={() => setDetailCentre(null)}
        onEditCentre={(c) => {
          setDetailCentre(null);
          setEditCentre(c);
        }}
      />

      <CentreModal
        isOpen={Boolean(editCentre)}
        centreToEdit={editCentre}
        onClose={() => setEditCentre(null)}
        onSuccess={() => setEditCentre(null)}
      />
    </div>
  );
};
