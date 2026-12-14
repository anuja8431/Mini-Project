import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  BookOpen,
  Search,
  HelpCircle,
  GraduationCap,
  Users,
  Package,
  Utensils,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  Calculator,
  ArrowLeft,
  Phone,
  FileText,
  Sparkles,
  ExternalLink,
  Info,
  Clock,
  Layers
} from 'lucide-react';

type AudienceFilter = 'all' | 'teacher' | 'parent' | 'faq';
type CategoryFilter = 'all' | 'stock' | 'distribution' | 'nutrition' | 'audit' | 'grievance';

interface TutorialStep {
  stepNumber: number;
  title: string;
  description: string;
  tip?: string;
  warning?: string;
}

interface Tutorial {
  id: string;
  title: string;
  subtitle: string;
  targetRole: 'teacher' | 'parent' | 'both';
  category: CategoryFilter;
  estimatedTime: string;
  badge: string;
  summary: string;
  steps: TutorialStep[];
  checklist: string[];
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: CategoryFilter;
  targetRole: 'teacher' | 'parent' | 'both';
  keywords: string[];
}

export const HelpCenter: React.FC = () => {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const activeRole = userProfile?.role;
  const closeHelp = () => navigate(activeRole ? getRoleDashboardPath(activeRole) : '/');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAudience, setSelectedAudience] = useState<AudienceFilter>(
    activeRole === 'parent' ? 'parent' : activeRole === 'teacher' ? 'teacher' : 'all'
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [expandedTutorialId, setExpandedTutorialId] = useState<string | null>('tut_stock_intake');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);

  // Portion Calculator State
  const [calcChildren, setCalcChildren] = useState<number>(40);
  const [calcMealType, setCalcMealType] = useState<'khichdi' | 'dal_rice' | 'morning_snack' | 'balbhog'>('khichdi');

  // Interactive Nutrition Norms Calculation
  const portionCalculation = useMemo(() => {
    const count = Math.max(1, calcChildren || 1);
    switch (calcMealType) {
      case 'khichdi':
        return {
          title: 'Hot Cooked Meal: Fortified Rice-Moong Khichdi',
          energyKcal: count * 500,
          proteinG: count * 12.5,
          ingredients: [
            { name: 'Fortified Rice', qty: (count * 0.04).toFixed(2), unit: 'kg', normPerChild: '40 g' },
            { name: 'Moong / Toor Dal', qty: (count * 0.015).toFixed(2), unit: 'kg', normPerChild: '15 g' },
            { name: 'Fortified Soybean Oil', qty: (count * 0.005).toFixed(2), unit: 'litres', normPerChild: '5 ml' },
            { name: 'Fresh Green Vegetables', qty: (count * 0.025).toFixed(2), unit: 'kg', normPerChild: '25 g' }
          ]
        };
      case 'dal_rice':
        return {
          title: 'Hot Cooked Meal: Steamed Rice with Arhar Dal',
          energyKcal: count * 500,
          proteinG: count * 13,
          ingredients: [
            { name: 'Fortified Rice', qty: (count * 0.045).toFixed(2), unit: 'kg', normPerChild: '45 g' },
            { name: 'Arhar / Toor Dal', qty: (count * 0.018).toFixed(2), unit: 'kg', normPerChild: '18 g' },
            { name: 'Fortified Soybean Oil', qty: (count * 0.005).toFixed(2), unit: 'litres', normPerChild: '5 ml' }
          ]
        };
      case 'morning_snack':
        return {
          title: 'Supplementary Morning Nutrition: Boiled Egg / Chana & Banana',
          energyKcal: count * 150,
          proteinG: count * 6,
          ingredients: [
            { name: 'Roasted Bengal Gram (Chana)', qty: (count * 0.02).toFixed(2), unit: 'kg', normPerChild: '20 g' },
            { name: 'Fresh Bananas / Seasonal Fruit', qty: count.toString(), unit: 'units', normPerChild: '1 unit' }
          ]
        };
      case 'balbhog':
        return {
          title: 'Take Home Ration (THR): Balbhog Energy Dense Micronutrient Mix',
          energyKcal: count * 500,
          proteinG: count * 15,
          ingredients: [
            { name: 'Nutritious Balbhog / Energy Mix', qty: (count * 0.125).toFixed(2), unit: 'kg', normPerChild: '125 g/day' }
          ]
        };
    }
  }, [calcChildren, calcMealType]);

  // Master Tutorials Catalog
  const tutorials: Tutorial[] = [
    {
      id: 'tut_stock_intake',
      title: 'How to Log Food Consignment Received (Stock Inflow)',
      subtitle: 'Accurately recording food grain and oil bags delivered from the Government Depot',
      targetRole: 'teacher',
      category: 'stock',
      estimatedTime: '3 min read',
      badge: 'Core Workflow',
      summary:
        'Food inventory must always be recorded in the digital ledger immediately upon arrival from the Central FCI / WCD Depot, before serving meals.',
      steps: [
        {
          stepNumber: 1,
          title: 'Inspect Physical Bags and Seal Quality',
          description:
            'When the government transport truck arrives at your Anganwadi centre, verify that all dry jute and polythene bags are intact, stamped with ICDS emblems, and free from moisture, tearing, or insect infestation.',
          warning: 'Reject or report any bag showing water damage or compromised tamper seals before signing.'
        },
        {
          stepNumber: 2,
          title: 'Verify Against Government Challan / Invoice',
          description:
            'Obtain the official delivery Challan copy from the driver. Compare the net weight stated on the Challan with your physical bag count (e.g. 2 bags of Fortified Rice @ 50 kg = 100 kg total).',
          tip: 'Note the Challan Number (e.g. FCI-UP-VAR-8842 or WCD-SCHEME-091) — you will enter this as your audit reference.'
        },
        {
          stepNumber: 3,
          title: 'Open "Record Food Received" in Teacher Dashboard',
          description:
            'Click the green "+ Record Food Received" button at the top right of your Teacher Dashboard. Select the receiving centre name and choose the food commodity from the dropdown (e.g. Fortified Rice, Arhar Dal, Fortified Oil).',
          tip: 'The standard measurement unit (kg, litres, packets) will lock automatically to prevent conversion errors.'
        },
        {
          stepNumber: 4,
          title: 'Enter Quantity and Challan Reference',
          description:
            'Input the received quantity in numbers and enter the Challan Number in the "Supply Ref / Challan No." field. Add optional remarks such as batch number or packaging condition.',
          tip: 'The system validates that quantity is greater than 0 and automatically recalculates current stock.'
        },
        {
          stepNumber: 5,
          title: 'Submit and Verify Updated Stock Level',
          description:
            'Click "Confirm & Record Consignment". The record is permanently signed in Cloud Firestore, and an immutable audit trail entry is generated with your teacher ID and timestamp.',
          warning: 'Stock must be recorded before distributions. The system strictly forbids negative stock balances.'
        }
      ],
      checklist: [
        'Count total physical bags and weigh a sample bag if discrepancies are suspected.',
        'Ensure the Challan Number is legible and matches the delivery vehicle slip.',
        'Verify that current inventory increases immediately in your Teacher Dashboard.'
      ]
    },
    {
      id: 'tut_meal_distribution',
      title: 'How to Record Daily Child Meals (Food Outflow)',
      subtitle: 'Tracking daily Hot Cooked Meals, Morning Snacks, and Take Home Rations',
      targetRole: 'teacher',
      category: 'distribution',
      estimatedTime: '4 min read',
      badge: 'Daily Routine',
      summary:
        'Daily meal distribution records must be logged every afternoon, reflecting the exact number of enrolled children present and the weight of food consumed.',
      steps: [
        {
          stepNumber: 1,
          title: 'Confirm Morning Child Attendance',
          description:
            'Verify the actual head count of children attending the centre today. Separate beneficiaries by category (e.g., 3-6 years for Hot Cooked Meals vs 6 months-3 years for Take Home Ration).',
          tip: 'Accurate attendance ensures compliance with the PM POSHAN mandated caloric portions.'
        },
        {
          stepNumber: 2,
          title: 'Select Meal Type and Commodity',
          description:
            'Click the amber "🍲 Record Daily Distribution" button. Select the meal type: Morning Snack (9:30 AM), Hot Cooked Meal (Lunch, 12:30 PM), or Take Home Ration (THR). Choose the corresponding food item.',
          tip: 'For lunch, record rice, dal, and oil as individual distributed items or log the primary grain.'
        },
        {
          stepNumber: 3,
          title: 'Input Quantity Distributed & Children Fed',
          description:
            'Enter the weight or litres used for cooking today (e.g. 1.8 kg for 45 children) and enter the exact number of children fed.',
          warning:
            'Overdraft Prevention: You cannot distribute more food than your currently recorded stock. If entered quantity exceeds stock, the system will reject the submission.'
        },
        {
          stepNumber: 4,
          title: 'Add Daily Meal Remarks & Submit',
          description:
            'Add notes if special dietary variations occurred (e.g., "Vegetable khichdi prepared with seasonal spinach; 42 regular + 3 visiting children"). Submit to update transparency portals.',
          tip: 'Parents will see today’s meal record updated in the public portal within seconds.'
        }
      ],
      checklist: [
        'Never estimate child count; log actual children served.',
        'Ensure the cooking quantity conforms to minimum RDA nutritional guidelines.',
        'Log distributions before 3:00 PM daily to maintain clean audit records.'
      ]
    },
    {
      id: 'tut_correction_requests',
      title: 'Handling Spoilage, Damage, or Submitting Correction Requests',
      subtitle: 'How the immutable audit trail protects workers and how to report transit losses',
      targetRole: 'teacher',
      category: 'audit',
      estimatedTime: '3 min read',
      badge: 'Accountability',
      summary:
        'Historical records cannot be silently deleted or edited. If a typographical mistake or bag damage occurs, workers must use the transparent Correction Request workflow.',
      steps: [
        {
          stepNumber: 1,
          title: 'Identify Discrepancy or Damaged Goods',
          description:
            'If a grain sack tears during monsoon transport, or moisture causes grain spoilage, take photographs and note the exact deficit in kilograms.',
          warning: 'Do not attempt to alter previous distribution entries to mask shortages.'
        },
        {
          stepNumber: 2,
          title: 'Navigate to "Audit Log & Correction Request" in Teacher Dashboard',
          description:
            'Scroll to the bottom of the Teacher Dashboard to the "Request Correction or Report Discrepancy" form. Select whether the issue affects Stock Received or Daily Distribution.',
          tip: 'Specify the exact commodity name and the estimated adjustment quantity.'
        },
        {
          stepNumber: 3,
          title: 'Detail the Justification',
          description:
            'Provide clear, factual reasons (e.g., "Transit bag puncture on delivery vehicle; 5 kg Fortified Rice spoiled by rain; delivery driver acknowledged on Challan duplicate").',
          tip: 'Honest, prompt reporting protects workers from suspected diversion or misappropriation.'
        },
        {
          stepNumber: 4,
          title: 'Submit for Supervisor Review',
          description:
            'The adjustment request is submitted to the central audit log. The District CDPO and Administrator receive an instant notification toast and review the incident.',
          tip: 'Once reviewed, the Administrator can allocate supplementary buffer stock to replenish the deficit.'
        }
      ],
      checklist: [
        'Always record the Challan number or incident date in the correction description.',
        'Keep physical delivery notes signed by the transport agent as offline proof.',
        'Check the System Audit Trail in your dashboard to confirm your request was logged.'
      ]
    },
    {
      id: 'tut_parent_verification',
      title: 'Parent Guide: Verifying Your Child\'s Daily Meal & Rations',
      subtitle: 'How parents and community members inspect feeding transparency in real-time',
      targetRole: 'parent',
      category: 'distribution',
      estimatedTime: '2 min read',
      badge: 'Public Portal',
      summary:
        'Parents can monitor the daily nutritional intake of their children, verify hot cooked meal menus, and check village food grain stocks directly on their phones.',
      steps: [
        {
          stepNumber: 1,
          title: 'Select Your Local Anganwadi Centre',
          description:
            'In the top navigation bar, use the centre dropdown to choose your village or ward Anganwadi Kendra (e.g., Rampur Model Anganwadi Centre).',
          tip: 'You will see the operational status, supervisor name, and registered children count.'
        },
        {
          stepNumber: 2,
          title: 'Inspect "Today\'s Feeding Summary"',
          description:
            'Look at the top summary banner in the Parent Portal. It shows whether breakfast snack and hot cooked lunch have been prepared, along with the timestamp and worker in charge.',
          tip: 'Green badges confirm that the meal has been cooked and served today.'
        },
        {
          stepNumber: 3,
          title: 'Review Recent Feeding Ledger & Portions',
          description:
            'Scroll through the recent daily distribution cards. Check the meal type (Khichdi, Dal Rice, Balbhog), the quantity distributed, and total children served.',
          tip: 'Compare the meal date with your child\'s attendance to ensure they received their hot meal.'
        },
        {
          stepNumber: 4,
          title: 'Inspect Grain Storage Stocks',
          description:
            'Review the "Current Food Grain Stocks in Storage" table. It displays remaining rice, dal, and oil so the community can ensure food reserves do not run out.',
          tip: 'If stock levels fall critically low, the system automatically alerts district officials.'
        }
      ],
      checklist: [
        'Check the Parent Portal daily between 1:00 PM and 3:00 PM to view lunch details.',
        'Look for the "Nutritional Norms" banner to understand caloric entitlements.',
        'Participate in monthly Village Health Sanitation and Nutrition Committee (VHSNC) meetings.'
      ]
    },
    {
      id: 'tut_parent_grievance',
      title: 'Reporting Food Quality Complaints or Centre Closures',
      subtitle: 'Community grievance escalation channels under PM POSHAN and ICDS guidelines',
      targetRole: 'parent',
      category: 'grievance',
      estimatedTime: '3 min read',
      badge: 'Citizen Rights',
      summary:
        'If an Anganwadi centre fails to serve meals, closes without notice, or distributes substandard food, parents have the legal right to file a formal complaint.',
      steps: [
        {
          stepNumber: 1,
          title: 'Document the Incident',
          description:
            'Note the date, time, and specific irregularity (e.g., centre closed on Wednesday at 11:00 AM, food smelled rancid, or children received less than half portion).',
          tip: 'Speak with other parents in the Mothers Committee to confirm shared observations.'
        },
        {
          stepNumber: 2,
          title: 'Contact the Village Anganwadi Supervisor',
          description:
            'Find the Supervisor contact details listed on your centre\'s dashboard card (e.g. Kavita Verma or Anita Yadav) and call them to report the disruption.',
          tip: 'Supervisors oversee 20-25 centres and conduct unannounced spot inspections.'
        },
        {
          stepNumber: 3,
          title: 'Escalate to Child Development Project Officer (CDPO)',
          description:
            'If the local supervisor does not resolve the issue within 48 hours, escalate to the Taluka / Block CDPO office or call the Poshan National Helpline: 14408.',
          warning: 'All complaints regarding child nutrition must be acted upon within 72 hours by state mandate.'
        }
      ],
      checklist: [
        'Keep the centre code handy (e.g. AWC-RAM-104) when calling the helpline.',
        'Request an official complaint tracking number from the officer.',
        'Review the centre’s audit logs on this portal to see if the inspection was recorded.'
      ]
    }
  ];

  // Frequently Asked Questions
  const faqs: FAQItem[] = [
    {
      id: 'faq_overdraft',
      question: 'Why does the portal block me when recording meal distribution?',
      answer:
        'The system enforces strict Zero-Overdraft Protection. You cannot log a meal distribution that consumes more food than what is currently recorded in your centre’s inventory. If this happens, verify that you recorded your most recent consignment receipt from the government depot first. Once stock is recorded, you will be able to log distribution smoothly.',
      category: 'distribution',
      targetRole: 'teacher',
      keywords: ['overdraft', 'block', 'error', 'stock', 'exceed', 'cannot distribute']
    },
    {
      id: 'faq_delete_edit',
      question: 'Can a teacher or worker delete or alter an old food entry?',
      answer:
        'No. Under government anti-diversion protocols, historical entries cannot be silently deleted or modified. This prevents unauthorized tampering and protects workers from false accusations. If a genuine recording error occurred, submit a "Correction Request" through your Teacher Dashboard, which creates an auditable record for the District Officer.',
      category: 'audit',
      targetRole: 'teacher',
      keywords: ['delete', 'edit', 'alter', 'tamper', 'modify', 'past record', 'correction']
    },
    {
      id: 'faq_portion_norms',
      question: 'What are the prescribed daily nutritional portions per child?',
      answer:
        'Under PM POSHAN and ICDS guidelines, preschool children (ages 3–6 years) must receive a minimum of 500 kcal and 12–15g of protein daily. This translates to approximately 40g of fortified rice, 15g of dal, 5g of fortified oil, and 25g of vegetables for the Hot Cooked Lunch, plus 20g of roasted chana or seasonal fruit for the Morning Snack.',
      category: 'nutrition',
      targetRole: 'both',
      keywords: ['portion', 'calories', 'protein', 'norm', 'grams', 'rice', 'dal', 'rda']
    },
    {
      id: 'faq_thr_vs_hcm',
      question: 'What is the difference between Hot Cooked Meal (HCM) and Take Home Ration (THR)?',
      answer:
        'Hot Cooked Meals (HCM) are prepared freshly at the Anganwadi centre daily and served to preschool children aged 3 to 6 years. Take Home Rations (THR) are sealed micronutrient-fortified energy mix packets (such as Balbhog) provided monthly to mothers for children aged 6 months to 3 years and for pregnant/lactating women.',
      category: 'nutrition',
      targetRole: 'both',
      keywords: ['thr', 'hcm', 'take home ration', 'hot cooked meal', 'difference', 'balbhog']
    },
    {
      id: 'faq_damaged_grain',
      question: 'What should a worker do if a grain sack arrives damaged from the depot?',
      answer:
        'Inspect all bags before signing the transport Challan. If a bag is damaged, torn, or wet, note the exact damaged weight on the delivery slip and have the transport driver counter-sign. Record only the undamaged usable weight in your digital stock inflow, and file a Correction Request documenting the transit loss.',
      category: 'stock',
      targetRole: 'teacher',
      keywords: ['damage', 'spoilage', 'transit', 'torn', 'wet', 'challan', 'rejected']
    },
    {
      id: 'faq_low_stock_threshold',
      question: 'At what point does the system trigger a Low Stock Alert?',
      answer:
        'The portal automatically issues an emergency Low Stock Alert when any commodity drops to or below its minimum threshold: 15 kg for food grains and pulses, 5 litres for cooking oil, or 20 packets for Balbhog/milk. This alerts the Administrator to schedule an emergency replenishment dispatch before stocks reach zero.',
      category: 'stock',
      targetRole: 'both',
      keywords: ['threshold', 'low stock', 'alert', 'emergency', 'replenishment', 'minimum']
    },
    {
      id: 'faq_parent_complaint',
      question: 'How can parents verify if their child received food today?',
      answer:
        'Parents can switch to the Parent / Community view in this portal and select their local Anganwadi centre. The "Today\'s Feeding Summary" will immediately display the meal served, quantity cooked, number of children fed, and time of distribution.',
      category: 'grievance',
      targetRole: 'parent',
      keywords: ['verify', 'parents', 'check', 'child fed', 'menu', 'today']
    },
    {
      id: 'faq_offline_logging',
      question: 'Does this portal work when internet connectivity in rural areas is slow?',
      answer:
        'Yes. The application utilizes offline caching through Cloud Firestore. In the event of slow cellular data, entries are queued locally in browser storage and synchronously committed to the cloud database the moment connection is restored, ensuring no data loss.',
      category: 'audit',
      targetRole: 'both',
      keywords: ['offline', 'internet', 'connectivity', 'rural', 'sync', 'cache']
    }
  ];

  // Filtering Logic
  const filteredTutorials = useMemo(() => {
    return tutorials.filter((tut) => {
      // Role filter
      if (selectedAudience === 'teacher' && tut.targetRole !== 'teacher' && tut.targetRole !== 'both') return false;
      if (selectedAudience === 'parent' && tut.targetRole !== 'parent' && tut.targetRole !== 'both') return false;
      if (selectedAudience === 'faq') return false;

      // Category filter
      if (selectedCategory !== 'all' && tut.category !== selectedCategory) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = tut.title.toLowerCase().includes(q);
        const matchesSub = tut.subtitle.toLowerCase().includes(q);
        const matchesSummary = tut.summary.toLowerCase().includes(q);
        const matchesSteps = tut.steps.some(
          (s) => s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesSub && !matchesSummary && !matchesSteps) return false;
      }

      return true;
    });
  }, [tutorials, selectedAudience, selectedCategory, searchQuery]);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      // Role filter
      if (selectedAudience === 'teacher' && faq.targetRole !== 'teacher' && faq.targetRole !== 'both') return false;
      if (selectedAudience === 'parent' && faq.targetRole !== 'parent' && faq.targetRole !== 'both') return false;

      // Category filter
      if (selectedCategory !== 'all' && faq.category !== selectedCategory) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchQ = faq.question.toLowerCase().includes(q);
        const matchA = faq.answer.toLowerCase().includes(q);
        const matchKw = faq.keywords.some((k) => k.toLowerCase().includes(q));
        if (!matchQ && !matchA && !matchKw) return false;
      }

      return true;
    });
  }, [faqs, selectedAudience, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner with Breadcrumb & Return to Dashboard */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-stone-900 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        {/* Subtle Decorative Background Circles */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-emerald-700/20 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute right-32 -bottom-16 w-48 h-48 bg-teal-500/10 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={closeHelp}
                className="inline-flex items-center text-xs font-semibold text-emerald-200 hover:text-white bg-emerald-900/60 hover:bg-emerald-900 px-3 py-1.5 rounded-lg border border-emerald-600/40 transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                <span>{t('common.backToDashboard')}</span>
              </button>
              <span className="text-xs text-emerald-300">•</span>
              <span className="text-xs text-emerald-200 font-mono tracking-wide uppercase">
                ICDS POSHAN KNOWLEDGE BASE
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center space-x-3">
              <BookOpen className="w-7 h-7 text-emerald-300 shrink-0" />
              <span>Anganwadi Food & Nutrition Help Center</span>
            </h1>

            <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
              Step-by-step operational tutorials, portion calculators, and FAQ guides on logging food grain
              receipts, daily child meal distribution, and public nutrition monitoring.
            </p>
          </div>

          {/* Quick Stats Pill Group */}
          <div className="flex flex-row md:flex-col gap-2 shrink-0 text-xs">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider">
                Guidelines Catalog
              </div>
              <div className="text-lg font-bold text-white mt-0.5">
                {tutorials.length} Tutorials • {faqs.length} FAQs
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-[10px] text-amber-200 uppercase font-bold tracking-wider">
                Govt Poshan Norm
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                500 kcal / 12-15g Protein
              </div>
            </div>
          </div>
        </div>

        {/* Global Live Search Bar */}
        <div className="mt-6 relative max-w-3xl">
          <Search className="w-5 h-5 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search tutorials, FAQs (e.g. 'how to record rice', 'overdraft error', 'damaged bags', 'portion sizes')..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-white text-stone-900 placeholder:text-stone-400 rounded-xl text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-400 shadow-md border-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3 text-stone-400 hover:text-stone-700 p-1 text-sm font-bold"
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Navigation Filter Controls: Target Audience & Categories */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-2xs space-y-3">
        {/* Row 1: Target Audience Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-stone-100">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Target Audience:</span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setSelectedAudience('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedAudience === 'all'
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                All Topics ({tutorials.length + faqs.length})
              </button>

              <button
                type="button"
                onClick={() => setSelectedAudience('teacher')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedAudience === 'teacher'
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Teachers & Workers</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedAudience('parent')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedAudience === 'parent'
                    ? 'bg-amber-800 text-white shadow-2xs'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Parents & Community</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedAudience('faq')}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedAudience === 'faq'
                    ? 'bg-blue-800 text-white shadow-2xs'
                    : 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>FAQs Only ({faqs.length})</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-stone-400">
            Showing {filteredTutorials.length} guides & {filteredFaqs.length} FAQs
          </div>
        </div>

        {/* Row 2: Category Filter Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto text-xs pb-1">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider shrink-0">Category:</span>
          {[
            { id: 'all', label: 'All Categories' },
            { id: 'stock', label: 'Stock Intake (Inflow)' },
            { id: 'distribution', label: 'Meal Distribution' },
            { id: 'nutrition', label: 'Nutrition Norms' },
            { id: 'audit', label: 'Audit & Rules' },
            { id: 'grievance', label: 'Grievance & Redressal' }
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id as CategoryFilter)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-stone-800 text-white font-semibold'
                  : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Interactive Guides & Interactive Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2 Cols): Searchable Step-by-Step Tutorials */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-emerald-700" />
              <span>Step-by-Step Operational Tutorials</span>
            </h2>
            <span className="text-xs text-stone-500 font-medium">
              {filteredTutorials.length} tutorial{filteredTutorials.length === 1 ? '' : 's'} available
            </span>
          </div>

          {filteredTutorials.length === 0 && selectedAudience !== 'faq' ? (
            <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-stone-500 space-y-2">
              <Search className="w-8 h-8 text-stone-300 mx-auto" />
              <p className="text-sm font-semibold text-stone-700">No tutorials matched your search filter.</p>
              <p className="text-xs text-stone-400">
                Try searching for broader keywords like "rice", "challan", "overdraft", or reset your category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedAudience('all');
                }}
                className="mt-2 text-xs font-bold text-emerald-700 hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            filteredTutorials.map((tut) => {
              const isExpanded = expandedTutorialId === tut.id;
              const isTeacherRole = tut.targetRole === 'teacher';

              return (
                <div
                  key={tut.id}
                  className={`bg-white rounded-xl border transition-all duration-200 overflow-hidden shadow-2xs ${
                    isExpanded ? 'border-emerald-700/60 ring-1 ring-emerald-600/30' : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {/* Tutorial Card Header (Accordion toggle) */}
                  <div
                    onClick={() => setExpandedTutorialId(isExpanded ? null : tut.id)}
                    className="p-5 cursor-pointer hover:bg-stone-50/70 transition-colors flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            isTeacherRole
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                          }`}
                        >
                          {isTeacherRole ? '👩‍🏫 For Teachers & Workers' : '👨‍👩‍👧 For Parents'}
                        </span>

                        <span className="text-[10px] font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
                          {tut.badge}
                        </span>

                        <span className="text-[11px] text-stone-400 flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {tut.estimatedTime}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-stone-900 leading-snug">
                        {tut.title}
                      </h3>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {tut.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0 mt-1"
                      aria-label={isExpanded ? 'Collapse tutorial' : 'Expand tutorial'}
                    >
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-emerald-700" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Expanded Tutorial Body */}
                  {isExpanded && (
                    <div className="px-5 pb-6 pt-2 border-t border-stone-100 space-y-5 bg-stone-50/30">
                      {/* Summary Box */}
                      <div className="bg-emerald-50/60 border-l-4 border-emerald-600 p-3 rounded-r text-xs text-emerald-950 font-medium">
                        {tut.summary}
                      </div>

                      {/* Numbered Steps */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                          Step-by-Step Procedure:
                        </h4>

                        <div className="space-y-3">
                          {tut.steps.map((step) => (
                            <div
                              key={step.stepNumber}
                              className="bg-white p-3.5 rounded-lg border border-stone-200 text-xs space-y-1.5 shadow-2xs"
                            >
                              <div className="flex items-center space-x-2">
                                <span className="w-5 h-5 rounded-full bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                  {step.stepNumber}
                                </span>
                                <span className="font-bold text-stone-900 text-xs">
                                  {step.title}
                                </span>
                              </div>

                              <p className="text-stone-700 pl-7 leading-relaxed font-sans">
                                {step.description}
                              </p>

                              {step.tip && (
                                <div className="ml-7 mt-1.5 p-2 bg-stone-50 border border-stone-200 rounded text-[11px] text-stone-600 flex items-start space-x-1.5">
                                  <Info className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>
                                    <strong>Helpful Tip:</strong> {step.tip}
                                  </span>
                                </div>
                              )}

                              {step.warning && (
                                <div className="ml-7 mt-1.5 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start space-x-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                  <span>
                                    <strong>Important Rule:</strong> {step.warning}
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Quality Checklist */}
                      <div className="bg-white p-4 rounded-lg border border-stone-200 text-xs space-y-2">
                        <h5 className="font-bold text-stone-900 flex items-center space-x-1.5 text-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Quality & Accountability Checklist</span>
                        </h5>
                        <ul className="space-y-1 text-stone-600 pl-5 list-disc text-[11px]">
                          {tut.checklist.map((item, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Searchable FAQ Section */}
          <div className="pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900 flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-emerald-700" />
                <span>Frequently Asked Questions (FAQ)</span>
              </h2>
              <span className="text-xs text-stone-500">
                {filteredFaqs.length} answer{filteredFaqs.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="divide-y divide-stone-200 bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              {filteredFaqs.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400">
                  No FAQs matched your search terms.
                </div>
              ) : (
                filteredFaqs.map((faq) => {
                  const isOpen = expandedFaqId === faq.id;
                  return (
                    <div key={faq.id} className="transition-colors hover:bg-stone-50/50">
                      <button
                        type="button"
                        onClick={() => setExpandedFaqId(isOpen ? null : faq.id)}
                        className="w-full text-left p-4 flex items-center justify-between gap-3 text-xs font-bold text-stone-900"
                      >
                        <span className="flex items-center space-x-2">
                          <span className="text-emerald-700 font-bold">Q:</span>
                          <span>{faq.question}</span>
                        </span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 text-xs text-stone-700 leading-relaxed font-sans border-t border-stone-100 bg-stone-50/40">
                          <p>{faq.answer}</p>
                          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] text-stone-400">Related:</span>
                            {faq.keywords.map((kw, i) => (
                              <span
                                key={i}
                                className="text-[10px] bg-stone-200/70 text-stone-600 px-1.5 py-0.2 rounded"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column (1 Col): Interactive Portion Calculator & Quick Helplines */}
        <div className="space-y-6">
          {/* Interactive POSHAN Portion Calculator */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center space-x-2 pb-2 border-b border-stone-100">
              <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wide">
                  Interactive Portion Calculator
                </h3>
                <p className="text-[11px] text-stone-500">PM POSHAN Mandated Nutritional Ratios</p>
              </div>
            </div>

            {/* Inputs: Meal Type & Child Count */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  1. Select Scheduled Meal:
                </label>
                <select
                  value={calcMealType}
                  onChange={(e) => setCalcMealType(e.target.value as any)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-medium text-stone-800 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="khichdi">Hot Cooked Meal: Rice-Dal Khichdi</option>
                  <option value="dal_rice">Hot Cooked Meal: Steamed Rice with Dal</option>
                  <option value="morning_snack">Morning Snack: Chana & Fruit / Egg</option>
                  <option value="balbhog">Take Home Ration: Balbhog Mix (Daily Rtn)</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  2. Number of Children Present:
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={calcChildren}
                    onChange={(e) => setCalcChildren(parseInt(e.target.value, 10) || 0)}
                    className="w-24 p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold font-mono text-stone-900 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
                  />
                  <div className="flex space-x-1">
                    {[25, 40, 50, 75].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCalcChildren(preset)}
                        className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                          calcChildren === preset
                            ? 'bg-emerald-800 text-white font-bold border-emerald-800'
                            : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Calculation Output Box */}
            <div className="bg-stone-50 border border-emerald-200 rounded-lg p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-stone-200 pb-1.5">
                <span className="font-bold text-stone-900 text-xs">Cooking Allocation</span>
                <span className="font-mono text-[11px] font-semibold text-emerald-800">
                  {calcChildren} Beneficiaries
                </span>
              </div>

              <div className="space-y-1.5">
                {portionCalculation.ingredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-stone-700 font-medium">
                      {ing.name}{' '}
                      <span className="text-[10px] text-stone-400">({ing.normPerChild}/child)</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                      {ing.qty} {ing.unit}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-600">
                <span>Total Energy: <strong>{portionCalculation.energyKcal.toLocaleString()} kcal</strong></span>
                <span>Protein: <strong>{portionCalculation.proteinG.toFixed(1)} g</strong></span>
              </div>
            </div>

            <div className="text-[11px] text-stone-400 text-center">
              Formula adheres to Ministry of Women & Child Development (MWCD) specifications.
            </div>
          </div>

          {/* RDA Nutrition Standards Reference Card */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs space-y-3 text-xs">
            <h4 className="font-bold text-stone-900 uppercase tracking-wide text-xs flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Official Government Poshan Norms</span>
            </h4>

            <div className="space-y-2 text-[11px]">
              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-stone-900 block">Preschool Children (3 - 6 Years):</span>
                <span className="text-stone-600">
                  500 kcal Energy + 12 to 15g Protein via Morning Snack and Hot Cooked Meal.
                </span>
              </div>

              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-stone-900 block">Infants & Toddlers (6 Mo - 3 Years):</span>
                <span className="text-stone-600">
                  500 kcal Energy + 12 to 15g Protein via Take Home Ration (THR Balbhog).
                </span>
              </div>

              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-rose-900 block">Severe Acute Malnutrition (SAM):</span>
                <span className="text-stone-600">
                  800 kcal Energy + 20 to 25g Protein with therapeutic energy-dense paste.
                </span>
              </div>
            </div>
          </div>

          {/* Quick Helpline & Escalation Directory */}
          <div className="bg-stone-900 text-white rounded-xl p-5 shadow-md space-y-3 text-xs">
            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-amber-400" />
              <h4 className="font-bold uppercase tracking-wider text-xs">Government Helplines</h4>
            </div>

            <div className="space-y-2 text-stone-300 text-xs">
              <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
                <span>National Poshan Toll-Free:</span>
                <strong className="text-amber-400 font-mono text-sm">14408</strong>
              </div>

              <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
                <span>Childline Emergency Helpline:</span>
                <strong className="text-amber-400 font-mono text-sm">1098</strong>
              </div>

              <div className="flex items-center justify-between">
                <span>State WCD Directorate:</span>
                <span className="font-mono text-xs">poshan@anganwadi.gov.in</span>
              </div>
            </div>

            <button
              type="button"
              onClick={closeHelp}
              className="w-full mt-2 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold text-xs transition-colors shadow-xs"
            >
              {t('common.backToDashboard')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
