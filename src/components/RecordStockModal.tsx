import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addStockEntry } from '../services/dataService';
import { getReadableFirestoreError } from '../firebase';
import { AnganwadiCentre, StockEntry } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { X, PackagePlus, AlertCircle, Bell } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  presetCentre?: AnganwadiCentre | null;
  presetFoodItem?: string;
  centreId?: string;
  centreName?: string;
  district?: string;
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
  presetFoodItem,
  centreId: propCentreId,
  centreName: propCentreName,
  district: propDistrict
}) => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();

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

  const resolvedCentreId = presetCentre?.id || propCentreId || userProfile?.centreId || '';
  const resolvedCentreName = presetCentre?.name || propCentreName || userProfile?.centreName || '';
  const resolvedDistrict = presetCentre?.district || propDistrict || userProfile?.district;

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

    if (!resolvedCentreId || !resolvedCentreName) {
      setError(t('validation.selectCentre'));
      return;
    }

    const qtyNum = parseFloat(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setError(t('validation.positiveNumber'));
      return;
    }

    const resolvedItem = foodItem === 'Other' ? customItem.trim() : foodItem;
    if (!resolvedItem) {
      setError(t('validation.requiredField'));
      return;
    }

    if (!supplyReference.trim()) {
      setError(t('validation.requiredField'));
      return;
    }

    setIsSubmitting(true);
    try {
      await addStockEntry(
        {
          centreId: resolvedCentreId,
          centreName: resolvedCentreName,
          district: resolvedDistrict,
          foodItem: resolvedItem,
          category,
          quantity: qtyNum,
          unit,
          dateReceived,
          supplyReference: supplyReference.trim(),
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
      setError(getReadableFirestoreError(err));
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
              <h2 className="text-base font-bold">{t('modals.recordStockTitle')}</h2>
              <p className="text-xs text-emerald-200">
                {t('modals.recordStockSubtitle')}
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
              <span className="text-[11px] text-stone-500 block">{t('modals.receivingCentre')}</span>
              <span className="font-semibold text-stone-900 text-xs">
                {resolvedCentreName || t('validation.selectCentre')}
              </span>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
              {t('modals.verifiedIntake')}
            </span>
          </div>

          {/* Food Item Selection */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">{t('modals.foodItemName')} *</label>
            <select
              value={foodItem}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            >
              {COMMON_FOOD_ITEMS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name} ({t(`stock.categories.${item.category}`, item.category)})
                </option>
              ))}
              <option value="Other">+ {t('modals.customItem')}</option>
            </select>
          </div>

          {foodItem === 'Other' && (
            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('modals.specifyFoodItem')} *</label>
              <input
                type="text"
                placeholder={t('modals.placeholders.customFoodItem')}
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
              <label className="block font-semibold text-stone-800 mb-1">{t('stock.category')} *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StockEntry['category'])}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="Grains">{t('stock.categories.Grains')}</option>
                <option value="Pulses">{t('stock.categories.Pulses')}</option>
                <option value="Dairy & Eggs">{t('stock.categories.Dairy & Eggs')}</option>
                <option value="Oil & Fats">{t('stock.categories.Oil & Fats')}</option>
                <option value="Fortified Mix">{t('stock.categories.Fortified Mix')}</option>
                <option value="Vegetables & Fruits">{t('stock.categories.Vegetables & Fruits')}</option>
                <option value="Other">{t('stock.categories.Other')}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('modals.unitMeasure')} *</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as StockEntry['unit'])}
                className="w-full border border-stone-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              >
                <option value="kg">{t('stock.unitOptions.kg')}</option>
                <option value="litres">{t('stock.unitOptions.litres')}</option>
                <option value="packets">{t('stock.unitOptions.packets')}</option>
                <option value="units">{t('stock.unitOptions.units')}</option>
                <option value="quintals">{t('stock.unitOptions.quintals')}</option>
              </select>
            </div>
          </div>

          {/* Quantity & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('modals.quantityReceived')} *</label>
              <input
                type="number"
                step="any"
                min="0.1"
                placeholder="50"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-800 mb-1">{t('stock.dateReceived')} *</label>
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
              {t('stock.supplyReference')} *
            </label>
            <input
              type="text"
              placeholder={t('modals.placeholders.supplyRef')}
              value={supplyReference}
              onChange={(e) => setSupplyReference(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
              required
            />
          </div>

          {/* Remarks */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">
              {t('common.remarks')} ({t('common.optional')})
            </label>
            <textarea
              rows={2}
              placeholder={t('modals.placeholders.stockRemarks')}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* Parent Delivery Notification Notice */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start space-x-2.5 text-xs text-emerald-950">
            <Bell className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{t('dashboard.parent.notificationsTitle')}:</span>
              <p className="text-[11px] text-emerald-800 leading-snug mt-0.5">
                {t('stock.recordSuccess')}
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
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md font-semibold transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? t('common.saving') : t('modals.confirmAddStock')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
