import React, { useState, useEffect } from 'react';
import { SMSAlertBatch, AnganwadiCentre } from '../types';
import {
  getParentSMSAlerts,
  simulateParentDeliveryAlerts
} from '../services/dataService';
import {
  MessageSquare,
  Smartphone,
  CheckCircle2,
  Send,
  Users,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Radio,
  FileText
} from 'lucide-react';

interface Props {
  currentCentre?: AnganwadiCentre | null;
  onRefreshParentData?: () => void;
}

export const ParentSMSNotificationsCard: React.FC<Props> = ({
  currentCentre,
  onRefreshParentData
}) => {
  const [alerts, setAlerts] = useState<SMSAlertBatch[]>([]);
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<'hindi' | 'english'>('hindi');
  const [isSimulating, setIsSimulating] = useState(false);
  const [justDispatchedId, setJustDispatchedId] = useState<string | null>(null);

  const loadAlerts = () => {
    const list = getParentSMSAlerts(currentCentre?.id);
    setAlerts(list);
    if (list.length > 0 && !expandedBatchId) {
      setExpandedBatchId(list[0].id);
    }
  };

  useEffect(() => {
    loadAlerts();

    // Listen for live simulated dispatch events
    const handleDispatched = (e: Event) => {
      const customEvent = e as CustomEvent<SMSAlertBatch>;
      if (customEvent.detail) {
        setJustDispatchedId(customEvent.detail.id);
        setTimeout(() => setJustDispatchedId(null), 4000);
      }
      loadAlerts();
    };

    window.addEventListener('parent-sms-alert-dispatched', handleDispatched);
    return () => {
      window.removeEventListener('parent-sms-alert-dispatched', handleDispatched);
    };
  }, [currentCentre?.id]);

  const handleSimulateDelivery = async () => {
    setIsSimulating(true);
    try {
      const centreId = currentCentre?.id || 'AWC-RAM-104';
      const centreName = currentCentre?.name || 'Rampur Model Anganwadi Centre';

      const sampleItems = [
        { name: 'Fortified Rice', qty: 100, unit: 'kg' as const, ref: 'FCI-UP-VAR-9102' },
        { name: 'Arhar / Toor Dal', qty: 40, unit: 'kg' as const, ref: 'WCD-PULSE-4421' },
        { name: 'Fortified Soybean Oil', qty: 20, unit: 'litres' as const, ref: 'OIL-POSHAN-881' },
        { name: 'Nutritious Balbhog Energy Mix', qty: 60, unit: 'packets' as const, ref: 'THR-SNP-3310' }
      ];

      const item = sampleItems[Math.floor(Math.random() * sampleItems.length)];

      const newBatch = await simulateParentDeliveryAlerts({
        centreId,
        centreName,
        foodItem: item.name,
        quantity: item.qty,
        unit: item.unit,
        supplyReference: `${item.ref} / Govt Consignment`
      });

      setJustDispatchedId(newBatch.id);
      setExpandedBatchId(newBatch.id);
      loadAlerts();
      if (onRefreshParentData) onRefreshParentData();
    } catch (err) {
      console.warn('Simulation error:', err);
    } finally {
      setTimeout(() => setIsSimulating(false), 500);
    }
  };

  const activeBatch = alerts.find((a) => a.id === expandedBatchId) || alerts[0];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
      {/* Header Strip with Live SMS Indicator */}
      <div className="p-4 sm:p-5 border-b border-stone-200 bg-gradient-to-r from-emerald-900 via-teal-900 to-stone-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="p-2.5 bg-emerald-500/20 border border-emerald-400/30 rounded-xl text-emerald-300 shrink-0 mt-0.5">
            <Smartphone className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-700/80 text-emerald-100 px-2 py-0.5 rounded border border-emerald-500/40">
                mKisan / Poshan SMS Gateway
              </span>
              <span className="flex items-center text-[11px] text-emerald-300">
                <Radio className="w-3 h-3 mr-1 text-emerald-400 animate-pulse" />
                Live Automated Broadcast
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Automated Parent SMS Delivery Notifications
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
              Parents of enrolled children automatically receive official SMS alerts on their mobile phones
              the moment new food grain consignments are digitally logged at the Anganwadi centre.
            </p>
          </div>
        </div>

        {/* Action Button: Simulate Test SMS Dispatch */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSimulateDelivery}
            disabled={isSimulating}
            className="inline-flex items-center space-x-2 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold px-3.5 py-2 rounded-xl text-xs transition-all shadow-md active:scale-95"
            title="Simulate recording a new food consignment to watch the automated parent SMS broadcast trigger live"
          >
            <Sparkles className="w-4 h-4 text-emerald-900" />
            <span>{isSimulating ? 'Broadcasting SMS...' : 'Simulate Delivery SMS Alert'}</span>
          </button>
        </div>
      </div>

      {/* Broadcast Delivery Status Bar */}
      <div className="px-5 py-3 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1.5 text-stone-700">
            <Users className="w-4 h-4 text-emerald-700" />
            <span>
              Recipients:{' '}
              <strong className="text-stone-900 font-mono">
                {activeBatch ? activeBatch.totalRecipients : 8} Registered Parents
              </strong>
            </span>
          </div>

          <div className="flex items-center space-x-1.5 text-stone-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-emerald-800 font-semibold">100% Delivery Rate</span>
          </div>

          <div className="flex items-center space-x-1.5 text-stone-500 hidden md:flex">
            <ShieldCheck className="w-4 h-4 text-stone-400" />
            <span>BSNL / Telecom DLT Registered Header</span>
          </div>
        </div>

        {/* Language Preview Switcher */}
        <div className="flex items-center space-x-1 bg-stone-200 p-0.5 rounded-lg text-[11px]">
          <button
            type="button"
            onClick={() => setSelectedLanguage('hindi')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              selectedLanguage === 'hindi'
                ? 'bg-white text-stone-900 font-bold shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            हिंदी (Hindi)
          </button>
          <button
            type="button"
            onClick={() => setSelectedLanguage('english')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              selectedLanguage === 'english'
                ? 'bg-white text-stone-900 font-bold shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Main Content: SMS Phone Preview & Recipients Ledger */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Simulated Mobile Phone SMS Message Box (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center justify-between">
            <span>Simulated Parent Mobile Screen:</span>
            <span className="text-[10px] text-emerald-700 font-mono">Carrier: BSNL-POSHAN</span>
          </div>

          {/* Smartphone Mockup Container */}
          <div className="bg-stone-900 rounded-3xl p-3 shadow-xl border-4 border-stone-800 text-white max-w-sm mx-auto lg:max-w-none">
            {/* Phone Top Notch */}
            <div className="flex items-center justify-between px-3 py-1 text-[10px] text-stone-400 border-b border-stone-800 mb-2">
              <span>09:41</span>
              <div className="w-12 h-3.5 bg-stone-800 rounded-full" />
              <span>4G • 98%</span>
            </div>

            {/* SMS Header */}
            <div className="flex items-center space-x-2 px-2 py-1.5 bg-stone-800/80 rounded-t-xl text-xs">
              <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-[11px] text-white">
                ICDS
              </div>
              <div className="leading-tight">
                <span className="font-bold text-stone-100 block text-xs">VK-POSHAN (Govt of India)</span>
                <span className="text-[10px] text-stone-400">Integrated Child Development Services</span>
              </div>
            </div>

            {/* SMS Message Bubble */}
            <div className="p-3 bg-stone-800 rounded-b-xl mt-1 space-y-2">
              <div className="bg-emerald-950/80 border border-emerald-500/30 text-emerald-100 p-3 rounded-2xl rounded-tl-none text-xs leading-relaxed font-sans shadow-inner">
                {selectedLanguage === 'hindi' ? (
                  <p>{activeBatch?.messageHindi || 'पोषण सूचना: आंगनवाड़ी केंद्र में नई खाद्य सामग्री प्राप्त हुई।'}</p>
                ) : (
                  <p>{activeBatch?.messageEnglish || 'POSHAN ALERT: Food consignment received at your Anganwadi Kendra.'}</p>
                )}

                <div className="mt-2.5 pt-1.5 border-t border-emerald-800/50 flex items-center justify-between text-[10px] text-emerald-300">
                  <span className="font-mono">
                    Challan: {activeBatch?.supplyReference.split('/')[0] || 'FCI-UP-8842'}
                  </span>
                  <span>{new Date(activeBatch?.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              <div className="text-[10px] text-stone-400 text-center flex items-center justify-center space-x-1 pt-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Delivered to registered SIM cards across village</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Broadcast Recipient Roster & Consignment Details (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center space-x-2">
              <MessageSquare className="w-4 h-4 text-emerald-700" />
              <span>Beneficiary Parent Broadcast Log</span>
            </h4>
            <span className="text-xs text-stone-400">
              {activeBatch?.recipients.length || 0} village contacts
            </span>
          </div>

          {/* Delivery Batch Summary Box */}
          {activeBatch && (
            <div
              className={`p-3.5 rounded-xl border text-xs transition-all duration-300 ${
                justDispatchedId === activeBatch.id
                  ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/40'
                  : 'bg-stone-50 border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-900 text-sm">
                  {activeBatch.foodItem} ({activeBatch.quantity} {activeBatch.unit})
                </span>
                <span className="text-[11px] text-stone-400 font-mono">
                  {new Date(activeBatch.timestamp).toLocaleDateString()} at{' '}
                  {new Date(activeBatch.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-[11px] text-stone-600 mt-0.5">
                Target Centre: <strong>{activeBatch.centreName}</strong> • {activeBatch.supplyReference}
              </p>
            </div>
          )}

          {/* Recipients Table */}
          <div className="border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="max-h-60 overflow-y-auto divide-y divide-stone-100">
              {activeBatch?.recipients.map((r, i) => (
                <div key={i} className="p-2.5 flex items-center justify-between text-xs hover:bg-stone-50">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
                      {r.parentName.charAt(0)}
                    </div>
                    <div>
                      <span className="font-semibold text-stone-900">{r.parentName}</span>
                      <span className="text-[10px] text-stone-400 ml-2 font-normal">
                        ({r.childName})
                      </span>
                      <span className="block font-mono text-[11px] text-stone-500">
                        {r.phone}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{r.status}</span>
                    </span>
                    <span className="block font-mono text-[9px] text-stone-400 mt-0.5">
                      {r.carrier}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] text-amber-950 flex items-start space-x-2">
            <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Government Anti-Diversion Impact:</strong> Automatic parent SMS alerts ensure that
              every grain sack delivered to the village is immediately made public knowledge, preventing
              leakage or diversion to the open market.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
