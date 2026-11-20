import React, { useState, useMemo } from 'react';
import {
  Utensils,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Flame,
  Apple,
  Egg,
  Soup,
  Wheat,
  HeartPulse,
  BookOpen,
  Download,
  ChevronRight,
  Info,
  Scale,
  Baby,
  Check
} from 'lucide-react';
import { AnganwadiCentre, InventoryItem } from '../types';
import { useLanguage } from '../context/LanguageContext';

export type GrowthZoneType = 'normal' | 'mam_warning' | 'sam_critical';
export type AgeCohortType = '6_24_months' | '2_3_years' | '3_6_years';

export interface ChildGrowthSnapshot {
  id: string;
  name: string;
  ageYears: string;
  ageMonths: number;
  gender: 'Boy' | 'Girl';
  poshanId: string;
  weightKg: number;
  whoMedianWeightKg: number;
  whoSdUnitKg: number;
  heightCm: number;
  whoMedianHeightCm: number;
  photoEmoji: string;
  dietaryPreference?: 'All (With Egg)' | 'Vegetarian';
}

interface MealRecommendationSlot {
  id: string;
  timeSlot: string;
  mealTitle: string;
  mealHindi: string;
  source: 'Anganwadi Centre (ICDS)' | 'Home Kitchen' | 'Take Home Ration (THR)';
  dishName: string;
  agePortionSize: string;
  caloriesKcal: number;
  proteinGrams: number;
  keyMicronutrients: string[];
  pantryCommodityUsed: string;
  preparationTip: string;
  recipeSteps: string[];
}

const DEFAULT_CHILDREN_SNAPSHOTS: ChildGrowthSnapshot[] = [
  {
    id: 'child_rohan_4095',
    name: 'Rohan Sharma',
    ageYears: '2.6 yrs',
    ageMonths: 31,
    gender: 'Boy',
    poshanId: 'POSHAN-UP-VAR-4095',
    weightKg: 10.4,
    whoMedianWeightKg: 13.0,
    whoSdUnitKg: 1.05,
    heightCm: 87.8,
    whoMedianHeightCm: 90.4,
    photoEmoji: '👶',
    dietaryPreference: 'All (With Egg)'
  },
  {
    id: 'child_aarav_4091',
    name: 'Aarav Sharma',
    ageYears: '3.5 yrs',
    ageMonths: 42,
    gender: 'Boy',
    poshanId: 'POSHAN-UP-VAR-4091',
    weightKg: 14.6,
    whoMedianWeightKg: 14.6,
    whoSdUnitKg: 1.2,
    heightCm: 97.2,
    whoMedianHeightCm: 97.0,
    photoEmoji: '👦',
    dietaryPreference: 'All (With Egg)'
  },
  {
    id: 'child_ananya_4092',
    name: 'Ananya Sharma',
    ageYears: '2.1 yrs',
    ageMonths: 25,
    gender: 'Girl',
    poshanId: 'POSHAN-UP-VAR-4092',
    weightKg: 11.9,
    whoMedianWeightKg: 11.9,
    whoSdUnitKg: 0.95,
    heightCm: 86.4,
    whoMedianHeightCm: 86.3,
    photoEmoji: '👧',
    dietaryPreference: 'All (With Egg)'
  }
];

function getAgeCohort(ageMonths: number): AgeCohortType {
  if (ageMonths <= 24) return '6_24_months';
  if (ageMonths <= 36) return '2_3_years';
  return '3_6_years';
}

function getGrowthZone(zScore: number): GrowthZoneType {
  if (zScore <= -3.0) return 'sam_critical';
  if (zScore <= -2.0) return 'mam_warning';
  return 'normal';
}

/**
 * Generates daily age-appropriate, growth-status-tailored food recommendations
 * aligned with NIN (National Institute of Nutrition) & ICDS Poshan Abhiyaan guidelines.
 */
