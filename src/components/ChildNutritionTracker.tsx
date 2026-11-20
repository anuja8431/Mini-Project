import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  Apple,
  Award,
  Sparkles,
  Info,
  CheckCircle2,
  Activity,
  PlusCircle,
  Soup,
  Scale,
  Ruler,
  AlertTriangle,
  BellRing,
  ShieldAlert,
  Stethoscope,
  PackagePlus,
  X,
  SlidersHorizontal,
  RotateCcw,
  ArrowDownRight
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { AnganwadiCentre } from '../types';

export type WHODeviationSeverity = 'normal' | 'watch' | 'mam_warning' | 'sam_critical';

interface ChildProfile {
  id: string;
  name: string;
  dob: string;
  ageYears: string;
  gender: 'Boy' | 'Girl';
  poshanId: string;
  weightKg: number;
  whoMedianWeightKg: number;
  whoSdUnitKg: number; // 1 SD in kg for age/gender
  heightCm: number;
  whoMedianHeightCm: number;
  bloodGroup: string;
  photoEmoji: string;
}

interface DailyIntake {
  day: string;
  date: string;
  morningSnackKcal: number;
  hotLunchKcal: number;
  homeSupplementKcal: number;
  proteinGrams: number;
  ironMg: number;
  calciumMg: number;
  mealName: string;
  snackName: string;
  attended: boolean;
}

interface GrowthPoint {
  period: string;
  date: string;
  childWeight: number;
  whoMedianWeight: number;
  whoLowCutoff: number; // -2 SD (MAM Cutoff)
  whoSevereCutoff: number; // -3 SD (SAM Cutoff)
  childHeight: number;
  whoMedianHeight: number;
}

export interface WHOGrowthAlertNotification {
  id: string;
  childId: string;
  childName: string;
  poshanId: string;
  ageYears: string;
  severity: WHODeviationSeverity;
  zScoreWeight: number;
  weightDeficitKg: number;
  measuredWeightKg: number;
  whoMedianWeightKg: number;
  whoMamCutoffKg: number;
  whoSamCutoffKg: number;
  measuredHeightCm: number;
  whoMedianHeightCm: number;
  title: string;
  clinicalSummary: string;
  recommendedActions: string[];
  timestamp: string;
  acknowledged: boolean;
  doubleThrRequested: boolean;
  homeVisitBooked: boolean;
}

const INITIAL_CHILDREN: ChildProfile[] = [
  {
    id: 'child_aarav_4091',
    name: 'Aarav Sharma',
    dob: '2023-05-14',
    ageYears: '3.5 yrs',
    gender: 'Boy',
    poshanId: 'POSHAN-UP-VAR-4091',
    weightKg: 14.6,
    whoMedianWeightKg: 14.6,
    whoSdUnitKg: 1.2,
    heightCm: 97.2,
    whoMedianHeightCm: 97.0,
    bloodGroup: 'B+',
    photoEmoji: '👦'
  },
  {
    id: 'child_ananya_4092',
    name: 'Ananya Sharma',
    dob: '2024-09-10',
    ageYears: '2.1 yrs',
    gender: 'Girl',
    poshanId: 'POSHAN-UP-VAR-4092',
    weightKg: 11.9,
    whoMedianWeightKg: 11.9,
    whoSdUnitKg: 0.95,
    heightCm: 86.4,
    whoMedianHeightCm: 86.3,
    bloodGroup: 'O+',
    photoEmoji: '👧'
  },
  {
    id: 'child_rohan_4095',
    name: 'Rohan Sharma',
    dob: '2024-03-18',
    ageYears: '2.6 yrs',
    gender: 'Boy',
    poshanId: 'POSHAN-UP-VAR-4095',
    weightKg: 10.4,
    whoMedianWeightKg: 13.0,
    whoSdUnitKg: 1.05,
    heightCm: 87.8,
    whoMedianHeightCm: 90.4,
    bloodGroup: 'B+',
    photoEmoji: '👶'
  }
];

const INITIAL_AARAV_WEEKLY_DATA: DailyIntake[] = [
  {
    day: 'Mon',
    date: '04 Nov',
    morningSnackKcal: 120,
    hotLunchKcal: 390,
    homeSupplementKcal: 140,
    proteinGrams: 14.5,
    ironMg: 5.2,
    calciumMg: 310,
    mealName: 'Nutritious Dal Khichdi + Fortified Oil',
    snackName: 'Boiled Farm Egg',
    attended: true
  },
  {
    day: 'Tue',
    date: '05 Nov',
    morningSnackKcal: 110,
    hotLunchKcal: 410,
    homeSupplementKcal: 150,
    proteinGrams: 15.2,
    ironMg: 5.8,
    calciumMg: 340,
    mealName: 'Fortified Rice + Soya Chunks Curry',
    snackName: 'Ripe Banana + Roasted Chana',
    attended: true
  },
  {
    day: 'Wed',
    date: '06 Nov',
    morningSnackKcal: 130,
    hotLunchKcal: 395,
    homeSupplementKcal: 130,
    proteinGrams: 13.9,
    ironMg: 4.9,
    calciumMg: 295,
    mealName: 'Vegetable Pulao + Yellow Dal Tadka',
    snackName: 'Boiled Egg / Balbhog Halwa',
    attended: true
  },
  {
    day: 'Thu',
    date: '07 Nov',
    morningSnackKcal: 125,
    hotLunchKcal: 420,
    homeSupplementKcal: 160,
    proteinGrams: 16.1,
    ironMg: 6.1,
    calciumMg: 360,
    mealName: 'Spinach Dal (Palak Dal) + Steamed Rice',
    snackName: 'Sweet Papaya Slice + Jaggery Chana',
    attended: true
  },
  {
    day: 'Fri',
    date: '08 Nov',
    morningSnackKcal: 115,
    hotLunchKcal: 385,
    homeSupplementKcal: 145,
    proteinGrams: 14.0,
    ironMg: 5.0,
    calciumMg: 320,
    mealName: 'Moong Dal Khichdi + Ghee / Fortified Oil',
    snackName: 'Fresh Boiled Egg',
    attended: true
  },
  {
    day: 'Sat',
    date: '09 Nov',
    morningSnackKcal: 140,
    hotLunchKcal: 390,
    homeSupplementKcal: 150,
    proteinGrams: 14.8,
    ironMg: 5.4,
    calciumMg: 330,
    mealName: 'Tehri with Mixed Seasonal Vegetables',
    snackName: 'Fortified Balbhog Nutri-Laddoo',
    attended: true
  },
  {
    day: 'Sun',
    date: '10 Nov',
    morningSnackKcal: 0,
    hotLunchKcal: 0,
    homeSupplementKcal: 560,
    proteinGrams: 13.2,
    ironMg: 4.8,
    calciumMg: 300,
    mealName: 'Centre Closed (Home Take Home Ration Prepared)',
    snackName: 'Balbhog Porridge at Home',
    attended: false
  }
];

