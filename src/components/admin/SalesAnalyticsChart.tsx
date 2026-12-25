import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { BarChart3, MapPin, TrendingUp, ShoppingBag, RotateCcw } from 'lucide-react';
import { Order } from '../../types';
import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  formatBDT,
} from '../../data/bangladeshData';
import type { AnalyticsPeriodFilter } from './ProfitLossAnalytics';

interface SalesAnalyticsChartProps {
  orders: Order[];
  isDarkMode: boolean;
  onViewAllOrders?: () => void;
  periodFilter?: AnalyticsPeriodFilter;
}

interface TrendBucket {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  orders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  avgOrderValue: number;
}

interface DivisionMetric {
  division: string;
  orders: number;
  revenue: number;
  sharePct: number;
}

const DHAKA_TIMEZONE = 'Asia/Dhaka';

const FULL_MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const INSIDE_DHAKA_DISTRICTS = new Set(
  BANGLADESH_DISTRICTS.filter((d) => d.deliveryZone === 'inside_dhaka').map((d) =>
    d.name.toLowerCase()
  )
);

const DISTRICT_TO_DIVISION = new Map<string, string>(
  BANGLADESH_DISTRICTS.map((d) => [d.name.toLowerCase(), d.division])
);

function getDhakaDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  dayKey: string;
  monthKey: string;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === 'year')?.value || date.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === 'month')?.value || date.getUTCMonth() + 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value || date.getUTCDate());
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    year,
    month,
    day,
    dayKey: `${year}-${mm}-${dd}`,
    monthKey: `${year}-${mm}`,
  };
}

