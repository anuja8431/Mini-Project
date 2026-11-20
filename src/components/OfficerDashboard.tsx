import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getCentres,
  getStockEntries,
  getDistributionRecords,
  getInventory,
  detectAnomalies
} from '../services/dataService';
import { AnganwadiCentre, StockEntry, DistributionRecord, InventoryItem, AnomalyAlert } from '../types';
import {
  ShieldAlert,
  Building2,
  Package,
  Utensils,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const OfficerDashboard: React.FC = () => {
  const { availableCentres } = useAuth();

  const [centres, setCentres] = useState<AnganwadiCentre[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedBlock, setSelectedBlock] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReportTab, setActiveReportTab] = useState<'matrix' | 'anomalies' | 'trends'>('matrix');

  const loadData = async () => {
    setLoading(true);
    try {
      const [c, s, d, inv] = await Promise.all([
        getCentres(),
        getStockEntries(),
        getDistributionRecords(),
        getInventory()
      ]);
      setCentres(c);
      setStockEntries(s);
      setDistributions(d);
      setInventory(inv);
      setAnomalies(detectAnomalies(c, d, inv));
    } catch (err) {
      console.error('Error loading officer dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [availableCentres]);

  // Aggregate Metrics
  const totalSanctionedChildren = centres.reduce((sum, c) => sum + (c.childrenCount || 0), 0);
  const totalStockReceivedKg = stockEntries
    .filter((s) => s.unit === 'kg')
    .reduce((sum, s) => sum + s.quantity, 0);
  const totalStockDistributedKg = distributions
    .filter((d) => d.unit === 'kg')
    .reduce((sum, d) => sum + d.quantityDistributed, 0);
  const totalCurrentStockKg = inventory
    .filter((i) => i.unit === 'kg')
    .reduce((sum, i) => sum + i.currentStock, 0);

  // Missing updates count
  const missingUpdatesCount = anomalies.filter((a) => a.type === 'missing_update').length;
  const criticalStockAlertsCount = anomalies.filter((a) => a.type === 'critical_low_stock').length;

  // Filtered centres
  const filteredCentres = centres.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBlock = selectedBlock === 'ALL' || c.taluka === selectedBlock;
    return matchesSearch && matchesBlock;
  });

  const talukas = Array.from(new Set(centres.map((c) => c.taluka)));

  // Trend Chart Data (by date)
  const dateMap: Record<string, { date: string; distributed: number; children: number }> = {};
  distributions.forEach((d) => {
    const date = d.distributionDate;
    if (!dateMap[date]) {
      dateMap[date] = { date, distributed: 0, children: 0 };
    }
    if (d.unit === 'kg') {
      dateMap[date].distributed += d.quantityDistributed;
    }
    dateMap[date].children = Math.max(dateMap[date].children, d.childrenServed);
  });
  const trendData = Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));

  // Category breakdown
  const categoryMap: Record<string, number> = {};
  stockEntries.forEach((s) => {
    categoryMap[s.category] = (categoryMap[s.category] || 0) + s.quantity;
  });
  const categoryData = Object.keys(categoryMap).map((cat) => ({
    name: cat,
    value: Math.round(categoryMap[cat])
  }));
  const COLORS = ['#047857', '#d97706', '#2563eb', '#9333ea', '#e11d48', '#0891b2'];

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Officer Header */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Government Monitoring & Inspection System (GMIS)
            </span>
            <span className="text-xs text-stone-400">ICDS Varanasi Division</span>
          </div>
          <h2 className="text-xl font-bold text-stone-900 mt-1">
            District Child Welfare & Nutrition Monitoring
          </h2>
          <p className="text-xs text-stone-500">
            Real-time multi-centre oversight: stock discrepancies, feeding anomalies, and welfare compliance reports.
          </p>
        </div>

        <button
          onClick={handlePrintReport}
          className="inline-flex items-center space-x-2 bg-stone-800 hover:bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xs transition-colors self-start md:self-auto"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Export Audit Summary</span>
        </button>
      </div>

      {/* KPI Inspection Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Centres */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Monitored Centres</span>
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">{centres.length}</span>
            <span className="text-xs text-stone-500">Anganwadis</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            {totalSanctionedChildren} total enrolled children
          </p>
        </div>

        {/* Stock Received vs Distributed */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Grains Balance</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">{totalCurrentStockKg.toFixed(1)}</span>
            <span className="text-xs text-stone-500">kg in reserve</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            Inflow: {totalStockReceivedKg.toFixed(0)} kg | Fed: {totalStockDistributedKg.toFixed(0)} kg
          </p>
        </div>

        {/* Missing Daily Updates Anomaly */}
        <div className={`p-4 rounded-xl border shadow-2xs ${
          missingUpdatesCount > 0 ? 'bg-red-50/70 border-red-200' : 'bg-white border-stone-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700">Missing Daily Updates</span>
            <div className={`p-2 rounded-lg ${missingUpdatesCount > 0 ? 'bg-red-100 text-red-700' : 'bg-stone-50 text-stone-400'}`}>
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className={`text-2xl font-bold ${missingUpdatesCount > 0 ? 'text-red-700' : 'text-stone-900'}`}>
              {missingUpdatesCount}
            </span>
            <span className="text-xs text-stone-500">centres delayed</span>
          </div>
          <p className="text-[11px] text-red-600 mt-1 font-medium">
            {missingUpdatesCount > 0 ? 'Exceeds 48-hour compliance window' : 'All centres updated on schedule'}
          </p>
        </div>

        {/* Stock Depletion Alerts */}
        <div className={`p-4 rounded-xl border shadow-2xs ${
          criticalStockAlertsCount > 0 ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-stone-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700">Low Stock Flags</span>
            <div className={`p-2 rounded-lg ${criticalStockAlertsCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-stone-50 text-stone-400'}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className={`text-2xl font-bold ${criticalStockAlertsCount > 0 ? 'text-amber-800' : 'text-stone-900'}`}>
              {criticalStockAlertsCount}
            </span>
            <span className="text-xs text-stone-500">items below buffer</span>
          </div>
          <p className="text-[11px] text-amber-700 mt-1">
            {criticalStockAlertsCount > 0 ? 'Dispatches required to avoid stockouts' : 'Buffers healthy'}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-stone-200">
        <nav className="flex space-x-6 text-xs font-medium">
          <button
            onClick={() => setActiveReportTab('matrix')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeReportTab === 'matrix'
                ? 'border-blue-800 text-blue-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Centre-Wise Stock & Feeding Matrix</span>
          </button>

          <button
            onClick={() => setActiveReportTab('anomalies')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeReportTab === 'anomalies'
                ? 'border-blue-800 text-blue-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Anomalies & Compliance Flags ({anomalies.length})</span>
          </button>

          <button
            onClick={() => setActiveReportTab('trends')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeReportTab === 'trends'
                ? 'border-blue-800 text-blue-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Distribution Trends & Visual Analytics</span>
          </button>
        </nav>
      </div>

      {/* TAB 1: CENTRE-WISE MATRIX */}
      {activeReportTab === 'matrix' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          {/* Controls */}
          <div className="p-4 border-b border-stone-200 bg-stone-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search centre or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-stone-300 rounded-md focus:ring-1 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-stone-500 font-medium">Taluka / Block:</span>
              <select
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
                className="bg-white border border-stone-300 rounded-md px-2.5 py-1.5 text-xs focus:outline-hidden"
              >
                <option value="ALL">All Blocks ({talukas.length})</option>
                {talukas.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3">Centre Code & Name</th>
                  <th className="px-4 py-3">Block / District</th>
                  <th className="px-4 py-3 text-center">Enrolled</th>
                  <th className="px-4 py-3">Total Received</th>
                  <th className="px-4 py-3">Total Distributed</th>
                  <th className="px-4 py-3">Current Balance</th>
                  <th className="px-4 py-3">Compliance Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filteredCentres.map((centre) => {
                  const centreInv = inventory.filter((i) => i.centreId === centre.id);
                  const receivedKg = centreInv.reduce((s, i) => s + (i.unit === 'kg' ? i.totalReceived : 0), 0);
                  const distKg = centreInv.reduce((s, i) => s + (i.unit === 'kg' ? i.totalDistributed : 0), 0);
                  const balanceKg = centreInv.reduce((s, i) => s + (i.unit === 'kg' ? i.currentStock : 0), 0);

                  const centreAlerts = anomalies.filter((a) => a.centreId === centre.id);
                  const hasMissing = centreAlerts.some((a) => a.type === 'missing_update');
                  const hasLow = centreAlerts.some((a) => a.type === 'critical_low_stock');

                  return (
                    <tr key={centre.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-stone-900">{centre.name}</div>
                        <div className="text-[11px] font-mono text-stone-400">{centre.code}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{centre.taluka}</div>
                        <div className="text-[10px] text-stone-400">{centre.district}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-stone-800">
                        {centre.childrenCount}
                      </td>
                      <td className="px-4 py-3 font-medium text-emerald-800">
                        {receivedKg.toFixed(1)} kg
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-700">
                        {distKg.toFixed(1)} kg
                      </td>
                      <td className="px-4 py-3 font-bold text-stone-900">
                        {balanceKg.toFixed(1)} kg
                      </td>
                      <td className="px-4 py-3">
                        {hasMissing ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">
                            <Clock className="w-3 h-3" />
                            <span>Update Overdue</span>
                          </span>
                        ) : hasLow ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Buffer Low</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Compliant</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ANOMALIES & AUDIT FLAGS */}
      {activeReportTab === 'anomalies' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between text-xs font-semibold text-stone-700">
            <span>High-Priority System Flags & Discrepancies</span>
            <span className="text-[11px] text-stone-500 font-normal">
              Automated anomaly detection across all centres
            </span>
          </div>

          <div className="divide-y divide-stone-200">
            {anomalies.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-400">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                No anomalies detected. All centres are fully compliant with daily distribution logs.
              </div>
            ) : (
              anomalies.map((alert) => (
                <div key={alert.id} className="p-4 flex items-start space-x-3 text-xs hover:bg-stone-50">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${
                    alert.severity === 'high' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-stone-900">{alert.centreName}</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        alert.severity === 'high' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {alert.type.replace('_', ' ')}
                      </span>
                      <span className="text-stone-400 text-[11px]">{alert.date}</span>
                    </div>
                    <p className="text-stone-700 mt-1 leading-relaxed">{alert.message}</p>
                    <div className="mt-2 flex items-center space-x-2 text-[11px] text-blue-800">
                      <span className="font-medium">Recommended Officer Action:</span>
                      <span>
                        {alert.type === 'missing_update'
                          ? 'Send inquiry to Sector Supervisor regarding unrecorded meals'
                          : 'Issue replenishment allotment order to district civil supplies depot'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TRENDS & VISUAL ANALYTICS */}
      {activeReportTab === 'trends' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Feeding Activity */}
            <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Daily Food Grains Distributed (kg)
                  </h3>
                  <p className="text-xs text-stone-400">Aggregated across all recording centres</p>
                </div>
                <BarChart3 className="w-4 h-4 text-emerald-700" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val: any) => [`${val} kg`, 'Grains Distributed']}
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    />
                    <Bar dataKey="distributed" fill="#047857" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Food Inflow Breakdown by Category */}
            <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Food Supplies by Category
                  </h3>
                  <p className="text-xs text-stone-400">Share of total incoming nutritional supplies</p>
                </div>
                <Package className="w-4 h-4 text-blue-700" />
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }: any) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {categoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => [`${val} units`, 'Quantity']}
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