const INITIAL_ANANYA_WEEKLY_DATA: DailyIntake[] = [
  {
    day: 'Mon',
    date: '04 Nov',
    morningSnackKcal: 95,
    hotLunchKcal: 310,
    homeSupplementKcal: 160,
    proteinGrams: 12.2,
    ironMg: 4.4,
    calciumMg: 280,
    mealName: 'Mashed Dal Khichdi',
    snackName: 'Mashed Banana + Warm Milk',
    attended: true
  },
  {
    day: 'Tue',
    date: '05 Nov',
    morningSnackKcal: 100,
    hotLunchKcal: 325,
    homeSupplementKcal: 170,
    proteinGrams: 12.8,
    ironMg: 4.7,
    calciumMg: 310,
    mealName: 'Soft Fortified Rice & Moong Dal',
    snackName: 'Nutritious Balbhog Puree',
    attended: true
  },
  {
    day: 'Wed',
    date: '06 Nov',
    morningSnackKcal: 105,
    hotLunchKcal: 315,
    homeSupplementKcal: 155,
    proteinGrams: 12.5,
    ironMg: 4.5,
    calciumMg: 290,
    mealName: 'Veggie Khichdi with Fortified Oil',
    snackName: 'Soft Boiled Egg Yolk',
    attended: true
  },
  {
    day: 'Thu',
    date: '07 Nov',
    morningSnackKcal: 110,
    hotLunchKcal: 330,
    homeSupplementKcal: 165,
    proteinGrams: 13.4,
    ironMg: 5.0,
    calciumMg: 320,
    mealName: 'Palak Moong Dal Soup + Rice',
    snackName: 'Balbhog Halwa with Jaggery',
    attended: true
  },
  {
    day: 'Fri',
    date: '08 Nov',
    morningSnackKcal: 90,
    hotLunchKcal: 310,
    homeSupplementKcal: 180,
    proteinGrams: 12.0,
    ironMg: 4.2,
    calciumMg: 300,
    mealName: 'Khichdi with Pureed Carrots',
    snackName: 'Boiled Egg & Mashed Fruits',
    attended: true
  },
  {
    day: 'Sat',
    date: '09 Nov',
    morningSnackKcal: 100,
    hotLunchKcal: 320,
    homeSupplementKcal: 160,
    proteinGrams: 12.7,
    ironMg: 4.6,
    calciumMg: 315,
    mealName: 'Soft Mixed Vegetable Porridge',
    snackName: 'Take Home Ration Balbhog',
    attended: true
  },
  {
    day: 'Sun',
    date: '10 Nov',
    morningSnackKcal: 0,
    hotLunchKcal: 0,
    homeSupplementKcal: 490,
    proteinGrams: 11.8,
    ironMg: 4.1,
    calciumMg: 275,
    mealName: 'Centre Closed (Sunday Home Care)',
    snackName: 'Home Balanced Food',
    attended: false
  }
];

const INITIAL_ROHAN_WEEKLY_DATA: DailyIntake[] = [
  {
    day: 'Mon',
    date: '04 Nov',
    morningSnackKcal: 80,
    hotLunchKcal: 260,
    homeSupplementKcal: 110,
    proteinGrams: 9.4,
    ironMg: 3.5,
    calciumMg: 220,
    mealName: 'Dal Khichdi (Partial Serving)',
    snackName: 'Banana',
    attended: true
  },
  {
    day: 'Tue',
    date: '05 Nov',
    morningSnackKcal: 0,
    hotLunchKcal: 0,
    homeSupplementKcal: 340,
    proteinGrams: 8.2,
    ironMg: 3.0,
    calciumMg: 190,
    mealName: 'Absent at Centre (Mild Seasonal Fever)',
    snackName: 'Home Porridge',
    attended: false
  },
  {
    day: 'Wed',
    date: '06 Nov',
    morningSnackKcal: 90,
    hotLunchKcal: 290,
    homeSupplementKcal: 120,
    proteinGrams: 10.1,
    ironMg: 3.8,
    calciumMg: 240,
    mealName: 'Vegetable Pulao + Yellow Dal',
    snackName: 'Boiled Egg',
    attended: true
  },
  {
    day: 'Thu',
    date: '07 Nov',
    morningSnackKcal: 95,
    hotLunchKcal: 280,
    homeSupplementKcal: 115,
    proteinGrams: 10.4,
    ironMg: 4.0,
    calciumMg: 250,
    mealName: 'Palak Dal + Soft Rice',
    snackName: 'Sweet Papaya',
    attended: true
  },
  {
    day: 'Fri',
    date: '08 Nov',
    morningSnackKcal: 85,
    hotLunchKcal: 275,
    homeSupplementKcal: 125,
    proteinGrams: 9.8,
    ironMg: 3.7,
    calciumMg: 235,
    mealName: 'Moong Dal Khichdi + Fortified Oil',
    snackName: 'Boiled Egg',
    attended: true
  },
  {
    day: 'Sat',
    date: '09 Nov',
    morningSnackKcal: 100,
    hotLunchKcal: 300,
    homeSupplementKcal: 130,
    proteinGrams: 11.0,
    ironMg: 4.1,
    calciumMg: 260,
    mealName: 'Mixed Veg Tehri',
    snackName: 'Balbhog Nutri-Laddoo',
    attended: true
  },
  {
    day: 'Sun',
    date: '10 Nov',
    morningSnackKcal: 0,
    hotLunchKcal: 0,
    homeSupplementKcal: 410,
    proteinGrams: 9.5,
    ironMg: 3.6,
    calciumMg: 225,
    mealName: 'Centre Closed (Sunday THR Ration)',
    snackName: 'Balbhog Halwa',
    attended: false
  }
];

const INITIAL_GROWTH_HISTORIES: Record<string, GrowthPoint[]> = {
  child_aarav_4091: [
    { period: 'Wk 1 (Sep)', date: '15 Sep', childWeight: 13.8, whoMedianWeight: 13.9, whoLowCutoff: 11.5, whoSevereCutoff: 10.3, childHeight: 94.6, whoMedianHeight: 94.5 },
    { period: 'Wk 2 (Sep)', date: '22 Sep', childWeight: 13.9, whoMedianWeight: 14.0, whoLowCutoff: 11.6, whoSevereCutoff: 10.4, childHeight: 95.0, whoMedianHeight: 94.8 },
    { period: 'Wk 3 (Oct)', date: '29 Sep', childWeight: 14.0, whoMedianWeight: 14.1, whoLowCutoff: 11.7, whoSevereCutoff: 10.5, childHeight: 95.4, whoMedianHeight: 95.2 },
    { period: 'Wk 4 (Oct)', date: '06 Oct', childWeight: 14.2, whoMedianWeight: 14.2, whoLowCutoff: 11.8, whoSevereCutoff: 10.6, childHeight: 95.8, whoMedianHeight: 95.6 },
    { period: 'Wk 5 (Oct)', date: '13 Oct', childWeight: 14.3, whoMedianWeight: 14.3, whoLowCutoff: 11.9, whoSevereCutoff: 10.7, childHeight: 96.2, whoMedianHeight: 96.0 },
    { period: 'Wk 6 (Oct)', date: '20 Oct', childWeight: 14.4, whoMedianWeight: 14.4, whoLowCutoff: 12.0, whoSevereCutoff: 10.8, childHeight: 96.6, whoMedianHeight: 96.4 },
    { period: 'Wk 7 (Nov)', date: '27 Oct', childWeight: 14.5, whoMedianWeight: 14.5, whoLowCutoff: 12.1, whoSevereCutoff: 10.9, childHeight: 96.9, whoMedianHeight: 96.8 },
    { period: 'Wk 8 (Nov)', date: '04 Nov', childWeight: 14.6, whoMedianWeight: 14.6, whoLowCutoff: 12.2, whoSevereCutoff: 11.0, childHeight: 97.2, whoMedianHeight: 97.0 }
  ],
  child_ananya_4092: [
    { period: 'Wk 1 (Sep)', date: '15 Sep', childWeight: 11.2, whoMedianWeight: 11.3, whoLowCutoff: 9.4, whoSevereCutoff: 8.5, childHeight: 84.1, whoMedianHeight: 84.0 },
    { period: 'Wk 2 (Sep)', date: '22 Sep', childWeight: 11.3, whoMedianWeight: 11.4, whoLowCutoff: 9.5, whoSevereCutoff: 8.6, childHeight: 84.5, whoMedianHeight: 84.3 },
    { period: 'Wk 3 (Oct)', date: '29 Sep', childWeight: 11.4, whoMedianWeight: 11.5, whoLowCutoff: 9.6, whoSevereCutoff: 8.7, childHeight: 84.9, whoMedianHeight: 84.7 },
    { period: 'Wk 4 (Oct)', date: '06 Oct', childWeight: 11.5, whoMedianWeight: 11.6, whoLowCutoff: 9.7, whoSevereCutoff: 8.8, childHeight: 85.3, whoMedianHeight: 85.0 },
    { period: 'Wk 5 (Oct)', date: '13 Oct', childWeight: 11.6, whoMedianWeight: 11.7, whoLowCutoff: 9.8, whoSevereCutoff: 8.8, childHeight: 85.6, whoMedianHeight: 85.4 },
    { period: 'Wk 6 (Oct)', date: '20 Oct', childWeight: 11.7, whoMedianWeight: 11.7, whoLowCutoff: 9.8, whoSevereCutoff: 8.9, childHeight: 85.9, whoMedianHeight: 85.7 },
    { period: 'Wk 7 (Nov)', date: '27 Oct', childWeight: 11.8, whoMedianWeight: 11.8, whoLowCutoff: 9.9, whoSevereCutoff: 9.0, childHeight: 86.2, whoMedianHeight: 86.0 },
    { period: 'Wk 8 (Nov)', date: '04 Nov', childWeight: 11.9, whoMedianWeight: 11.9, whoLowCutoff: 10.0, whoSevereCutoff: 9.1, childHeight: 86.4, whoMedianHeight: 86.3 }
  ],
  child_rohan_4095: [
    { period: 'Wk 1 (Sep)', date: '15 Sep', childWeight: 11.3, whoMedianWeight: 12.4, whoLowCutoff: 10.3, whoSevereCutoff: 9.3, childHeight: 86.5, whoMedianHeight: 88.8 },
    { period: 'Wk 2 (Sep)', date: '22 Sep', childWeight: 11.2, whoMedianWeight: 12.5, whoLowCutoff: 10.4, whoSevereCutoff: 9.4, childHeight: 86.7, whoMedianHeight: 89.0 },
    { period: 'Wk 3 (Oct)', date: '29 Sep', childWeight: 11.0, whoMedianWeight: 12.6, whoLowCutoff: 10.5, whoSevereCutoff: 9.5, childHeight: 87.0, whoMedianHeight: 89.3 },
    { period: 'Wk 4 (Oct)', date: '06 Oct', childWeight: 10.9, whoMedianWeight: 12.7, whoLowCutoff: 10.6, whoSevereCutoff: 9.6, childHeight: 87.2, whoMedianHeight: 89.5 },
    { period: 'Wk 5 (Oct)', date: '13 Oct', childWeight: 10.7, whoMedianWeight: 12.8, whoLowCutoff: 10.7, whoSevereCutoff: 9.7, childHeight: 87.4, whoMedianHeight: 89.8 },
    { period: 'Wk 6 (Oct)', date: '20 Oct', childWeight: 10.6, whoMedianWeight: 12.9, whoLowCutoff: 10.8, whoSevereCutoff: 9.7, childHeight: 87.5, whoMedianHeight: 90.0 },
    { period: 'Wk 7 (Nov)', date: '27 Oct', childWeight: 10.5, whoMedianWeight: 12.9, whoLowCutoff: 10.8, whoSevereCutoff: 9.8, childHeight: 87.7, whoMedianHeight: 90.2 },
    { period: 'Wk 8 (Nov)', date: '04 Nov', childWeight: 10.4, whoMedianWeight: 13.0, whoLowCutoff: 10.9, whoSevereCutoff: 9.85, childHeight: 87.8, whoMedianHeight: 90.4 }
  ]
};

