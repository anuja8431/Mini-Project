import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAdminData } from './useAdminData';
import { useLanguage } from '../../context/LanguageContext';
import { AnganwadiCentre } from '../../types';
import { CentresList } from '../../components/CentresList';
import { CentreModal } from '../../components/CentreModal';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const AdminCentresPage: React.FC = () => {
  const { centres, inventory, error } = useAdminData();
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [centreToEdit, setCentreToEdit] = useState<AnganwadiCentre | null>(null);

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{t('nav.admin.centres')}</h2>
          <p className="text-xs text-stone-500 mt-1">{t('dashboard.admin.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCentreToEdit(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{t('dashboard.admin.registerCentre')}</span>
        </button>
      </div>

      <CentresList
        centresProp={centres}
        inventory={inventory}
        onEditCentre={(centre) => {
          setCentreToEdit(centre);
          setModalOpen(true);
        }}
        onRegisterNew={() => {
          setCentreToEdit(null);
          setModalOpen(true);
        }}
      />

      <CentreModal
        isOpen={modalOpen}
        centreToEdit={centreToEdit}
        onClose={() => {
          setModalOpen(false);
          setCentreToEdit(null);
        }}
        onSuccess={() => {
          setModalOpen(false);
          setCentreToEdit(null);
        }}
      />
    </div>
  );
};
