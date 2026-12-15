import React, { useState, useEffect } from 'react';
import { AnganwadiCentre, AuditLog, InventoryItem, StockEntry, DistributionRecord } from '../types';
import { getAuditLogs, getInventory, getStockEntries, getDistributionRecords } from '../services/dataService';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  Building2,
  MapPin,
  Users,
  Phone,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Package,
  Utensils,
  Edit3,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Calendar,
  Sparkles,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

export interface CentreDetailModalProps {
  isOpen: boolean;
  centre: AnganwadiCentre | null;
  onClose: () => void;
  onEditCentre?: (centre: AnganwadiCentre) => void;
}

export const CentreDetailModal: React.FC<CentreDetailModalProps> = ({
  isOpen,
  centre,
  onClose,
  onEditCentre
}) => {
  const { t, formatDate, formatDateTime, formatNumber } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'audit' | 'inventory'>('overview');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Fetch telemetry whenever centre opens
  useEffect(() => {
    if (!isOpen || !centre) return;

    let isMounted = true;
    setLoading(true);

    const loadData = async () => {
      try {
        const [logs, inv, entries, dists] = await Promise.all([
          getAuditLogs(centre.id),
          getInventory(centre.id),
          getStockEntries(centre.id),
          getDistributionRecords(centre.id)
        ]);

        if (isMounted) {
          setAuditLogs(logs);
          setInventory(inv);
          setStockEntries(entries);
          setDistributions(dists);
        }
      } catch (err) {
        console.error('Failed to load centre detail telemetry:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [isOpen, centre]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !centre) return null;

  const handleCopyPhone = () => {
    if (centre.contactPhone) {
      navigator.clipboard.writeText(centre.contactPhone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="centre-detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-6 py-5 flex items-start justify-between">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 border border-emerald-700 flex items-center justify-center text-emerald-200 mt-0.5 shadow-xs flex-shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold bg-emerald-800/90 text-emerald-100 px-2 py-0.5 rounded border border-emerald-700">
                  {centre.code}
                </span>
                {centre.active ? (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/20 text-emerald-100 border border-emerald-500/30">
                    <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                    <span>{t('centreDetail.operational')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-stone-800 text-stone-300 border border-stone-700">
                    <XCircle className="w-3 h-3 text-stone-400" />
                    <span>{t('centreDetail.suspended')}</span>
                  </span>
                )}
                {centre.isDemo && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-300/40">
                    {t('demo.badge')}
                  </span>
                )}
                <span className="text-[11px] text-emerald-300">
                  {centre.locality ? `${centre.locality}, ` : ''}{centre.taluka}, {centre.district}
                </span>
              </div>
              <h3 id="centre-detail-modal-title" className="text-lg font-bold tracking-tight text-white mt-1">
                {centre.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-emerald-300 hover:text-white p-1 rounded-md hover:bg-emerald-800 transition-colors"
            title={t('centreDetail.closeDialog')}
            aria-label={t('centreDetail.closeDialog')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-200 bg-stone-50 px-6 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'overview'
                ? 'border-emerald-700 text-emerald-900 bg-white font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{t('centreDetail.tabProfile')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'audit'
                ? 'border-emerald-700 text-emerald-900 bg-white font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t('centreDetail.tabAudit', { count: formatNumber(auditLogs.length) })}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`py-3 px-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'inventory'
                ? 'border-emerald-700 text-emerald-900 bg-white font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>{t('centreDetail.tabInventory', { count: formatNumber(inventory.length) })}</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto text-xs text-stone-700 space-y-4">
          {/* TAB 1: OVERVIEW & CONTACT PERSONNEL */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Contact & Administrative Personnel */}
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-emerald-950 font-bold">
                    <Phone className="w-4 h-4 text-emerald-700" />
                    <span>{t('centreDetail.institutionalContact')}</span>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-semibold border border-emerald-300">
                    {t('centreDetail.officialComm')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="bg-white p-3 rounded-lg border border-emerald-200/80 shadow-2xs">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">
                      {t('map.assignedTeacher')}
                    </span>
                    <div className="font-bold text-stone-900 text-sm mt-0.5">
                      {centre.assignedTeacherName || centre.supervisorName || t('centreDetail.pendingAssignment')}
                    </div>
                    <span className="text-[11px] text-stone-500 block mt-0.5">
                      {centre.assignedTeacherId
                        ? `${t('centreDetail.teacherIdPrefix')}: ${centre.assignedTeacherId}`
                        : t('centreDetail.icdsSupervision')}
                    </span>
                    {centre.contactEmail && (
                      <span className="text-[11px] font-mono text-stone-500 block mt-0.5">
                        {centre.contactEmail}
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-emerald-200/80 shadow-2xs flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">
                        {t('centreDetail.directPhone')}
                      </span>
                      <div className="font-mono font-bold text-emerald-900 text-sm mt-0.5">
                        {centre.contactPhone || t('centreDetail.noPhoneRegistered')}
                      </div>
                    </div>
                    {centre.contactPhone && (
                      <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={handleCopyPhone}
                          className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 transition-colors"
                        >
                          {copiedPhone ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedPhone ? t('centreDetail.copied') : t('centreDetail.copyPhone')}</span>
                        </button>
                        <a
                          href={`tel:${centre.contactPhone}`}
                          className="inline-flex items-center space-x-1 text-[11px] font-semibold text-stone-600 hover:text-stone-900 bg-stone-50 px-2 py-1 rounded border border-stone-200 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{t('centreDetail.callDirect')}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Physical Location Card */}
              <div className="bg-stone-50 rounded-xl p-4 border border-stone-200 space-y-2">
                <div className="flex items-center space-x-2 text-stone-900 font-bold">
                  <MapPin className="w-4 h-4 text-emerald-700" />
                  <span>{t('centreDetail.geoLocation')}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-stone-700 pt-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t('common.village')}
                    </span>
                    <span className="font-semibold text-stone-900">{centre.locality || centre.village || t('common.notAvailable')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t('common.taluka')} / {t('common.district')}
                    </span>
                    <span className="font-semibold text-stone-900">{centre.taluka}, {centre.district}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t('common.state')}
                    </span>
                    <span className="font-semibold text-stone-900">
                      {centre.state || 'Karnataka'}, {centre.country || 'India'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t('modals.centreCode')}
                    </span>
                    <span className="font-mono font-semibold text-stone-900">
                      {centre.pinCode ? `${centre.pinCode} • ` : ''}{centre.code}
                    </span>
                  </div>
                </div>

                {(typeof centre.latitude === 'number' && typeof centre.longitude === 'number') && (
                  <div className="pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-stone-700">
                      {centre.latitude.toFixed(5)}, {centre.longitude.toFixed(5)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-semibold border ${
                        centre.coordinateAccuracy === 'verified_address'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {centre.coordinateAccuracy === 'verified_address'
                        ? t('map.verifiedAddress')
                        : t('map.approximatePin')}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-stone-200 text-stone-700">
                  <span className="text-[10px] uppercase font-bold text-stone-400 block">{t('centreDetail.physicalAddress')}</span>
                  <p className="font-medium text-stone-800 mt-0.5">{centre.address}</p>
                </div>
              </div>

              {/* Beneficiary Enrollment & Programme Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3.5">
                  <div className="flex items-center space-x-1.5 text-amber-900 font-bold">
                    <Users className="w-4 h-4 text-amber-700" />
                    <span>{t('centreDetail.sanctionedRoll')}</span>
                  </div>
                  <div className="mt-2 text-2xl font-black text-amber-950">
                    {formatNumber(centre.childrenCount)}{' '}
                    <span className="text-xs font-semibold text-amber-800">{t('centreDetail.childrenAge')}</span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-1">
                    {t('centreDetail.enrolmentQuota')}
                  </p>
                </div>

                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5">
                  <div className="flex items-center space-x-1.5 text-stone-800 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>{t('centreDetail.systemStatus')}</span>
                  </div>
                  <div className="mt-2 space-y-1 text-[11px] text-stone-600">
                    <div>
                      <span className="text-stone-400">{t('centreDetail.createdInFirestore')}</span>{' '}
                      <span className="font-mono font-medium text-stone-800">
                        {centre.createdAt ? formatDate(centre.createdAt) : t('centreDetail.baseline')}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-400">{t('centreDetail.lastLedgerUpdate')}</span>{' '}
                      <span className="font-mono font-medium text-stone-800">
                        {centre.updatedAt ? formatDate(centre.updatedAt) : t('centreDetail.recent')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AUDIT TRAIL LOGS */}
          {activeTab === 'audit' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-700" />
                  <span className="font-bold text-stone-900">
                    {t('centreDetail.immutableTrail', { name: centre.name })}
                  </span>
                </div>
                <span className="text-[10px] text-stone-400">
                  {t('centreDetail.eventsRecorded', { count: formatNumber(auditLogs.length) })}
                </span>
              </div>

              {loading ? (
                <div className="p-8 text-center text-stone-500">
                  <div className="w-6 h-6 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <span>{t('centreDetail.loadingAudit')}</span>
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="p-8 text-center text-stone-400 bg-stone-50 rounded-xl border border-stone-200">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-stone-300" />
                  <p className="font-medium text-stone-700">{t('centreDetail.noCentreAudit')}</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {t('centreDetail.noCentreAuditDesc')}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 bg-stone-50 hover:bg-emerald-50/40 rounded-xl border border-stone-200 transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold bg-white text-emerald-900 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                            {log.action}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-stone-600 bg-stone-200 px-1.5 py-0.2 rounded">
                            {t(`roles.${log.userRole}`, log.userRole)}
                          </span>
                        </div>
                        <span className="text-stone-400 text-[10px] flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{formatDateTime(log.timestamp)}</span>
                        </span>
                      </div>

                      <p className="text-xs text-stone-800 font-medium pl-0.5">{log.details}</p>

                      <div className="text-[10px] text-stone-400 pt-1 border-t border-stone-200/60 flex items-center justify-between">
                        <span>{t('centreDetail.actorId')}: {log.userId}</span>
                        <span className="truncate max-w-[200px]">{log.userEmail}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PANTRY STOCK & RECENT ACTIVITY */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-stone-900 flex items-center space-x-1.5">
                    <Package className="w-4 h-4 text-emerald-700" />
                    <span>{t('centreDetail.pantryBalances')}</span>
                  </h4>
                  <span className="text-[11px] text-stone-500">{t('centreDetail.liveBalances')}</span>
                </div>

                {inventory.length === 0 ? (
                  <div className="p-6 text-center text-stone-400 bg-stone-50 rounded-xl border border-stone-200">
                    {t('centreDetail.noActiveInventory')}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {inventory.map((item) => (
                      <div
                        key={item.id}
                        className="bg-stone-50 rounded-xl p-3 border border-stone-200 text-center"
                      >
                        <span className="text-xs font-semibold text-stone-800 block truncate">
                          {item.foodItem}
                        </span>
                        <span className="text-lg font-black text-emerald-800 block mt-0.5">
                          {formatNumber(item.currentStock)} {t(`stock.units.${item.unit}`, item.unit)}
                        </span>
                        <div className="text-[10px] text-stone-400 mt-1 flex items-center justify-between px-1">
                          <span>{t('centreDetail.recvShort')}: {formatNumber(item.totalReceived)}</span>
                          <span>{t('centreDetail.distShort')}: {formatNumber(item.totalDistributed)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Deliveries */}
              <div className="pt-2 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 mb-2 flex items-center space-x-1.5">
                  <Clock className="w-4 h-4 text-blue-700" />
                  <span>{t('centreDetail.recentInflows', { count: formatNumber(stockEntries.length) })}</span>
                </h4>
                {stockEntries.length === 0 ? (
                  <p className="text-stone-400 text-xs italic">{t('centreDetail.noStockYet')}</p>
                ) : (
                  <div className="space-y-1.5">
                    {stockEntries.slice(0, 3).map((entry) => (
                      <div
                        key={entry.id}
                        className="p-2.5 bg-stone-50 rounded-lg border border-stone-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-stone-900">{entry.foodItem}</span>
                          <span className="text-[11px] text-stone-500 block">
                            {t('centreDetail.challanPrefix')}: {entry.supplyReference} • {t('centreDetail.byPrefix')}: {entry.teacherName}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-800">
                            +{formatNumber(entry.quantity)} {t(`stock.units.${entry.unit}`, entry.unit)}
                          </span>
                          <span className="text-[10px] text-stone-400 block font-mono">
                            {formatDate(entry.dateReceived)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Feeding Distributions */}
              <div className="pt-2 border-t border-stone-200">
                <h4 className="font-bold text-stone-900 mb-2 flex items-center space-x-1.5">
                  <Utensils className="w-4 h-4 text-amber-700" />
                  <span>{t('centreDetail.recentFeeding', { count: formatNumber(distributions.length) })}</span>
                </h4>
                {distributions.length === 0 ? (
                  <p className="text-stone-400 text-xs italic">{t('centreDetail.noFeedingYet')}</p>
                ) : (
                  <div className="space-y-1.5">
                    {distributions.slice(0, 3).map((dist) => (
                      <div
                        key={dist.id}
                        className="p-2.5 bg-stone-50 rounded-lg border border-stone-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-stone-900">
                            {t(`stock.mealTypes.${dist.mealType}`, dist.mealType)} ({dist.foodItem})
                          </span>
                          <span className="text-[11px] text-stone-500 block">
                            {t('centreDetail.workerPrefix')}: {dist.teacherName}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-amber-900">
                            {t('centreDetail.childrenServedSuffix', { count: formatNumber(dist.childrenServed) })}
                          </span>
                          <span className="text-[10px] text-stone-400 block font-mono">
                            {formatDate(dist.distributionDate)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-stone-50 px-6 py-4 border-t border-stone-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-stone-300 rounded-lg hover:bg-stone-100 font-medium text-stone-700 transition-colors text-xs"
          >
            {t('common.close')}
          </button>

          {onEditCentre && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditCentre(centre);
              }}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg font-semibold text-xs shadow-xs transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t('centreDetail.editCentreDetails')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