function parseOrderDate(order: Order): Date {
  const maybeOrder = order as Order & { createdAt?: unknown };
  const rawCreatedAt = maybeOrder.createdAt as
    | { toDate?: () => Date; seconds?: number }
    | string
    | number
    | undefined;

  if (rawCreatedAt && typeof rawCreatedAt === 'object') {
    if (typeof rawCreatedAt.toDate === 'function') {
      const d = rawCreatedAt.toDate();
      if (!Number.isNaN(d.getTime())) return d;
    }
    if (typeof rawCreatedAt.seconds === 'number') {
      const d = new Date(rawCreatedAt.seconds * 1000);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  const rawDate = String(order.date || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const parsed = new Date(`${rawDate}T12:00:00+06:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  if (rawDate) {
    const lower = rawDate.toLowerCase();
    const now = new Date();
    if (lower === 'today') return now;
    if (lower === 'yesterday') {
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    const daysMatch = lower.match(/^(\d+)\s*days?\s*ago$/);
    if (daysMatch) {
      return new Date(now.getTime() - Number(daysMatch[1]) * 24 * 60 * 60 * 1000);
    }
    const weeksMatch = lower.match(/^(\d+)\s*weeks?\s*ago$/);
    if (weeksMatch) {
      return new Date(now.getTime() - Number(weeksMatch[1]) * 7 * 24 * 60 * 60 * 1000);
    }
    const direct = new Date(rawDate);
    if (!Number.isNaN(direct.getTime())) return direct;
  }

  return new Date();
}

function resolveOrderDivision(order: Order): string {
  const rawDiv = String(order.customer?.division || '').trim();
  if (rawDiv) {
    const match = BANGLADESH_DIVISIONS.find(
      (d) => d.name.toLowerCase() === rawDiv.toLowerCase()
    );
    if (match) return match.name;
  }
  const rawDist = String(order.customer?.district || '').trim().toLowerCase();
  if (rawDist && DISTRICT_TO_DIVISION.has(rawDist)) {
    return DISTRICT_TO_DIVISION.get(rawDist) || 'Dhaka';
  }
  return rawDiv || 'Dhaka';
}

function isInsideDhakaOrder(order: Order): boolean {
  const dist = String(order.customer?.district || '').trim().toLowerCase();
  if (dist) {
    return INSIDE_DHAKA_DISTRICTS.has(dist) || dist.includes('dhaka');
  }
  return resolveOrderDivision(order) === 'Dhaka';
}

function formatCompactBDT(value: number): string {
  if (value >= 100000) {
    const lakh = value / 100000;
    return `৳${lakh >= 10 ? Math.round(lakh) : lakh.toFixed(1)}L`;
  }
  if (value >= 1000) {
    const k = value / 1000;
    return `৳${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
  }
  return `৳${Math.round(value)}`;
}

function parseUtcDayMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
}

function shiftDayKey(dateStr: string, delta: number): string {
  const dt = new Date(parseUtcDayMs(dateStr) + delta * 86_400_000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function shiftMonthKey(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 1970, (m || 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

function diffDaysInclusive(startStr: string, endStr: string): number {
  return Math.max(1, Math.floor((parseUtcDayMs(endStr) - parseUtcDayMs(startStr)) / 86_400_000) + 1);
}

function formatDisplayDateDMY(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: TrendBucket }>;
}

const TrendTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0]?.payload;
  if (!data) return null;

  return (
    <div className="min-w-[205px] rounded-2xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3.5 shadow-xl text-xs">
      <p className="font-extrabold text-slate-900 dark:text-neutral-100 pb-2 mb-2 border-b border-slate-100 dark:border-neutral-800">
        {data.fullLabel}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-blue-600 inline-block" />
            Net Revenue
          </span>
          <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
            {formatBDT(data.revenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-neutral-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-emerald-500 inline-block" />
            Total Orders
          </span>
          <span className="font-bold text-slate-900 dark:text-neutral-100 tabular-nums">
            {data.orders}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-neutral-400">Avg. Order Value</span>
          <span className="font-semibold text-slate-700 dark:text-neutral-200 tabular-nums">
            {formatBDT(data.avgOrderValue)}
          </span>
        </div>
        {(data.deliveredOrders > 0 || data.cancelledOrders > 0) && (
          <div className="pt-1.5 mt-1.5 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums">
            <span>Delivered: {data.deliveredOrders}</span>
            <span>Cancelled/Ret: {data.cancelledOrders}</span>
          </div>
        )}
      </div>
    </div>
  );
};

interface DivisionTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: DivisionMetric }>;
}

const DivisionTooltip: React.FC<DivisionTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 shadow-lg text-xs">
      <p className="font-extrabold text-slate-900 dark:text-neutral-100">{item.division} Division</p>
      <p className="text-slate-600 dark:text-neutral-300 tabular-nums mt-0.5">
        {formatBDT(item.revenue)} · {item.orders} {item.orders === 1 ? 'order' : 'orders'} ({item.sharePct}%)
      </p>
    </div>
  );
};

export const SalesAnalyticsChart: React.FC<SalesAnalyticsChartProps> = ({
  orders,
  isDarkMode,
  onViewAllOrders,
  periodFilter,
}) => {
  const todayKey = useMemo(() => getDhakaDateParts(new Date()).dayKey, []);
  const [selectedDivision, setSelectedDivision] = useState<string>('all');

  const activePeriod = useMemo<AnalyticsPeriodFilter>(() => {
    if (periodFilter) return periodFilter;
    return { mode: 'month', month: todayKey.slice(0, 7) };
  }, [periodFilter, todayKey]);

  const {
    startDay,
    endDay,
    periodTitle,
    periodSubtitle,
    chartGranularity,
    chartStartDay,
    chartEndDay,
  } = useMemo(() => {
    if (activePeriod.mode === 'day') {
      const dateStr = activePeriod.date || todayKey;
      const dmy = formatDisplayDateDMY(dateStr);
      return {
        startDay: dateStr,
        endDay: dateStr,
        periodTitle: 'Day Net Revenue',
        periodSubtitle: dmy,
        chartGranularity: 'day' as const,
        chartStartDay: shiftDayKey(dateStr, -6),
        chartEndDay: dateStr,
      };
    }
    if (activePeriod.mode === 'month') {
      const monthStr = activePeriod.month || todayKey.slice(0, 7);
      const [y, m] = monthStr.split('-').map(Number);
      const monthIdx = Math.max(0, Math.min(11, (m || 1) - 1));
      const daysInMonth = getDaysInMonth(y, monthIdx);
      const start = `${monthStr}-01`;
      const end = `${monthStr}-${String(daysInMonth).padStart(2, '0')}`;
      return {
        startDay: start,
        endDay: end,
        periodTitle: 'Month Net Revenue',
        periodSubtitle: `${FULL_MONTH_LABELS[monthIdx]} ${y}`,
        chartGranularity: 'day' as const,
        chartStartDay: start,
        chartEndDay: end,
      };
    }
    if (activePeriod.mode === 'year') {
      const yr = String(activePeriod.year || Number(todayKey.slice(0, 4)));
      const start = `${yr}-01-01`;
      const end = `${yr}-12-31`;
      return {
        startDay: start,
        endDay: end,
        periodTitle: 'Year Net Revenue',
        periodSubtitle: `Year ${yr}`,
        chartGranularity: 'month' as const,
        chartStartDay: start,
        chartEndDay: end,
      };
    }
    const rawStart = activePeriod.start || todayKey;
    const rawEnd = activePeriod.end || todayKey;
    const [low, high] = rawStart <= rawEnd ? [rawStart, rawEnd] : [rawEnd, rawStart];
    const span = diffDaysInclusive(low, high);
    const granularity: 'day' | 'month' | 'year' =
      span > 730 ? 'year' : span > 62 ? 'month' : 'day';
    return {
      startDay: low,
      endDay: high,
      periodTitle: 'Range Net Revenue',
      periodSubtitle: `${formatDisplayDateDMY(low)} – ${formatDisplayDateDMY(high)} (${span} day${span === 1 ? '' : 's'})`,
      chartGranularity: granularity,
      chartStartDay: low,
      chartEndDay: high,
    };
  }, [activePeriod, todayKey]);

  const ordersWithDhakaParts = useMemo(() => {
    return orders.map((ord) => {
      const date = parseOrderDate(ord);
      const parts = getDhakaDateParts(date);
      return { ord, parts, division: resolveOrderDivision(ord) };
    });
  }, [orders]);

  // Orders strictly inside the selected Day / Month / Year / Range (for KPIs, Divisions & Payment Channels)
  const windowedAllDivisions = useMemo(() => {
    return ordersWithDhakaParts.filter(
      ({ parts }) => parts.dayKey >= startDay && parts.dayKey <= endDay
    );
  }, [ordersWithDhakaParts, startDay, endDay]);

  const filteredEntries = useMemo(() => {
    if (selectedDivision === 'all') return windowedAllDivisions;
    const target = selectedDivision.toLowerCase();
    return windowedAllDivisions.filter((entry) => entry.division.toLowerCase() === target);
  }, [windowedAllDivisions, selectedDivision]);

  // Orders for the trend chart (equals windowed orders except Day mode, which shows a 7-day curve ending on the selected day)
  const chartEntries = useMemo(() => {
    const inChartWindow = ordersWithDhakaParts.filter(
      ({ parts }) => parts.dayKey >= chartStartDay && parts.dayKey <= chartEndDay
    );
    if (selectedDivision === 'all') return inChartWindow;
    const target = selectedDivision.toLowerCase();
    return inChartWindow.filter((entry) => entry.division.toLowerCase() === target);
  }, [ordersWithDhakaParts, chartStartDay, chartEndDay, selectedDivision]);

  const trendData = useMemo<TrendBucket[]>(() => {
    const buckets: TrendBucket[] = [];
    const bucketMap = new Map<string, TrendBucket>();

    const accumulate = (bucket: TrendBucket | undefined, ord: Order) => {
      if (!bucket) return;
      bucket.orders += 1;
      if (ord.status === 'Delivered') bucket.deliveredOrders += 1;
      if (ord.status === 'Cancelled' || ord.status === 'Returned') {
        bucket.cancelledOrders += 1;
      } else {
        bucket.revenue += Number(ord.totalAmount) || 0;
      }
    };

    if (chartGranularity === 'day') {
      let cursor = chartStartDay;
      while (cursor <= chartEndDay) {
        const d = new Date(parseUtcDayMs(cursor) + 12 * 3_600_000);
        const shortLabel = new Intl.DateTimeFormat('en-US', {
          timeZone: DHAKA_TIMEZONE,
          month: 'short',
          day: 'numeric',
        }).format(d);
        const bucket: TrendBucket = {
          key: cursor,
          label: shortLabel,
          fullLabel: `${formatDisplayDateDMY(cursor)} (BST)`,
          revenue: 0,
          orders: 0,
          deliveredOrders: 0,
          cancelledOrders: 0,
          avgOrderValue: 0,
        };
        buckets.push(bucket);
        bucketMap.set(cursor, bucket);
        cursor = shiftDayKey(cursor, 1);
      }
      for (const { ord, parts } of chartEntries) {
        accumulate(bucketMap.get(parts.dayKey), ord);
      }
    } else if (chartGranularity === 'month') {
      let cursorMonth = chartStartDay.slice(0, 7);
      const endMonth = chartEndDay.slice(0, 7);
      while (cursorMonth <= endMonth) {
        const [cy, cm] = cursorMonth.split('-').map(Number);
        const monthDate = new Date(Date.UTC(cy, (cm || 1) - 1, 15, 12, 0, 0));
        const shortLabel = new Intl.DateTimeFormat('en-US', {
          timeZone: DHAKA_TIMEZONE,
          month: 'short',
          year: '2-digit',
        }).format(monthDate);
        const fullLabel = new Intl.DateTimeFormat('en-US', {
          timeZone: DHAKA_TIMEZONE,
          month: 'long',
          year: 'numeric',
        }).format(monthDate);
        const bucket: TrendBucket = {
          key: cursorMonth,
          label: shortLabel,
          fullLabel,
          revenue: 0,
          orders: 0,
          deliveredOrders: 0,
          cancelledOrders: 0,
          avgOrderValue: 0,
        };
        buckets.push(bucket);
        bucketMap.set(cursorMonth, bucket);
        cursorMonth = shiftMonthKey(cursorMonth, 1);
      }
      for (const { ord, parts } of chartEntries) {
        accumulate(bucketMap.get(parts.monthKey), ord);
      }
    } else {
      const startYr = Number(chartStartDay.slice(0, 4));
      const endYr = Number(chartEndDay.slice(0, 4));
      for (let yr = startYr; yr <= endYr; yr++) {
        const yrKey = String(yr);
        const bucket: TrendBucket = {
          key: yrKey,
          label: yrKey,
          fullLabel: `Year ${yrKey}`,
          revenue: 0,
          orders: 0,
          deliveredOrders: 0,
          cancelledOrders: 0,
          avgOrderValue: 0,
        };
        buckets.push(bucket);
        bucketMap.set(yrKey, bucket);
      }
      for (const { ord, parts } of chartEntries) {
        accumulate(bucketMap.get(String(parts.year)), ord);
      }
    }

    for (const b of buckets) {
      const activeCount = Math.max(0, b.orders - b.cancelledOrders);
      b.revenue = Math.round(b.revenue);
      b.avgOrderValue = activeCount > 0 ? Math.round(b.revenue / activeCount) : 0;
    }

    return buckets;
  }, [chartEntries, chartGranularity, chartStartDay, chartEndDay]);

  // Period KPI summary strictly matches the active Day / Month / Year / Range filter
  const periodSummary = useMemo(() => {
    let revenue = 0;
    let totalOrders = 0;
    let delivered = 0;
    let cancelled = 0;
    let insideDhaka = 0;
    let outsideDhaka = 0;

    for (const { ord } of filteredEntries) {
      totalOrders += 1;
      if (ord.status === 'Delivered') delivered += 1;
      if (ord.status === 'Cancelled' || ord.status === 'Returned') {
        cancelled += 1;
      } else {
        revenue += Number(ord.totalAmount) || 0;
      }
      if (isInsideDhakaOrder(ord)) insideDhaka += 1;
      else outsideDhaka += 1;
    }

    revenue = Math.round(revenue);
    const activeOrders = Math.max(0, totalOrders - cancelled);
    const avgOrderValue = activeOrders > 0 ? Math.round(revenue / activeOrders) : 0;
    const deliveryRate = totalOrders > 0 ? Math.round((delivered / totalOrders) * 100) : 0;

    return {
      revenue,
      totalOrders,
      delivered,
      cancelled,
      avgOrderValue,
      deliveryRate,
      insideDhaka,
      outsideDhaka,
    };
  }, [filteredEntries]);

  const divisionMetrics = useMemo<DivisionMetric[]>(() => {
    const totals = new Map<string, { orders: number; revenue: number }>();
    for (const div of BANGLADESH_DIVISIONS) {
      totals.set(div.name, { orders: 0, revenue: 0 });
    }

    let allRevenue = 0;
    for (const { ord, division } of windowedAllDivisions) {
      const entry = totals.get(division) || { orders: 0, revenue: 0 };
      entry.orders += 1;
      if (ord.status !== 'Cancelled' && ord.status !== 'Returned') {
        const amt = Number(ord.totalAmount) || 0;
        entry.revenue += amt;
        allRevenue += amt;
      }
      totals.set(division, entry);
    }

    const totalOrderCount = windowedAllDivisions.length;
    return Array.from(totals.entries())
      .map(([division, val]) => {
        const sharePct =
          allRevenue > 0
            ? Math.round((val.revenue / allRevenue) * 100)
            : totalOrderCount > 0
            ? Math.round((val.orders / totalOrderCount) * 100)
            : 0;
        return {
          division,
          orders: val.orders,
          revenue: Math.round(val.revenue),
          sharePct,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);
  }, [windowedAllDivisions]);

  const topDivision = useMemo(() => {
    return divisionMetrics.find((d) => d.orders > 0) || null;
  }, [divisionMetrics]);

  const paymentSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { ord } of filteredEntries) {
      const method = String(ord.paymentMethod || 'COD').trim();
      counts.set(method, (counts.get(method) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [filteredEntries]);

  const axisTextColor = isDarkMode ? '#a3a3a3' : '#64748b';
  const gridStrokeColor = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const revenueStrokeColor = isDarkMode ? '#60a5fa' : '#2563eb';
  const ordersBarColor = isDarkMode ? '#34d399' : '#10b981';

  const hasChartActivity = chartEntries.length > 0;

  return (
    <section
      aria-label="Bangladesh Revenue and Sales Analytics"
      className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-6"
    >
      {/* Header & Division Filter (Period is controlled by Purchase, Sales & Profit / Loss above) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-neutral-800 pb-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-neutral-100 tracking-tight">
              Bangladesh Revenue &amp; Sales Analytics
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>BDT (৳) order trends</span>
              <span aria-hidden="true">·</span>
              <span>Asia/Dhaka (BST)</span>
              <span aria-hidden="true">·</span>
              <span>
                {selectedDivision === 'all' ? 'All 8 Divisions' : `${selectedDivision} Division`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-blue-700 dark:text-neutral-200">
                {periodSubtitle}
              </span>
            </p>
          </div>
        </div>

        {/* Division Selector */}
        <div className="flex items-center shrink-0">
          <select
            aria-label="Filter analytics by Bangladesh division"
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(e.target.value)}
            className="py-2 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer whitespace-nowrap shrink-0"
          >
            <option value="all">All Bangladesh (8 Divisions)</option>
            {BANGLADESH_DIVISIONS.map((div) => (
              <option key={div.id} value={div.name}>
                {div.name} Division
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 border-b border-slate-100 dark:border-neutral-800">
        <div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            {periodTitle}
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-1 block">
            {formatBDT(periodSummary.revenue)}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 block tabular-nums">
            {periodSubtitle} · excl. cancelled
          </span>
        </div>

        <div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            Period Order Volume
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-1 block">
            {periodSummary.totalOrders}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 block tabular-nums">
            {periodSummary.delivered} delivered · {periodSummary.deliveryRate}% fulfillment
          </span>
        </div>

        <div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            Avg. Order Value
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-1 block">
            {formatBDT(periodSummary.avgOrderValue)}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 block tabular-nums">
            Inside Dhaka: {periodSummary.insideDhaka} · Outside: {periodSummary.outsideDhaka}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            Top Region in Bangladesh
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-neutral-100 mt-1 block truncate">
            {topDivision ? topDivision.division : 'No Orders Yet'}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 block tabular-nums">
            {topDivision
              ? `${formatBDT(topDivision.revenue)} · ${topDivision.sharePct}% of sales`
              : 'Awaiting regional checkout data'}
          </span>
        </div>
      </div>

      {/* Charts Grid: Primary Trend Chart (8 cols) + Regional Division Breakdown (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Main Revenue & Order Volume Composed Chart */}
        <div className="xl:col-span-8 min-w-0 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 dark:bg-blue-400 inline-block" />
                Revenue (BDT ৳)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 dark:bg-emerald-400 inline-block" />
                Orders Count
              </span>
            </div>

            {selectedDivision !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedDivision('all')}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-neutral-200 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Show All Divisions</span>
              </button>
            )}
          </div>

          <div className="relative w-full h-[290px]">
            <ResponsiveContainer width="100%" height={290}>
              <ComposedChart
                data={trendData}
                margin={{ top: 10, right: 8, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="bdRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={revenueStrokeColor} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={revenueStrokeColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridStrokeColor}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: gridStrokeColor }}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={formatCompactBDT}
                  tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <YAxis
                  yAxisId="orders"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                />
                <Tooltip content={<TrendTooltip />} />
                <Bar
                  yAxisId="orders"
                  dataKey="orders"
                  name="Orders"
                  fill={ordersBarColor}
                  fillOpacity={0.82}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (৳)"
                  stroke={revenueStrokeColor}
                  strokeWidth={2.5}
                  fill="url(#bdRevenueGradient)"
                  activeDot={{ r: 5, strokeWidth: 2, fill: revenueStrokeColor }}
                />
              </ComposedChart>
            </ResponsiveContainer>

            {!hasChartActivity && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
                <div className="pointer-events-auto max-w-sm rounded-2xl bg-white/95 dark:bg-neutral-900/95 border border-slate-200 dark:border-neutral-700 px-4 py-3.5 text-center shadow-sm backdrop-blur-xs space-y-2">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-neutral-100">
                    <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>No orders recorded in this period</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 leading-relaxed">
                    Change the Day, Month, Year, or Range in Purchase, Sales &amp; Profit / Loss above to inspect another period.
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    {selectedDivision !== 'all' ? (
                      <button
                        type="button"
                        onClick={() => setSelectedDivision('all')}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Reset Division Filter
                      </button>
                    ) : (
                      onViewAllOrders && (
                        <button
                          type="button"
                          onClick={onViewAllOrders}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Open Orders Management</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bangladesh 8-Division Sales Distribution */}
        <div className="xl:col-span-4 min-w-0 flex flex-col justify-between xl:border-l border-slate-100 dark:border-neutral-800 xl:pl-6 pt-4 xl:pt-0 border-t xl:border-t-0">
          <div className="space-y-1 mb-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-slate-800 dark:text-neutral-100 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Sales by BD Division</span>
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                Click bar to filter
              </span>
            </div>
          </div>

          <div className="w-full h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={divisionMetrics}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke={gridStrokeColor}
                />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="division"
                  width={84}
                  tick={{ fill: axisTextColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<DivisionTooltip />} />
                <Bar
                  dataKey="revenue"
                  radius={[0, 5, 5, 0]}
                  barSize={14}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const divName = (entry as { payload?: DivisionMetric })?.payload?.division;
                    if (!divName) return;
                    setSelectedDivision((prev) => (prev === divName ? 'all' : divName));
                  }}
                >
                  {divisionMetrics.map((entry) => {
                    const isFocused =
                      selectedDivision === 'all' ||
                      selectedDivision.toLowerCase() === entry.division.toLowerCase();
                    return (
                      <Cell
                        key={entry.division}
                        className="cursor-pointer"
                        fill={
                          isFocused
                            ? revenueStrokeColor
                            : isDarkMode
                            ? '#404040'
                            : '#cbd5e1'
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Payment Channel Share Footer */}
          <div className="pt-3 mt-2 border-t border-slate-100 dark:border-neutral-800 space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
              Payment Channels ({filteredEntries.length} orders)
            </span>
            {paymentSummary.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                COD · bKash · Nagad · Rocket · Card breakdown appears once orders arrive.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-neutral-300 tabular-nums">
                {paymentSummary.map(([method, count], idx) => (
                  <React.Fragment key={method}>
                    {idx > 0 && (
                      <span className="text-slate-300 dark:text-neutral-600" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>
                      <strong className="font-bold text-slate-900 dark:text-neutral-100">
                        {method}
                      </strong>{' '}
                      ({count})
                    </span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
