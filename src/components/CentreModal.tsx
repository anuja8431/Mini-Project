import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createOrUpdateCentre } from '../services/dataService';
import { AnganwadiCentre } from '../types';
import { X, Building2, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  centreToEdit?: AnganwadiCentre | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const CentreModal: React.FC<Props> = ({
  isOpen,
  centreToEdit,
  onClose,
  onSuccess
}) => {
  const { userProfile } = useAuth();

  const [code, setCode] = useState(centreToEdit?.code || '');
  const [name, setName] = useState(centreToEdit?.name || '');
  const [district, setDistrict] = useState(centreToEdit?.district || 'Varanasi');
  const [taluka, setTaluka] = useState(centreToEdit?.taluka || 'Pindra');
  const [village, setVillage] = useState(centreToEdit?.village || '');
  const [address, setAddress] = useState(centreToEdit?.address || '');
  const [childrenCount, setChildrenCount] = useState(centreToEdit?.childrenCount?.toString() || '40');
  const [contactPhone, setContactPhone] = useState(centreToEdit?.contactPhone || '+91 ');
  const [supervisorName, setSupervisorName] = useState(centreToEdit?.supervisorName || 'Kavita Verma');
  const [active, setActive] = useState(centreToEdit?.active ?? true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!code.trim() || !name.trim() || !district.trim() || !taluka.trim() || !address.trim()) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    const count = parseInt(childrenCount, 10);
    if (isNaN(count) || count <= 0) {
      setError('Please provide a valid sanctioned children strength.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createOrUpdateCentre(
        {
          id: centreToEdit?.id,
          code: code.trim(),
          name: name.trim(),
          district: district.trim(),
          taluka: taluka.trim(),
          village: village.trim() || undefined,
          address: address.trim(),
          childrenCount: count,
          contactPhone: contactPhone.trim(),
          supervisorName: supervisorName.trim() || undefined,
          active
        },
        userProfile?.uid || 'admin_uid',
        userProfile?.email || 'admin@anganwadi.gov.in'
      );

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to save Anganwadi centre.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-emerald-800 rounded-md">
              <Building2 className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {centreToEdit ? 'Update Anganwadi Centre' : 'Register New Anganwadi Centre'}
              </h2>
              <p className="text-xs text-emerald-200">
                ICDS Network Infrastructure Management
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-emerald-200 hover:text-white p-1 rounded-md hover:bg-emerald-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs text-stone-700">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md flex items-start space-x-2 text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Centre Code & Name */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block font-semibold text-stone-800 mb-1">Centre Code *</label>
              <input
                type="text"
                placeholder="AWC-VAR-108"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 uppercase focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-stone-800 mb-1">Centre Name *</label>
              <input
                type="text"
                placeholder="e.g. Meerapur Anganwadi Centre"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* District & Taluka */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">District *</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Taluka / Block *</label>
              <input
                type="text"
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Village & Children Count */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Village / Locality</label>
              <input
                type="text"
                placeholder="e.g. Meerapur Village"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Sanctioned Children *</label>
              <input
                type="number"
                min="5"
                max="200"
                value={childrenCount}
                onChange={(e) => setChildrenCount(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="block font-semibold text-stone-800 mb-1">Full Physical Address *</label>
            <input
              type="text"
              placeholder="e.g. Near Panchayat Bhavan, Meerapur, Varanasi - 221206"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
              required
            />
          </div>

          {/* Contact Phone & Supervisor */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Contact Phone</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-800 mb-1">Sector Supervisor</label>
              <input
                type="text"
                value={supervisorName}
                onChange={(e) => setSupervisorName(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-emerald-700 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Active Status */}
          <div className="flex items-center space-x-2 pt-1">
            <input
              type="checkbox"
              id="activeCentre"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
            />
            <label htmlFor="activeCentre" className="text-stone-800 font-medium cursor-pointer">
              Centre is currently active and receiving government food quotas
            </label>
          </div>

          {/* Action Buttons */}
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
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-md font-semibold transition-colors disabled:opacity-50 shadow-xs"
            >
              {isSubmitting ? 'Saving...' : centreToEdit ? 'Save Changes' : 'Register Centre'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
