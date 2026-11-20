import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getInventory,
  getStockEntries,
  getDistributionRecords
} from '../services/dataService';
import { InventoryItem, StockEntry, DistributionRecord, AnganwadiCentre } from '../types';
import { ParentSMSNotificationsCard } from './ParentSMSNotificationsCard';
import { ChildNutritionTracker } from './ChildNutritionTracker';
import { NutritionAdvice } from './NutritionAdvice';
import {
  HeartHandshake,
  Utensils,
  Package,
  Calendar,
  MapPin,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Phone,
  Info,
  Clock,
  Egg,
  Soup,
  Wheat,
  HelpCircle
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const ParentDashboard: React.FC = () => {
  const { availableCentres, selectedCentre, setSelectedCentre, openHelp } = useAuth();
  const { t } = useLanguage();

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('');

  const currentCentre = selectedCentre || (availableCentres.length > 0 ? availableCentres[0] : null);

  const loadCentrePublicData = async () => {
    if (!currentCentre) return;
    setLoading(true);
    try {
      const [inv, s, d] = await Promise.all([
        getInventory(currentCentre.id),
        getStockEntries(currentCentre.id),
        getDistributionRecords(currentCentre.id)
      ]);
      setInventory(inv);
      setStockEntries(s);
      setDistributions(d);
    } catch (err) {
      console.error('Error loading parent public data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCentrePublicData();
  }, [currentCentre?.id]);

  // Today's distribution
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysMeals = distributions.filter((d) => d.distributionDate === todayStr);

  const filteredDistributions = dateFilter
    ? distributions.filter((d) => d.distributionDate === dateFilter)
    : distributions;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Friendly Parent Community Header */}
      <div className="bg-gradient-to-r from-amber-700 via-orange-600 to-amber-800 text-white p-6 rounded-2xl shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-amber-900/40 border border-amber-300/30 text-amber-100 px-3 py-1 rounded-full text-xs font-semibold mb-2">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Public Transparency Portal • जन पोषण पारदर्शिता</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Anganwadi Child Food & Nutrition Tracker
            </h2>
            <p className="text-xs sm:text-sm text-amber-100 mt-1 max-w-xl">
              Parents can freely inspect food supplies received, daily meals cooked, and current pantry stock at their local Anganwadi centre.
            </p>
            <div className="mt-3 flex items-center space-x-2">
              <button
                type="button"
                onClick={openHelp}
                className="inline-flex items-center space-x-1.5 bg-amber-900/60 hover:bg-amber-900 text-amber-100 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-300/30 transition-colors shadow-2xs"
                title="View parent guides and child nutrition FAQs in Help Center"
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
                <span>Parent Guidelines & FAQs</span>
              </button>
            </div>
          </div>

          {/* Centre Switcher for Parents */}
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 text-xs">
            <span className="block text-amber-200 text-[11px] mb-1 font-medium">
              Viewing Anganwadi Centre:
            </span>
            <select
              value={currentCentre?.id || ''}
              onChange={(e) => {
                const found = availableCentres.find((c) => c.id === e.target.value);
                if (found) setSelectedCentre(found);
              }}
              className="bg-white text-stone-900 font-semibold px-3 py-2 rounded-lg text-xs w-full sm:w-64 focus:outline-hidden"
            >
              {availableCentres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.taluka})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Centre Quick Details Bar */}
      {currentCentre && (
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span className="font-semibold text-stone-900">{currentCentre.name}:</span>
            <span className="text-stone-500">{currentCentre.address}</span>
          </div>
          <div className="flex items-center space-x-4 text-[11px]">
            <span className="flex items-center space-x-1 text-stone-700">
              <Phone className="w-3.5 h-3.5 text-stone-400" />
              <span>Help Desk: {currentCentre.contactPhone}</span>
            </span>
            <span className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200">
              {currentCentre.childrenCount} Children Enrolled
            </span>
          </div>
        </div>
      )}

      {/* AUTOMATED PARENT SMS / DELIVERY NOTIFICATIONS */}
      <ParentSMSNotificationsCard
        currentCentre={currentCentre}
        onRefreshParentData={loadCentrePublicData}
      />

      {/* WEEKLY CHILD NUTRITIONAL INTAKE & GROWTH VISUALIZATION (RECHARTS) */}
      <ChildNutritionTracker currentCentre={currentCentre} />

      {/* DAILY AGE-APPROPRIATE & GROWTH-DRIVEN NUTRITION ADVICE COMPONENT */}
      <NutritionAdvice currentCentre={currentCentre} inventory={inventory} />

      {/* TODAY'S FEEDING STATUS CARD */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Soup className="w-5 h-5 text-amber-700" />
            <h3 className="text-sm font-bold text-stone-900">
              Today's Nutrition Menu • आज का भोजन ({todayStr})
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            {todaysMeals.length > 0 ? 'Food Served Today' : 'Scheduled / Being Prepared'}
          </span>
        </div>

        <div className="p-5">
          {todaysMeals.length === 0 ? (
            <div className="text-center py-6">
              <Clock className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-stone-700">
                Today's feeding log is in progress or scheduled during mid-day meal hours.
              </p>
              <p className="text-[11px] text-stone-400 mt-1">
                Please check back after 1:00 PM for the verified lunch and snack distribution record.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todaysMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4 flex items-start space-x-3.5"
                >
                  <div className="p-2.5 bg-amber-600 text-white rounded-xl shadow-2xs">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                        {meal.mealType}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800 bg-white px-2 py-0.5 rounded shadow-2xs border border-amber-100">
                        {meal.childrenServed} Children Fed
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-stone-900 mt-1">
                      {meal.foodItem} ({meal.quantityDistributed} {meal.unit})
                    </div>
                    <p className="text-xs text-stone-600 mt-1 italic">
                      "{meal.remarks || 'Standard freshly cooked nutritious meal'}"
                    </p>
                    <div className="text-[10px] text-stone-400 mt-2">
                      Verified by Worker: {meal.teacherName}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AVAILABLE PANTRY FOOD STOCK - PUBLIC VERIFICATION */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200 gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <Package className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-stone-900">
                Pantry Food Stock Available at Centre • केंद्र में उपलब्ध राशन
              </h3>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Current supplies stored safely at the centre for your children.
            </p>
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 font-medium self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Public Anti-Diversion Shield Active</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 mt-4">
          {inventory.map((item) => (
            <div
              key={item.id}
              className="bg-stone-50/70 border border-stone-200 rounded-xl p-3.5 flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] uppercase font-bold text-stone-400 block tracking-wider">
                  {item.category}
                </span>
                <span className="text-xs font-bold text-stone-900 block mt-0.5 truncate">
                  {item.foodItem}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-stone-200 flex items-baseline justify-between">
                <div>
                  <span className="text-lg font-black text-emerald-900">{item.currentStock}</span>
                  <span className="text-[11px] font-semibold text-stone-500 ml-1">{item.unit}</span>
                </div>
                <span className="text-[10px] text-stone-400">in stock</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RECENT FOOD GRAIN CONSIGNMENTS RECEIVED FROM GOVT */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Wheat className="w-4 h-4 text-amber-700" />
            <h3 className="text-sm font-bold text-stone-900">
              Recent Supplies Received from Government • हाल में प्राप्त राशन
            </h3>
          </div>
          <span className="text-[11px] text-stone-500">Official FCI / PM POSHAN Inflows</span>
        </div>

        <div className="divide-y divide-stone-100">
          {stockEntries.slice(0, 4).map((entry) => (
            <div key={entry.id} className="p-4 flex items-center justify-between text-xs hover:bg-stone-50/50">
              <div>
                <div className="font-semibold text-stone-900 flex items-center space-x-2">
                  <span>{entry.foodItem}</span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.2 rounded border border-emerald-200">
                    +{entry.quantity} {entry.unit}
                  </span>
                </div>
                <div className="text-[11px] text-stone-400 mt-0.5">
                  Supply Ref: {entry.supplyReference} • Received on {entry.dateReceived}
                </div>
              </div>
              <div className="text-right text-[11px] text-stone-500 hidden sm:block">
                <span>Receiver: {entry.teacherName}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* HISTORICAL DISTRIBUTION RECORDS */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-stone-200 bg-stone-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-stone-600" />
            <span className="font-bold text-stone-900">Date-wise Feeding History</span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-stone-500">Filter Date:</span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-white border border-stone-300 rounded-md px-2.5 py-1 text-xs focus:outline-hidden"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-[11px] text-amber-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-600">
            <thead className="bg-stone-100 text-stone-700 font-semibold border-b border-stone-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Meal Type</th>
                <th className="px-4 py-3">Food Item & Quantity</th>
                <th className="px-4 py-3 text-center">Children Nourished</th>
                <th className="px-4 py-3">Menu Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filteredDistributions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-stone-400">
                    No feeding records found for the selected date.
                  </td>
                </tr>
              ) : (
                filteredDistributions.map((d) => (
                  <tr key={d.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-mono font-medium text-stone-900">
                      {d.distributionDate}
                    </td>
                    <td className="px-4 py-3">
                      <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded text-[11px] font-medium">
                        {d.mealType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-800">
                      {d.foodItem} ({d.quantityDistributed} {d.unit})
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-800">
                      {d.childrenServed}
                    </td>
                    <td className="px-4 py-3 text-stone-500">{d.remarks || 'Standard recipe'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PARENT NUTRITION RIGHTS CARD */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-xs text-emerald-900">
        <h4 className="font-bold text-sm mb-1 text-emerald-950 flex items-center space-x-2">
          <Info className="w-4 h-4 text-emerald-700" />
          <span>Know Your Child's Entitlements under ICDS / Poshan Abhiyaan</span>
        </h4>
        <p className="text-emerald-800 leading-relaxed mb-3">
          Every enrolled child aged 6 months to 6 years is legally entitled to 500 kcal energy and 12-15 grams of protein every single operating day through Hot Cooked Meals (HCM) or Take Home Rations (THR).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
          <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
            <strong>Morning Snack:</strong> Boiled egg or banana / seasonal fruit / roasted chana.
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
            <strong>Hot Cooked Meal:</strong> Fresh Khichdi, Dal-Rice, or vegetable pulao prepared in clean water.
          </div>
          <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
            <strong>Take Home Ration:</strong> Micronutrient-fortified Balbhog mix for 6-36 month olds.
          </div>
        </div>
      </div>
    </div>
  );
};
