import React, { useState, useEffect, useRef } from 'react';
import { AuditLog, AnganwadiCentre } from '../types';
import { isSuspiciousAuditActivity } from '../services/dataService';
import { useLanguage } from '../context/LanguageContext';
import {
  ShieldAlert,
  AlertTriangle,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Bell,
  BellOff,
  Clock,
  User,
  Building2,
  Sparkles,
  Check
} from 'lucide-react';

interface Props {
  auditLogs: AuditLog[];
  centres?: AnganwadiCentre[];
  onInvestigate: (log: AuditLog) => void;
  onSimulateTest?: () => Promise<void> | void;
}

export const RecentAuditToast: React.FC<Props> = ({
  auditLogs,
  centres = [],
  onInvestigate,
  onSimulateTest
}) => {
  const { t, formatDate, formatNumber } = useLanguage();
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => {
    try {
      const saved = sessionStorage.getItem('dismissed_audit_alerts');
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const previousLogIdsRef = useRef<Set<string>>(new Set());

  // Web Audio chime generator (synthesized client-side, zero external assets)
  const playAlertChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      gain1.gain.setValueAtTime(0.08, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12); // A5
      gain2.gain.setValueAtTime(0.09, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.45);
    } catch (e) {
      // Audio autoplay policies or unsupported context handled silently
      console.debug('Alert chime muted or unavailable:', e);
    }
  };

  // Filter for suspicious / manual record alteration logs
  const suspiciousLogs = auditLogs.filter(
    (log) => isSuspiciousAuditActivity(log) && !dismissedIds.has(log.id)
  );

  // Monitor for incoming new alerts to trigger sound and pop-up
  useEffect(() => {
    const currentIds = new Set(auditLogs.map((l) => l.id));
    const previousIds = previousLogIdsRef.current;

    // Check if any fresh suspicious log arrived
    const hasNewSuspicious = suspiciousLogs.some(
      (log) => !previousIds.has(log.id)
    );

    if (hasNewSuspicious && previousIds.size > 0) {
      playAlertChime();
      setIsMinimized(false);
      setCurrentIndex(0); // Focus the newest alert
    }

    previousLogIdsRef.current = currentIds;
  }, [auditLogs, suspiciousLogs]);

  // Adjust currentIndex if list shrinks
  useEffect(() => {
    if (currentIndex >= suspiciousLogs.length && suspiciousLogs.length > 0) {
      setCurrentIndex(suspiciousLogs.length - 1);
    }
  }, [suspiciousLogs.length, currentIndex]);

  const handleDismiss = (logId: string) => {
    const updated = new Set(dismissedIds);
    updated.add(logId);
    setDismissedIds(updated);
    try {
      sessionStorage.setItem('dismissed_audit_alerts', JSON.stringify(Array.from(updated)));
    } catch {
      // ignore storage error
    }
  };

  const handleDismissAll = () => {
    const updated = new Set(dismissedIds);
    suspiciousLogs.forEach((l) => updated.add(l.id));
    setDismissedIds(updated);
    try {
      sessionStorage.setItem('dismissed_audit_alerts', JSON.stringify(Array.from(updated)));
    } catch {
      // ignore storage error
    }
  };

  const handleSimulateClick = async () => {
    if (onSimulateTest) {
      setIsSimulating(true);
      try {
        await onSimulateTest();
      } finally {
        setTimeout(() => setIsSimulating(false), 600);
      }
    }
  };

  if (suspiciousLogs.length === 0) {
    return null;
  }

  const currentLog = suspiciousLogs[currentIndex] || suspiciousLogs[0];
  const centre = centres.find((c) => c.id === currentLog.centreId || c.code === currentLog.centreId);
  const centreDisplayName = centre ? `${centre.name} (${centre.code})` : currentLog.centreId || t('auditToast.allSectors');

  const formatRelativeTime = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return t('auditToast.justNow');
      if (diffMins === 1) return t('auditToast.oneMinAgo');
      if (diffMins < 60) return t('auditToast.minsAgo', { count: diffMins });
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours === 1) return t('auditToast.oneHourAgo');
      if (diffHours < 24) return t('auditToast.hoursAgo', { count: diffHours });
      return formatDate(isoString);
    } catch {
      return t('auditToast.recent');
    }
  };

  return (
    <aside
      aria-label={t('auditToast.recentActivity')}
      className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 max-w-md w-[calc(100vw-1.5rem)] sm:w-[420px] transition-all duration-300 ease-out"
    >
      <div className="bg-white border-2 border-rose-400 rounded-xl shadow-2xl overflow-hidden backdrop-blur-md">
        {/* Top Header Strip with Status Badge and Controls */}
        <div className="bg-gradient-to-r from-rose-900 via-rose-800 to-amber-900 px-4 py-2.5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-400"></span>
            </span>
            <div className="flex items-center space-x-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold tracking-wide uppercase">
                {t('auditToast.recentActivity')}
              </span>
            </div>
            <span className="text-[10px] font-semibold bg-rose-700/80 px-1.5 py-0.5 rounded border border-rose-500/40">
              {formatNumber(suspiciousLogs.length)}{' '}
              {suspiciousLogs.length === 1 ? t('auditToast.alertSingular') : t('auditToast.alertPlural')}
            </span>
          </div>

          <div className="flex items-center space-x-1">
            {/* Audio Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? t('auditToast.muteSound') : t('auditToast.enableSound')}
              className="p-1 rounded text-rose-200 hover:text-white hover:bg-rose-700/60 transition-colors"
            >
              {soundEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5 text-rose-400" />}
            </button>

            {/* Minimize / Expand Toggle */}
            <button
              type="button"
              onClick={() => setIsMinimized(!isMinimized)}
              className="px-1.5 py-0.5 text-[11px] font-medium text-rose-200 hover:text-white hover:bg-rose-700/60 rounded transition-colors"
            >
              {isMinimized ? t('auditToast.expand') : t('auditToast.hide')}
            </button>

            {/* Dismiss Active Log */}
            <button
              type="button"
              onClick={() => handleDismiss(currentLog.id)}
              title={t('auditToast.dismissAlert')}
              className="p-1 rounded text-rose-200 hover:text-white hover:bg-rose-700/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Minimized View Bar */}
        {isMinimized ? (
          <div
            onClick={() => setIsMinimized(false)}
            className="p-3 bg-rose-50 flex items-center justify-between cursor-pointer hover:bg-rose-100/60 transition-colors"
          >
            <div className="flex items-center space-x-2 text-xs text-rose-950 font-medium truncate">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="truncate">
                {currentLog.action}: {currentLog.details}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-rose-700 shrink-0 ml-2 underline">
              {t('auditToast.viewCount', { count: formatNumber(suspiciousLogs.length) })}
            </span>
          </div>
        ) : (
          /* Full Expanded Toast Body */
          <div className="p-4 bg-white space-y-3">
            {/* Warning Reason Headline & Action Badge */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-100 text-rose-900 border border-rose-200">
                  {currentLog.action}
                </span>
                <span className="ml-2 inline-flex items-center text-[11px] text-amber-700 font-medium">
                  <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
                  {t('auditToast.manualModification')}
                </span>
              </div>

              <div className="flex items-center space-x-1 text-[11px] text-stone-500 shrink-0 font-mono">
                <Clock className="w-3 h-3 text-stone-400" />
                <span>{formatRelativeTime(currentLog.timestamp)}</span>
              </div>
            </div>

            {/* Audit Log Details Box */}
            <div className="bg-stone-50 border-l-4 border-rose-500 p-2.5 rounded-r text-xs text-stone-800 leading-relaxed font-sans">
              <p className="font-medium text-stone-900 break-words">
                {currentLog.details}
              </p>
            </div>

            {/* Metadata Grid (Centre & Initiating User) */}
            <div className="grid grid-cols-1 gap-1.5 text-[11px] text-stone-600 border-t border-stone-100 pt-2">
              <div className="flex items-center space-x-1.5 truncate">
                <Building2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span className="text-stone-500">{t('auditToast.centre')}:</span>
                <span className="font-medium text-stone-800 truncate">{centreDisplayName}</span>
              </div>

              <div className="flex items-center space-x-1.5 truncate">
                <User className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                <span className="text-stone-500">{t('auditToast.operator')}:</span>
                <span className="font-mono text-stone-800 truncate">{currentLog.userEmail}</span>
                <span className="text-[10px] uppercase font-bold text-stone-600 bg-stone-200 px-1 py-0.2 rounded">
                  {t(`roles.${currentLog.userRole}`, currentLog.userRole)}
                </span>
              </div>
            </div>

            {/* Action Bar & Pagination */}
            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              {/* Pagination if multiple alerts */}
              {suspiciousLogs.length > 1 ? (
                <div className="flex items-center space-x-1.5 text-xs text-stone-500">
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : suspiciousLogs.length - 1))}
                    className="p-1 rounded hover:bg-stone-100 text-stone-600 transition-colors"
                    title={t('auditToast.prevAlert')}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-medium font-mono text-stone-700">
                    {t('auditToast.ofTotal', {
                      current: formatNumber(currentIndex + 1),
                      total: formatNumber(suspiciousLogs.length)
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((prev) => (prev < suspiciousLogs.length - 1 ? prev + 1 : 0))}
                    className="p-1 rounded hover:bg-stone-100 text-stone-600 transition-colors"
                    title={t('auditToast.nextAlert')}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-stone-400 flex items-center">
                  <ShieldAlert className="w-3 h-3 mr-1 text-emerald-600" />
                  {t('auditToast.immutableLedger')}
                </span>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => handleDismiss(currentLog.id)}
                  className="px-2.5 py-1 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded font-medium transition-colors"
                >
                  {t('auditToast.dismiss')}
                </button>

                <button
                  type="button"
                  onClick={() => onInvestigate(currentLog)}
                  className="inline-flex items-center px-3 py-1 bg-rose-900 hover:bg-rose-950 text-white rounded text-xs font-semibold shadow-xs transition-colors"
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  {t('auditToast.investigate')}
                </button>
              </div>
            </div>

            {/* Bottom Utility Bar: Dismiss All & Simulate quick test */}
            <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1 border-t border-stone-50">
              {suspiciousLogs.length > 1 ? (
                <button
                  type="button"
                  onClick={handleDismissAll}
                  className="hover:text-stone-700 underline text-stone-500"
                >
                  {t('auditToast.dismissAll', { count: formatNumber(suspiciousLogs.length) })}
                </button>
              ) : (
                <span>{t('auditToast.recordedAntiTamper')}</span>
              )}

              {onSimulateTest && (
                <button
                  type="button"
                  onClick={handleSimulateClick}
                  disabled={isSimulating}
                  className="text-stone-400 hover:text-rose-700 flex items-center space-x-1 transition-colors"
                  title={t('auditToast.simulateTest')}
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>{isSimulating ? t('auditToast.simulating') : t('auditToast.simulateTest')}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
