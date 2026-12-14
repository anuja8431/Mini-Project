import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getCentres, getInventory, getAuditLogs } from '../services/dataService';
import { AnganwadiCentre, InventoryItem, AuditLog } from '../types';
import { CentreDetailModal } from './CentreDetailModal';
import {
  Building2,
  MapPin,
  Users,
  Phone,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Edit3,
  Eye,
  Plus,
  LayoutGrid,
  List,
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Clock,
  Package,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';

export interface CentresListProps {
  onEditCentre: (centre: AnganwadiCentre) => void;
  onRegisterNew?: () => void;
  selectedCentreId?: string;
  onSelectCentre?: (centre: AnganwadiCentre) => void;
  inventory?: InventoryItem[];
  centresProp?: AnganwadiCentre[];
}

export const CentresList: React.FC<CentresListProps> = ({
  onEditCentre,
  onRegisterNew,
  selectedCentreId,
  onSelectCentre,
  inventory = [],
  centresProp
}) => {
  const [centres, setCentres] = useState<AnganwadiCentre[]>(centresProp || []);
  const [loading, setLoading] = useState(!centresProp);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOW_STOCK'>('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');

  // Compute set of centre IDs that have critical low stock
  const lowStockCentreIds = useMemo(() => {
    const set = new Set<string>();
    inventory.forEach((i) => {
      const threshold =
        i.minimumThreshold !== undefined && i.minimumThreshold > 0
          ? i.minimumThreshold
          : i.unit === 'kg'
          ? 15
          : i.unit === 'litres'
          ? 5
          : 20;
      if (i.currentStock <= threshold) {
        set.add(i.centreId);
      }
    });
    return set;
  }, [inventory]);

  // Detail Modal State
  const [selectedDetailCentre, setSelectedDetailCentre] = useState<AnganwadiCentre | null>(null);

  // Expandable Table Row State
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [rowAuditLogs, setRowAuditLogs] = useState<Record<string, AuditLog[]>>({});
  const [rowInventory, setRowInventory] = useState<Record<string, InventoryItem[]>>({});
  const [loadingRowData, setLoadingRowData] = useState<Record<string, boolean>>({});
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // Fetch centres from Firestore
  const fetchCentres = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await getCentres();
      setCentres(data);
    } catch (err) {
      console.error('Failed to fetch Anganwadi centres from Firestore:', err);
      setError('Unable to load centres from Firestore database. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (centresProp) {
      setCentres(centresProp);
      setLoading(false);
    } else {
      fetchCentres();
    }
  }, [centresProp, fetchCentres]);

  // Expand/collapse an individual row to display inline contact details & recent audit logs
  const toggleRowExpand = async (centreId: string) => {
    if (expandedRowId === centreId) {
      setExpandedRowId(null);
      return;
    }
    setExpandedRowId(centreId);

    // If data not cached yet for this row, fetch audit logs and inventory
    if (!rowAuditLogs[centreId]) {
      setLoadingRowData((prev) => ({ ...prev, [centreId]: true }));
      try {
        const [logs, inv] = await Promise.all([
          getAuditLogs(centreId),
          getInventory(centreId)
        ]);
        setRowAuditLogs((prev) => ({ ...prev, [centreId]: logs }));
        setRowInventory((prev) => ({ ...prev, [centreId]: inv }));
      } catch (err) {
        console.warn('Failed to fetch row expand data:', err);
      } finally {
        setLoadingRowData((prev) => ({ ...prev, [centreId]: false }));
      }
    }
  };

  const handleCopyPhone = (centreId: string, phone: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(phone);
    setCopiedPhoneId(centreId);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  };

  // Compute available districts for the filter
  const districts = useMemo(() => {
    const set = new Set<string>();
    centres.forEach((c) => {
      if (c.district) set.add(c.district);
    });
    return Array.from(set).sort();
  }, [centres]);

  // Filtered centres calculation
  const filteredCentres = useMemo(() => {
    return centres.filter((c) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        c.name.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        c.taluka.toLowerCase().includes(query) ||
        (c.village && c.village.toLowerCase().includes(query)) ||
        (c.supervisorName && c.supervisorName.toLowerCase().includes(query)) ||
        c.address.toLowerCase().includes(query);

      const matchesDistrict = districtFilter === 'ALL' || c.district === districtFilter;

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && c.active) ||
        (statusFilter === 'INACTIVE' && !c.active) ||
        (statusFilter === 'LOW_STOCK' && lowStockCentreIds.has(c.id));

      return matchesSearch && matchesDistrict && matchesStatus;
    });
  }, [centres, searchQuery, districtFilter, statusFilter, lowStockCentreIds]);

  // Aggregate stats
  const activeCount = useMemo(() => centres.filter((c) => c.active).length, [centres]);
  const totalBeneficiaries = useMemo(
    () => centres.reduce((sum, c) => sum + (c.childrenCount || 0), 0),
    [centres]
  );

  return (
    <div className="space-y-4">
      {/* Top Header & Search / Filter Controls */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-2xs p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-stone-900">
                Registered Anganwadi Centres
              </h3>
              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                Cloud Firestore Sync
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Network registry of {centres.length} institutional nutrition centres across {districts.length} district(s)
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start md:self-auto">
            {/* Live Refresh Button */}
            <button
              type="button"
              onClick={() => fetchCentres(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center space-x-1.5 text-xs font-medium text-stone-700 bg-stone-50 hover:bg-stone-100 border border-stone-300 rounded-lg px-3 py-2 transition-colors disabled:opacity-50"
              title="Refresh centres list from Firestore"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-stone-600 ${refreshing ? 'animate-spin text-emerald-700' : ''}`} />
              <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
            </button>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-stone-300 rounded-lg p-0.5 bg-stone-50">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white shadow-2xs text-emerald-800 font-bold'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
                title="Expandable Table View"
                aria-label="Table View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-white shadow-2xs text-emerald-800 font-bold'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
                title="Card Grid View"
                aria-label="Card Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            {/* Register New Centre Action */}
            {onRegisterNew && (
              <button
                type="button"
                onClick={onRegisterNew}
                className="inline-flex items-center space-x-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Centre</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Keyword Search */}
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              placeholder="Search by name, code, taluka, village, supervisor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-stone-50 hover:bg-white border border-stone-300 rounded-lg focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-hidden transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Status Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-stone-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOW_STOCK')}
                className="bg-stone-50 hover:bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-700 focus:border-emerald-600 focus:outline-hidden"
              >
                <option value="ALL">All Statuses ({centres.length})</option>
                <option value="ACTIVE">Active Only ({activeCount})</option>
                <option value="INACTIVE">Inactive ({centres.length - activeCount})</option>
                {lowStockCentreIds.size > 0 && (
                  <option value="LOW_STOCK">⚠️ Low Stock Alert ({lowStockCentreIds.size})</option>
                )}
              </select>
            </div>

            {/* District Filter */}
            <div className="flex items-center space-x-1.5">
              <span className="text-stone-500 font-medium">District:</span>
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="bg-stone-50 hover:bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-700 focus:border-emerald-600 focus:outline-hidden"
              >
                <option value="ALL">All Districts ({districts.length})</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Result Counter */}
        <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
          <span>
            Showing <strong className="text-stone-800">{filteredCentres.length}</strong> of{' '}
            <strong className="text-stone-800">{centres.length}</strong> registered centres
          </span>
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{activeCount} Operational</span>
            </span>
            <span className="flex items-center space-x-1">
              <Users className="w-3 h-3 text-amber-600" />
              <span>{totalBeneficiaries.toLocaleString()} Sanctioned Children</span>
            </span>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <span className="font-semibold block text-red-900">Firestore Connection Notice</span>
            <p className="mt-0.5">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchCentres(true)}
            className="px-2.5 py-1 bg-white border border-red-300 text-red-800 hover:bg-red-100 rounded-md font-medium text-[11px] shadow-2xs"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="bg-white rounded-xl border border-stone-200 p-12 text-center shadow-2xs">
          <div className="w-8 h-8 border-3 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-stone-700">Fetching Anganwadi centres from Firestore...</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Reading institutional records</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredCentres.length === 0 && (
        <div className="bg-white rounded-xl border border-stone-200 p-10 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <Building2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-stone-800">No Anganwadi Centres Match Filters</h4>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            {searchQuery || districtFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'Try resetting your search query or district filters to view all registered centres.'
              : 'No Anganwadi centres currently exist in the database. You can register your first centre above.'}
          </p>
          {(searchQuery || districtFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDistrictFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="mt-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors"
            >
              Reset All Filters
            </button>
          )}
        </div>
      )}

      {/* EXPANDABLE TABLE VIEW */}
      {!loading && filteredCentres.length > 0 && viewMode === 'table' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
                <tr>
                  <th className="w-10 px-3 py-3 text-center" title="Click to expand row for contacts and audit logs">
                    <span className="sr-only">Expand</span>
                  </th>
                  <th className="px-4 py-3">Centre Code</th>
                  <th className="px-4 py-3">Centre Name & Physical Location</th>
                  <th className="px-4 py-3">Taluka / District</th>
                  <th className="px-4 py-3 text-center">Sanctioned Children</th>
                  <th className="px-4 py-3">Supervisor & Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filteredCentres.map((centre) => {
                  const isExpanded = expandedRowId === centre.id;
                  const isSelected = selectedCentreId === centre.id;
                  const auditList = rowAuditLogs[centre.id] || [];
                  const invList = rowInventory[centre.id] || [];
                  const isRowLoading = loadingRowData[centre.id];

                  return (
                    <React.Fragment key={centre.id}>
                      {/* Main Table Row */}
                      <tr
                        onClick={() => toggleRowExpand(centre.id)}
                        className={`hover:bg-emerald-50/40 cursor-pointer transition-colors ${
                          isExpanded ? 'bg-emerald-50/30' : isSelected ? 'bg-emerald-50/50' : ''
                        }`}
                      >
                        {/* Expand Toggle Chevron */}
                        <td className="w-10 px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRowExpand(centre.id);
                            }}
                            className={`p-1 rounded-md transition-transform ${
                              isExpanded ? 'text-emerald-800 bg-emerald-100' : 'text-stone-400 hover:text-stone-700'
                            }`}
                            title={isExpanded ? 'Collapse row' : 'Expand for contact details and recent audit logs'}
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-emerald-800" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        <td className="px-4 py-3 font-mono font-bold text-stone-800 whitespace-nowrap">
                          {centre.code}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-stone-900">{centre.name}</div>
                          <div className="text-[11px] text-stone-500 truncate max-w-xs">
                            {centre.address}
                          </div>
                          {centre.village && (
                            <span className="text-[10px] text-stone-400">Village: {centre.village}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-stone-800">{centre.taluka}</div>
                          <div className="text-[11px] text-stone-400">{centre.district}</div>
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className="font-bold text-stone-900 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded">
                            {centre.childrenCount}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-stone-800">
                            {centre.supervisorName || 'Unassigned'}
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono">
                            {centre.contactPhone || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            {centre.active ? (
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                                <XCircle className="w-3 h-3 text-stone-400" />
                                <span>Inactive</span>
                              </span>
                            )}
                            {lowStockCentreIds.has(centre.id) && (
                              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                <AlertTriangle className="w-2.5 h-2.5 text-amber-700" />
                                <span>Low Stock</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setSelectedDetailCentre(centre)}
                            className="inline-flex items-center space-x-1 text-stone-600 hover:text-emerald-800 hover:bg-emerald-50 font-semibold px-2 py-1 rounded transition-colors"
                            title="View Full Centre Details Modal"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditCentre(centre)}
                            className="inline-flex items-center space-x-1 text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100 bg-emerald-50 font-semibold px-2.5 py-1 rounded border border-emerald-300 transition-colors shadow-2xs"
                            title="Edit Centre Details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>

                      {/* EXPANDABLE ROW COMPONENT */}
                      {isExpanded && (
                        <tr className="bg-stone-50/80 border-y border-emerald-200/60 animate-in fade-in duration-150">
                          <td colSpan={8} className="p-4 sm:p-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              {/* 1. Contact & Location Information */}
                              <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                                  <div className="flex items-center space-x-1.5 font-bold text-stone-900">
                                    <Phone className="w-4 h-4 text-emerald-700" />
                                    <span>Contact & Field Personnel</span>
                                  </div>
                                  <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded font-medium">
                                    Sector Node
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  <div>
                                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                                      Supervisor (In-Charge)
                                    </span>
                                    <span className="font-semibold text-stone-900">
                                      {centre.supervisorName || 'Unassigned'}
                                    </span>
                                  </div>

                                  <div>
                                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                                      Direct Hotline Phone
                                    </span>
                                    <div className="flex items-center space-x-2 mt-0.5">
                                      <span className="font-mono font-bold text-emerald-900">
                                        {centre.contactPhone || 'No telephone registered'}
                                      </span>
                                      {centre.contactPhone && (
                                        <button
                                          type="button"
                                          onClick={(e) => handleCopyPhone(centre.id, centre.contactPhone, e)}
                                          className="text-stone-400 hover:text-emerald-700 p-1 rounded hover:bg-stone-100 transition-colors"
                                          title="Copy telephone number"
                                        >
                                          {copiedPhoneId === centre.id ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                          ) : (
                                            <Copy className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-stone-100">
                                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                                      Delivery Address
                                    </span>
                                    <p className="text-stone-700 mt-0.5 text-[11px]">
                                      {centre.address}
                                    </p>
                                    <span className="text-[10px] text-stone-400 mt-0.5 block">
                                      Taluka: {centre.taluka} • District: {centre.district}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* 2. Recent Audit Logs for this Centre */}
                              <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-2">
                                    <div className="flex items-center space-x-1.5 font-bold text-stone-900">
                                      <ShieldAlert className="w-4 h-4 text-emerald-700" />
                                      <span>Recent Audit Logs</span>
                                    </div>
                                    <span className="text-[10px] text-stone-400">
                                      {isRowLoading ? 'Syncing...' : `${auditList.length} events`}
                                    </span>
                                  </div>

                                  {isRowLoading ? (
                                    <div className="py-6 text-center text-stone-400">
                                      <div className="w-4 h-4 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto mb-1.5" />
                                      <span className="text-[11px]">Fetching audit records...</span>
                                    </div>
                                  ) : auditList.length === 0 ? (
                                    <div className="py-4 text-center text-stone-400 text-[11px]">
                                      No recent audit events logged.
                                    </div>
                                  ) : (
                                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                                      {auditList.slice(0, 3).map((log) => (
                                        <div
                                          key={log.id}
                                          className="p-2 bg-stone-50 rounded-lg border border-stone-100 text-[11px] space-y-1"
                                        >
                                          <div className="flex items-center justify-between">
                                            <span className="font-mono font-bold text-emerald-900 bg-white px-1.5 py-0.2 rounded border border-emerald-200 text-[9px]">
                                              {log.action}
                                            </span>
                                            <span className="text-stone-400 text-[10px]">
                                              {new Date(log.timestamp).toLocaleDateString()}
                                            </span>
                                          </div>
                                          <p className="text-stone-700 truncate">{log.details}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setSelectedDetailCentre(centre)}
                                  className="w-full text-center text-[11px] font-bold text-emerald-800 hover:text-emerald-950 py-1 bg-emerald-50 hover:bg-emerald-100/70 rounded-lg border border-emerald-200 transition-colors"
                                >
                                  View Full Audit Trail & Details →
                                </button>
                              </div>

                              {/* 3. Pantry Stock & Quick Actions */}
                              <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                                    <div className="flex items-center space-x-1.5 font-bold text-stone-900">
                                      <Package className="w-4 h-4 text-emerald-700" />
                                      <span>Current Pantry Stock</span>
                                    </div>
                                    <span className="text-[10px] text-stone-500 font-semibold">
                                      {invList.length} items
                                    </span>
                                  </div>

                                  <div className="mt-2">
                                    {isRowLoading ? (
                                      <span className="text-stone-400 text-[11px] block text-center py-4">
                                        Loading balances...
                                      </span>
                                    ) : invList.length === 0 ? (
                                      <p className="text-stone-400 text-[11px] py-4 text-center italic">
                                        No food inventory logged yet.
                                      </p>
                                    ) : (
                                      <div className="grid grid-cols-2 gap-1.5">
                                        {invList.slice(0, 4).map((item) => (
                                          <div
                                            key={item.id}
                                            className="bg-stone-50 p-1.5 rounded border border-stone-200 text-center"
                                          >
                                            <span className="text-[10px] text-stone-600 block truncate">
                                              {item.foodItem}
                                            </span>
                                            <span className="text-xs font-bold text-emerald-800 block">
                                              {item.currentStock} {item.unit}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailCentre(centre)}
                                    className="flex-1 inline-flex items-center justify-center space-x-1 text-[11px] font-semibold text-stone-700 hover:text-emerald-800 bg-stone-50 hover:bg-stone-100 border border-stone-200 py-1.5 rounded-lg transition-colors"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-stone-500" />
                                    <span>Detailed Modal</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onEditCentre(centre)}
                                    className="flex-1 inline-flex items-center justify-center space-x-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 py-1.5 rounded-lg transition-colors"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit Centre</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CARD VIEW */}
      {!loading && filteredCentres.length > 0 && viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCentres.map((centre) => {
            const isSelected = selectedCentreId === centre.id;
            return (
              <div
                key={centre.id}
                className={`bg-white rounded-xl border transition-all duration-150 p-4 flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isSelected ? 'border-emerald-600 ring-2 ring-emerald-600/20' : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div>
                  {/* Top Badges & Centre Code */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-mono text-[11px] font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                      {centre.code}
                    </span>

                    {/* Status Badge */}
                    <div className="flex items-center space-x-1.5">
                      {centre.active ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                          <XCircle className="w-3 h-3 text-stone-400" />
                          <span>Inactive</span>
                        </span>
                      )}
                      {lowStockCentreIds.has(centre.id) && (
                        <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          <AlertTriangle className="w-2.5 h-2.5 text-amber-700" />
                          <span>Low Stock</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Centre Name */}
                  <h4 className="font-bold text-stone-900 text-sm leading-snug hover:text-emerald-800 transition-colors">
                    {centre.name}
                  </h4>

                  {/* Location Information */}
                  <div className="mt-2 text-xs text-stone-600 space-y-1">
                    <div className="flex items-start space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 mt-0.5 flex-shrink-0" />
                      <div className="leading-tight">
                        <span className="font-medium text-stone-800">
                          {centre.taluka}, {centre.district}
                        </span>
                        {centre.village && (
                          <span className="text-stone-500 block text-[11px]">
                            Village: {centre.village}
                          </span>
                        )}
                        <p className="text-[11px] text-stone-400 line-clamp-2 mt-0.5">
                          {centre.address}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Metrics: Beneficiaries & Supervisor */}
                  <div className="mt-3 pt-2.5 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-stone-50 p-2 rounded-lg">
                      <span className="text-[10px] text-stone-400 block font-medium uppercase tracking-wider">
                        Children (0-6y)
                      </span>
                      <div className="flex items-center space-x-1 font-bold text-stone-900 mt-0.5">
                        <Users className="w-3.5 h-3.5 text-amber-600" />
                        <span>{centre.childrenCount} Enrolled</span>
                      </div>
                    </div>

                    <div className="bg-stone-50 p-2 rounded-lg">
                      <span className="text-[10px] text-stone-400 block font-medium uppercase tracking-wider">
                        Supervisor
                      </span>
                      <div className="truncate font-semibold text-stone-800 text-[11px] mt-0.5" title={centre.supervisorName || 'Unassigned'}>
                        {centre.supervisorName || 'Unassigned'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDetailCentre(centre)}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-stone-700 hover:text-emerald-800 bg-stone-50 hover:bg-emerald-50 px-3 py-1.5 rounded-lg border border-stone-200 hover:border-emerald-300 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-stone-500" />
                    <span>View Details</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditCentre(centre)}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-300 transition-colors shadow-2xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Details</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL CENTRE DETAIL MODAL (Supports Contact Details & Recent Audit Logs) */}
      <CentreDetailModal
        isOpen={!!selectedDetailCentre}
        centre={selectedDetailCentre}
        onClose={() => setSelectedDetailCentre(null)}
        onEditCentre={(centre) => {
          setSelectedDetailCentre(null);
          onEditCentre(centre);
        }}
      />
    </div>
  );
};
