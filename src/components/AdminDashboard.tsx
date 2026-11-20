import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getCentres,
  getStockEntries,
  getDistributionRecords,
  getInventory,
  getAuditLogs,
  subscribeToAuditLogs,
  logSuspiciousManualActivity,
  isSuspiciousAuditActivity
} from '../services/dataService';
import { AnganwadiCentre, StockEntry, DistributionRecord, InventoryItem, AuditLog } from '../types';
import { CentreModal } from './CentreModal';
import { CentresList } from './CentresList';
import { DistributionTrendsChart } from './DistributionTrendsChart';
import { LowStockAlertBanner } from './LowStockAlertBanner';
import { RecordStockModal } from './RecordStockModal';
import { RecentAuditToast } from './RecentAuditToast';
import {
  Building2,
  Users,
  Package,
  Utensils,
  Plus,
  Clock,
  ShieldAlert,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  ChevronDown,
  TrendingUp,
  AlertTriangle,
  Search,
  Filter,
  Sparkles
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { availableCentres, refreshData, userProfile, setSelectedCentre } = useAuth();

  const [centres, setCentres] = useState<AnganwadiCentre[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'centres' | 'trends' | 'stock' | 'distributions' | 'audit'>('centres');
  const [isCentreModalOpen, setIsCentreModalOpen] = useState(false);
  const [centreToEdit, setCentreToEdit] = useState<AnganwadiCentre | null>(null);

  // Dispatch Stock modal state for Low Stock quick actions
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchCentre, setDispatchCentre] = useState<AnganwadiCentre | null>(null);
  const [dispatchFoodItem, setDispatchFoodItem] = useState<string>('Fortified Rice');

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  // Audit Activity Toast & Investigation State
  const [highlightedAuditId, setHighlightedAuditId] = useState<string | null>(null);
  const [auditFilter, setAuditFilter] = useState<'all' | 'suspicious' | 'stock' | 'distribution' | 'centre'>('all');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [isSimulatingAudit, setIsSimulatingAudit] = useState(false);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [c, s, d, inv, a] = await Promise.all([
        getCentres(),
        getStockEntries(),
        getDistributionRecords(),
        getInventory(),
        getAuditLogs()
      ]);
      setCentres(c);
      setStockEntries(s);
      setDistributions(d);
      setInventory(inv);
      setAuditLogs(a);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [availableCentres]);

  // Real-time Firestore listener for newly logged audit records
  useEffect(() => {
    const unsubscribe = subscribeToAuditLogs((freshLogs) => {
      if (freshLogs.length > 0) {
        setAuditLogs(freshLogs);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleInvestigateAuditLog = (log: AuditLog) => {
    setActiveTab('audit');
    setAuditFilter('suspicious');
    setHighlightedAuditId(log.id);
    setTimeout(() => {
      const el = document.getElementById(`audit-item-${log.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 200);
  };

  const handleSimulateSuspiciousActivity = async () => {
    setIsSimulatingAudit(true);
    try {
      const activeCentres = centres.filter((c) => c.active);
      const targetCentre = activeCentres.length > 0 ? activeCentres[0] : null;
      const centreId = targetCentre ? targetCentre.id : 'AWC-RAM-104';
      const centreName = targetCentre ? targetCentre.name : 'Rampur Model Anganwadi';

      const scenarios = [
        {
          action: 'CORRECTION_REQUESTED',
          details: `Worker requested manual stock adjustment for ${centreName}: 15 kg Fortified Rice deducted due to bag water damage; awaiting depot replacement voucher.`,
          userEmail: 'sunita.devi.worker@awc.gov.in',
          role: 'teacher' as const
        },
        {
          action: 'MANUAL_OVERRIDE',
          details: `Manual stock alteration flagged: Worker altered recorded balance of Arhar Dal by -12 kg without approved District CDPO delivery invoice.`,
          userEmail: 'operator.pindra@anganwadi.gov.in',
          role: 'teacher' as const
        },
        {
          action: 'DISCREPANCY_FLAGGED',
          details: `Physical inventory audit discrepancy: Physical count of Fortified Soybean Oil is 8 litres lower than ledger balance at ${centreName}.`,
          userEmail: 'officer.inspection@poshan.gov.in',
          role: 'officer' as const
        }
      ];

      const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
      await logSuspiciousManualActivity(
        centreId,
        scenario.action,
        scenario.details,
        scenario.userEmail,
        scenario.role
      );
    } catch (err) {
      console.warn('Simulation error:', err);
    } finally {
      setIsSimulatingAudit(false);
    }
  };

  // Aggregate Stats
  const totalChildren = centres.reduce((sum, c) => sum + (c.childrenCount || 0), 0);
  const totalStockKg = stockEntries
    .filter((s) => s.unit === 'kg')
    .reduce((sum, s) => sum + (s.quantity || 0), 0);
  const totalDistributedKg = distributions
    .filter((d) => d.unit === 'kg')
    .reduce((sum, d) => sum + (d.quantityDistributed || 0), 0);

  // Low Stock Count
  const lowStockCount = inventory.filter((i) => {
    const threshold = i.minimumThreshold !== undefined && i.minimumThreshold > 0
      ? i.minimumThreshold
      : i.unit === 'kg' ? 15 : i.unit === 'litres' ? 5 : 20;
    return i.currentStock <= threshold;
  }).length;

  // Suspicious manual activity count
  const suspiciousCount = auditLogs.filter(isSuspiciousAuditActivity).length;

  const districts = Array.from(new Set(centres.map((c) => c.district)));

  // Browser-safe download helper using synthetic anchor (no window.open)
  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const escapeCSV = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  // Master Consolidated Report: All Centres, Live Stock Levels, and Recent Feeding Activity
  const exportMasterReportCSV = () => {
    setIsExporting(true);
    setExportDropdownOpen(false);
    try {
      const headers = [
        'Centre Code',
        'Centre Name',
        'District',
        'Taluka / Block',
        'Village / Locality',
        'Full Address',
        'Operational Status',
        'Sanctioned Children (0-6y)',
        'Sector Supervisor',
        'Contact Phone',
        'Current Pantry Food Stock Balances',
        'Total Consignments Received',
        'Total Food Grains Received (kg)',
        'Total Distribution Feeding Sessions',
        'Total Food Meals Distributed (kg)',
        'Total Children Served to Date',
        'Last Distribution Date',
        'Last Stock Receipt Date',
        'Last Supply Challan Reference'
      ];

      const rows = centres.map((c) => {
        // Stock / Inventory
        const centreInv = inventory.filter((item) => item.centreId === c.id);
        const stockSummary =
          centreInv.length > 0
            ? centreInv.map((item) => `${item.foodItem}: ${item.currentStock} ${item.unit}`).join('; ')
            : 'No stock recorded';

        // Inflow
        const centreStock = stockEntries.filter((s) => s.centreId === c.id);
        const totalRecvKg = centreStock
          .filter((s) => s.unit === 'kg')
          .reduce((sum, s) => sum + s.quantity, 0);
        const lastStock = centreStock.length > 0 ? centreStock[0] : null;

        // Distributions
        const centreDist = distributions.filter((d) => d.centreId === c.id);
        const totalDistKg = centreDist
          .filter((d) => d.unit === 'kg')
          .reduce((sum, d) => sum + d.quantityDistributed, 0);
        const totalServed = centreDist.reduce((sum, d) => sum + d.childrenServed, 0);
        const lastDist = centreDist.length > 0 ? centreDist[0] : null;

        return [
          escapeCSV(c.code),
          escapeCSV(c.name),
          escapeCSV(c.district),
          escapeCSV(c.taluka),
          escapeCSV(c.village || 'N/A'),
          escapeCSV(c.address),
          escapeCSV(c.active ? 'ACTIVE' : 'INACTIVE'),
          escapeCSV(c.childrenCount),
          escapeCSV(c.supervisorName || 'Unassigned'),
          escapeCSV(c.contactPhone || 'N/A'),
          escapeCSV(stockSummary),
          escapeCSV(centreStock.length),
          escapeCSV(totalRecvKg),
          escapeCSV(centreDist.length),
          escapeCSV(totalDistKg),
          escapeCSV(totalServed),
          escapeCSV(lastDist ? lastDist.distributionDate : 'None'),
          escapeCSV(lastStock ? lastStock.dateReceived : 'None'),
          escapeCSV(lastStock ? lastStock.supplyReference : 'None')
        ].join(',');
      });

      const todayStr = new Date().toISOString().slice(0, 10);
      const csvContent = [
        '# Integrated Child Development Services (ICDS) - Poshan Abhiyaan',
        '# Official Anganwadi Food Distribution and Network Monitoring Master Ledger',
        `# Export Timestamp: ${new Date().toLocaleString()} (UTC: ${new Date().toISOString()})`,
        `# Officer in Charge: ${userProfile?.displayName || userProfile?.email || 'Administrator'}`,
        `# Total Registered Centres: ${centres.length} | Operational: ${centres.filter((c) => c.active).length} | Beneficiaries: ${totalChildren}`,
        '',
        headers.map(escapeCSV).join(','),
        ...rows
      ].join('\r\n');

      downloadCSV(csvContent, `Anganwadi_Food_Monitoring_Report_${todayStr}.csv`);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export master report:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Detailed Food Grain Consignment Inflows CSV
  const exportStockReceiptsCSV = () => {
    setIsExporting(true);
    setExportDropdownOpen(false);
    try {
      const headers = [
        'Receipt ID',
        'Date Received',
        'Centre Code',
        'Centre Name',
        'Food Item',
        'Category',
        'Quantity Received',
        'Unit',
        'Challan / Supply Ref',
        'Receiving Teacher / Worker',
        'Teacher ID',
        'Remarks',
        'System Logged At'
      ];

      const rows = stockEntries.map((s) => [
        escapeCSV(s.id),
        escapeCSV(s.dateReceived),
        escapeCSV(s.centreId),
        escapeCSV(s.centreName),
        escapeCSV(s.foodItem),
        escapeCSV(s.category),
        escapeCSV(s.quantity),
        escapeCSV(s.unit),
        escapeCSV(s.supplyReference),
        escapeCSV(s.teacherName),
        escapeCSV(s.teacherId),
        escapeCSV(s.remarks || ''),
        escapeCSV(s.createdAt)
      ].join(','));

      const todayStr = new Date().toISOString().slice(0, 10);
      const csvContent = [
        '# Central Food Depot Consignment Receipts Ledger',
        `# Generated: ${new Date().toLocaleString()}`,
        '',
        headers.map(escapeCSV).join(','),
        ...rows
      ].join('\r\n');

      downloadCSV(csvContent, `Anganwadi_Stock_Consignments_${todayStr}.csv`);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export stock receipts:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Detailed Daily Meal Distributions CSV
  const exportDistributionsCSV = () => {
    setIsExporting(true);
    setExportDropdownOpen(false);
    try {
      const headers = [
        'Distribution ID',
        'Distribution Date',
        'Centre Code',
        'Centre Name',
        'Meal Type',
        'Food Item',
        'Quantity Distributed',
        'Unit',
        'Children Served',
        'Teacher / Worker In Charge',
        'Teacher ID',
        'Remarks'
      ];

      const rows = distributions.map((d) => [
        escapeCSV(d.id),
        escapeCSV(d.distributionDate),
        escapeCSV(d.centreId),
        escapeCSV(d.centreName),
        escapeCSV(d.mealType),
        escapeCSV(d.foodItem),
        escapeCSV(d.quantityDistributed),
        escapeCSV(d.unit),
        escapeCSV(d.childrenServed),
        escapeCSV(d.teacherName),
        escapeCSV(d.teacherId),
        escapeCSV(d.remarks || '')
      ].join(','));

      const todayStr = new Date().toISOString().slice(0, 10);
      const csvContent = [
        '# Daily Supplementary Nutrition & Feeding Distribution Ledger',
        `# Generated: ${new Date().toLocaleString()}`,
        '',
        headers.map(escapeCSV).join(','),
        ...rows
      ].join('\r\n');

      downloadCSV(csvContent, `Anganwadi_Daily_Distributions_${todayStr}.csv`);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export distributions:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              State / District Admin Console
            </span>
          </div>
          <h2 className="text-xl font-bold text-stone-900 mt-1">
            System Administration & Network Management
          </h2>
          <p className="text-xs text-stone-500">
            Centrally manage Anganwadi centres, teacher appointments, food allocation ledgers, and tamper-evident audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {/* Export CSV Button with Dropdown options */}
          <div className="relative">
            <div className="inline-flex rounded-lg shadow-xs">
              <button
                type="button"
                onClick={exportMasterReportCSV}
                disabled={isExporting}
                className="inline-flex items-center space-x-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 text-xs font-semibold px-3.5 py-2.5 rounded-l-lg transition-colors disabled:opacity-50"
                title="Download consolidated CSV report of all centres, current stock levels, and distribution activity"
              >
                {exportSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-800 font-bold">Report Exported!</span>
                  </>
                ) : (
                  <>
                    <Download className={`w-4 h-4 text-emerald-700 ${isExporting ? 'animate-bounce' : ''}`} />
                    <span>Export CSV</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                className="bg-white hover:bg-stone-50 text-stone-600 border-t border-b border-r border-stone-300 px-2 py-2.5 rounded-r-lg transition-colors"
                title="Choose specific CSV report format"
                aria-label="Export options"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {exportDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-stone-200 py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1 font-semibold text-stone-400 uppercase tracking-wider text-[10px]">
                  Government Record Reports
                </div>
                <button
                  type="button"
                  onClick={exportMasterReportCSV}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-stone-800 flex items-start space-x-2.5 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Master Consolidated Report</div>
                    <div className="text-[10px] text-stone-500">
                      All centres, stock levels & distribution activity
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={exportStockReceiptsCSV}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-stone-800 flex items-start space-x-2.5 transition-colors"
                >
                  <Package className="w-4 h-4 text-blue-700 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Stock Consignments Ledger</div>
                    <div className="text-[10px] text-stone-500">
                      Log of all depot grain receipts ({stockEntries.length} entries)
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={exportDistributionsCSV}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50 text-stone-800 flex items-start space-x-2.5 transition-colors"
                >
                  <Utensils className="w-4 h-4 text-amber-700 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold text-stone-900">Daily Feeding Distributions</div>
                    <div className="text-[10px] text-stone-500">
                      Log of all meal sessions & children served ({distributions.length} records)
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setCentreToEdit(null);
              setIsCentreModalOpen(true);
            }}
            className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Centre</span>
          </button>
        </div>
      </div>

      {/* Critical Low Stock Alert Banner (Inventory threshold watcher) */}
      <LowStockAlertBanner
        inventory={inventory}
        centres={centres}
        onDispatchStock={(centre, item) => {
          setDispatchCentre(centre);
          setDispatchFoodItem(item);
          setDispatchModalOpen(true);
        }}
        onViewCentre={(centre) => {
          setCentreToEdit(null);
          setSelectedCentre(centre);
          setActiveTab('centres');
        }}
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Registered Centres</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">{centres.length}</span>
            <span className="text-[11px] text-emerald-700 font-medium">
              {centres.filter((c) => c.active).length} Active
            </span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">Across {districts.length} District(s)</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Children Beneficiaries</span>
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">{totalChildren}</span>
            <span className="text-[11px] text-stone-500">Sanctioned</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">Age 6 months to 6 years</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Total Food Grains Inflow</span>
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">
              {totalStockKg.toLocaleString()}
            </span>
            <span className="text-xs text-stone-500">kg recorded</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">{stockEntries.length} Delivery Consignments</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Food Distributed</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">
              {totalDistributedKg.toLocaleString()}
            </span>
            <span className="text-xs text-stone-500">kg meals</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">{distributions.length} Feeding Sessions</p>
        </div>

        {/* 5th KPI Card: Critical Stock Alerts */}
        <div
          className={`p-4 rounded-xl border shadow-2xs transition-colors cursor-pointer ${
            lowStockCount > 0
              ? 'bg-amber-50/80 border-amber-300 hover:bg-amber-100/70'
              : 'bg-white border-stone-200'
          }`}
          onClick={() => setActiveTab('centres')}
          title="Click to view centres experiencing low stock shortages"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Stock Alerts</span>
            <div
              className={`p-2 rounded-lg ${
                lowStockCount > 0 ? 'bg-amber-200 text-amber-900' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span
              className={`text-2xl font-bold ${
                lowStockCount > 0 ? 'text-amber-950 font-black' : 'text-stone-900'
              }`}
            >
              {lowStockCount}
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                lowStockCount > 0
                  ? 'bg-red-100 text-red-800 border border-red-200'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {lowStockCount > 0 ? 'Deficit' : 'Healthy'}
            </span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">Below critical buffer</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-stone-200">
        <nav className="flex space-x-6 text-xs font-medium">
          <button
            onClick={() => setActiveTab('centres')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'centres'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Anganwadi Centres ({centres.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('trends')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'trends'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-emerald-700" />
            <span>30-Day Distribution Trends</span>
          </button>

          <button
            onClick={() => setActiveTab('stock')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'stock'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Overall Stock Receipts ({stockEntries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('distributions')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'distributions'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Distribution Records ({distributions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'audit'
                ? 'border-emerald-700 text-emerald-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <ShieldAlert className={`w-4 h-4 ${suspiciousCount > 0 ? 'text-rose-600' : ''}`} />
            <span>System Audit Trail ({auditLogs.length})</span>
            {suspiciousCount > 0 && (
              <span className="ml-1 text-[10px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.2 rounded-full border border-rose-300 animate-pulse">
                {suspiciousCount} alert{suspiciousCount > 1 ? 's' : ''}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* TAB 1: CENTRES MANAGEMENT */}
      {activeTab === 'centres' && (
        <CentresList
          inventory={inventory}
          onEditCentre={(centre) => {
            setCentreToEdit(centre);
            setIsCentreModalOpen(true);
          }}
          onRegisterNew={() => {
            setCentreToEdit(null);
            setIsCentreModalOpen(true);
          }}
        />
      )}

      {/* TAB 2: 30-DAY DISTRIBUTION TRENDS (RECHARTS) */}
      {activeTab === 'trends' && (
        <DistributionTrendsChart
          centres={centres}
          distributions={distributions}
          inventory={inventory}
          stockEntries={stockEntries}
        />
      )}

      {/* TAB 2: OVERALL STOCK INFLOW */}
      {activeTab === 'stock' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 flex justify-between items-center">
            <span>Central Consignment Ledger (Food Received from Govt Depot)</span>
            <span className="text-[11px] text-stone-500 font-normal">
              Showing {stockEntries.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Centre</th>
                  <th className="px-4 py-3">Food Item</th>
                  <th className="px-4 py-3">Quantity Received</th>
                  <th className="px-4 py-3">Supply Ref / Challan</th>
                  <th className="px-4 py-3">Teacher / Receiver</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {stockEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{entry.dateReceived}</td>
                    <td className="px-4 py-3 font-medium text-stone-900">{entry.centreName}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-stone-800">{entry.foodItem}</span>
                      <span className="block text-[10px] text-stone-400">{entry.category}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-800">
                      +{entry.quantity} {entry.unit}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-600">
                      {entry.supplyReference}
                    </td>
                    <td className="px-4 py-3">{entry.teacherName}</td>
                    <td className="px-4 py-3 text-stone-500 truncate max-w-xs">
                      {entry.remarks || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: OVERALL DISTRIBUTIONS */}
      {activeTab === 'distributions' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 flex justify-between items-center">
            <span>Daily Supplementary Feeding Ledger</span>
            <span className="text-[11px] text-stone-500 font-normal">
              Showing {distributions.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Centre</th>
                  <th className="px-4 py-3">Meal Type</th>
                  <th className="px-4 py-3">Food Item</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3 text-center">Children Served</th>
                  <th className="px-4 py-3">Worker In-Charge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {distributions.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono">{d.distributionDate}</td>
                    <td className="px-4 py-3 font-medium text-stone-900">{d.centreName}</td>
                    <td className="px-4 py-3">
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[11px] font-medium">
                        {d.mealType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-800">{d.foodItem}</td>
                    <td className="px-4 py-3 font-semibold text-stone-800">
                      {d.quantityDistributed} {d.unit}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-800">
                      {d.childrenServed}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{d.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-rose-700" />
              <div>
                <h3 className="text-xs font-bold text-stone-900">
                  Immutable Anti-Tamper Security Audit Logs
                </h3>
                <p className="text-[11px] text-stone-500 font-normal">
                  Permanently preserved on Cloud Firestore with cryptographic integrity
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleSimulateSuspiciousActivity}
                disabled={isSimulatingAudit}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-800 border border-rose-300 hover:bg-rose-100 transition-colors shadow-2xs"
                title="Simulate a suspicious manual stock override or correction to test notification toast and audit detection"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                <span>{isSimulatingAudit ? 'Logging sample...' : 'Simulate Suspicious Edit'}</span>
              </button>
            </div>
          </div>

          {/* Audit Controls & Category Filters */}
          <div className="p-3 bg-stone-100/70 border-b border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {/* Filter Pills */}
            <div className="flex items-center space-x-1.5 overflow-x-auto text-xs pb-1 md:pb-0">
              <button
                type="button"
                onClick={() => setAuditFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  auditFilter === 'all'
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'bg-white text-stone-600 hover:bg-stone-200 border border-stone-200'
                }`}
              >
                All Events ({auditLogs.length})
              </button>

              <button
                type="button"
                onClick={() => setAuditFilter('suspicious')}
                className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  auditFilter === 'suspicious'
                    ? 'bg-rose-800 text-white shadow-2xs'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 mr-1 text-amber-500" />
                <span>🚨 Suspicious / Manual Edits ({suspiciousCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setAuditFilter('stock')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  auditFilter === 'stock'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 hover:bg-stone-200 border border-stone-200'
                }`}
              >
                Stock Receipts
              </button>

              <button
                type="button"
                onClick={() => setAuditFilter('distribution')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  auditFilter === 'distribution'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 hover:bg-stone-200 border border-stone-200'
                }`}
              >
                Distributions
              </button>

              <button
                type="button"
                onClick={() => setAuditFilter('centre')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  auditFilter === 'centre'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 hover:bg-stone-200 border border-stone-200'
                }`}
              >
                Centres
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search action, worker, detail..."
                value={auditSearchQuery}
                onChange={(e) => setAuditSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-rose-500 text-stone-800"
              />
              {auditSearchQuery && (
                <button
                  type="button"
                  onClick={() => setAuditSearchQuery('')}
                  className="absolute right-2 top-2 text-stone-400 hover:text-stone-600 text-xs"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Audit Logs List */}
          <div className="divide-y divide-stone-200">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-400">No audit logs recorded yet.</div>
            ) : (() => {
              const filteredLogs = auditLogs.filter((log) => {
                if (auditFilter === 'suspicious' && !isSuspiciousAuditActivity(log)) return false;
                if (auditFilter === 'stock' && !log.action.includes('STOCK')) return false;
                if (auditFilter === 'distribution' && !log.action.includes('DISTRIBUTION')) return false;
                if (
                  auditFilter === 'centre' &&
                  !log.action.includes('CENTRE') &&
                  !log.action.includes('TEACHER')
                )
                  return false;

                if (auditSearchQuery.trim()) {
                  const q = auditSearchQuery.toLowerCase();
                  const match =
                    log.action.toLowerCase().includes(q) ||
                    log.details.toLowerCase().includes(q) ||
                    log.userEmail.toLowerCase().includes(q) ||
                    (log.centreId && log.centreId.toLowerCase().includes(q));
                  if (!match) return false;
                }
                return true;
              });

              if (filteredLogs.length === 0) {
                return (
                  <div className="p-8 text-center text-xs text-stone-500">
                    No audit records match the current filter criteria.
                  </div>
                );
              }

              return filteredLogs.map((log) => {
                const isSuspicious = isSuspiciousAuditActivity(log);
                const isHighlighted = highlightedAuditId === log.id;
                const centre = centres.find((c) => c.id === log.centreId || c.code === log.centreId);

                return (
                  <div
                    key={log.id}
                    id={`audit-item-${log.id}`}
                    className={`p-4 flex items-start space-x-3 text-xs transition-all duration-300 ${
                      isHighlighted
                        ? 'bg-rose-50/90 ring-2 ring-rose-500 shadow-md'
                        : isSuspicious
                        ? 'bg-rose-50/30 hover:bg-rose-50/60 border-l-4 border-rose-500'
                        : 'hover:bg-stone-50'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-md mt-0.5 shrink-0 ${
                        isSuspicious
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {isSuspicious ? (
                        <AlertTriangle className="w-4 h-4 text-rose-600 animate-pulse" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                            isSuspicious
                              ? 'bg-rose-100 text-rose-900 border border-rose-200'
                              : 'bg-stone-100 text-stone-900'
                          }`}
                        >
                          {log.action}
                        </span>

                        {isSuspicious && (
                          <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-100 px-2 py-0.5 rounded border border-rose-300">
                            🚨 Suspicious Manual Modification
                          </span>
                        )}

                        {isHighlighted && (
                          <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider text-amber-900 bg-amber-200 px-2 py-0.5 rounded border border-amber-400">
                            ⭐ Target Under Review
                          </span>
                        )}

                        <span className="text-stone-400 text-[11px]">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>

                        <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          {log.userRole}
                        </span>
                      </div>

                      <p className="text-stone-800 font-medium leading-relaxed">{log.details}</p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500 pt-0.5">
                        <span>
                          Initiator: <strong className="font-mono text-stone-700">{log.userEmail}</strong> ({log.userId})
                        </span>
                        {centre && (
                          <span>
                            Centre: <strong className="text-stone-700">{centre.name} ({centre.code})</strong>
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-stone-400">ID: {log.id}</span>
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Centre Registration / Edit Modal */}
      <CentreModal
        isOpen={isCentreModalOpen}
        centreToEdit={centreToEdit}
        onClose={() => {
          setIsCentreModalOpen(false);
          setCentreToEdit(null);
        }}
        onSuccess={() => {
          loadAllData();
          refreshData();
        }}
      />

      {/* Dispatch Stock Allocation Modal */}
      <RecordStockModal
        isOpen={dispatchModalOpen}
        onClose={() => setDispatchModalOpen(false)}
        onSuccess={() => {
          loadAllData();
          refreshData();
        }}
        presetCentre={dispatchCentre}
        presetFoodItem={dispatchFoodItem}
      />

      {/* Real-time Recent Audit Activity Notification Toast */}
      <RecentAuditToast
        auditLogs={auditLogs}
        centres={centres}
        onInvestigate={handleInvestigateAuditLog}
        onSimulateTest={handleSimulateSuspiciousActivity}
      />
    </div>
  );
};
