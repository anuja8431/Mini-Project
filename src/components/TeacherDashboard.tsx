import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getInventory,
  getStockEntries,
  getDistributionRecords,
  addAuditLog,
  simulateParentDeliveryAlerts
} from '../services/dataService';
import { InventoryItem, StockEntry, DistributionRecord } from '../types';
import { RecordStockModal } from './RecordStockModal';
import { RecordDistributionModal } from './RecordDistributionModal';
import {
  PackagePlus,
  Utensils,
  AlertTriangle,
  Building2,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileCheck,
  Search,
  Filter,
  Info,
  Smartphone,
  Sparkles
} from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const { userProfile, selectedCentre, openHelp } = useAuth();

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'inventory' | 'distributions' | 'receipts' | 'correction'>('inventory');
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isDistModalOpen, setIsDistModalOpen] = useState(false);

  // Correction Request State
  const [correctionTarget, setCorrectionTarget] = useState<'stock' | 'distribution'>('distribution');
  const [correctionItem, setCorrectionItem] = useState('');
  const [correctionQty, setCorrectionQty] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionSubmitted, setCorrectionSubmitted] = useState(false);

  const [searchFilter, setSearchFilter] = useState('');

  const centreId = userProfile?.centreId || selectedCentre?.id;
  const centreName = userProfile?.centreName || selectedCentre?.name;

  const loadData = async () => {
    if (!centreId) return;
    setLoading(true);
    try {
      const [inv, s, d] = await Promise.all([
        getInventory(centreId),
        getStockEntries(centreId),
        getDistributionRecords(centreId)
      ]);
      setInventory(inv);
      setStockEntries(s);
      setDistributions(d);
    } catch (err) {
      console.error('Error loading teacher data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [centreId]);

  // Aggregate stats
  const totalStockKg = inventory
    .filter((i) => i.unit === 'kg')
    .reduce((sum, i) => sum + i.currentStock, 0);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysDistributions = distributions.filter((d) => d.distributionDate === todayStr);
  const todaysChildrenFed = todaysDistributions.reduce((max, d) => Math.max(max, d.childrenServed), 0);

  const lowStockItems = inventory.filter((i) => i.currentStock <= i.minimumThreshold);

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreId || !correctionItem || !correctionReason) return;

    await addAuditLog({
      centreId,
      action: 'CORRECTION_REQUESTED',
      details: `Teacher requested correction for ${correctionTarget} on item "${correctionItem}". Reason: ${correctionReason}. Adjustment qty noted: ${correctionQty}`,
      userId: userProfile?.uid || 'teacher_uid',
      userEmail: userProfile?.email || 'teacher@anganwadi.gov.in',
      userRole: 'teacher',
      timestamp: new Date().toISOString()
    });

    setCorrectionSubmitted(true);
    setTimeout(() => {
      setCorrectionSubmitted(false);
      setCorrectionItem('');
      setCorrectionQty('');
      setCorrectionReason('');
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Centre Profile Card */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                Assigned Anganwadi Centre
              </span>
              <span className="text-[11px] text-stone-500 font-mono">
                {selectedCentre?.code || 'AWC-104'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-stone-900">{centreName}</h2>
            <p className="text-xs text-stone-500">
              {selectedCentre?.address || 'Near Primary School, Pindra Block, Varanasi'} • Sector Supervisor: {selectedCentre?.supervisorName || 'Kavita Verma'}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsStockModalOpen(true)}
              className="inline-flex items-center space-x-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition-colors"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Record Stock Received</span>
            </button>

            <button
              onClick={() => setIsDistModalOpen(true)}
              className="inline-flex items-center space-x-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition-colors"
            >
              <Utensils className="w-4 h-4" />
              <span>Log Daily Distribution</span>
            </button>

            <button
              type="button"
              onClick={openHelp}
              className="inline-flex items-center space-x-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold px-3 py-2 rounded-lg border border-stone-300 transition-colors shadow-2xs"
              title="Open Food Logging Guidelines, Tutorials & Portion Calculator"
            >
              <HelpCircle className="w-4 h-4 text-emerald-700" />
              <span>Logging Guidelines</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Stock in Pantry */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Available Grain Stock</span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">{totalStockKg.toFixed(1)}</span>
            <span className="text-xs text-stone-500">kg in pantry</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">{inventory.length} distinct items tracked</p>
        </div>

        {/* Today's Meals */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Today's Feeding</span>
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">
              {todaysDistributions.length > 0 ? `${todaysDistributions.length} Meals` : 'Pending'}
            </span>
            <span className="text-[11px] text-stone-500">logged today</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            {todaysChildrenFed > 0 ? `${todaysChildrenFed} children nourished` : 'Ready to record today'}
          </p>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Stock Alerts</span>
            <div className={`p-2 rounded-lg ${lowStockItems.length > 0 ? 'bg-red-50 text-red-700' : 'bg-stone-50 text-stone-400'}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className={`text-2xl font-bold ${lowStockItems.length > 0 ? 'text-red-700' : 'text-stone-900'}`}>
              {lowStockItems.length}
            </span>
            <span className="text-xs text-stone-500">items low</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">
            {lowStockItems.length > 0 ? 'Indents to be raised to CDPO' : 'All food levels adequate'}
          </p>
        </div>

        {/* Sanctioned Children */}
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Sanctioned Children</span>
            <div className="p-2 bg-teal-50 text-teal-700 rounded-lg">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-stone-900">
              {selectedCentre?.childrenCount || 45}
            </span>
            <span className="text-xs text-stone-500">enrolled</span>
          </div>
          <p className="text-[11px] text-stone-400 mt-1">Daily supplementary quota active</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200">
        <nav className="flex space-x-6 text-xs font-medium">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'inventory'
                ? 'border-teal-700 text-teal-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Current Available Stock ({inventory.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('distributions')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'distributions'
                ? 'border-teal-700 text-teal-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Daily Distribution Logs ({distributions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('receipts')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'receipts'
                ? 'border-teal-700 text-teal-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            <span>Stock Received History ({stockEntries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('correction')}
            className={`pb-3 border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'correction'
                ? 'border-teal-700 text-teal-900 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Authorized Correction Process</span>
          </button>
        </nav>
      </div>

      {/* TAB 1: CURRENT AVAILABLE STOCK */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Transparent Formula Note */}
          <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200 flex items-center justify-between text-xs text-stone-700">
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 text-teal-700 flex-shrink-0" />
              <span>
                <strong>Automatic Balance Formula:</strong> Available Stock = Total Received - Total Distributed. Overdraft distributions are blocked by rule.
              </span>
            </div>
            <span className="text-[11px] text-stone-400 hidden sm:inline">
              Updated live with every entry
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inventory.length === 0 ? (
              <div className="col-span-full bg-white p-8 rounded-xl border border-stone-200 text-center text-xs text-stone-500">
                No food items recorded for this centre yet. Click <strong>"Record Stock Received"</strong> above to register incoming food grains.
              </div>
            ) : (
              inventory.map((item) => {
                const isLow = item.currentStock <= item.minimumThreshold;
                const isDepleted = item.currentStock <= 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">
                          {item.category}
                        </span>
                        <h4 className="text-sm font-bold text-stone-900">{item.foodItem}</h4>
                      </div>

                      {isDepleted ? (
                        <span className="text-[10px] font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded">
                          Depleted (0)
                        </span>
                      ) : isLow ? (
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded flex items-center space-x-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Low Stock</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Adequate</span>
                        </span>
                      )}
                    </div>

                    <div className="bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                      <div className="text-[10px] text-stone-500 flex justify-between">
                        <span>Current Available Stock</span>
                        <span>Threshold: {item.minimumThreshold} {item.unit}</span>
                      </div>
                      <div className="text-xl font-extrabold text-stone-900 mt-0.5">
                        {item.currentStock.toFixed(1)}{' '}
                        <span className="text-xs font-medium text-stone-500">{item.unit}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-500 border-t border-stone-100 pt-2">
                      <div>
                        <span className="text-stone-400 block">Total Received:</span>
                        <span className="font-semibold text-stone-700">
                          {item.totalReceived.toFixed(1)} {item.unit}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400 block">Total Distributed:</span>
                        <span className="font-semibold text-stone-700">
                          {item.totalDistributed.toFixed(1)} {item.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DAILY DISTRIBUTION LOGS */}
      {activeTab === 'distributions' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 flex justify-between items-center">
            <span>Centre Daily Food Distribution History</span>
            <span className="text-[11px] text-stone-500 font-normal">
              Showing {distributions.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Meal Type</th>
                  <th className="px-4 py-3">Food Item</th>
                  <th className="px-4 py-3">Quantity Distributed</th>
                  <th className="px-4 py-3 text-center">Children Served</th>
                  <th className="px-4 py-3">Menu Notes / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {distributions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-stone-400">
                      No distribution entries recorded for this centre yet.
                    </td>
                  </tr>
                ) : (
                  distributions.map((d) => (
                    <tr key={d.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-mono font-medium text-stone-900">
                        {d.distributionDate}
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[11px] font-medium">
                          {d.mealType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-stone-800">{d.foodItem}</td>
                      <td className="px-4 py-3 font-bold text-stone-900">
                        {d.quantityDistributed} {d.unit}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-teal-800">
                        {d.childrenServed}
                      </td>
                      <td className="px-4 py-3 text-stone-500 max-w-xs truncate">
                        {d.remarks || 'Standard recipe prepared'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STOCK RECEIVED HISTORY */}
      {activeTab === 'receipts' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 flex justify-between items-center">
            <span>Govt Food Supplies & Consignments Received</span>
            <span className="text-[11px] text-stone-500 font-normal">
              Showing {stockEntries.length} consignment entries
            </span>
          </div>

          {/* Automated Parent SMS Notification Info Banner */}
          <div className="p-3 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Automated Parent Notifications Active:</strong> Every recorded consignment triggers an official SMS broadcast to registered beneficiary mothers via the Poshan Gateway.
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                const sampleItems = [
                  { name: 'Fortified Rice', qty: 50, unit: 'kg' as const, ref: 'FCI-UP-DEMO-101' },
                  { name: 'Arhar Dal', qty: 25, unit: 'kg' as const, ref: 'WCD-UP-DEMO-102' }
                ];
                const itm = sampleItems[Math.floor(Math.random() * sampleItems.length)];
                await simulateParentDeliveryAlerts({
                  centreId: centreId || 'AWC-RAM-104',
                  centreName: centreName || 'Rampur Model Anganwadi',
                  foodItem: itm.name,
                  quantity: itm.qty,
                  unit: itm.unit,
                  supplyReference: itm.ref
                });
                loadData();
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-md font-semibold text-xs shadow-2xs shrink-0 transition-colors"
              title="Test triggering an automated delivery SMS alert to village parents"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>Simulate Parent Delivery Alert</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3">Receipt Date</th>
                  <th className="px-4 py-3">Food Item & Category</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Govt Challan / Scheme Ref</th>
                  <th className="px-4 py-3">Quality Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {stockEntries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-stone-400">
                      No stock intake records found for this centre.
                    </td>
                  </tr>
                ) : (
                  stockEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-stone-50">
                      <td className="px-4 py-3 font-mono">{entry.dateReceived}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-stone-900">{entry.foodItem}</div>
                        <div className="text-[10px] text-stone-400">{entry.category}</div>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-800">
                        +{entry.quantity} {entry.unit}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-stone-700">
                        {entry.supplyReference}
                      </td>
                      <td className="px-4 py-3 text-stone-500">{entry.remarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AUTHORIZED CORRECTION PROCESS */}
      {activeTab === 'correction' && (
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-2xs max-w-2xl">
          <div className="flex items-center space-x-2 text-teal-800 mb-2">
            <FileCheck className="w-5 h-5" />
            <h3 className="text-base font-bold text-stone-900">
              Authorized Mistake Correction Process
            </h3>
          </div>
          <p className="text-xs text-stone-500 mb-5 leading-relaxed">
            In government food monitoring, historical food entries cannot be silently deleted or altered.
            If a clerical mistake occurred in weight or children count, submit an authorized correction request here. It is recorded into the immutable audit trail for CDPO supervisor verification.
          </p>

          {correctionSubmitted && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Correction request logged successfully to the audit trail for review!</span>
            </div>
          )}

          <form onSubmit={handleCorrectionSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                Correction Entry Type *
              </label>
              <div className="flex space-x-4">
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="corType"
                    checked={correctionTarget === 'distribution'}
                    onChange={() => setCorrectionTarget('distribution')}
                    className="text-teal-700 focus:ring-teal-600"
                  />
                  <span>Daily Distribution Log</span>
                </label>
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="corType"
                    checked={correctionTarget === 'stock'}
                    onChange={() => setCorrectionTarget('stock')}
                    className="text-teal-700 focus:ring-teal-600"
                  />
                  <span>Stock Receipt Entry</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                Food Item Affected *
              </label>
              <input
                type="text"
                placeholder="e.g. Fortified Rice"
                value={correctionItem}
                onChange={(e) => setCorrectionItem(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-teal-700 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                Correct Intended Quantity (with unit)
              </label>
              <input
                type="text"
                placeholder="e.g. 4.2 kg (originally miskeyed as 42 kg)"
                value={correctionQty}
                onChange={(e) => setCorrectionQty(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-teal-700 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                Reason for Correction / Explanation *
              </label>
              <textarea
                rows={3}
                placeholder="Provide complete explanation of the typo or weighbridge correction..."
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-teal-700 focus:outline-hidden"
                required
              />
            </div>

            <button
              type="submit"
              className="bg-teal-800 hover:bg-teal-900 text-white font-semibold px-4 py-2 rounded-md shadow-xs transition-colors"
            >
              Submit Authorized Correction for Review
            </button>
          </form>
        </div>
      )}

      {/* Modals */}
      <RecordStockModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        onSuccess={loadData}
      />

      <RecordDistributionModal
        isOpen={isDistModalOpen}
        onClose={() => setIsDistModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
};