function buildDailyNutritionPlan(
  cohort: AgeCohortType,
  growthZone: GrowthZoneType,
  isVeg: boolean,
  dayOfWeekIndex: number
): {
  dailyTargetKcal: number;
  dailyTargetProteinG: number;
  feedingFrequency: string;
  clinicalDirective: string;
  slots: MealRecommendationSlot[];
} {
  const isCatchUp = growthZone === 'mam_warning' || growthZone === 'sam_critical';
  const isCriticalSam = growthZone === 'sam_critical';

  // Base targets by age cohort and WHO growth deviation status
  const baseKcal =
    cohort === '6_24_months' ? 900 : cohort === '2_3_years' ? 1150 : 1350;
  const catchUpBonusKcal = isCriticalSam ? 350 : isCatchUp ? 220 : 0;
  const dailyTargetKcal = baseKcal + catchUpBonusKcal;

  const baseProtein =
    cohort === '6_24_months' ? 14 : cohort === '2_3_years' ? 17 : 21;
  const catchUpBonusProtein = isCriticalSam ? 8 : isCatchUp ? 5 : 0;
  const dailyTargetProteinG = baseProtein + catchUpBonusProtein;

  const feedingFrequency = isCriticalSam
    ? '6 Times / Day (Every 3 Hours • Energy-Dense Therapeutic Catch-Up)'
    : isCatchUp
    ? '5–6 Times / Day (3 Main Meals + 2 Fortified Catch-Up Snacks)'
    : '5 Times / Day (3 Main Meals + 2 Nutritious Snacks)';

  const clinicalDirective = isCriticalSam
    ? 'URGENT SAM CATCH-UP DIET (< -3 SD): Child requires double Take-Home Ration (THR) Balbhog, amylase-rich sprouted grain porridge, and 1.5 tsp fortified oil/ghee added to every warm meal to achieve +10g/kg/day weight gain.'
    : isCatchUp
    ? 'MAM CATCH-UP DIET (< -2 SD): Add 1 extra katori of thick Arhar/Moong Dal and 1 extra boiled egg (or paneer/soya mash) daily to bridge the WHO weight-for-age deficit.'
    : cohort === '2_3_years'
    ? 'TODDLER RAPID GROWTH PLAN (2–3 Yrs): Focus on iron, calcium, and high-bioavailability protein for bone lengthening and cognitive development.'
    : 'PRE-SCHOOL IMMUNITY & STAMINA PLAN (3–6 Yrs): Balanced complex carbohydrates from fortified rice, yellow pulses, and Vitamin-A rich greens.';

  // Day-of-week rotational variety
  const lunchVarieties = [
    'Iron-Rich Palak (Spinach) Arhar Dal Khichdi + Fortified Oil',
    'Vegetable Soya-Chunk Pulao + Thick Yellow Toor Dal Tadka',
    'Moong Dal Khichdi with Mashed Pumpkin, Carrots & Ghee',
    'Fortified Rice + Mixed Lentil Panchmel Dal & Drumstick Leaves'
  ];
  const selectedLunchDish = lunchVarieties[dayOfWeekIndex % lunchVarieties.length];

  const portionMultiplier =
    cohort === '6_24_months'
      ? '1/2 Katori (100g)'
      : cohort === '2_3_years'
      ? '1 Full Katori (150g)'
      : '1.5 Katoris (220g)';

  const slots: MealRecommendationSlot[] = [
    {
      id: 'slot_early_morning',
      timeSlot: '07:30 AM • Early Morning',
      mealTitle: 'Morning Energy Awakening Feed',
      mealHindi: 'सुबह का पहला पोषण आहार',
      source: 'Take Home Ration (THR)',
      dishName: isCatchUp
        ? 'Warm Milk + Double-Scoop Fortified Balbhog Energy Porridge'
        : 'Warm Cow/Buffalo Milk + Mashed Ripe Banana or Balbhog',
      agePortionSize: cohort === '6_24_months' ? '120 ml cup' : '180 ml glass + 40g mix',
      caloriesKcal: isCriticalSam ? 240 : isCatchUp ? 200 : 160,
      proteinGrams: isCriticalSam ? 7.5 : isCatchUp ? 6.2 : 5.0,
      keyMicronutrients: ['Calcium (220mg)', 'Vitamin D', 'Vitamin B12'],
      pantryCommodityUsed: 'Nutritious Balbhog / Energy Mix',
      preparationTip:
        'Roast 2 tablespoons of Anganwadi Balbhog pre-mix in 1/2 tsp ghee before simmering in milk for higher digestibility.',
      recipeSteps: [
        'Boil 150–180 ml of clean milk in a steel pan.',
        'Stir in 2 leveled scoops (40g) of ICDS Fortified Balbhog mix without lumps.',
        'Simmer for 3 minutes until soft and creamy; add 1/2 mashed banana for natural sweetness.'
      ]
    },
    {
      id: 'slot_morning_snack',
      timeSlot: '10:00 AM • Anganwadi Morning Snack',
      mealTitle: 'High-Bioavailability Protein Snack',
      mealHindi: 'आंगनवाड़ी प्रातःकालीन नाश्ता',
      source: 'Anganwadi Centre (ICDS)',
      dishName: isVeg
        ? 'Roasted Chana-Jaggery Laddoo + Steamed Sprouted Moong & Papaya'
        : isCatchUp
        ? '1 Whole Boiled Farm Egg + Roasted Groundnut-Jaggery Chikki'
        : '1 Boiled Farm Egg (or Seasonal Banana & Roasted Chana)',
      agePortionSize: isCatchUp ? '1 Egg (50g) + 30g Chikki' : '1 Egg (50g) or 1 Medium Fruit',
      caloriesKcal: isCriticalSam ? 210 : isCatchUp ? 175 : 130,
      proteinGrams: isVeg ? 5.8 : isCatchUp ? 7.8 : 6.3,
      keyMicronutrients: ['Choline (Brain Growth)', 'Heme Iron', 'Selenium'],
      pantryCommodityUsed: isVeg ? 'Arhar / Toor Dal' : 'Farm Fresh Eggs',
      preparationTip:
        cohort === '6_24_months'
          ? 'Mash the hard-boiled egg yolk with a spoon of warm dal water so young toddlers swallow easily.'
          : 'Serve hard-boiled egg halved with a pinch of iodized salt and black pepper.',
      recipeSteps: [
        'Wash fresh Anganwadi eggs thoroughly and boil in potable water for 10–12 minutes.',
        'Peel under cool clean water and slice into bite-sized pieces appropriate for child age.',
        'Pair with vitamin-C rich papaya or orange slices to boost iron absorption by 3x.'
      ]
    },
    {
      id: 'slot_hot_lunch',
      timeSlot: '12:30 PM • Anganwadi Hot Cooked Meal (HCM)',
      mealTitle: 'PM POSHAN Hot Cooked Mid-Day Lunch',
      mealHindi: 'दोपहर का गर्म ताजा भोजन (दाल-खिचड़ी)',
      source: 'Anganwadi Centre (ICDS)',
      dishName: selectedLunchDish,
      agePortionSize: isCatchUp ? `${portionMultiplier} + 1.5 tsp Fortified Oil` : portionMultiplier,
      caloriesKcal: isCriticalSam ? 430 : isCatchUp ? 390 : 340,
      proteinGrams: isCriticalSam ? 11.2 : isCatchUp ? 9.8 : 8.4,
      keyMicronutrients: ['Fortified Iron (6.2mg)', 'Folic Acid', 'Vitamin A & D'],
      pantryCommodityUsed: 'Fortified Rice',
      preparationTip:
        'Combining 2 parts Fortified Rice with 1 part Arhar/Toor Dal creates a complete amino-acid profile comparable to milk protein.',
      recipeSteps: [
        'Wash Anganwadi Fortified Rice and Arhar Dal gently (do not over-rinse fortified kernels).',
        'Pressure cook with finely chopped spinach (palak), carrots, turmeric, and iodized salt for 3 whistles.',
        'Stir in 1–1.5 tsp of Vitamin A & D Fortified Soybean Oil or homemade ghee right before serving.'
      ]
    },
    {
      id: 'slot_evening_snack',
      timeSlot: '04:00 PM • Afternoon Catch-Up Snack',
      mealTitle: isCatchUp
        ? 'High-Calorie Malnutrition Recovery Laddoo'
        : 'Evening Micronutrient Booster',
      mealHindi: 'शाम का ऊर्जावर्धक अल्पाहार',
      source: 'Take Home Ration (THR)',
      dishName: isCatchUp
        ? '2 Fortified Balbhog Ghee-Jaggery Nutri-Laddoos + Mashed Sweet Potato'
        : '1 Fortified Balbhog Nutri-Laddoo + Seasonal Guava / Sitaphal',
      agePortionSize: isCatchUp ? '2 Laddoos (80g) + 50g Sweet Potato' : '1 Laddoo (45g) + Fruit',
      caloriesKcal: isCriticalSam ? 290 : isCatchUp ? 250 : 185,
      proteinGrams: isCriticalSam ? 6.5 : isCatchUp ? 5.5 : 4.2,
      keyMicronutrients: ['Zinc (Immunity)', 'Potassium', 'Dietary Fiber'],
      pantryCommodityUsed: 'Nutritious Balbhog / Energy Mix',
      preparationTip:
        'Amylase-rich malted wheat and roasted Bengal gram in Balbhog keep energy density high without making the meal bulky for small stomachs.',
      recipeSteps: [
        'Dry roast Anganwadi Balbhog packet mix on low flame for 2 minutes until fragrant.',
        'Mix with melted organic jaggery (gud), crushed roasted peanuts, and 1 tsp warm oil/ghee.',
        'Roll into soft, bite-sized laddoos that can be stored in an airtight jar for up to 7 days.'
      ]
    },
    {
      id: 'slot_home_dinner',
      timeSlot: '07:30 PM • Home Family Dinner',
      mealTitle: 'Light Digestible Protein & Veggie Dinner',
      mealHindi: 'रात्रि का सुपाच्य घरेलू भोजन',
      source: 'Home Kitchen',
      dishName:
        cohort === '6_24_months'
          ? 'Soft Mashed Dal-Rice with Bottle Gourd (Lauki) & 1 tsp Ghee'
          : '1.5 Soft Phulka Rotis Soaked in Thick Toor Dal + Moringa/Methi Sabzi',
      agePortionSize: cohort === '6_24_months' ? '1 Small Katori (120g)' : '1.5 Rotis + 1 Katori Dal',
      caloriesKcal: isCriticalSam ? 330 : isCatchUp ? 290 : 250,
      proteinGrams: isCriticalSam ? 8.0 : isCatchUp ? 7.0 : 6.0,
      keyMicronutrients: ['Magnesium', 'Plant Protein', 'Beta-Carotene'],
      pantryCommodityUsed: 'Arhar / Toor Dal',
      preparationTip:
        'Soak pieces of soft roti in hot dal for 5 minutes so young children chew and digest effortlessly before bedtime.',
      recipeSteps: [
        'Prepare thick yellow Arhar/Moong dal tempered with cumin (jeera), hing, and garlic.',
        'Add finely grated bottle gourd (lauki) or drumstick leaves (sahjan) while boiling dal.',
        'Serve warm at least 90 minutes before sleep.'
      ]
    }
  ];

  return {
    dailyTargetKcal,
    dailyTargetProteinG,
    feedingFrequency,
    clinicalDirective,
    slots
  };
}

