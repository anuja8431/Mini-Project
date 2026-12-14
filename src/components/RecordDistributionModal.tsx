import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { addDistributionRecord, getInventory } from '../services/dataService';
import { DistributionRecord, InventoryItem } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { X, Utensils, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  centreId?: string;
  centreName?: string;
  district?: string;
}

export const RecordDistributionModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  centreId: propCentreId,
  centreName: propCentreName,
  district: propDistrict
}) => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();

  const [availableItems, setAvailableItems] = useState<InventoryItem[]>([]);
  const [selectedItemName, setSelectedItemName] = useState<string>('');
  const [distributionDate, setDistributionDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [quantity, setQuantity] = useState<string>('');
  const [childrenServed, setChildrenServed] = useState<string>('40');
  const [mealType, setMealType] = useState<DistributionRecord['mealType']>('Hot Cooked Meal (Lunch)');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const centreId = propCentreId || userProfile?.centreId || '';
  const centreName = propCentreName || userProfile?.centreName || '';
  const district = propDistrict || userProfile?.district;

  useEffect(() => {
    if (isOpen && centreId) {
      getInventory(centreId)
        .then((items) => {
          setAvailableItems(items);
          if (items.length > 0 && !selectedItemName) {
            setSelectedItemName(items[0].foodItem);
          }
        })
        .catch((err) => {
          console.error('Failed to load inventory in modal:', err);
          setError(t('common.error'));
        });
    }
  }, [isOpen, centreId, selectedItemName, t]);

  if (!isOpen) return null;

  const currentItem = availableItems.find((i) => i.foodItem === selectedItemName);
  const availableStock = currentItem ? currentItem.currentStock : 0;
  const unit = currentItem ? currentItem.unit : 'kg';

  const enteredQty = parseFloat(quantity) || 0;
  const isOverdraft = enteredQty > availableStock;
  const remainingCalculated = Math.max(0, availableStock - enteredQty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!centreId || !centreName) {
      setError('Please select an Anganwadi centre first.');
      return;
    }

    if (!selectedItemName) {
      setError('Please choose a food item to distribute.');
      return;
    }

    if (enteredQty <= 0) {
      setError('Please enter a valid quantity distributed.');
      return;
    }

    if (isOverdraft) {
      setError(
        `Quantity (${enteredQty} ${unit}) exceeds available stock (${availableStock} ${unit})! Overdraft is forbidden.`
      );
      return;
    }

    const childrenNum = parseInt(childrenServed, 10);
    if (isNaN(childrenNum) || childrenNum <= 0) {
      setError('Please enter a valid number of children served.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDistributionRecord(
        {
          centreId,
          centreName,
          district,
          distributionDate,
          foodItem: selectedItemName,
          quantityDistributed: enteredQty,
          unit: unit as DistributionRecord['unit'],
          childrenServed: childrenNum,
          mealType,
          remarks: remarks.trim() || undefined,
          teacherId: userProfile?.uid || '',
          teacherName: userProfile?.displayName || 'Anganwadi Worker'
        },
        userProfile?.email || '',
        userProfile?.role || 'teacher'
      );

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to save daily distribution.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-amber-700 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-amber-600 rounded-md">
              <Utensils className="w-5 h-5 text-amber-100" />
            </div>
            <div>
              <h2 className="text-base font-bold">{t('modals.recordDistTitle')}</h2>
              <p className="text-xs text-amber-200">
                {t('modals.recordDistSubtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-amber-200 hover:text-white p-1 rounded-md hover:bg-amber-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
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
              <span className="text-[11px] text-stone-500 block">{t('common.centre')}</span>
              <span className="font-semibold text-stone-900 text-xs">{centreName}</span>
            </div>
            <span className="text-[10px] bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded">
              {t('modals.dailyFeedingLog')}
            </span>
          </div>

          {/* Food Item Selection */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-semibold text-stone-800">{t('modals.selectFoodItem')} *</label>
              {currentItem && (
                <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {t('stock.currentStock')}: {availableStock} {unit}
                </span>
              )}
            </div>

            {availableItems.length === 0 ? (
              <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-md">
                {t('modals.noStockItems')}
              </div>
            ) : (
              <select
                value={selectedItemName}
                onChange={(e) => setSelectedItemName(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
              >
                {availableItems.map((item) => (
                  <option key={item.id} value={item.foodItem}>
                    {item.foodItem} — In Stock: {item.currentStock} {item.unit}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Meal Type & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('stock.mealType')} *</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as DistributionRecord['mealType'])}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
              >
                <option value="Hot Cooked Meal (Lunch)">{t('stock.mealTypes.Hot Cooked Meal (Lunch)')}</option>
                <option value="Morning Snack">{t('stock.mealTypes.Morning Snack')}</option>
                <option value="Evening Snack">{t('stock.mealTypes.Evening Snack')}</option>
                <option value="Take Home Ration (THR)">{t('stock.mealTypes.Take Home Ration (THR)')}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('stock.distributionDate')} *</label>
              <input
                type="date"
                value={distributionDate}
                onChange={(e) => setDistributionDate(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Quantity & Children Served */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('modals.quantityDistributed')} ({unit}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.1"
                placeholder={`e.g. 4.5`}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={`w-full border rounded-md px-3 py-2 focus:outline-hidden ${
                  isOverdraft
                    ? 'border-red-500 focus:ring-2 focus:ring-red-500 bg-red-50'
                    : 'border-stone-300 focus:ring-2 focus:ring-amber-600'
                }`}
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">
                {t('stock.childrenServed')} *
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 42"
                value={childrenServed}
                onChange={(e) => setChildrenServed(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Stock Calculation Banner */}
          <div className={`p-3 rounded-lg border text-xs ${
            isOverdraft
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center space-x-1.5">
                {isOverdraft ? <AlertCircle className="w-4 h-4 text-red-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                <span>Stock Calculation Formula:</span>
              </span>
              <span className="text-[11px] font-mono">
                {availableStock} - {enteredQty || 0} = {remainingCalculated} {unit}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed">
              {isOverdraft
                ? `ERROR: You cannot distribute ${enteredQty} ${unit}. Available stock is only ${availableStock} ${unit}.`
                : `After this distribution, remaining available stock for ${selectedItemName} will be ${remainingCalculated} ${unit}.`}
            </p>
          </div>

          {/* Remarks */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('modals.menuRemarks')} ({t('common.optional')})
            </label>
            <input
              type="text"
              placeholder="e.g. Nutritious khichdi with spinach and turmeric served hot"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 border border-stone-300 rounded-md hover:bg-stone-50 font-medium text-stone-700 transition-colors"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isOverdraft || availableItems.length === 0}
              className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md font-semibold transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? t('common.saving') : t('modals.recordDistributionBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