/**
 * Evaluates a child's anthropometric metrics against WHO Child Growth Standards
 * and returns a structured alert notification if the Z-score deviates significantly.
 */
function evaluateWHOGrowthDeviation(
  child: ChildProfile,
  existingFlags?: { acknowledged?: boolean; doubleThrRequested?: boolean; homeVisitBooked?: boolean }
): WHOGrowthAlertNotification | null {
  const zScoreWeight = parseFloat(
    ((child.weightKg - child.whoMedianWeightKg) / child.whoSdUnitKg).toFixed(2)
  );
  const weightDeficitKg = parseFloat((child.whoMedianWeightKg - child.weightKg).toFixed(2));
  const whoMamCutoffKg = parseFloat((child.whoMedianWeightKg - 2 * child.whoSdUnitKg).toFixed(1));
  const whoSamCutoffKg = parseFloat((child.whoMedianWeightKg - 3 * child.whoSdUnitKg).toFixed(1));

  if (zScoreWeight >= -1.5) {
    return null; // Within WHO Normal Green Zone
  }

  let severity: WHODeviationSeverity = 'watch';
  let title = '';
  let clinicalSummary = '';
  let recommendedActions: string[] = [];

  if (zScoreWeight <= -3.0) {
    severity = 'sam_critical';
    title = `CRITICAL WHO GROWTH DEVIATION: Severe Acute Malnutrition (SAM • ${zScoreWeight} SD)`;
    clinicalSummary = `${child.name}'s measured weight (${child.weightKg} kg) has fallen below the WHO -3 SD Severe Cutoff (${whoSamCutoffKg} kg), representing a ${weightDeficitKg} kg deficit from the WHO Median (${child.whoMedianWeightKg} kg). Immediate ICDS medical & nutritional intervention is required.`;
    recommendedActions = [
      'Automatic Entitlement: Double Take-Home Ration (THR) Balbhog Energy Mix (800 kcal + 20-25g protein/day).',
      'Mandatory Auxiliary Nurse Midwife (ANM) & Pediatrician screening for micronutrient deficiency or referral to Nutrition Rehabilitation Centre (NRC).',
      'Feed 6 small energy-dense meals daily reinforced with fortified oil/ghee, mashed egg yolk, and iron-folic acid drops.'
    ];
  } else if (zScoreWeight <= -2.0) {
    severity = 'mam_warning';
    title = `WHO GROWTH ALERT: Moderate Underweight Deviation (MAM • ${zScoreWeight} SD)`;
    clinicalSummary = `${child.name}'s measured weight (${child.weightKg} kg) has dropped below the WHO -2 SD Standard Cutoff (${whoMamCutoffKg} kg), deviating by -${weightDeficitKg} kg from the expected WHO Median (${child.whoMedianWeightKg} kg) for age ${child.ageYears}.`;
    recommendedActions = [
      'Enroll in 90-Day Poshan Abhiyaan Intensive Catch-Up Feeding (1 extra scoop of Fortified Balbhog + 1 Boiled Egg daily).',
      'Bi-weekly Salter scale weight monitoring by Anganwadi Worker to verify +150g/week catch-up velocity.',
      'Ensure deworming (Albendazole) and Vitamin A supplementation status is up to date.'
    ];
  } else {
    severity = 'watch';
    title = `EARLY GROWTH FALTERING WATCH (${zScoreWeight} SD Below WHO Median)`;
    clinicalSummary = `${child.name} (${child.weightKg} kg) is approaching the WHO -2 SD threshold (${whoMamCutoffKg} kg). Early home dietary enrichment is advised to prevent Moderate Underweight (MAM).`;
    recommendedActions = [
      'Add 1 tsp of fortified oil or ghee to hot cooked Dal-Khichdi at home and ensure 100% daily Anganwadi meal attendance.',
      'Include daily seasonal fruit (banana/papaya) and roasted chana/groundnut laddoo.'
    ];
  }

  return {
    id: `who_alert_${child.id}_${zScoreWeight}`,
    childId: child.id,
    childName: child.name,
    poshanId: child.poshanId,
    ageYears: child.ageYears,
    severity,
    zScoreWeight,
    weightDeficitKg,
    measuredWeightKg: child.weightKg,
    whoMedianWeightKg: child.whoMedianWeightKg,
    whoMamCutoffKg,
    whoSamCutoffKg,
    measuredHeightCm: child.heightCm,
    whoMedianHeightCm: child.whoMedianHeightCm,
    title,
    clinicalSummary,
    recommendedActions,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    acknowledged: existingFlags?.acknowledged ?? false,
    doubleThrRequested: existingFlags?.doubleThrRequested ?? false,
    homeVisitBooked: existingFlags?.homeVisitBooked ?? false
  };
}

interface ChildNutritionTrackerProps {
  currentCentre: AnganwadiCentre | null;
}