interface NutritionAdviceProps {
  currentCentre: AnganwadiCentre | null;
  inventory: InventoryItem[];
}

export const NutritionAdvice: React.FC<NutritionAdviceProps> = ({
  currentCentre,
  inventory
}) => {
  const { t } = useLanguage();

  const [selectedChildId, setSelectedChildId] = useState<string>(DEFAULT_CHILDREN_SNAPSHOTS[0].id);
  const [overrideGrowthZone, setOverrideGrowthZone] = useState<GrowthZoneType | 'auto'>('auto');
  const [overrideCohort, setOverrideCohort] = useState<AgeCohortType | 'auto'>('auto');
  const [isVegetarian, setIsVegetarian] = useState<boolean>(false);
  const [completedSlots, setCompletedSlots] = useState<Record<string, boolean>>({
    slot_early_morning: true,
    slot_morning_snack: true,
    slot_hot_lunch: false,
    slot_evening_snack: false,
    slot_home_dinner: false
  });
  const [activeRecipeSlot, setActiveRecipeSlot] = useState<MealRecommendationSlot | null>(null);

  const selectedChild =
    DEFAULT_CHILDREN_SNAPSHOTS.find((c) => c.id === selectedChildId) ||
    DEFAULT_CHILDREN_SNAPSHOTS[0];

  const computedZScore = parseFloat(
    ((selectedChild.weightKg - selectedChild.whoMedianWeightKg) / selectedChild.whoSdUnitKg).toFixed(2)
  );

  const activeCohort: AgeCohortType =
    overrideCohort === 'auto' ? getAgeCohort(selectedChild.ageMonths) : overrideCohort;
  const activeGrowthZone: GrowthZoneType =
    overrideGrowthZone === 'auto' ? getGrowthZone(computedZScore) : overrideGrowthZone;

  const dayOfWeekIndex = new Date().getDay();

  const nutritionPlan = useMemo(
    () => buildDailyNutritionPlan(activeCohort, activeGrowthZone, isVegetarian, dayOfWeekIndex),
    [activeCohort, activeGrowthZone, isVegetarian, dayOfWeekIndex]
  );

  const totalPlannedKcal = nutritionPlan.slots.reduce((acc, s) => acc + s.caloriesKcal, 0);
  const totalPlannedProtein = nutritionPlan.slots
    .reduce((acc, s) => acc + s.proteinGrams, 0)
    .toFixed(1);

  const fedKcalToday = nutritionPlan.slots
    .filter((s) => completedSlots[s.id])
    .reduce((acc, s) => acc + s.caloriesKcal, 0);
  const fedCount = nutritionPlan.slots.filter((s) => completedSlots[s.id]).length;

  const toggleSlotCompleted = (slotId: string) => {
    setCompletedSlots((prev) => ({
      ...prev,
      [slotId]: !prev[slotId]
    }));
  };

  // Check if a recommended commodity is currently in stock at the Anganwadi centre
  const getPantryStockBadge = (commodityName: string) => {
    const match = inventory.find((item) =>
      item.foodItem.toLowerCase().includes(commodityName.split(' ')[0].toLowerCase())
    );
    if (!match) {
      return {
        available: true,
        text: 'Home / Local Supply'
      };
    }
    return {
      available: match.currentStock > 0,
      text: `${match.currentStock} ${match.unit} in Centre Pantry`
    };
  };

  const handleDownloadDietCard = () => {
    const lines = [
      '====================================================================',
      'ICDS • PM POSHAN DAILY AGE-APPROPRIATE CHILD NUTRITION ADVICE CARD',
      '====================================================================',
      `Child Name: ${selectedChild.name} (${selectedChild.ageYears} • ${selectedChild.gender})`,
      `Poshan Beneficiary ID: ${selectedChild.poshanId}`,
      `Anganwadi Centre: ${currentCentre?.name || 'Local Anganwadi Centre'}`,
      `Measured Weight: ${selectedChild.weightKg} kg (WHO Median: ${selectedChild.whoMedianWeightKg} kg | Z-Score: ${computedZScore} SD)`,
      `Active Growth Category: ${
        activeGrowthZone === 'sam_critical'
          ? 'Severe Acute Malnutrition (SAM < -3 SD) - Intensive Catch-Up'
          : activeGrowthZone === 'mam_warning'
          ? 'Moderate Underweight (MAM < -2 SD) - Catch-Up Diet'
          : 'Normal Growth (WHO Green Zone)'
      }`,
      `Recommended Daily Target: ${totalPlannedKcal} kcal | ${totalPlannedProtein}g Protein`,
      `Feeding Frequency: ${nutritionPlan.feedingFrequency}`,
      '',
      'CLINICAL DIRECTIVE:',
      nutritionPlan.clinicalDirective,
      '',
      '--------------------------------------------------------------------',
      'DAILY 5-MEAL SCHEDULE & AGE-APPROPRIATE PORTIONS:',
      '--------------------------------------------------------------------',
      ...nutritionPlan.slots.map(
        (s, idx) =>
          `${idx + 1}. [${s.timeSlot}] ${s.mealTitle} (${s.source})\n` +
          `   Dish: ${s.dishName}\n` +
          `   Portion for Age: ${s.agePortionSize} | Energy: ${s.caloriesKcal} kcal | Protein: ${s.proteinGrams}g\n` +
          `   Micronutrients: ${s.keyMicronutrients.join(', ')}\n` +
          `   Tip: ${s.preparationTip}\n`
      ),
      '====================================================================',
      'Issued via Smart Anganwadi Food Distribution & Monitoring Portal'
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Poshan_Diet_Chart_${selectedChild.name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-teal-900 text-white p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-teal-950/70 border border-teal-400/30 text-teal-200 px-3 py-1 rounded-full text-xs font-semibold mb-2">
              <HeartPulse className="w-3.5 h-3.5 text-amber-300" />
              <span>NIN & ICDS Personalized Child Dietitian • आयु-अनुसार दैनिक पोषण सलाह</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight">
              Daily Age-Appropriate Nutrition Advice & Catch-Up Meal Plan
            </h3>
            <p className="text-xs text-teal-100 mt-0.5 max-w-2xl">
              Automatically tailors daily meal portions, calorie density, and fortified recipes based on your child&apos;s age group, WHO growth Z-score, and live Anganwadi pantry stock.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={handleDownloadDietCard}
              className="inline-flex items-center space-x-1.5 bg-white text-stone-900 hover:bg-stone-100 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" />
              <span>Download Poshan Diet Chart</span>
            </button>
          </div>
        </div>

        {/* Child & Growth Adaptation Selector Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-teal-700/60 text-xs">
          {/* 1. Select Enrolled Child */}
          <div className="bg-teal-950/50 p-3 rounded-xl border border-teal-500/25">
            <label className="block text-[10px] text-teal-200 uppercase font-bold mb-1">
              1. Enrolled Child Profile
            </label>
            <select
              value={selectedChildId}
              onChange={(e) => {
                setSelectedChildId(e.target.value);
                setOverrideCohort('auto');
                setOverrideGrowthZone('auto');
              }}
              className="bg-white text-stone-900 font-bold px-2.5 py-1.5 rounded-lg text-xs w-full focus:outline-hidden"
            >
              {DEFAULT_CHILDREN_SNAPSHOTS.map((child) => {
                const z = ((child.weightKg - child.whoMedianWeightKg) / child.whoSdUnitKg).toFixed(1);
                return (
                  <option key={child.id} value={child.id}>
                    {child.photoEmoji} {child.name} ({child.ageYears} • {z} SD)
                  </option>
                );
              })}
            </select>
          </div>

          {/* 2. Age Cohort Filter */}
          <div className="bg-teal-950/50 p-3 rounded-xl border border-teal-500/25">
            <label className="block text-[10px] text-teal-200 uppercase font-bold mb-1">
              2. ICDS Age Bracket
            </label>
            <select
              value={overrideCohort}
              onChange={(e) => setOverrideCohort(e.target.value as AgeCohortType | 'auto')}
              className="bg-white text-stone-900 font-bold px-2.5 py-1.5 rounded-lg text-xs w-full focus:outline-hidden"
            >
              <option value="auto">
                Auto ({selectedChild.ageYears} •{' '}
                {activeCohort === '6_24_months'
                  ? '6–24 Months'
                  : activeCohort === '2_3_years'
                  ? '2–3 Years'
                  : '3–6 Years'}
                )
              </option>
              <option value="6_24_months">6–24 Months (Infant Complementary)</option>
              <option value="2_3_years">2–3 Years (Toddler Growth)</option>
              <option value="3_6_years">3–6 Years (Pre-Schooler)</option>
            </select>
          </div>

          {/* 3. WHO Growth Status Regimen */}
          <div className="bg-teal-950/50 p-3 rounded-xl border border-teal-500/25">
            <label className="block text-[10px] text-teal-200 uppercase font-bold mb-1">
              3. Growth Status Regimen
            </label>
            <select
              value={overrideGrowthZone}
              onChange={(e) => setOverrideGrowthZone(e.target.value as GrowthZoneType | 'auto')}
              className="bg-white text-stone-900 font-bold px-2.5 py-1.5 rounded-lg text-xs w-full focus:outline-hidden"
            >
              <option value="auto">
                Auto from WHO Z-Score ({computedZScore} SD)
              </option>
              <option value="normal">Normal Growth (Green Zone Maintenance)</option>
              <option value="mam_warning">Moderate Underweight (MAM Catch-Up +220 kcal)</option>
              <option value="sam_critical">Severe SAM (Therapeutic Catch-Up +350 kcal)</option>
            </select>
          </div>

          {/* 4. Dietary Preference */}
          <div className="bg-teal-950/50 p-3 rounded-xl border border-teal-500/25 flex flex-col justify-between">
            <span className="block text-[10px] text-teal-200 uppercase font-bold mb-1">
              4. Household Diet Mode
            </span>
            <div className="flex items-center space-x-1.5 bg-teal-900/80 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setIsVegetarian(false)}
                className={`flex-1 py-1 px-2 rounded-md text-[11px] font-bold transition-colors ${
                  !isVegetarian ? 'bg-amber-400 text-stone-950' : 'text-teal-100 hover:text-white'
                }`}
              >
                🥚 With Egg
              </button>
              <button
                type="button"
                onClick={() => setIsVegetarian(true)}
                className={`flex-1 py-1 px-2 rounded-md text-[11px] font-bold transition-colors ${
                  isVegetarian ? 'bg-emerald-400 text-stone-950' : 'text-teal-100 hover:text-white'
                }`}
              >
                🌱 Pure Veg
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Growth-Driven Directive Banner */}
      <div
        className={`px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
          activeGrowthZone === 'sam_critical'
            ? 'bg-red-50 border-red-200 text-red-950'
            : activeGrowthZone === 'mam_warning'
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-start space-x-2.5">
          {activeGrowthZone === 'sam_critical' ? (
            <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          ) : activeGrowthZone === 'mam_warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold">
                Prescribed Regimen for {selectedChild.name} ({selectedChild.ageYears}):
              </span>
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                  activeGrowthZone === 'sam_critical'
                    ? 'bg-red-100 text-red-900 border-red-300'
                    : activeGrowthZone === 'mam_warning'
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                }`}
              >
                {activeGrowthZone === 'sam_critical'
                  ? 'SAM Therapeutic High-Energy Protocol'
                  : activeGrowthZone === 'mam_warning'
                  ? 'MAM Intensive Catch-Up Protocol'
                  : 'WHO Green Zone Balanced Growth'}
              </span>
            </div>
            <p className="text-[11px] mt-1 leading-relaxed opacity-90">
              {nutritionPlan.clinicalDirective}
            </p>
          </div>
        </div>

        {/* Daily Target Summary Pill */}
        <div className="flex items-center space-x-3 bg-white px-3.5 py-2 rounded-xl border border-stone-200 shadow-2xs flex-shrink-0">
          <div>
            <span className="text-[10px] text-stone-400 uppercase font-bold block">
              Daily Recommended Intake
            </span>
            <span className="text-sm font-black text-stone-900">
              {totalPlannedKcal} kcal • {totalPlannedProtein}g Protein
            </span>
          </div>
        </div>
      </div>

      {/* Main Content: 5-Meal Daily Schedule & Interactive Feeding Checklist */}
      <div className="p-5 space-y-5">
        {/* Progress Bar for Today's Feeding */}
        <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5">
            <Clock className="w-4 h-4 text-emerald-700" />
            <div>
              <span className="font-bold text-stone-900">
                Today&apos;s Feeding Schedule: {nutritionPlan.feedingFrequency}
              </span>
              <span className="text-[11px] text-stone-500 block">
                Check off meals as you feed {selectedChild.name} to track daily calorie completion.
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="text-right">
              <span className="font-bold text-emerald-900 block">
                {fedCount} of {nutritionPlan.slots.length} Meals Fed ({fedKcalToday} / {totalPlannedKcal} kcal)
              </span>
              <div className="w-44 h-2 bg-stone-200 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((fedKcalToday / totalPlannedKcal) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Meal Slots Grid */}
        <div className="space-y-3">
          {nutritionPlan.slots.map((slot) => {
            const isDone = !!completedSlots[slot.id];
            const pantryInfo = getPantryStockBadge(slot.pantryCommodityUsed);

            return (
              <div
                key={slot.id}
                className={`rounded-xl border p-4 transition-all ${
                  isDone
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start space-x-3.5 flex-1">
                    {/* Checkbox Button */}
                    <button
                      type="button"
                      onClick={() => toggleSlotCompleted(slot.id)}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-stone-300 hover:border-emerald-500 text-transparent'
                      }`}
                      title="Mark meal as fed today"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>

                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                          {slot.timeSlot}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            slot.source.includes('Anganwadi')
                              ? 'bg-amber-50 text-amber-900 border-amber-200'
                              : slot.source.includes('THR')
                              ? 'bg-purple-50 text-purple-900 border-purple-200'
                              : 'bg-sky-50 text-sky-900 border-sky-200'
                          }`}
                        >
                          {slot.source}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                            pantryInfo.available
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-red-50 text-red-800 border-red-200'
                          }`}
                        >
                          📦 {slot.pantryCommodityUsed}: {pantryInfo.text}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-2">
                        <h4
                          className={`text-sm font-bold ${
                            isDone ? 'line-through text-stone-500' : 'text-stone-900'
                          }`}
                        >
                          {slot.dishName}
                        </h4>
                        <span className="text-[11px] text-stone-400 font-medium">
                          ({slot.mealHindi})
                        </span>
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        <strong className="text-stone-800">Dietitian Note:</strong> {slot.preparationTip}
                      </p>

                      {/* Micronutrient Tags */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {slot.keyMicronutrients.map((micro, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded font-medium"
                          >
                            ✦ {micro}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Portion, Macros & Recipe Modal Trigger */}
                  <div className="flex sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100 flex-shrink-0">
                    <div className="text-left lg:text-right">
                      <span className="text-[10px] uppercase font-bold text-stone-400 block">
                        Age Portion ({selectedChild.ageYears})
                      </span>
                      <span className="text-xs font-extrabold text-stone-900 block">
                        {slot.agePortionSize}
                      </span>
                      <div className="flex items-center lg:justify-end space-x-2 mt-1 text-[11px] font-mono">
                        <span className="text-amber-700 font-bold">{slot.caloriesKcal} kcal</span>
                        <span className="text-stone-300">•</span>
                        <span className="text-teal-700 font-bold">{slot.proteinGrams}g Protein</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveRecipeSlot(slot)}
                      className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Preparation Guide</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Age-Appropriate Portion Reference Guide Footer */}
        <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs">
          <div className="flex items-center space-x-2 font-bold text-stone-900 mb-2">
            <Info className="w-4 h-4 text-emerald-700" />
            <span>ICDS & WHO Golden Rules for Child Complementary & Catch-Up Feeding</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-stone-600">
            <div className="bg-white p-3 rounded-lg border border-stone-200">
              <strong className="text-stone-900 block mb-0.5">
                1. Amylase-Rich Energy Density (ARF)
              </strong>
              Young children have small stomachs. Adding 1 tsp of fortified oil/ghee or sprouted malted grain powder increases calories without increasing liquid volume.
            </div>
            <div className="bg-white p-3 rounded-lg border border-stone-200">
              <strong className="text-stone-900 block mb-0.5">
                2. Iron + Vitamin C Pairing
              </strong>
              Always pair iron-rich foods (Palak Dal, Balbhog, Jaggery) with Vitamin C (lemon drops, papaya, guava, or amla) to triple gut iron absorption.
            </div>
            <div className="bg-white p-3 rounded-lg border border-stone-200">
              <strong className="text-stone-900 block mb-0.5">
                3. Illness & Post-Fever Catch-Up
              </strong>
              Continue feeding soft khichdi and breastmilk/warm milk during mild fever or diarrhea, and offer 1 extra meal daily for 2 weeks after recovery.
            </div>
          </div>
        </div>
      </div>

      {/* STEP-BY-STEP HYGIENIC PREPARATION MODAL */}
      {activeRecipeSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-stone-200 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center space-x-2">
                <Utensils className="w-5 h-5 text-emerald-700" />
                <div>
                  <h4 className="font-bold text-sm text-stone-900">
                    {activeRecipeSlot.mealTitle}
                  </h4>
                  <span className="text-[11px] text-stone-500">{activeRecipeSlot.timeSlot}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveRecipeSlot(null)}
                className="text-stone-400 hover:text-stone-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                <div className="font-bold text-emerald-950 text-sm">
                  {activeRecipeSlot.dishName}
                </div>
                <div className="flex items-center space-x-3 mt-1 text-[11px] font-semibold text-emerald-800">
                  <span>Portion: {activeRecipeSlot.agePortionSize}</span>
                  <span>•</span>
                  <span>{activeRecipeSlot.caloriesKcal} kcal</span>
                  <span>•</span>
                  <span>{activeRecipeSlot.proteinGrams}g Protein</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-stone-800 block mb-1.5">
                  Step-by-Step Hygienic Preparation:
                </span>
                <ol className="space-y-2 text-stone-600 list-decimal list-inside">
                  {activeRecipeSlot.recipeSteps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-[11px] text-amber-950">
                <strong>Poshan Hygiene Tip:</strong> Wash hands with soap for 20 seconds before cooking and feeding. Use clean covered vessels and iodized salt.
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => {
                    toggleSlotCompleted(activeRecipeSlot.id);
                    setActiveRecipeSlot(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                >
                  {completedSlots[activeRecipeSlot.id] ? 'Unmark Fed' : '✓ Mark as Fed Today'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRecipeSlot(null)}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
