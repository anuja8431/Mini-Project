import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { AnganwadiCentre, DistributionRecord, InventoryItem, StockEntry } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Building2,
  Users,
  Activity,
  ArrowUpRight,
  Filter,
  BarChart3,
  Info,
  ShieldAlert
} from 'lucide-react';

export interface DistributionTrendsChartProps {
  centres: AnganwadiCentre[];
  distributions: DistributionRecord[];
  inventory: InventoryItem[];
  stockEntries: StockEntry[];
}

export const DistributionTrendsChart: React.FC<DistributionTrendsChartProps> = ({
  centres,
  distributions,
  inventory,
  stockEntries
}) => {
  const { t, formatNumber, currentLanguageOption } = useLanguage();
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(30);
  const [selectedCentreFilter, setSelectedCentreFilter] = useState<string>('ALL');
  const [chartMetric, setChartMetric] = useState<'quantity' | 'children'>('quantity');

  // Generate date series for the selected time range (e.g. 30 days)
  const timeSeriesData = useMemo(() => {
    const dataPoints: {
      date: string;
      fullDate: string;
      dayOfWeek: string;
      isSunday: boolean;
      distributedKg: number;
      childrenServed: number;
      hotCookedMealKg: number;
      snacksKg: number;
      thrKg: number;
      sessionsCount: number;
      activeCentresCount: number;
    }[] = [];

    const now = new Date();
    const locale = currentLanguageOption?.localeTag || 'en-IN';
    // Build days backwards from today
    for (let i = timeRange - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const fullDate = d.toISOString().slice(0, 10);
      const displayDate = `${formatNumber(d.getDate())} ${d.toLocaleString(locale, { month: 'short' })}`;
      const dayOfWeek = d.toLocaleString(locale, { weekday: 'short' });
      const isSunday = d.getDay() === 0;

      // Match distributions for this day
      const dayRecords = distributions.filter((rec) => {
        const matchesDate = rec.distributionDate === fullDate;
        const matchesCentre =
          selectedCentreFilter === 'ALL' || rec.centreId === selectedCentreFilter;
        return matchesDate && matchesCentre;
      });

      const distributedKg = Math.round(
        dayRecords
          .filter((r) => r.unit === 'kg')
          .reduce((sum, r) => sum + r.quantityDistributed, 0) * 10
      ) / 10;

      const childrenServed = dayRecords.reduce(
        (sum, r) => sum + (r.childrenServed || 0),
        0
      );

      const hotCookedMealKg = Math.round(
        dayRecords
          .filter((r) => r.mealType.includes('Hot Cooked') && r.unit === 'kg')
          .reduce((sum, r) => sum + r.quantityDistributed, 0) * 10
      ) / 10;

      const snacksKg = Math.round(
        dayRecords
          .filter(
            (r) =>
              (r.mealType.includes('Snack') || r.mealType.includes('Morning')) &&
              r.unit === 'kg'
          )
          .reduce((sum, r) => sum + r.quantityDistributed, 0) * 10
      ) / 10;

      const thrKg = Math.round(
        dayRecords
          .filter((r) => r.mealType.includes('Take Home') && r.unit === 'kg')
          .reduce((sum, r) => sum + r.quantityDistributed, 0) * 10
      ) / 10;

      const activeCentres = new Set(dayRecords.map((r) => r.centreId)).size;

      dataPoints.push({
        date: displayDate,
        fullDate,
        dayOfWeek,
        isSunday,
        distributedKg,
        childrenServed,
        hotCookedMealKg,
        snacksKg,
        thrKg,
        sessionsCount: dayRecords.length,
        activeCentresCount: activeCentres
      });
    }

    return dataPoints;
  }, [timeRange, selectedCentreFilter, distributions, currentLanguageOption?.localeTag, formatNumber]);

  // Aggregate stats across the selected window
  const totalWindowKg = useMemo(
    () => Math.round(timeSeriesData.reduce((sum, d) => sum + d.distributedKg, 0) * 10) / 10,
    [timeSeriesData]
  );

  const totalWindowChildren = useMemo(
    () => timeSeriesData.reduce((sum, d) => sum + d.childrenServed, 0),
    [timeSeriesData]
  );

  const averageDailyKg = useMemo(
    () => Math.round((totalWindowKg / timeRange) * 10) / 10,
    [totalWindowKg, timeRange]
  );

  // Centre-by-centre comparison over the window
  const centreComparisonData = useMemo(() => {
    return centres.map((centre) => {
      const centreDists = distributions.filter((d) => {
        const dDate = new Date(d.distributionDate);
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - timeRange);
        return d.centreId === centre.id && dDate >= cutoff;
      });

      const totalKg = Math.round(
        centreDists
          .filter((d) => d.unit === 'kg')
          .reduce((sum, d) => sum + d.quantityDistributed, 0) * 10
      ) / 10;

      const children = centreDists.reduce((sum, d) => sum + (d.childrenServed || 0), 0);

      // Current pantry stock for this centre
      const centreInv = inventory.filter((i) => i.centreId === centre.id && i.unit === 'kg');
      const currentStockKg = centreInv.reduce((sum, i) => sum + i.currentStock, 0);

      return {
        id: centre.id,
        name: centre.name.replace(' Anganwadi Centre', '').replace(' Poshan Kendra', ''),
        fullName: centre.name,
        code: centre.code,
        distributedKg: totalKg,
        childrenServed: children,
        sessionsCount: centreDists.length,
        currentStockKg,
        sanctionedChildren: centre.childrenCount,
        active: centre.active
      };
    });
  }, [centres, distributions, inventory, timeRange]);

  // Meal breakdown for pie chart
  const mealBreakdownData = useMemo(() => {
    const totalHCM = timeSeriesData.reduce((sum, d) => sum + d.hotCookedMealKg, 0);
    const totalSnacks = timeSeriesData.reduce((sum, d) => sum + d.snacksKg, 0);
    const totalTHR = timeSeriesData.reduce((sum, d) => sum + d.thrKg, 0);
    const totalOther = Math.max(
      0,
      Math.round((totalWindowKg - (totalHCM + totalSnacks + totalTHR)) * 10) / 10
    );

    const list = [
      { name: t('charts.hcmPie'), value: totalHCM, color: '#047857' }, // Emerald 700
      { name: t('charts.snacksPie'), value: totalSnacks, color: '#d97706' }, // Amber 600
      { name: t('charts.thrPie'), value: totalTHR, color: '#0284c7' } // Sky 600
    ];

    if (totalOther > 0) {
      list.push({ name: t('charts.otherPie'), value: totalOther, color: '#64748b' });
    }

    return list.filter((item) => item.value > 0);
  }, [timeSeriesData, totalWindowKg, t]);

  // Irregularities & Pattern Detections
  const anomaliesReport = useMemo(() => {
    const items: {
      type: 'warning' | 'irregularity' | 'positive';
      title: string;
      desc: string;
      metric?: string;
    }[] = [];

    // 1. Missing days (Zero distributions on weekdays)
    const zeroDays = timeSeriesData.filter((d) => {
      return d.distributedKg === 0 && !d.isSunday;
    });

    if (zeroDays.length > 0) {
      items.push({
        type: 'irregularity',
        title: t('charts.zeroDaysTitle', { count: zeroDays.length }),
        desc: t('charts.zeroDaysDesc', {
          scope: selectedCentreFilter === 'ALL' ? t('charts.centresLabel') : t('charts.thisCentreLabel')
        }),
        metric: t('charts.daysSuffix', { count: zeroDays.length })
      });
    } else {
      items.push({
        type: 'positive',
        title: t('charts.consistentTitle'),
        desc: t('charts.consistentDesc'),
        metric: t('charts.continuity100')
      });
    }

    // 2. Stagnant / Stalled Centres
    const inactiveCentres = centreComparisonData.filter(
      (c) => c.distributedKg === 0 && c.active
    );
    if (inactiveCentres.length > 0) {
      items.push({
        type: 'warning',
        title: t('charts.stalledTitle', { count: inactiveCentres.length, days: timeRange }),
        desc: t('charts.stalledDesc', {
          names: inactiveCentres
            .map((c) => c.name)
            .slice(0, 2)
            .join(', ')
        }),
        metric: t('charts.immediateInspection')
      });
    }

    // 3. Peak Consumption / Spikes
    const maxDay = [...timeSeriesData].sort((a, b) => b.distributedKg - a.distributedKg)[0];
    if (maxDay && maxDay.distributedKg > averageDailyKg * 2.2 && averageDailyKg > 0) {
      items.push({
        type: 'warning',
        title: t('charts.surgeTitle', { date: maxDay.date, kg: maxDay.distributedKg }),
        desc: t('charts.surgeDesc', { kg: maxDay.distributedKg, avg: averageDailyKg }),
        metric: t('charts.surgeLogged')
      });
    }

    // 4. Low stock vs consumption warning
    const centresAtRisk = centreComparisonData.filter((c) => {
      const dailyBurn = c.distributedKg / (timeRange || 1);
      return dailyBurn > 0 && c.currentStockKg < dailyBurn * 4;
    });
    if (centresAtRisk.length > 0) {
      items.push({
        type: 'warning',
        title: t('charts.bufferRiskTitle', { count: centresAtRisk.length }),
        desc: t('charts.bufferRiskDesc', {
          names: centresAtRisk
            .map((c) => c.name)
            .slice(0, 2)
            .join(', ')
        }),
        metric: t('charts.replenishMetric')
      });
    }

    return items;
  }, [timeSeriesData, centreComparisonData, averageDailyKg, timeRange, selectedCentreFilter, t]);

  return (
    <div className="space-y-6">
      {/* Top Filter and Controls Bar */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {t('charts.badge')}
              </span>
              <span className="text-[11px] text-stone-400">{t('charts.engineLabel')}</span>
            </div>
            <h3 className="text-base font-bold text-stone-900 mt-1">
              {t('charts.title', { days: timeRange })}
            </h3>
            <p className="text-xs text-stone-500">
              {t('charts.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto text-xs">
            {/* Time Window Selector */}
            <div className="inline-flex rounded-lg border border-stone-300 p-0.5 bg-stone-50 font-medium">
              <button
                type="button"
                onClick={() => setTimeRange(7)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  timeRange === 7
                    ? 'bg-white text-emerald-900 font-bold shadow-2xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {t('charts.days7')}
              </button>
              <button
                type="button"
                onClick={() => setTimeRange(14)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  timeRange === 14
                    ? 'bg-white text-emerald-900 font-bold shadow-2xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {t('charts.days14')}
              </button>
              <button
                type="button"
                onClick={() => setTimeRange(30)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  timeRange === 30
                    ? 'bg-white text-emerald-900 font-bold shadow-2xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                {t('charts.days30')}
              </button>
            </div>

            {/* Centre Filter Dropdown */}
            <div className="flex items-center space-x-1.5">
              <select
                value={selectedCentreFilter}
                onChange={(e) => setSelectedCentreFilter(e.target.value)}
                className="bg-stone-50 hover:bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-700 font-medium focus:border-emerald-600 focus:outline-hidden"
              >
                <option value="ALL">{t('charts.allCentres', { count: centres.length })}</option>
                {centres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Metric Toggle */}
            <div className="inline-flex rounded-lg border border-stone-300 p-0.5 bg-stone-50 font-medium">
              <button
                type="button"
                onClick={() => setChartMetric('quantity')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  chartMetric === 'quantity'
                    ? 'bg-emerald-800 text-white font-bold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t('charts.foodKg')}
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('children')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  chartMetric === 'children'
                    ? 'bg-emerald-800 text-white font-bold shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t('charts.childrenServed')}
              </button>
            </div>
          </div>
        </div>

        {/* Aggregate KPI Indicators */}
        <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
            <span className="text-[10px] uppercase font-bold text-emerald-800 block">
              {t('charts.totalDistributed')}
            </span>
            <div className="text-xl font-black text-emerald-950 mt-0.5">
              {formatNumber(totalWindowKg)}{' '}
              <span className="text-xs font-semibold text-emerald-800">{t('stock.units.kg')}</span>
            </div>
            <span className="text-[10px] text-emerald-700 mt-0.5 block">
              {t('charts.inPastDays', { days: timeRange })}
            </span>
          </div>

          <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-200">
            <span className="text-[10px] uppercase font-bold text-amber-800 block">
              {t('charts.beneficiariesServed')}
            </span>
            <div className="text-xl font-black text-amber-950 mt-0.5">
              {formatNumber(totalWindowChildren)}
            </div>
            <span className="text-[10px] text-amber-700 mt-0.5 block">
              {t('charts.cumulativeMeals')}
            </span>
          </div>

          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
            <span className="text-[10px] uppercase font-bold text-stone-500 block">
              {t('charts.dailyAvgBurn')}
            </span>
            <div className="text-xl font-black text-stone-900 mt-0.5">
              {formatNumber(averageDailyKg)}{' '}
              <span className="text-xs font-semibold text-stone-600">{t('charts.kgPerDay')}</span>
            </div>
            <span className="text-[10px] text-stone-400 mt-0.5 block">
              {t('charts.calculatedAcross', { days: timeRange })}
            </span>
          </div>

          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
            <span className="text-[10px] uppercase font-bold text-stone-500 block">
              {t('charts.operationalCentres')}
            </span>
            <div className="text-xl font-black text-stone-900 mt-0.5">
              {formatNumber(centres.filter((c) => c.active).length)} / {formatNumber(centres.length)}
            </div>
            <span className="text-[10px] text-stone-400 mt-0.5 block">
              {t('charts.activeNodes')}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Chart: Time Series Area Chart */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h4 className="font-bold text-stone-900 text-sm flex items-center space-x-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <span>
                {chartMetric === 'quantity'
                  ? t('charts.dailyFoodTitle', { days: timeRange })
                  : t('charts.dailyChildrenTitle', { days: timeRange })}
              </span>
            </h4>
            <p className="text-xs text-stone-400 mt-0.5">
              {selectedCentreFilter === 'ALL'
                ? t('charts.aggregatedAll')
                : t('charts.showingFor', {
                    name: centres.find((c) => c.id === selectedCentreFilter)?.name || ''
                  })}
            </p>
          </div>

          <div className="flex items-center space-x-3 text-xs text-stone-500">
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              <span>{t('charts.actualDistributed')}</span>
            </span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-0.5 bg-amber-500 inline-block" />
              <span>{t('charts.dailyBaseline')}</span>
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={timeSeriesData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="distGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#047857" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#047857" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="childrenGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: '#78716c' }}
                axisLine={{ stroke: '#d6d3d1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#78716c' }}
                axisLine={{ stroke: '#d6d3d1' }}
                tickLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-stone-900 text-white text-xs p-3 rounded-lg shadow-xl border border-stone-800 space-y-1">
                        <div className="font-bold text-emerald-400">
                          {data.date} ({data.dayOfWeek})
                        </div>
                        <div className="text-[11px] space-y-0.5">
                          <p>
                            {t('charts.foodDistributedLabel')}:{' '}
                            <strong className="text-white">{data.distributedKg} {t('stock.units.kg')}</strong>
                          </p>
                          <p>
                            {t('charts.childrenFedLabel')}:{' '}
                            <strong className="text-white">{data.childrenServed}</strong>
                          </p>
                          <p className="text-stone-400 text-[10px]">
                            {t('charts.hcmShort')}: {data.hotCookedMealKg} {t('stock.units.kg')} • {t('charts.snacksShort')}: {data.snacksKg} {t('stock.units.kg')}
                          </p>
                          <p className="text-stone-400 text-[10px]">
                            {t('charts.sessionsShort')}: {data.sessionsCount} • {t('charts.activeCentresShort')}:{' '}
                            {data.activeCentresCount}
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {chartMetric === 'quantity' ? (
                <Area
                  type="monotone"
                  dataKey="distributedKg"
                  stroke="#047857"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#distGradient)"
                  name={t('charts.distributedKgLegend')}
                />
              ) : (
                <Area
                  type="monotone"
                  dataKey="childrenServed"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#childrenGradient)"
                  name={t('charts.childrenFedLabel')}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Secondary Row: Centre Comparison Bar Chart & Meal Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Centre-by-Centre Distribution vs Enrolment Bar Chart (2 cols) */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="font-bold text-stone-900 text-sm flex items-center space-x-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-700" />
                <span>{t('charts.centreComparisonTitle', { days: timeRange })}</span>
              </h4>
              <p className="text-xs text-stone-400 mt-0.5">
                {t('charts.centreComparisonSubtitle')}
              </p>
            </div>
            <span className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded font-mono">
              {t('charts.centresCount', { count: centreComparisonData.length })}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={centreComparisonData}
                margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#78716c' }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#78716c' }}
                  axisLine={{ stroke: '#d6d3d1' }}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-stone-900 text-white text-xs p-3 rounded-lg shadow-xl border border-stone-800 space-y-1">
                          <div className="font-bold text-emerald-400">
                            {data.fullName} ({data.code})
                          </div>
                          <p>
                            {t('charts.distributedInDays', { days: timeRange })}:{' '}
                            <strong className="text-white">{data.distributedKg} {t('stock.units.kg')}</strong>
                          </p>
                          <p>
                            {t('charts.currentPantryStock')}:{' '}
                            <strong className="text-emerald-300">{data.currentStockKg} {t('stock.units.kg')}</strong>
                          </p>
                          <p>
                            {t('charts.childrenEnrolled')}:{' '}
                            <strong className="text-amber-300">{data.sanctionedChildren}</strong>
                          </p>
                          <p className="text-[10px] text-stone-400">
                            {t('charts.feedingSessions')}: {data.sessionsCount}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar
                  dataKey="distributedKg"
                  name={t('charts.distributedKgLegend')}
                  fill="#047857"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="currentStockKg"
                  name={t('charts.pantryBalanceLegend')}
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Meal Category Breakdown Pie Chart (1 col) */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-stone-900 text-sm">{t('charts.mealCategoryRatio')}</h4>
            <p className="text-xs text-stone-400 mt-0.5">
              {t('charts.proportionByScheme')}
            </p>

            <div className="h-44 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mealBreakdownData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {mealBreakdownData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => {
                      const num = Number(val) || 0;
                      return [`${num} ${t('stock.units.kg')}`, t('charts.quantityLabel')];
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-stone-100 text-[11px]">
            {mealBreakdownData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-stone-700 truncate">{item.name}</span>
                </div>
                <span className="font-bold text-stone-900 ml-2">{item.value} {t('stock.units.kg')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pattern Recognition & Irregularity Detector */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between mb-3 border-b border-stone-100 pb-2">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-emerald-800" />
            <h4 className="font-bold text-stone-900 text-sm">
              {t('charts.patternTitle')}
            </h4>
          </div>
          <span className="text-[10px] text-stone-400 font-mono">
            {t('charts.evaluatorBadge', { days: timeRange })}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {anomaliesReport.map((anomaly, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex items-start space-x-3 ${
                anomaly.type === 'irregularity'
                  ? 'bg-red-50/70 border-red-200 text-red-900'
                  : anomaly.type === 'warning'
                  ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                  : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              }`}
            >
              {anomaly.type === 'irregularity' ? (
                <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              ) : anomaly.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">{anomaly.title}</span>
                  {anomaly.metric && (
                    <span className="text-[10px] font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-stone-200 text-stone-700 shadow-2xs">
                      {anomaly.metric}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                  {anomaly.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