export const ChildNutritionTracker: React.FC<ChildNutritionTrackerProps> = ({ currentCentre }) => {
  const { t } = useLanguage();

  const [childrenProfiles, setChildrenProfiles] = useState<ChildProfile[]>(INITIAL_CHILDREN);
  const [selectedChildId, setSelectedChildId] = useState<string>(INITIAL_CHILDREN[0].id);
  const [activeTab, setActiveTab] = useState<'nutrition' | 'growth'>('nutrition');
  const [showHomeIntakeModal, setShowHomeIntakeModal] = useState(false);
  const [showMeasurementModal, setShowMeasurementModal] = useState(false);
  const [extraSnackType, setExtraSnackType] = useState('milk');
  const [snackLoggedSuccess, setSnackLoggedSuccess] = useState(false);

  // Dynamic state for weekly intakes & growth histories
  const [weeklyIntakesMap, setWeeklyIntakesMap] = useState<Record<string, DailyIntake[]>>({
    child_aarav_4091: INITIAL_AARAV_WEEKLY_DATA,
    child_ananya_4092: INITIAL_ANANYA_WEEKLY_DATA,
    child_rohan_4095: INITIAL_ROHAN_WEEKLY_DATA
  });
  const [growthHistoriesMap, setGrowthHistoriesMap] =
    useState<Record<string, GrowthPoint[]>>(INITIAL_GROWTH_HISTORIES);

  // Action flags per child for parent responses to WHO alerts
  const [alertActionState, setAlertActionState] = useState<
    Record<string, { acknowledged?: boolean; doubleThrRequested?: boolean; homeVisitBooked?: boolean }>
  >({});

  // Live floating toast alert when a new WHO deviation is detected/simulated
  const [liveToastAlert, setLiveToastAlert] = useState<WHOGrowthAlertNotification | null>(null);

  // Custom measurement form inputs
  const selectedChild =
    childrenProfiles.find((c) => c.id === selectedChildId) || childrenProfiles[0];
  const [inputWeightKg, setInputWeightKg] = useState<string>(String(selectedChild.weightKg));
  const [inputHeightCm, setInputHeightCm] = useState<string>(String(selectedChild.heightCm));

  // Evaluate WHO Growth Deviation alerts across all children of the parent
  const activeWHOAlerts: WHOGrowthAlertNotification[] = childrenProfiles
    .map((child) => evaluateWHOGrowthDeviation(child, alertActionState[child.id]))
    .filter((a): a is WHOGrowthAlertNotification => a !== null);

  const selectedChildAlert = evaluateWHOGrowthDeviation(
    selectedChild,
    alertActionState[selectedChild.id]
  );

  const weeklyData = weeklyIntakesMap[selectedChild.id] || INITIAL_AARAV_WEEKLY_DATA;
  const growthData = growthHistoriesMap[selectedChild.id] || INITIAL_GROWTH_HISTORIES.child_aarav_4091;

  // Compute weekly aggregates
  const operatingDays = weeklyData.filter((d) => d.attended);
  const avgAnganwadiKcal = Math.round(
    operatingDays.reduce((acc, d) => acc + d.morningSnackKcal + d.hotLunchKcal, 0) /
      (operatingDays.length || 1)
  );
  const avgTotalKcal = Math.round(
    weeklyData.reduce(
      (acc, d) => acc + d.morningSnackKcal + d.hotLunchKcal + d.homeSupplementKcal,
      0
    ) / weeklyData.length
  );
  const avgProtein = (
    weeklyData.reduce((acc, d) => acc + d.proteinGrams, 0) / weeklyData.length
  ).toFixed(1);
  const totalDaysAttended = operatingDays.length;

  // Z-score of currently selected child
  const currentZScore = parseFloat(
    ((selectedChild.weightKg - selectedChild.whoMedianWeightKg) / selectedChild.whoSdUnitKg).toFixed(2)
  );

  const applyChildMeasurementUpdate = (newWeightKg: number, newHeightCm: number) => {
    const roundedWeight = parseFloat(newWeightKg.toFixed(1));
    const roundedHeight = parseFloat(newHeightCm.toFixed(1));

    const updatedChild: ChildProfile = {
      ...selectedChild,
      weightKg: roundedWeight,
      heightCm: roundedHeight
    };

    setChildrenProfiles((prev) =>
      prev.map((c) => (c.id === selectedChild.id ? updatedChild : c))
    );

    // Update the latest point (Wk 8) in the child's growth curve
    setGrowthHistoriesMap((prev) => {
      const list = prev[selectedChild.id] || [];
      if (list.length === 0) return prev;
      const updatedList = list.map((pt, idx) =>
        idx === list.length - 1
          ? {
              ...pt,
              childWeight: roundedWeight,
              childHeight: roundedHeight
            }
          : pt
      );
      return {
        ...prev,
        [selectedChild.id]: updatedList
      };
    });

    // Reset action flags so the new alert appears fresh
    setAlertActionState((prev) => ({
      ...prev,
      [selectedChild.id]: { acknowledged: false, doubleThrRequested: false, homeVisitBooked: false }
    }));

    // Evaluate if the new measurement triggers a WHO growth deviation alert
    const triggeredAlert = evaluateWHOGrowthDeviation(updatedChild, {
      acknowledged: false,
      doubleThrRequested: false,
      homeVisitBooked: false
    });

    if (triggeredAlert) {
      setLiveToastAlert(triggeredAlert);
      setActiveTab('growth');
    } else {
      setLiveToastAlert(null);
    }

    setInputWeightKg(String(roundedWeight));
    setInputHeightCm(String(roundedHeight));
    setShowMeasurementModal(false);
  };

  const handleOpenMeasurementModal = () => {
    setInputWeightKg(String(selectedChild.weightKg));
    setInputHeightCm(String(selectedChild.heightCm));
    setShowMeasurementModal(true);
  };

  const handleLogHomeSnack = (e: React.FormEvent) => {
    e.preventDefault();
    const addedKcal = extraSnackType === 'milk' ? 120 : extraSnackType === 'egg' ? 80 : 90;
    const addedProtein = extraSnackType === 'milk' ? 4 : extraSnackType === 'egg' ? 6 : 1.5;

    setWeeklyIntakesMap((prev) => {
      const currentList = prev[selectedChild.id] || [];
      return {
        ...prev,
        [selectedChild.id]: currentList.map((item, idx) =>
          idx === 4
            ? {
                ...item,
                homeSupplementKcal: item.homeSupplementKcal + addedKcal,
                proteinGrams: parseFloat((item.proteinGrams + addedProtein).toFixed(1))
              }
            : item
        )
      };
    });

    setSnackLoggedSuccess(true);
    setTimeout(() => {
      setSnackLoggedSuccess(false);
      setShowHomeIntakeModal(false);
    }, 1200);
  };

  const handleRequestDoubleTHR = (childId: string) => {
    setAlertActionState((prev) => ({
      ...prev,
      [childId]: {
        ...prev[childId],
        doubleThrRequested: true,
        acknowledged: true
      }
    }));
  };

  const handleBookHomeVisit = (childId: string) => {
    setAlertActionState((prev) => ({
      ...prev,
      [childId]: {
        ...prev[childId],
        homeVisitBooked: true,
        acknowledged: true
      }
    }));
  };

  // Custom Recharts Tooltip for Daily Nutrition
  const CustomNutritionTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: DailyIntake = payload[0].payload;
      const totalKcal = data.morningSnackKcal + data.hotLunchKcal + data.homeSupplementKcal;
      const targetPercent = Math.min(Math.round((totalKcal / 500) * 100), 180);

      return (
        <div className="bg-stone-900 text-white p-3 rounded-xl shadow-xl text-xs max-w-xs border border-stone-700">
          <div className="flex items-center justify-between border-b border-stone-700 pb-1.5 mb-2 font-bold">
            <span className="text-amber-400">
              {data.day} ({data.date})
            </span>
            <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800">
              {targetPercent}% ICDS Goal
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-1.5 text-stone-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                <span>Morning Snack:</span>
              </span>
              <span className="font-mono font-bold text-amber-300">{data.morningSnackKcal} kcal</span>
            </div>
            <div className="text-[10px] text-stone-400 pl-4 italic truncate">
              {data.snackName}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center space-x-1.5 text-stone-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span>Hot Cooked Lunch:</span>
              </span>
              <span className="font-mono font-bold text-emerald-300">{data.hotLunchKcal} kcal</span>
            </div>
            <div className="text-[10px] text-stone-400 pl-4 italic truncate">
              {data.mealName}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center space-x-1.5 text-stone-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
                <span>Home Intake:</span>
              </span>
              <span className="font-mono font-bold text-sky-300">+{data.homeSupplementKcal} kcal</span>
            </div>

            <div className="border-t border-stone-700 pt-1.5 mt-2 flex items-center justify-between text-xs font-bold">
              <span>Total Day Energy:</span>
              <span className="text-emerald-400 font-mono">{totalKcal} kcal</span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-teal-300 font-medium">
              <span>Protein Content:</span>
              <span className="font-mono font-bold">{data.proteinGrams}g (Target: 12g)</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Recharts Tooltip for Growth Trend
  const CustomGrowthTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: GrowthPoint = payload[0].payload;
      const weightDiff = (data.childWeight - data.whoMedianWeight).toFixed(1);
      const isBelowMam = data.childWeight < data.whoLowCutoff;
      const isBelowSam = data.childWeight < data.whoSevereCutoff;

      return (
        <div className="bg-stone-900 text-white p-3 rounded-xl shadow-xl text-xs max-w-xs border border-stone-700">
          <div className="font-bold border-b border-stone-700 pb-1 mb-2 text-emerald-400 flex items-center justify-between">
            <span>{data.period} ({data.date})</span>
            <span className="text-[10px] text-stone-400">WHO Growth Standard</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-stone-300">Child Measured Weight:</span>
              <span
                className={`font-mono font-bold ${
                  isBelowSam
                    ? 'text-red-400'
                    : isBelowMam
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {data.childWeight} kg
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span>WHO Median Standard:</span>
              <span className="font-mono">{data.whoMedianWeight} kg</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-amber-400">
              <span>MAM Cutoff (-2 SD):</span>
              <span className="font-mono">{data.whoLowCutoff} kg</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-rose-400">
              <span>SAM Critical Cutoff (-3 SD):</span>
              <span className="font-mono">{data.whoSevereCutoff} kg</span>
            </div>
            <div className="border-t border-stone-700 pt-1 flex items-center justify-between text-[11px]">
              <span className="text-sky-300">Child Height:</span>
              <span className="font-mono font-bold text-sky-200">{data.childHeight} cm</span>
            </div>
            <div
              className={`text-[10px] pt-0.5 font-semibold ${
                isBelowSam
                  ? 'text-red-400'
                  : isBelowMam
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {isBelowSam
                ? `⚠️ ${weightDiff} kg vs median (Severe Deviation < -3 SD)`
                : isBelowMam
                ? `⚠️ ${weightDiff} kg vs median (Moderate Deviation < -2 SD)`
                : `✓ ${Number(weightDiff) >= 0 ? `+${weightDiff}` : weightDiff} kg vs median (Normal Green Zone)`}
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {/* FLOATING TOAST NOTIFICATION WHEN WHO GROWTH DEVIATION IS DETECTED / SIMULATED */}
      {liveToastAlert && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md w-full rounded-2xl p-4 shadow-2xl border-2 animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            liveToastAlert.severity === 'sam_critical'
              ? 'bg-red-950 text-white border-red-400'
              : 'bg-amber-950 text-white border-amber-400'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div
                className={`p-2 rounded-xl flex-shrink-0 ${
                  liveToastAlert.severity === 'sam_critical'
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'bg-amber-500 text-stone-950'
                }`}
              >
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-white/15">
                    Automated WHO Growth Alert
                  </span>
                  <span className="text-[10px] opacity-80">{liveToastAlert.timestamp}</span>
                </div>
                <h4 className="text-xs font-bold mt-1 leading-snug">{liveToastAlert.title}</h4>
                <p className="text-[11px] opacity-90 mt-1 leading-relaxed">
                  {liveToastAlert.childName} ({liveToastAlert.measuredWeightKg} kg) is{' '}
                  <strong>{liveToastAlert.weightDeficitKg} kg below</strong> the WHO Median (
                  {liveToastAlert.whoMedianWeightKg} kg).
                </p>
                <div className="mt-2.5 flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChildId(liveToastAlert.childId);
                      setActiveTab('growth');
                      setLiveToastAlert(null);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-stone-900 hover:bg-stone-100 transition-colors"
                  >
                    Inspect WHO Growth Curve
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveToastAlert(null)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveToastAlert(null)}
              className="text-white/70 hover:text-white p-1"
              title="Close alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* AUTOMATED WHO GROWTH DEVIATION NOTIFICATION SYSTEM BANNER */}
      <div
        className={`rounded-2xl border shadow-2xs overflow-hidden transition-colors ${
          activeWHOAlerts.some((a) => a.severity === 'sam_critical')
            ? 'bg-red-50/90 border-red-300'
            : activeWHOAlerts.length > 0
            ? 'bg-amber-50/90 border-amber-300'
            : 'bg-emerald-50/80 border-emerald-200'
        }`}
      >
        <div
          className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
            activeWHOAlerts.some((a) => a.severity === 'sam_critical')
              ? 'bg-red-900 text-white border-red-800'
              : activeWHOAlerts.length > 0
              ? 'bg-amber-900 text-white border-amber-800'
              : 'bg-emerald-900 text-white border-emerald-800'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <div
              className={`p-1.5 rounded-lg ${
                activeWHOAlerts.length > 0 ? 'bg-amber-400 text-stone-950' : 'bg-emerald-700 text-white'
              }`}
            >
              {activeWHOAlerts.length > 0 ? (
                <ShieldAlert className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-xs sm:text-sm font-bold tracking-tight">
                  {t('child.alert.systemTitle', 'Automated WHO Growth Deviation Alert System')}
                </h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/15">
                  {activeWHOAlerts.length > 0
                    ? `${activeWHOAlerts.length} Active Deviation Alert${activeWHOAlerts.length > 1 ? 's' : ''}`
                    : 'All Children in WHO Green Zone'}
                </span>
              </div>
              <p className="text-[11px] opacity-85">
                {t(
                  'child.alert.systemDesc',
                  'Real-time anthropometric monitoring that automatically notifies parents when weight-for-age or height-for-age drops below WHO Z-score thresholds (-2 SD / -3 SD).'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenMeasurementModal}
            className="inline-flex items-center space-x-1.5 bg-white text-stone-900 hover:bg-stone-100 px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
            <span>{t('child.alert.simulateBtn', 'Log Measurement / Test WHO Alert')}</span>
          </button>
        </div>

        {/* Active Deviation Notification Cards */}
        <div className="p-4 space-y-3">
          {activeWHOAlerts.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950 bg-white/80 p-3.5 rounded-xl border border-emerald-200">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <span className="font-bold block">
                    No WHO Growth Deviations Detected Across Enrolled Children
                  </span>
                  <span className="text-[11px] text-stone-600">
                    All children are tracking above the WHO -2 SD cutoff. Use &ldquo;Log Measurement / Test WHO Alert&rdquo; to simulate a moderate (-2 SD) or severe (-3 SD) growth deviation.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            activeWHOAlerts.map((alert) => {
              const isCritical = alert.severity === 'sam_critical';
              const isSelected = alert.childId === selectedChild.id;

              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-4 transition-all ${
                    isCritical
                      ? 'bg-white border-red-300 shadow-xs'
                      : 'bg-white border-amber-300 shadow-xs'
                  } ${isSelected ? 'ring-2 ring-amber-500/50' : ''}`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center space-x-1 text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                            isCritical
                              ? 'bg-red-100 text-red-900 border-red-300'
                              : 'bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span>
                            {isCritical
                              ? 'SEVERE ACUTE MALNUTRITION (SAM • < -3 SD)'
                              : 'MODERATE UNDERWEIGHT ALERT (MAM • < -2 SD)'}
                          </span>
                        </span>

                        <span className="text-[11px] font-mono font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                          Child: {alert.childName} ({alert.ageYears}) • {alert.poshanId}
                        </span>

                        <span className="text-[11px] font-mono font-bold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          WHO Z-Score: {alert.zScoreWeight} SD (-{alert.weightDeficitKg} kg deficit)
                        </span>
                      </div>

                      <h4
                        className={`text-sm font-bold ${
                          isCritical ? 'text-red-950' : 'text-amber-950'
                        }`}
                      >
                        {alert.title}
                      </h4>

                      <p className="text-xs text-stone-700 leading-relaxed">
                        {alert.clinicalSummary}
                      </p>

                      {/* Anthropometric Diagnostic Comparison Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                        <div className="bg-stone-50 p-2 rounded-lg border border-stone-200">
                          <span className="text-stone-400 block text-[10px] uppercase font-semibold">
                            Measured Weight
                          </span>
                          <span className="font-mono font-black text-red-700 text-xs">
                            {alert.measuredWeightKg} kg
                          </span>
                        </div>
                        <div className="bg-stone-50 p-2 rounded-lg border border-stone-200">
                          <span className="text-stone-400 block text-[10px] uppercase font-semibold">
                            WHO Age Median
                          </span>
                          <span className="font-mono font-bold text-emerald-800 text-xs">
                            {alert.whoMedianWeightKg} kg
                          </span>
                        </div>
                        <div className="bg-stone-50 p-2 rounded-lg border border-stone-200">
                          <span className="text-stone-400 block text-[10px] uppercase font-semibold">
                            WHO -2 SD / -3 SD Cutoff
                          </span>
                          <span className="font-mono font-bold text-stone-800 text-xs">
                            {alert.whoMamCutoffKg} kg / {alert.whoSamCutoffKg} kg
                          </span>
                        </div>
                        <div className="bg-stone-50 p-2 rounded-lg border border-stone-200">
                          <span className="text-stone-400 block text-[10px] uppercase font-semibold">
                            Height-for-Age
                          </span>
                          <span className="font-mono font-bold text-sky-900 text-xs">
                            {alert.measuredHeightCm} cm (Med: {alert.whoMedianHeightCm} cm)
                          </span>
                        </div>
                      </div>

                      {/* Recommended ICDS Action Protocol */}
                      <div className="bg-stone-50/90 rounded-lg p-3 border border-stone-200 mt-2">
                        <div className="text-[11px] font-bold text-stone-800 mb-1.5 flex items-center space-x-1.5">
                          <Stethoscope className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Mandatory ICDS & WHO Nutritional Recovery Protocol:</span>
                        </div>
                        <ul className="space-y-1 text-[11px] text-stone-600 list-disc list-inside">
                          {alert.recommendedActions.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Parent Action Buttons */}
                    <div className="flex flex-row lg:flex-col gap-2 flex-shrink-0 lg:w-56">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedChildId(alert.childId);
                          setActiveTab('growth');
                        }}
                        className="w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-stone-900 text-white hover:bg-stone-800 transition-colors"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                        <span>View WHO Curve ({alert.childName.split(' ')[0]})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRequestDoubleTHR(alert.childId)}
                        disabled={alert.doubleThrRequested}
                        className={`w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                          alert.doubleThrRequested
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300 cursor-default'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
                        }`}
                      >
                        <PackagePlus className="w-3.5 h-3.5 text-amber-700" />
                        <span>
                          {alert.doubleThrRequested
                            ? '✓ Double THR Ration Approved'
                            : t('child.alert.DoubleTHR', 'Request Double THR Ration')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBookHomeVisit(alert.childId)}
                        disabled={alert.homeVisitBooked}
                        className={`w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                          alert.homeVisitBooked
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300 cursor-default'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border-emerald-300'
                        }`}
                      >
                        <Stethoscope className="w-3.5 h-3.5 text-emerald-700" />
                        <span>
                          {alert.homeVisitBooked
                            ? '✓ ANM Visit Scheduled'
                            : t('child.alert.bookVisit', 'Book Worker / ANM Home Visit')}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* MAIN CHILD NUTRITION & GROWTH TRACKER CARD */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        {/* Header with Child Selector */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center space-x-1.5 bg-emerald-950/60 border border-emerald-400/30 text-emerald-200 px-3 py-1 rounded-full text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>WHO & PM POSHAN Child Growth Monitoring • बाल विकास ट्रैकर</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold tracking-tight">
                {t('child.tracker.title', "Child's Weekly Nutrition & Growth Tracker")}
              </h3>
              <p className="text-xs text-emerald-100 mt-0.5 max-w-xl">
                {t(
                  'child.tracker.subtitle',
                  'Track your child’s daily calorie, protein intake, and physical growth against WHO & ICDS standards.'
                )}
              </p>
            </div>

            {/* Child Profile Dropdown Selector */}
            <div className="bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/20 self-start md:self-auto min-w-[260px]">
              <span className="block text-emerald-200 text-[11px] font-semibold mb-1">
                Select Enrolled Child / बच्चा चुनें:
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-2xl">{selectedChild.photoEmoji}</span>
                <select
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                  className="bg-white text-stone-900 font-bold px-3 py-1.5 rounded-lg text-xs w-full focus:outline-hidden"
                >
                  {childrenProfiles.map((c) => {
                    const z = ((c.weightKg - c.whoMedianWeightKg) / c.whoSdUnitKg).toFixed(1);
                    const hasFlag = Number(z) <= -2.0;
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.ageYears} • {hasFlag ? `⚠️ ${z} SD Alert` : 'Normal'})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>

          {/* Selected Child KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-emerald-700/60 text-xs">
            <div className="bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-emerald-200 block uppercase font-medium">Beneficiary ID</span>
              <span className="font-mono font-bold text-white text-xs truncate block">
                {selectedChild.poshanId}
              </span>
            </div>

            <div className="bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-emerald-200 block uppercase font-medium">
                Measured Weight & Height
              </span>
              <span className="font-bold text-white text-xs block">
                {selectedChild.weightKg} kg (Med: {selectedChild.whoMedianWeightKg} kg) •{' '}
                {selectedChild.heightCm} cm
              </span>
            </div>

            <div className="bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-emerald-200 block uppercase font-medium">
                WHO Z-Score Status
              </span>
              {currentZScore <= -3.0 ? (
                <span className="inline-flex items-center space-x-1 text-red-300 font-bold text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  <span>SAM Critical ({currentZScore} SD)</span>
                </span>
              ) : currentZScore <= -2.0 ? (
                <span className="inline-flex items-center space-x-1 text-amber-300 font-bold text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>MAM Underweight ({currentZScore} SD)</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 text-emerald-300 font-bold text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    Normal ({currentZScore >= 0 ? `+${currentZScore}` : currentZScore} SD)
                  </span>
                </span>
              )}
            </div>

            <div className="bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-emerald-200 block uppercase font-medium">
                Weekly Anganwadi Feed
              </span>
              <span className="font-bold text-amber-300 text-xs block">
                {totalDaysAttended} of 6 Days Logged
              </span>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs & Quick Actions */}
        <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-1.5 bg-stone-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('nutrition')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'nutrition'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Soup className="w-4 h-4 text-amber-600" />
              <span>{t('child.tab.nutrition', 'Weekly Nutritional Intake (Calories & Protein)')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('growth')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'growth'
                  ? 'bg-white text-emerald-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>{t('child.tab.growth', 'Growth Trajectory (Weight & Height vs WHO)')}</span>
              {selectedChildAlert && (
                <span className="ml-1 px-1.5 py-0.2 bg-red-600 text-white rounded-full text-[10px] font-black">
                  !
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenMeasurementModal}
              className="inline-flex items-center space-x-1.5 bg-amber-50 hover:bg-amber-100 text-amber-950 font-semibold px-3 py-1.5 rounded-lg border border-amber-300 transition-colors shadow-2xs"
              title="Simulate or record new child weight & height to test WHO deviation alerts"
            >
              <Scale className="w-3.5 h-3.5 text-amber-700" />
              <span>Update Weight / Test WHO Alert</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHomeIntakeModal(true)}
              className="inline-flex items-center space-x-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold px-3 py-1.5 rounded-lg border border-emerald-300 transition-colors shadow-2xs"
              title="Add home milk or snack given today"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-700" />
              <span>+ Log Home Supplement</span>
            </button>
          </div>
        </div>

        {/* Main Chart Canvas Area */}
        <div className="p-5">
          {activeTab === 'nutrition' ? (
            <div>
              {/* Header info & Reference info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                <div>
                  <h4 className="font-bold text-sm text-stone-900 flex items-center space-x-1.5">
                    <Activity className="w-4 h-4 text-emerald-700" />
                    <span>
                      Daily Calorie & Protein Intake Breakdown ({selectedChild.name})
                    </span>
                  </h4>
                  <p className="text-xs text-stone-500">
                    Includes Morning Snack + Hot Cooked Lunch (ICDS Benchmark: 500 kcal & 12g protein per child daily).
                  </p>
                </div>

                {/* Legend Badges */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="flex items-center space-x-1 font-medium text-stone-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                    <span>Morning Snack</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-stone-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                    <span>Hot Cooked Lunch</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-stone-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
                    <span>Home Intake</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    <span className="w-3 h-0.5 bg-teal-600 inline-block" />
                    <span>Protein (g)</span>
                  </span>
                </div>
              </div>

              {/* Recharts Composed Bar Chart */}
              <div className="w-full h-72 sm:h-80 bg-stone-50/50 p-2 sm:p-4 rounded-xl border border-stone-200">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={weeklyData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: '#4b5563' }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="kcal"
                      tick={{ fontSize: 11, fill: '#4b5563' }}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, 800]}
                      unit=" kcal"
                    />
                    <YAxis
                      yAxisId="protein"
                      orientation="right"
                      domain={[0, 25]}
                      tick={{ fontSize: 11, fill: '#0d9488' }}
                      tickLine={false}
                      axisLine={false}
                      unit="g"
                    />
                    <Tooltip content={<CustomNutritionTooltip />} />
                    <ReferenceLine
                      yAxisId="kcal"
                      y={500}
                      label={{
                        value: 'ICDS Target (500 kcal)',
                        position: 'top',
                        fill: '#059669',
                        fontSize: 10,
                        fontWeight: 'bold'
                      }}
                      stroke="#059669"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Bar
                      yAxisId="kcal"
                      dataKey="morningSnackKcal"
                      name="Morning Snack"
                      stackId="kcal"
                      fill="#f59e0b"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      yAxisId="kcal"
                      dataKey="hotLunchKcal"
                      name="Hot Cooked Lunch"
                      stackId="kcal"
                      fill="#059669"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      yAxisId="kcal"
                      dataKey="homeSupplementKcal"
                      name="Home Intake"
                      stackId="kcal"
                      fill="#0ea5e9"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line
                      yAxisId="protein"
                      type="monotone"
                      dataKey="proteinGrams"
                      name="Protein (g)"
                      stroke="#0d9488"
                      strokeWidth={2.5}
                      dot={{ fill: '#0d9488', r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Weekly Nutritional Analysis Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
                  <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">
                    Anganwadi Calorie Avg
                  </span>
                  <span className="text-lg font-black text-emerald-950 block mt-0.5">
                    {avgAnganwadiKcal}{' '}
                    <span className="text-xs font-semibold text-emerald-700">kcal / day</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    {Math.round((avgAnganwadiKcal / 500) * 100)}% of ICDS midday goal
                  </span>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5">
                  <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">
                    Total Daily Energy
                  </span>
                  <span className="text-lg font-black text-amber-950 block mt-0.5">
                    {avgTotalKcal}{' '}
                    <span className="text-xs font-semibold text-amber-700">kcal / day</span>
                  </span>
                  <span className="text-[10px] text-amber-700 font-medium">Combined Centre + Home</span>
                </div>

                <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3.5">
                  <span className="text-[10px] text-teal-800 font-bold uppercase tracking-wider block">
                    Daily Protein Intake
                  </span>
                  <span className="text-lg font-black text-teal-950 block mt-0.5">
                    {avgProtein} <span className="text-xs font-semibold text-teal-700">g / day</span>
                  </span>
                  <span className="text-[10px] text-teal-700 font-medium">
                    {Number(avgProtein) >= 12 ? 'Target: 12-15g (Goal Met)' : 'Below 12g Target (Add Protein)'}
                  </span>
                </div>

                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5">
                  <span className="text-[10px] text-sky-800 font-bold uppercase tracking-wider block">
                    Micronutrient Status
                  </span>
                  <span className="text-xs font-bold text-sky-950 block mt-1">
                    Iron: ~5.1 mg • Calcium: 310 mg
                  </span>
                  <span className="text-[10px] text-sky-700 font-medium">Fortified Flour & Milk</span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {/* Growth Trends Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                <div>
                  <h4 className="font-bold text-sm text-stone-900 flex items-center space-x-1.5">
                    <Scale className="w-4 h-4 text-emerald-700" />
                    <span>
                      WHO Child Growth Velocity & Standard Deviation Curves ({selectedChild.name})
                    </span>
                  </h4>
                  <p className="text-xs text-stone-500">
                    Plots measured weight against WHO Median, -2 SD (MAM Cutoff), and -3 SD (SAM Critical Cutoff).
                  </p>
                </div>

                {/* Growth Legend */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="flex items-center space-x-1 font-medium text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <span className="w-3 h-1 bg-emerald-600 inline-block rounded-xs" />
                    <span>Measured Weight (kg)</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                    <span>WHO Median</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                    <span>MAM Cutoff (-2 SD)</span>
                  </span>
                  <span className="flex items-center space-x-1 font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    <span className="w-3 h-0.5 bg-rose-600 inline-block" />
                    <span>SAM Cutoff (-3 SD)</span>
                  </span>
                </div>
              </div>

              {/* Recharts Area / Composed Chart for Growth */}
              <div className="w-full h-72 sm:h-80 bg-stone-50/50 p-2 sm:p-4 rounded-xl border border-stone-200">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={growthData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis
                      dataKey="period"
                      tick={{ fontSize: 11, fill: '#4b5563' }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="weight"
                      domain={[7, 18]}
                      tick={{ fontSize: 11, fill: '#059669' }}
                      tickLine={false}
                      axisLine={false}
                      unit=" kg"
                    />
                    <YAxis
                      yAxisId="height"
                      orientation="right"
                      domain={[75, 105]}
                      tick={{ fontSize: 11, fill: '#0284c7' }}
                      tickLine={false}
                      axisLine={false}
                      unit=" cm"
                    />
                    <Tooltip content={<CustomGrowthTooltip />} />
                    {/* WHO Normal Growth Shaded Zone */}
                    <Area
                      yAxisId="weight"
                      type="monotone"
                      dataKey="whoMedianWeight"
                      stroke="#10b981"
                      strokeDasharray="4 4"
                      fill="#d1fae5"
                      fillOpacity={0.3}
                      name="WHO Median"
                    />
                    {/* -2 SD Moderate Underweight Cutoff */}
                    <Line
                      yAxisId="weight"
                      type="monotone"
                      dataKey="whoLowCutoff"
                      stroke="#f59e0b"
                      strokeDasharray="4 3"
                      strokeWidth={2}
                      dot={false}
                      name="MAM Cutoff (-2 SD)"
                    />
                    {/* -3 SD Severe Acute Malnutrition Cutoff */}
                    <Line
                      yAxisId="weight"
                      type="monotone"
                      dataKey="whoSevereCutoff"
                      stroke="#e11d48"
                      strokeDasharray="2 2"
                      strokeWidth={2}
                      dot={false}
                      name="SAM Cutoff (-3 SD)"
                    />
                    {/* Child's Measured Weight */}
                    <Line
                      yAxisId="weight"
                      type="monotone"
                      dataKey="childWeight"
                      stroke={currentZScore <= -2.0 ? '#dc2626' : '#047857'}
                      strokeWidth={3}
                      dot={{ fill: currentZScore <= -2.0 ? '#dc2626' : '#047857', r: 5 }}
                      activeDot={{ r: 7 }}
                      name="Actual Weight"
                    />
                    {/* Child's Height */}
                    <Line
                      yAxisId="height"
                      type="monotone"
                      dataKey="childHeight"
                      stroke="#0284c7"
                      strokeWidth={2}
                      dot={{ fill: '#0284c7', r: 4 }}
                      name="Actual Height"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Growth Summary Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-xs">
                <div
                  className={`rounded-xl p-3.5 flex items-start space-x-3 border ${
                    currentZScore <= -2.0
                      ? 'bg-red-50/70 border-red-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                >
                  <div
                    className={`p-2 text-white rounded-lg ${
                      currentZScore <= -2.0 ? 'bg-red-600' : 'bg-emerald-600'
                    }`}
                  >
                    <Scale className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-stone-900 block">
                      Weight-for-Age:{' '}
                      {currentZScore <= -3.0
                        ? `SAM Critical (${currentZScore} SD)`
                        : currentZScore <= -2.0
                        ? `MAM Underweight (${currentZScore} SD)`
                        : `Normal (${currentZScore} SD)`}
                    </span>
                    <p className="text-stone-600 text-[11px] mt-0.5">
                      {selectedChild.name} weighs {selectedChild.weightKg} kg vs WHO Median{' '}
                      {selectedChild.whoMedianWeightKg} kg.
                    </p>
                  </div>
                </div>

                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 flex items-start space-x-3">
                  <div className="p-2 bg-sky-600 text-white rounded-lg">
                    <Ruler className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-stone-900 block">
                      Height: {selectedChild.heightCm} cm (Med: {selectedChild.whoMedianHeightCm} cm)
                    </span>
                    <p className="text-stone-600 text-[11px] mt-0.5">
                      Stadiometer height check tracked against WHO length/height-for-age reference.
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start space-x-3">
                  <div className="p-2 bg-amber-600 text-white rounded-lg">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-stone-900 block">
                      {currentZScore <= -2.0
                        ? 'Priority Poshan Intervention Active'
                        : 'Poshan Green Certificate'}
                    </span>
                    <p className="text-stone-600 text-[11px] mt-0.5">
                      {currentZScore <= -2.0
                        ? 'Flagged for Double Take-Home Ration & fortnightly ANM clinical review.'
                        : 'Zero signs of wasting (SAM/MAM). Meeting WHO child growth milestones!'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Nutritionist Advice & Recommendation Banner */}
          <div className="mt-5 p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-start space-x-3 text-xs text-emerald-950">
            <Info className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold block">
                Poshan Abhiyaan Clinical Feedback • पोषण परामर्श ({selectedChild.name})
              </span>
              <p className="text-emerald-800 text-[11px] mt-0.5 leading-relaxed">
                {selectedChildAlert
                  ? selectedChildAlert.clinicalSummary
                  : `${t(
                      'child.statusAdvice',
                      'Child is receiving optimal micronutrients and calories under the PM POSHAN schedule.'
                    )} ${selectedChild.name}'s daily intake is rich in yellow lentils, fortified rice, and farm eggs.`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: LOG ANTHROPOMETRIC MEASUREMENT OR SIMULATE WHO GROWTH DEVIATION */}
      {showMeasurementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-stone-200 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-emerald-700" />
                <div>
                  <h4 className="font-bold text-sm text-stone-900">
                    WHO Growth Check & Deviation Simulator
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Child: {selectedChild.name} (WHO Median: {selectedChild.whoMedianWeightKg} kg)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMeasurementModal(false)}
                className="text-stone-400 hover:text-stone-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Quick 1-Click WHO Deviation Presets */}
              <div>
                <span className="block font-bold text-stone-700 mb-2">
                  Quick Simulate WHO Standard Deviation Scenario:
                </span>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyChildMeasurementUpdate(
                        selectedChild.whoMedianWeightKg - 2.4 * selectedChild.whoSdUnitKg,
                        selectedChild.whoMedianHeightCm - 1.5
                      )
                    }
                    className="w-full text-left p-2.5 rounded-xl border border-amber-300 bg-amber-50/70 hover:bg-amber-100 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-amber-950 block">
                        ⚠️ Simulate Moderate Deviation (-2.4 SD • MAM Alert)
                      </span>
                      <span className="text-[11px] text-amber-800">
                        Sets weight to{' '}
                        {(selectedChild.whoMedianWeightKg - 2.4 * selectedChild.whoSdUnitKg).toFixed(1)}{' '}
                        kg (below -2 SD cutoff)
                      </span>
                    </div>
                    <ArrowDownRight className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyChildMeasurementUpdate(
                        selectedChild.whoMedianWeightKg - 3.3 * selectedChild.whoSdUnitKg,
                        selectedChild.whoMedianHeightCm - 2.8
                      )
                    }
                    className="w-full text-left p-2.5 rounded-xl border border-red-300 bg-red-50/70 hover:bg-red-100 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-red-950 block">
                        🚨 Simulate Severe Deviation (-3.3 SD • SAM Critical Alert)
                      </span>
                      <span className="text-[11px] text-red-800">
                        Sets weight to{' '}
                        {(selectedChild.whoMedianWeightKg - 3.3 * selectedChild.whoSdUnitKg).toFixed(1)}{' '}
                        kg (below -3 SD critical cutoff)
                      </span>
                    </div>
                    <ShieldAlert className="w-4 h-4 text-red-700 flex-shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyChildMeasurementUpdate(
                        selectedChild.whoMedianWeightKg,
                        selectedChild.whoMedianHeightCm
                      )
                    }
                    className="w-full text-left p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-emerald-950 block">
                        ✓ Restore Normal WHO Growth (0.0 SD • Green Zone)
                      </span>
                      <span className="text-[11px] text-emerald-800">
                        Restores weight to WHO Median ({selectedChild.whoMedianWeightKg} kg)
                      </span>
                    </div>
                    <RotateCcw className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  </button>
                </div>
              </div>

              {/* Manual Anthropometric Input Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const w = parseFloat(inputWeightKg);
                  const h = parseFloat(inputHeightCm);
                  if (!isNaN(w) && w > 3 && !isNaN(h) && h > 40) {
                    applyChildMeasurementUpdate(w, h);
                  }
                }}
                className="pt-3 border-t border-stone-200 space-y-3"
              >
                <span className="block font-bold text-stone-700">
                  Or Enter Custom Salter Scale / Stadiometer Reading:
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="4"
                      max="30"
                      value={inputWeightKg}
                      onChange={(e) => setInputWeightKg(e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="50"
                      max="130"
                      value={inputHeightCm}
                      onChange={(e) => setInputHeightCm(e.target.value)}
                      className="w-full border border-stone-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowMeasurementModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-xs"
                  >
                    Evaluate & Update WHO Chart
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal to log Home Extra Snack */}
      {showHomeIntakeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-stone-200 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center space-x-2">
                <Apple className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold text-sm text-stone-900">Record Home Supplement</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowHomeIntakeModal(false)}
                className="text-stone-400 hover:text-stone-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {snackLoggedSuccess ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2 animate-bounce" />
                <p className="font-bold text-sm text-stone-900">Recorded Successfully!</p>
                <p className="text-xs text-stone-500 mt-1">
                  Intake added to {selectedChild.name}'s daily nutrition chart.
                </p>
              </div>
            ) : (
              <form onSubmit={handleLogHomeSnack} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1.5">
                    What nutritious item did you give at home today?
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-2.5 p-2.5 border rounded-xl hover:bg-stone-50 cursor-pointer">
                      <input
                        type="radio"
                        name="extraSnack"
                        value="milk"
                        checked={extraSnackType === 'milk'}
                        onChange={(e) => setExtraSnackType(e.target.value)}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="font-semibold text-stone-900">Glass of Warm Milk (150 ml)</div>
                        <div className="text-[10px] text-stone-500">+120 kcal • 4g Protein • Calcium</div>
                      </div>
                    </label>

                    <label className="flex items-center space-x-2.5 p-2.5 border rounded-xl hover:bg-stone-50 cursor-pointer">
                      <input
                        type="radio"
                        name="extraSnack"
                        value="egg"
                        checked={extraSnackType === 'egg'}
                        onChange={(e) => setExtraSnackType(e.target.value)}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="font-semibold text-stone-900">Extra Boiled Egg (Home Cooked)</div>
                        <div className="text-[10px] text-stone-500">+80 kcal • 6g Protein • High Bioavailability</div>
                      </div>
                    </label>

                    <label className="flex items-center space-x-2.5 p-2.5 border rounded-xl hover:bg-stone-50 cursor-pointer">
                      <input
                        type="radio"
                        name="extraSnack"
                        value="fruit"
                        checked={extraSnackType === 'fruit'}
                        onChange={(e) => setExtraSnackType(e.target.value)}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="font-semibold text-stone-900">Fresh Seasonal Fruit (Banana/Papaya)</div>
                        <div className="text-[10px] text-stone-500">+90 kcal • Fiber & Vitamin C</div>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2 border-t border-stone-200">
                  <button
                    type="button"
                    onClick={() => setShowHomeIntakeModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold shadow-xs"
                  >
                    Add to Chart
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
