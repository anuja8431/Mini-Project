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
  const { t, formatNumber } = useLanguage();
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
          title: t('help.calcMealKhichdi'),
          energyKcal: count * 500,
          proteinG: count * 12.5,
          ingredients: [
            { name: t('help.ingFortifiedRice'), qty: (count * 0.04).toFixed(2), unit: t('stock.units.kg'), normPerChild: '40 g' },
            { name: t('help.ingDal'), qty: (count * 0.015).toFixed(2), unit: t('stock.units.kg'), normPerChild: '15 g' },
            { name: t('help.ingOil'), qty: (count * 0.005).toFixed(2), unit: t('stock.units.litres'), normPerChild: '5 ml' },
            { name: t('help.ingVeg'), qty: (count * 0.025).toFixed(2), unit: t('stock.units.kg'), normPerChild: '25 g' }
          ]
        };
      case 'dal_rice':
        return {
          title: t('help.calcMealDalRice'),
          energyKcal: count * 500,
          proteinG: count * 13,
          ingredients: [
            { name: t('help.ingFortifiedRice'), qty: (count * 0.045).toFixed(2), unit: t('stock.units.kg'), normPerChild: '45 g' },
            { name: t('help.ingDal'), qty: (count * 0.018).toFixed(2), unit: t('stock.units.kg'), normPerChild: '18 g' },
            { name: t('help.ingOil'), qty: (count * 0.005).toFixed(2), unit: t('stock.units.litres'), normPerChild: '5 ml' }
          ]
        };
      case 'morning_snack':
        return {
          title: t('help.calcMealSnack'),
          energyKcal: count * 150,
          proteinG: count * 6,
          ingredients: [
            { name: t('help.ingChana'), qty: (count * 0.02).toFixed(2), unit: t('stock.units.kg'), normPerChild: '20 g' },
            { name: t('help.ingFruit'), qty: count.toString(), unit: t('stock.units.units'), normPerChild: '1' }
          ]
        };
      case 'balbhog':
        return {
          title: t('help.calcMealBalbhog'),
          energyKcal: count * 500,
          proteinG: count * 15,
          ingredients: [
            { name: t('help.ingBalbhog'), qty: (count * 0.125).toFixed(2), unit: t('stock.units.kg'), normPerChild: '125 g' }
          ]
        };
    }
  }, [calcChildren, calcMealType, t]);

  // Master Tutorials Catalog
  const tutorials: Tutorial[] = useMemo(() => [
    {
      id: 'tut_stock_intake',
      title: t('help.tut1Title'),
      subtitle: t('help.tut1Sub'),
      targetRole: 'teacher',
      category: 'stock',
      estimatedTime: t('help.tut1Time'),
      badge: t('help.tut1Badge'),
      summary: t('help.tut1Summary'),
      steps: [
        {
          stepNumber: 1,
          title: t('help.tut1S1Title'),
          description: t('help.tut1S1Desc'),
          warning: t('help.tut1S1Warn')
        },
        {
          stepNumber: 2,
          title: t('help.tut1S2Title'),
          description: t('help.tut1S2Desc'),
          tip: t('help.tut1S2Tip')
        },
        {
          stepNumber: 3,
          title: t('help.tut1S3Title'),
          description: t('help.tut1S3Desc')
        },
        {
          stepNumber: 4,
          title: t('help.tut1S4Title'),
          description: t('help.tut1S4Desc')
        }
      ],
      checklist: [t('help.tut1C1'), t('help.tut1C2')]
    },
    {
      id: 'tut_meal_distribution',
      title: t('help.tut2Title'),
      subtitle: t('help.tut2Sub'),
      targetRole: 'teacher',
      category: 'distribution',
      estimatedTime: t('help.tut2Time'),
      badge: t('help.tut2Badge'),
      summary: t('help.tut2Summary'),
      steps: [
        {
          stepNumber: 1,
          title: t('help.tut2S1Title'),
          description: t('help.tut2S1Desc')
        },
        {
          stepNumber: 2,
          title: t('help.tut2S2Title'),
          description: t('help.tut2S2Desc')
        },
        {
          stepNumber: 3,
          title: t('help.tut2S3Title'),
          description: t('help.tut2S3Desc'),
          warning: t('help.tut2S3Warn')
        }
      ],
      checklist: [t('help.tut2C1'), t('help.tut2C2')]
    },
    {
      id: 'tut_correction_requests',
      title: t('help.tut3Title'),
      subtitle: t('help.tut3Sub'),
      targetRole: 'teacher',
      category: 'audit',
      estimatedTime: t('help.tut3Time'),
      badge: t('help.tut3Badge'),
      summary: t('help.tut3Summary'),
      steps: [
        {
          stepNumber: 1,
          title: t('help.tut3S1Title'),
          description: t('help.tut3S1Desc')
        },
        {
          stepNumber: 2,
          title: t('help.tut3S2Title'),
          description: t('help.tut3S2Desc')
        }
      ],
      checklist: [t('help.tut3C1')]
    },
    {
      id: 'tut_parent_verification',
      title: t('help.tut4Title'),
      subtitle: t('help.tut4Sub'),
      targetRole: 'parent',
      category: 'distribution',
      estimatedTime: t('help.tut4Time'),
      badge: t('help.tut4Badge'),
      summary: t('help.tut4Summary'),
      steps: [
        {
          stepNumber: 1,
          title: t('help.tut4S1Title'),
          description: t('help.tut4S1Desc')
        },
        {
          stepNumber: 2,
          title: t('help.tut4S2Title'),
          description: t('help.tut4S2Desc')
        }
      ],
      checklist: [t('help.tut4C1')]
    },
    {
      id: 'tut_parent_grievance',
      title: t('help.tut5Title'),
      subtitle: t('help.tut5Sub'),
      targetRole: 'parent',
      category: 'grievance',
      estimatedTime: t('help.tut5Time'),
      badge: t('help.tut5Badge'),
      summary: t('help.tut5Summary'),
      steps: [
        {
          stepNumber: 1,
          title: t('help.tut5S1Title'),
          description: t('help.tut5S1Desc'),
          warning: t('help.tut5S1Warn')
        },
        {
          stepNumber: 2,
          title: t('help.tut5S2Title'),
          description: t('help.tut5S2Desc')
        }
      ],
      checklist: [t('help.tut5C1')]
    }
  ], [t]);

  // Frequently Asked Questions
  const faqs: FAQItem[] = useMemo(() => [
    {
      id: 'faq_overdraft',
      question: t('help.faq1Q'),
      answer: t('help.faq1A'),
      category: 'distribution',
      targetRole: 'teacher',
      keywords: ['overdraft', 'stock']
    },
    {
      id: 'faq_delete_edit',
      question: t('help.faq2Q'),
      answer: t('help.faq2A'),
      category: 'audit',
      targetRole: 'teacher',
      keywords: ['audit', 'correction']
    },
    {
      id: 'faq_portion_norms',
      question: t('help.faq3Q'),
      answer: t('help.faq3A'),
      category: 'nutrition',
      targetRole: 'both',
      keywords: ['poshan', 'portion']
    },
    {
      id: 'faq_parent_complaint',
      question: t('help.faq4Q'),
      answer: t('help.faq4A'),
      category: 'grievance',
      targetRole: 'parent',
      keywords: ['privacy', 'complaint']
    },
    {
      id: 'faq_low_stock_threshold',
      question: t('help.faq5Q'),
      answer: t('help.faq5A'),
      category: 'stock',
      targetRole: 'both',
      keywords: ['low-stock', 'alert']
    }
  ], [t]);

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
                {t('help.kbBadge')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center space-x-3">
              <BookOpen className="w-7 h-7 text-emerald-300 shrink-0" />
              <span>{t('help.title')}</span>
            </h1>

            <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
              {t('help.subtitle')}
            </p>
          </div>

          {/* Quick Stats Pill Group */}
          <div className="flex flex-row md:flex-col gap-2 shrink-0 text-xs">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider">
                {t('help.catalogLabel')}
              </div>
              <div className="text-lg font-bold text-white mt-0.5">
                {t('help.catalogCount', { tutorials: tutorials.length, faqs: faqs.length })}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-[10px] text-amber-200 uppercase font-bold tracking-wider">
                {t('help.normLabel')}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {t('help.normValue')}
              </div>
            </div>
          </div>
        </div>

        {/* Global Live Search Bar */}
        <div className="mt-6 relative max-w-3xl">
          <Search className="w-5 h-5 text-stone-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            placeholder={t('help.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-white text-stone-900 placeholder:text-stone-400 rounded-xl text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-amber-400 shadow-md border-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3 text-stone-400 hover:text-stone-700 p-1 text-sm font-bold"
              title={t('common.close')}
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
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t('help.targetAudience')}</span>
            <div className="flex items-center space-x-1 flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setSelectedAudience('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedAudience === 'all'
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                {t('help.allTopics', { count: tutorials.length + faqs.length })}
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
                <span>{t('help.teachersWorkers')}</span>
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
                <span>{t('help.parentsCommunity')}</span>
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
                <span>{t('help.faqsOnly', { count: faqs.length })}</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] text-stone-400">
            {t('help.showingCounts', { guides: filteredTutorials.length, faqs: filteredFaqs.length })}
          </div>
        </div>

        {/* Row 2: Category Filter Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto text-xs pb-1">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider shrink-0">{t('help.categoryLabel')}</span>
          {[
            { id: 'all', label: t('help.catAll') },
            { id: 'stock', label: t('help.catStock') },
            { id: 'distribution', label: t('help.catDistribution') },
            { id: 'nutrition', label: t('help.catNutrition') },
            { id: 'audit', label: t('help.catAudit') },
            { id: 'grievance', label: t('help.catGrievance') }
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
              <span>{t('help.tutorialsTitle')}</span>
            </h2>
            <span className="text-xs text-stone-500 font-medium">
              {t('help.tutorialsAvailable', { count: filteredTutorials.length })}
            </span>
          </div>

          {filteredTutorials.length === 0 && selectedAudience !== 'faq' ? (
            <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-stone-500 space-y-2">
              <Search className="w-8 h-8 text-stone-300 mx-auto" />
              <p className="text-sm font-semibold text-stone-700">{t('help.noTutorials')}</p>
              <p className="text-xs text-stone-400">
                {t('help.noTutorialsHint')}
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
                {t('help.resetFilters')}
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
                          {isTeacherRole ? t('help.forTeachers') : t('help.forParents')}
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
                          {t('help.procedureTitle')}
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
                                    <strong>{t('help.helpfulTip')}</strong> {step.tip}
                                  </span>
                                </div>
                              )}

                              {step.warning && (
                                <div className="ml-7 mt-1.5 p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start space-x-1.5">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                  <span>
                                    <strong>{t('help.importantRule')}</strong> {step.warning}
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
                          <span>{t('help.checklistTitle')}</span>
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
                <span>{t('help.faqTitle')}</span>
              </h2>
              <span className="text-xs text-stone-500">
                {t('help.faqCount', { count: filteredFaqs.length })}
              </span>
            </div>

            <div className="divide-y divide-stone-200 bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              {filteredFaqs.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-400">
                  {t('help.noFaqs')}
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
                            <span className="text-[10px] text-stone-400">{t('help.relatedLabel')}</span>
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
                  {t('help.calcTitle')}
                </h3>
                <p className="text-[11px] text-stone-500">{t('help.calcSubtitle')}</p>
              </div>
            </div>

            {/* Inputs: Meal Type & Child Count */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {t('help.calcStep1')}
                </label>
                <select
                  value={calcMealType}
                  onChange={(e) => setCalcMealType(e.target.value as any)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-medium text-stone-800 focus:outline-hidden focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="khichdi">{t('help.calcMealKhichdi')}</option>
                  <option value="dal_rice">{t('help.calcMealDalRice')}</option>
                  <option value="morning_snack">{t('help.calcMealSnack')}</option>
                  <option value="balbhog">{t('help.calcMealBalbhog')}</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  {t('help.calcStep2')}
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
                <span className="font-bold text-stone-900 text-xs">{t('help.calcAllocation')}</span>
                <span className="font-mono text-[11px] font-semibold text-emerald-800">
                  {t('help.calcBeneficiaries', { count: calcChildren })}
                </span>
              </div>

              <div className="space-y-1.5">
                {portionCalculation.ingredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-stone-700 font-medium">
                      {ing.name}{' '}
                      <span className="text-[10px] text-stone-400">({t('help.calcPerChild', { norm: ing.normPerChild })})</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                      {ing.qty} {ing.unit}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-600">
                <span>{t('help.calcTotalEnergy')} <strong>{formatNumber(portionCalculation.energyKcal)} kcal</strong></span>
                <span>{t('help.calcProtein')} <strong>{portionCalculation.proteinG.toFixed(1)} g</strong></span>
              </div>
            </div>

            <div className="text-[11px] text-stone-400 text-center">
              {t('help.calcFooter')}
            </div>
          </div>

          {/* RDA Nutrition Standards Reference Card */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs space-y-3 text-xs">
            <h4 className="font-bold text-stone-900 uppercase tracking-wide text-xs flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>{t('help.standardsTitle')}</span>
            </h4>

            <div className="space-y-2 text-[11px]">
              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-stone-900 block">{t('help.stdPreschoolTitle')}</span>
                <span className="text-stone-600">
                  {t('help.stdPreschoolDesc')}
                </span>
              </div>

              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-stone-900 block">{t('help.stdInfantTitle')}</span>
                <span className="text-stone-600">
                  {t('help.stdInfantDesc')}
                </span>
              </div>

              <div className="p-2 bg-stone-50 rounded border border-stone-200">
                <span className="font-bold text-rose-900 block">{t('help.stdSamTitle')}</span>
                <span className="text-stone-600">
                  {t('help.stdSamDesc')}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Helpline & Escalation Directory */}
          <div className="bg-stone-900 text-white rounded-xl p-5 shadow-md space-y-3 text-xs">
            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-amber-400" />
              <h4 className="font-bold uppercase tracking-wider text-xs">{t('help.helplinesTitle')}</h4>
            </div>

            <div className="space-y-2 text-stone-300 text-xs">
              <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
                <span>{t('help.helplinePoshan')}</span>
                <strong className="text-amber-400 font-mono text-sm">14408</strong>
              </div>

              <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
                <span>{t('help.helplineChildline')}</span>
                <strong className="text-amber-400 font-mono text-sm">1098</strong>
              </div>

              <div className="flex items-center justify-between">
                <span>{t('help.helplineWcd')}</span>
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
