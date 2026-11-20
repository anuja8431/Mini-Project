import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addStockEntry } from '../services/dataService';
import { AnganwadiCentre, StockEntry } from '../types';
import { X, PackagePlus, AlertCircle, Smartphone, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  presetCentre?: AnganwadiCentre | null;
  presetFoodItem?: string;
}

const COMMON_FOOD_ITEMS = [
  { name: 'Fortified Rice', category: 'Grains', unit: 'kg' },
  { name: 'Arhar / Toor Dal', category: 'Pulses', unit: 'kg' },
  { name: 'Fortified Soybean Oil', category: 'Oil & Fats', unit: 'litres' },
  { name: 'Nutritious Balbhog / Energy Mix', category: 'Fortified Mix', unit: 'packets' },
  { name: 'Farm Fresh Eggs', category: 'Dairy & Eggs', unit: 'units' },
  { name: 'Fortified Wheat / Atta', category: 'Grains', unit: 'kg' },
  { name: 'Chana / Bengal Gram', category: 'Pulses', unit: 'kg' },
  { name: 'Iodized Salt', category: 'Other', unit: 'kg' }
];

export const RecordStockModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  presetCentre,
  presetFoodItem
}) => {
  const { userProfile, selectedCentre } = useAuth();

  const [foodItem, setFoodItem] = useState(presetFoodItem || 'Fortified Rice');
  const [customItem, setCustomItem] = useState('');
  const [category, setCategory] = useState<StockEntry['category']>('Grains');
  const [quantity, setQuantity] = useState<string>('');
  const [unit, setUnit] = useState<StockEntry['unit']>('kg');
  const [dateReceived, setDateReceived] = useState<string>(new Date().toISOString().slice(0, 10));
  const [supplyReference, setSupplyReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePresetChange = (name: string) => {
    setFoodItem(name);
    const found = COMMON_FOOD_ITEMS.find((f) => f.name === name);
    if (found) {
      setCategory(found.category as StockEntry['category']);
      setUnit(found.unit as StockEntry['unit']);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const centreId = presetCentre?.id || userProfile?.centreId || selectedCentre?.id;
    const centreName = presetCentre?.name || userProfile?.centreName || selectedCentre?.name;

    if (!centreId || !centreName) {
      setError('Please select an Anganwadi centre first.');
      return;
    }

    const qtyNum = parseFloat(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setError('Please enter a valid positive quantity.');
      return;
    }

    const resolvedItem = foodItem === 'Other' ? customItem.trim() : foodItem;
    if (!resolvedItem) {
      setError('Please provide the food item name.');
      return;
    }

    if (!supplyReference.trim()) {
      setError('Please provide a government supply challan / dispatch reference number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addStockEntry(
        {
          centreId,
          centreName,
          foodItem: resolvedItem,
          category,
          quantity: qtyNum,
          unit,
          dateReceived,
          supplyReference: supplyReference.trim(),
          remarks: remarks.trim() || undefined,
          teacherId: userProfile?.uid || 'unknown_teacher',
          teacherName: userProfile?.displayName || 'Anganwadi Worker'
        },
        userProfile?.email || 'worker@anganwadi.gov.in'
      );

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to record stock entry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-emerald-800 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-emerald-700 rounded-md">
              <PackagePlus className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h2 className="text-base font-bold">Record Food Stock Received</h2>
              <p className="text-xs text-emerald-200">
                Log food supply from FCI / State Govt Welfare Depot
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-md hover:bg-emerald-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs text-stone-700">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md flex items-start space-x-2 text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Centre Notice */}
          <div className="bg-stone-50 border border-stone-200 rounded-md p-2.5 flex justify-between items-center">
            <div>
              <span className="text-[11px] text-stone-500 block">Receiving Centre</span>
              <span className="font-semibold text-stone-900 text-xs">
                {userProfile?.centreName || selectedCentre?.name || 'No centre selected'}
              </span>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
              Verified Stock Intake
            </span>
          </div>

          {/* Food Item Selection */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">Food Item Name *</label>
            <select
              value={foodItem}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            >
              {COMMON_FOOD_ITEMS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name} ({item.category})
                </option>
              ))}
              <option value="Other">+ Custom Item / Other Foodstuff</option>
            </select>
          </div>

          {foodItem === 'Other' && (
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Specify Food Item *</label>
              <input
                type="text"
                placeholder="e.g. Ragi Flour, Milk Powder"
                value={customItem}
                onChange={(e) => setCustomItem(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                required
              />
            </div>
          )}

          {/* Category & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StockEntry['category'])}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="Grains">Grains (Rice, Wheat)</option>
                <option value="Pulses">Pulses / Dal</option>
                <option value="Dairy & Eggs">Dairy & Eggs</option>
                <option value="Oil & Fats">Oil & Fats</option>
                <option value="Fortified Mix">Fortified Mix / THR</option>
                <option value="Vegetables & Fruits">Vegetables & Fruits</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">Unit of Measure *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as StockEntry['unit'])}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="kg">Kilograms (kg)</option>
                <option value="litres">Litres (L)</option>
                <option value="packets">Packets</option>
                <option value="units">Units / Pieces</option>
                <option value="quintals">Quintals</option>
              </select>
            </div>
          </div>

          {/* Quantity & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Quantity Received *</label>
              <input
                type="number"
                step="any"
                min="0.1"
                placeholder="e.g. 50"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">Date of Receipt *</label>
              <input
                type="date"
                value={dateReceived}
                onChange={(e) => setDateReceived(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Supply Reference */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              Govt Supply Reference / Challan No. *
            </label>
            <input
              type="text"
              placeholder="e.g. FCI-UP-VAR-9021 / PM POSHAN Consignment #4"
              value={supplyReference}
              onChange={(e) => setSupplyReference(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              required
            />
          </div>

          {/* Remarks */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              Remarks / Quality Inspection Note (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Sealed bags in sound condition, moisture checked"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* Automated Parent SMS Notification Notice */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start space-x-2.5 text-xs text-emerald-950">
            <Smartphone className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 animate-pulse" />
            <div>
              <span className="font-bold">Automated Parent Delivery SMS:</span>
              <p className="text-[11px] text-emerald-800 leading-snug mt-0.5">
                Upon submitting this consignment, an automated SMS broadcast will immediately be sent to all
                registered beneficiary parents in this village via the mKisan / Poshan Telecom Gateway.
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-stone-300 rounded-md hover:bg-stone-50 font-medium text-stone-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-semibold transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? 'Recording...' : 'Confirm & Add Stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
