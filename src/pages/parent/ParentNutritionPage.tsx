import React, { useMemo } from 'react';
import { HeartPulse, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useParentData } from './useParentData';
import { useLanguage } from '../../context/LanguageContext';
import { ToastBanner } from '../../components/shared/ToastBanner';

export const ParentNutritionPage: React.FC = () => {
  const {
    students,
    selectedStudent,
    selectedStudentId,
    setSelectedStudentId,
    centre,
    inventory,
    loading,
    error
  } = useParentData();
  const { t } = useLanguage();

  const plan = useMemo(() => {
    if (!selectedStudent) return null;
    const medianW = selectedStudent.whoMedianWeightKg || selectedStudent.weightKg;
    const sdUnit = selectedStudent.whoSdUnitKg || 1.05;
    const zScore = Number(((selectedStudent.weightKg - medianW) / sdUnit).toFixed(2));
    const isCatchUp = zScore <= -2.0;
    const isVeg = selectedStudent.dietaryPreference === 'Vegetarian';
    const ageMonths = selectedStudent.ageMonths || 36;

    const baseKcal = ageMonths <= 24 ? 900 : ageMonths <= 36 ? 1150 : 1350;
    const dailyKcal = baseKcal + (zScore <= -3 ? 350 : isCatchUp ? 220 : 0);
    const baseProtein = ageMonths <= 24 ? 14 : ageMonths <= 36 ? 17 : 21;
    const dailyProtein = baseProtein + (zScore <= -3 ? 8 : isCatchUp ? 5 : 0);

    const meals = [
      {
        slot: '07:30 AM',
        title: isCatchUp
          ? 'Warm Milk + Double-Scoop Fortified Balbhog Porridge'
          : 'Warm Milk + Mashed Banana / Balbhog',
        kcal: isCatchUp ? 220 : 160,
        protein: isCatchUp ? 6.5 : 5.0
      },
      {
        slot: '10:00 AM',
        title: isVeg
          ? 'Roasted Chana-Jaggery Laddoo + Sprouted Moong'
          : '1 Boiled Farm Egg + Seasonal Fruit',
        kcal: isCatchUp ? 180 : 130,
        protein: isVeg ? 5.8 : 7.0
      },
      {
        slot: '12:30 PM',
        title: isCatchUp
          ? 'Palak Arhar Dal Khichdi + 1.5 tsp Fortified Soybean Oil'
          : 'Fortified Rice + Yellow Toor Dal + Seasonal Vegetables',
        kcal: isCatchUp ? 400 : 340,
        protein: isCatchUp ? 10.0 : 8.5
      },
      {
        slot: '04:00 PM',
        title: isCatchUp
          ? '2 Balbhog Ghee-Jaggery Nutri-Laddoos'
          : '1 Balbhog Nutri-Laddoo + Guava / Papaya',
        kcal: isCatchUp ? 250 : 185,
        protein: isCatchUp ? 5.5 : 4.2
      },
      {
        slot: '07:30 PM',
        title: 'Soft Roti / Rice with Thick Moong Dal & Greens',
        kcal: isCatchUp ? 290 : 250,
        protein: isCatchUp ? 7.0 : 6.0
      }
    ];

    return { zScore, isCatchUp, dailyKcal, dailyProtein, meals };
  }, [selectedStudent]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-stone-500">{t('common.loading')}</div>;
  }

  if (!selectedStudent || !plan) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-950">
        {t('dashboard.parent.noLinkedChildren')}
      </div>
    );
  }

  const handleDownload = () => {
    const lines = [
      `YOGYA AAHAR — ICDS NUTRITION PLAN`,
      `Child: ${selectedStudent.name} (${selectedStudent.poshanId})`,
      `Centre: ${centre?.name || ''}`,
      `Weight: ${selectedStudent.weightKg} kg | Height: ${selectedStudent.heightCm} cm | WHO Z-Score: ${plan.zScore} SD`,
      `Daily Target: ${plan.dailyKcal} kcal | ${plan.dailyProtein}g Protein`,
      '',
      ...plan.meals.map((m) => `- [${m.slot}] ${m.title} (${m.kcal} kcal, ${m.protein}g protein)`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Yogya_Aahar_Diet_${selectedStudent.name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <ToastBanner type="error" message={error} />

      <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-teal-900 text-white p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center space-x-2">
            <HeartPulse className="w-5 h-5 text-amber-300" />
            <span>{t('nav.parent.nutrition')}</span>
          </h2>
          <p className="text-xs text-teal-100 mt-1">
            {selectedStudent.name} • {centre?.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {students.length > 1 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="bg-white text-stone-900 font-semibold px-3 py-2 rounded-lg text-xs"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center space-x-1.5 bg-white text-stone-900 hover:bg-stone-100 px-3.5 py-2 rounded-xl text-xs font-bold"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>{t('common.exportCsv').replace('CSV', 'TXT')}</span>
          </button>
        </div>
      </div>

      {/* Growth Status & Daily Targets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">WHO Status</div>
          <div className="mt-1 flex items-center space-x-1.5 font-bold text-sm">
            {plan.isCatchUp ? (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span className="text-amber-800">Catch-Up Plan ({plan.zScore} SD)</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-800">Normal Growth ({plan.zScore} SD)</span>
              </>
            )}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">Daily Energy Target</div>
          <div className="text-2xl font-bold text-stone-900 mt-1">{plan.dailyKcal} kcal</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <div className="text-xs text-stone-500">Daily Protein Target</div>
          <div className="text-2xl font-bold text-stone-900 mt-1">{plan.dailyProtein} g</div>
        </div>
      </div>

      {/* Daily Schedule */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100">
        {plan.meals.map((meal) => (
          <div key={meal.slot} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {meal.slot}
              </span>
              <div className="font-bold text-stone-900 mt-1">{meal.title}</div>
            </div>
            <div className="font-mono text-stone-600 shrink-0">
              {meal.kcal} kcal • {meal.protein}g protein
            </div>
          </div>
        ))}
      </div>

      {/* Available Centre Ingredients */}
      {inventory.length > 0 && (
        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs text-stone-700">
          <div className="font-bold text-stone-900 mb-2">
            {t('dashboard.parent.pantryStock')} ({centre?.name})
          </div>
          <div className="flex flex-wrap gap-2">
            {inventory.map((i) => (
              <span
                key={i.id}
                className="bg-white border border-stone-200 px-2.5 py-1 rounded-lg font-medium"
              >
                {i.foodItem}: {i.currentStock} {i.unit}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
