import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Receipt,
  Package,
  Lock,
  Save,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  X,
} from 'lucide-react';
import { Order, Product } from '../../types';
import { formatBDT } from '../../data/bangladeshData';
import { getOrderPlacedTimeMs } from '../../utils';
import { extractFriendlyFirestoreError } from '../../lib/firebase';
import {
  BusinessExpenseRecord,
  getDhakaDateStringFromMs,
  getTodayDhakaDateString,
  normalizeSkuKey,
  ProductCostRecord,
  saveProductCostToFirestore,
} from '../../lib/adminFinance';

type BreakdownMode = 'day' | 'month' | 'year' | 'range';

export type AnalyticsPeriodFilter =
  | { mode: 'day'; date: string }
  | { mode: 'month'; month: string }
  | { mode: 'year'; year: number }
  | { mode: 'range'; start: string; end: string };

interface ProfitLossAnalyticsProps {
  orders: Order[];
  products: Product[];
  productCosts: Record<string, ProductCostRecord>;
  expenses: BusinessExpenseRecord[];
  isDarkMode?: boolean;
  onPeriodChange?: (period: AnalyticsPeriodFilter) => void;
}

interface PeriodBucket {
  key: string;
  label: string;
  sales: number;
  purchases: number;
  expenses: number;
  profit: number;
  ordersCount: number;
  restockLogged: number;
}

interface SoldProductCostRow {
  key: string;
  productId: string;
  sku?: string;
  name: string;
  qty: number;
  salesTotal: number;
  unitCost: number | null;
  costSource: 'productCosts' | 'expense' | 'missing';
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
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

function getOrderRevenue(order: Order): number {
  const subtotal = Number(order.subtotal) || 0;
  const discount = Number(order.discount) || 0;
  const deliveryCharge = Math.max(0, Number(order.deliveryCharge) || 0);
  const combined = subtotal - discount + deliveryCharge;
  if (combined > 0) return Math.round(combined * 100) / 100;
  return Math.max(0, Number(order.totalAmount) || 0);
}

function getProductTotalStock(product: Product): number {
  if (Array.isArray(product.colors) && product.colors.length > 0) {
    const allHaveStock = product.colors.every(
      (c) => typeof c.stock === 'number' && Number.isFinite(c.stock)
    );
    if (allHaveStock) {
      return product.colors.reduce(
        (sum, c) => sum + Math.max(0, Math.floor(Number(c.stock) || 0)),
        0
      );
    }
  }
  return Math.max(0, Math.floor(Number(product.stock) || 0));
}

function formatShortBDT(val: number): string {
  const abs = Math.abs(val);
  const prefix = val < 0 ? '-' : '';
  if (abs >= 100000) return `${prefix}৳${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${prefix}৳${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `${prefix}৳${Math.round(abs)}`;
}

function shiftDay(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function shiftMonth(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

function parseUtcDayMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
}

function diffDaysInclusive(startStr: string, endStr: string): number {
  return Math.max(1, Math.floor((parseUtcDayMs(endStr) - parseUtcDayMs(startStr)) / 86_400_000) + 1);
}

function formatDisplayDateDMY(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export const ProfitLossAnalytics: React.FC<ProfitLossAnalyticsProps> = ({
  orders,
  products,
  productCosts,
  expenses,
  isDarkMode = false,
  onPeriodChange,
}) => {
  const todayStr = useMemo(() => getTodayDhakaDateString(), []);
  const [mode, setMode] = useState<BreakdownMode>('month');
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(todayStr.slice(0, 7));
  const [selectedYear, setSelectedYear] = useState<number>(Number(todayStr.slice(0, 4)));
  const [rangeStart, setRangeStart] = useState<string>(`${todayStr.slice(0, 7)}-01`);
  const [rangeEnd, setRangeEnd] = useState<string>(todayStr);

  const { normalizedRangeStart, normalizedRangeEnd, rangeSpanDays } = useMemo(() => {
    const start = rangeStart || todayStr;
    const end = rangeEnd || todayStr;
    const [low, high] = start <= end ? [start, end] : [end, start];
    return {
      normalizedRangeStart: low,
      normalizedRangeEnd: high,
      rangeSpanDays: diffDaysInclusive(low, high),
    };
  }, [rangeStart, rangeEnd, todayStr]);

  const rangeBucketGranularity = useMemo<'day' | 'month' | 'year'>(() => {
    if (rangeSpanDays > 730) return 'year';
    if (rangeSpanDays > 62) return 'month';
    return 'day';
  }, [rangeSpanDays]);

  useEffect(() => {
    if (!onPeriodChange) return;
    if (mode === 'day') {
      onPeriodChange({ mode: 'day', date: selectedDay });
    } else if (mode === 'month') {
      onPeriodChange({ mode: 'month', month: selectedMonth });
    } else if (mode === 'year') {
      onPeriodChange({ mode: 'year', year: selectedYear });
    } else {
      onPeriodChange({
        mode: 'range',
        start: normalizedRangeStart,
        end: normalizedRangeEnd,
      });
    }
  }, [
    mode,
    selectedDay,
    selectedMonth,
    selectedYear,
    normalizedRangeStart,
    normalizedRangeEnd,
    onPeriodChange,
  ]);

  // Expandable Purchase Cost (Sold) panel state
  const [showCostBreakdown, setShowCostBreakdown] = useState(false);
  const [costPanelTab, setCostPanelTab] = useState<'all-products' | 'sold-items'>('all-products');
  const [costProductSearch, setCostProductSearch] = useState('');
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [savingCostKey, setSavingCostKey] = useState<string | null>(null);
  const [costFeedback, setCostFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fast ID/SKU/name lookup + fallback to latest linked "Product Purchase" expense unit cost
  const productCostLookup = useMemo(() => {
    const byId: Record<string, { price: number; source: 'productCosts' | 'expense' }> = {};
    const bySku: Record<string, { price: number; source: 'productCosts' | 'expense' }> = {};
    const byName: Record<string, { price: number; source: 'productCosts' | 'expense' }> = {};

    // 1. Authoritative private productCosts (only positive prices count as configured)
    Object.entries(productCosts).forEach(([pid, rec]) => {
      const price = Number(rec.purchasePrice) || 0;
      if (price <= 0) return;
      const entry = { price, source: 'productCosts' as const };
      byId[pid] = entry;
      const normSku = normalizeSkuKey(rec.sku);
      if (normSku) bySku[normSku] = entry;
      if (rec.productName) byName[rec.productName.toLowerCase().trim()] = entry;
    });

    // 2. Fallback from "Product Purchase" expenses linked to a productId (already sorted newest first)
    expenses.forEach((exp) => {
      if (exp.category !== 'Product Purchase' || !exp.productId) return;
      if (byId[exp.productId] !== undefined) return;
      const unit =
        typeof exp.unitCost === 'number' && Number.isFinite(exp.unitCost) && exp.unitCost > 0
          ? exp.unitCost
          : typeof exp.quantity === 'number' &&
            Number.isFinite(exp.quantity) &&
            exp.quantity > 0 &&
            exp.amount > 0
          ? Math.round((exp.amount / exp.quantity) * 100) / 100
          : 0;
      if (unit > 0) {
        byId[exp.productId] = { price: unit, source: 'expense' };
      }
    });

    // 3. Bridge SKU & product titles from live catalog so older orders match cleanly
    products.forEach((p) => {
      const matched = byId[p.id];
      if (!matched) return;
      const normSku = normalizeSkuKey(p.sku);
      if (normSku && bySku[normSku] === undefined) {
        bySku[normSku] = matched;
      }
      if (p.name && byName[p.name.toLowerCase().trim()] === undefined) {
        byName[p.name.toLowerCase().trim()] = matched;
      }
      if (p.nameBn && byName[p.nameBn.toLowerCase().trim()] === undefined) {
        byName[p.nameBn.toLowerCase().trim()] = matched;
      }
    });

    const resolve = (item: { productId?: string; sku?: string; name?: string }) => {
      if (item.productId && byId[item.productId] !== undefined) {
        return byId[item.productId];
      }
      const normSku = normalizeSkuKey(item.sku);
      if (normSku && bySku[normSku] !== undefined) {
        return bySku[normSku];
      }
      if (item.name) {
        const lowerName = item.name.toLowerCase().trim();
        if (byName[lowerName] !== undefined) {
          return byName[lowerName];
        }
      }
      return undefined;
    };

    return { resolve };
  }, [productCosts, products, expenses]);

  const deliveredOrdersWithDates = useMemo(() => {
    return orders
      .filter((ord) => ord.status === 'Delivered')
      .map((ord) => {
        const ms = getOrderPlacedTimeMs(ord);
        const dateStr = ms ? getDhakaDateStringFromMs(ms) : todayStr;
        const revenue = getOrderRevenue(ord);
        const deliveryCharge = Math.max(0, Number(ord.deliveryCharge) || 0);
        let purchaseCost = 0;
        let missingCostItems = 0;

        (ord.items || []).forEach((item) => {
          const qty = Math.max(0, Number(item.quantity) || 0);
          const resolved = productCostLookup.resolve(item);
          if (resolved !== undefined) {
            purchaseCost += qty * resolved.price;
          } else {
            missingCostItems += qty;
          }
        });

        return {
          ord,
          dateStr,
          revenue,
          deliveryCharge,
          purchaseCost,
          missingCostItems,
        };
      });
  }, [orders, productCostLookup, todayStr]);

  const allOrdersWithDates = useMemo(() => {
    return orders.map((ord) => {
      const ms = getOrderPlacedTimeMs(ord);
      const dateStr = ms ? getDhakaDateStringFromMs(ms) : todayStr;
      return { ord, dateStr };
    });
  }, [orders, todayStr]);

  const periodOrderStats = useMemo(() => {
    let total = 0;
    let pending = 0;
    let delivered = 0;
    const yearStr = String(selectedYear);

    allOrdersWithDates.forEach(({ ord, dateStr }) => {
      const inPeriod =
        mode === 'day'
          ? dateStr === selectedDay
          : mode === 'month'
          ? dateStr.startsWith(selectedMonth)
          : mode === 'range'
          ? dateStr >= normalizedRangeStart && dateStr <= normalizedRangeEnd
          : dateStr.startsWith(yearStr);
      if (!inPeriod) return;
      total += 1;
      if (ord.status === 'Pending') pending += 1;
      if (ord.status === 'Delivered') delivered += 1;
    });

    return {
      total,
      pending,
      delivered,
      deliveryRatePct: total > 0 ? Math.round((delivered / total) * 100) : 0,
    };
  }, [allOrdersWithDates, mode, selectedDay, selectedMonth, selectedYear, normalizedRangeStart, normalizedRangeEnd]);

  const availableYears = useMemo(() => {
    const years = new Set<number>([Number(todayStr.slice(0, 4))]);
    allOrdersWithDates.forEach((entry) => {
      years.add(Number(entry.dateStr.slice(0, 4)));
    });
    expenses.forEach((exp) => {
      years.add(Number(exp.date.slice(0, 4)));
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [allOrdersWithDates, expenses, todayStr]);

  const { summary, buckets, periodLabel, missingCostCount } = useMemo(() => {
    const addToBucket = (
      map: Map<string, PeriodBucket>,
      key: string,
      label: string,
      salesDelta: number,
      purchaseDelta: number,
      expenseDelta: number,
      restockDelta: number,
      ordersDelta: number
    ) => {
      const existing = map.get(key) || {
        key,
        label,
        sales: 0,
        purchases: 0,
        expenses: 0,
        profit: 0,
        ordersCount: 0,
        restockLogged: 0,
      };
      existing.sales += salesDelta;
      existing.purchases += purchaseDelta;
      existing.expenses += expenseDelta;
      existing.restockLogged += restockDelta;
      existing.ordersCount += ordersDelta;
      existing.profit = existing.sales - existing.purchases - existing.expenses;
      map.set(key, existing);
    };

    const bucketMap = new Map<string, PeriodBucket>();
    let label = '';
    let salesTotal = 0;
    let deliveryChargesTotal = 0;
    let purchaseTotal = 0;
    let expenseTotal = 0;
    let restockTotal = 0;
    let ordersCountTotal = 0;
    let missingCount = 0;

    if (mode === 'day') {
      const [y, m, d] = selectedDay.split('-').map(Number);
      label = `${d} ${FULL_MONTH_LABELS[(m || 1) - 1]} ${y}`;
      // Show 7-day window ending on selectedDay in chart & table
      for (let i = -6; i <= 0; i++) {
        const dayKey = shiftDay(selectedDay, i);
        const [, mm, dd] = dayKey.split('-').map(Number);
        addToBucket(bucketMap, dayKey, `${dd} ${MONTH_LABELS[(mm || 1) - 1]}`, 0, 0, 0, 0, 0);
      }

      deliveredOrdersWithDates.forEach((entry) => {
        if (bucketMap.has(entry.dateStr)) {
          addToBucket(bucketMap, entry.dateStr, '', entry.revenue, entry.purchaseCost, 0, 0, 1);
        }
        if (entry.dateStr === selectedDay) {
          salesTotal += entry.revenue;
          deliveryChargesTotal += entry.deliveryCharge;
          purchaseTotal += entry.purchaseCost;
          ordersCountTotal += 1;
          missingCount += entry.missingCostItems;
        }
      });

      expenses.forEach((exp) => {
        const isRestock = exp.category === 'Product Purchase';
        if (bucketMap.has(exp.date)) {
          addToBucket(
            bucketMap,
            exp.date,
            '',
            0,
            0,
            isRestock ? 0 : exp.amount,
            isRestock ? exp.amount : 0,
            0
          );
        }
        if (exp.date === selectedDay) {
          if (isRestock) {
            restockTotal += exp.amount;
          } else {
            expenseTotal += exp.amount;
          }
        }
      });
    } else if (mode === 'month') {
      const [y, m] = selectedMonth.split('-').map(Number);
      const monthIdx = (m || 1) - 1;
      label = `${FULL_MONTH_LABELS[monthIdx]} ${y}`;
      const daysCount = getDaysInMonth(y, monthIdx);

      for (let day = 1; day <= daysCount; day++) {
        const dayKey = `${selectedMonth}-${String(day).padStart(2, '0')}`;
        addToBucket(bucketMap, dayKey, `${day}`, 0, 0, 0, 0, 0);
      }

      deliveredOrdersWithDates.forEach((entry) => {
        if (entry.dateStr.startsWith(selectedMonth)) {
          addToBucket(bucketMap, entry.dateStr, '', entry.revenue, entry.purchaseCost, 0, 0, 1);
          salesTotal += entry.revenue;
          deliveryChargesTotal += entry.deliveryCharge;
          purchaseTotal += entry.purchaseCost;
          ordersCountTotal += 1;
          missingCount += entry.missingCostItems;
        }
      });

      expenses.forEach((exp) => {
        if (exp.date.startsWith(selectedMonth)) {
          const isRestock = exp.category === 'Product Purchase';
          addToBucket(
            bucketMap,
            exp.date,
            '',
            0,
            0,
            isRestock ? 0 : exp.amount,
            isRestock ? exp.amount : 0,
            0
          );
          if (isRestock) {
            restockTotal += exp.amount;
          } else {
            expenseTotal += exp.amount;
          }
        }
      });
    } else if (mode === 'range') {
      label = `${formatDisplayDateDMY(normalizedRangeStart)} – ${formatDisplayDateDMY(normalizedRangeEnd)} (${rangeSpanDays} day${rangeSpanDays === 1 ? '' : 's'})`;

      if (rangeBucketGranularity === 'day') {
        let cursor = normalizedRangeStart;
        while (cursor <= normalizedRangeEnd) {
          const [, mm, dd] = cursor.split('-').map(Number);
          addToBucket(bucketMap, cursor, `${dd} ${MONTH_LABELS[(mm || 1) - 1]}`, 0, 0, 0, 0, 0);
          cursor = shiftDay(cursor, 1);
        }
      } else if (rangeBucketGranularity === 'month') {
        let cursorMonth = normalizedRangeStart.slice(0, 7);
        const endMonth = normalizedRangeEnd.slice(0, 7);
        while (cursorMonth <= endMonth) {
          const [cy, cm] = cursorMonth.split('-').map(Number);
          addToBucket(bucketMap, cursorMonth, `${MONTH_LABELS[(cm || 1) - 1]} ${String(cy).slice(-2)}`, 0, 0, 0, 0, 0);
          cursorMonth = shiftMonth(cursorMonth, 1);
        }
      } else {
        const startYr = Number(normalizedRangeStart.slice(0, 4));
        const endYr = Number(normalizedRangeEnd.slice(0, 4));
        for (let yr = startYr; yr <= endYr; yr++) {
          const yrKey = String(yr);
          addToBucket(bucketMap, yrKey, yrKey, 0, 0, 0, 0, 0);
        }
      }

      const toBucketKey = (dateStr: string) => {
        if (rangeBucketGranularity === 'year') return dateStr.slice(0, 4);
        if (rangeBucketGranularity === 'month') return dateStr.slice(0, 7);
        return dateStr;
      };

      deliveredOrdersWithDates.forEach((entry) => {
        if (entry.dateStr >= normalizedRangeStart && entry.dateStr <= normalizedRangeEnd) {
          addToBucket(bucketMap, toBucketKey(entry.dateStr), '', entry.revenue, entry.purchaseCost, 0, 0, 1);
          salesTotal += entry.revenue;
          deliveryChargesTotal += entry.deliveryCharge;
          purchaseTotal += entry.purchaseCost;
          ordersCountTotal += 1;
          missingCount += entry.missingCostItems;
        }
      });

      expenses.forEach((exp) => {
        if (exp.date >= normalizedRangeStart && exp.date <= normalizedRangeEnd) {
          const isRestock = exp.category === 'Product Purchase';
          addToBucket(
            bucketMap,
            toBucketKey(exp.date),
            '',
            0,
            0,
            isRestock ? 0 : exp.amount,
            isRestock ? exp.amount : 0,
            0
          );
          if (isRestock) {
            restockTotal += exp.amount;
          } else {
            expenseTotal += exp.amount;
          }
        }
      });
    } else {
      const yearStr = String(selectedYear);
      label = `Year ${yearStr}`;
      for (let m = 1; m <= 12; m++) {
        const mKey = `${yearStr}-${String(m).padStart(2, '0')}`;
        addToBucket(bucketMap, mKey, MONTH_LABELS[m - 1], 0, 0, 0, 0, 0);
      }

      deliveredOrdersWithDates.forEach((entry) => {
        if (entry.dateStr.startsWith(yearStr)) {
          const mKey = entry.dateStr.slice(0, 7);
          addToBucket(bucketMap, mKey, '', entry.revenue, entry.purchaseCost, 0, 0, 1);
          salesTotal += entry.revenue;
          deliveryChargesTotal += entry.deliveryCharge;
          purchaseTotal += entry.purchaseCost;
          ordersCountTotal += 1;
          missingCount += entry.missingCostItems;
        }
      });

      expenses.forEach((exp) => {
        if (exp.date.startsWith(yearStr)) {
          const mKey = exp.date.slice(0, 7);
          const isRestock = exp.category === 'Product Purchase';
          addToBucket(
            bucketMap,
            mKey,
            '',
            0,
            0,
            isRestock ? 0 : exp.amount,
            isRestock ? exp.amount : 0,
            0
          );
          if (isRestock) {
            restockTotal += exp.amount;
          } else {
            expenseTotal += exp.amount;
          }
        }
      });
    }

    const profitTotal = salesTotal - purchaseTotal - expenseTotal;
    return {
      periodLabel: label,
      missingCostCount: missingCount,
      summary: {
        sales: salesTotal,
        deliveryCharges: deliveryChargesTotal,
        purchases: purchaseTotal,
        expenses: expenseTotal,
        restockLogged: restockTotal,
        profit: profitTotal,
        ordersCount: ordersCountTotal,
        marginPct: salesTotal > 0 ? Math.round((profitTotal / salesTotal) * 1000) / 10 : 0,
      },
      buckets: Array.from(bucketMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
    };
  }, [
    deliveredOrdersWithDates,
    expenses,
    mode,
    selectedDay,
    selectedMonth,
    selectedYear,
    normalizedRangeStart,
    normalizedRangeEnd,
    rangeSpanDays,
    rangeBucketGranularity,
  ]);

  // Sold product rows for the currently selected period (for the interactive Purchase Cost panel)
  const soldProductRows = useMemo<SoldProductCostRow[]>(() => {
    const map = new Map<string, SoldProductCostRow>();
    const matchesPeriod = (dateStr: string) => {
      if (mode === 'day') return dateStr === selectedDay;
      if (mode === 'month') return dateStr.startsWith(selectedMonth);
      if (mode === 'range') return dateStr >= normalizedRangeStart && dateStr <= normalizedRangeEnd;
      return dateStr.startsWith(String(selectedYear));
    };

    deliveredOrdersWithDates.forEach((entry) => {
      if (!matchesPeriod(entry.dateStr)) return;
      (entry.ord.items || []).forEach((item) => {
        const qty = Math.max(0, Number(item.quantity) || 0);
        if (qty <= 0) return;

        // Match live catalog product if available so we save under canonical productId
        const normSku = normalizeSkuKey(item.sku);
        const catalogMatch =
          products.find((p) => item.productId && p.id === item.productId) ||
          products.find((p) => normSku && normalizeSkuKey(p.sku) === normSku) ||
          products.find(
            (p) =>
              item.name &&
              (p.name.toLowerCase().trim() === item.name.toLowerCase().trim() ||
                (p.nameBn && p.nameBn.toLowerCase().trim() === item.name.toLowerCase().trim()))
          );

        const canonicalId = catalogMatch?.id || item.productId || item.sku || item.name || 'unknown';
        const resolved = productCostLookup.resolve({
          productId: canonicalId,
          sku: item.sku || catalogMatch?.sku,
          name: item.name || catalogMatch?.name,
        });

        const existing = map.get(canonicalId);
        const lineSales = (Number(item.price) || 0) * qty;
        if (existing) {
          existing.qty += qty;
          existing.salesTotal += lineSales;
        } else {
          map.set(canonicalId, {
            key: canonicalId,
            productId: canonicalId,
            sku: item.sku || catalogMatch?.sku,
            name: catalogMatch?.name || item.name || canonicalId,
            qty,
            salesTotal: lineSales,
            unitCost: resolved ? resolved.price : null,
            costSource: resolved ? resolved.source : 'missing',
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.costSource === 'missing' && b.costSource !== 'missing') return -1;
      if (a.costSource !== 'missing' && b.costSource === 'missing') return 1;
      return b.salesTotal - a.salesTotal;
    });
  }, [
    deliveredOrdersWithDates,
    mode,
    selectedDay,
    selectedMonth,
    selectedYear,
    normalizedRangeStart,
    normalizedRangeEnd,
    products,
    productCostLookup,
  ]);

  // All Products Purchase Cost (Total Stock × Purchase Price) rows & total across the full catalog
  const { allProductsCostRows, allProductsPurchaseTotal, allProductsPricedCount } = useMemo(() => {
    let total = 0;
    let pricedCount = 0;
    const rows = products.map((p) => {
      const resolved = productCostLookup.resolve({
        productId: p.id,
        sku: p.sku,
        name: p.name,
      });
      const stock = getProductTotalStock(p);
      const unitCost = resolved ? resolved.price : null;
      const stockCostTotal =
        unitCost !== null && unitCost > 0 ? Math.round(stock * unitCost * 100) / 100 : 0;
      if (unitCost !== null && unitCost > 0) {
        total += stockCostTotal;
        pricedCount += 1;
      }
      return {
        key: p.id,
        productId: p.id,
        sku: p.sku,
        name: p.name,
        stock,
        salePrice: Math.max(0, Number(p.discountPrice) || Number(p.regularPrice) || 0),
        unitCost,
        stockCostTotal,
        costSource: resolved ? resolved.source : ('missing' as const),
      };
    });

    rows.sort((a, b) => {
      const aHas = a.unitCost !== null && a.unitCost > 0;
      const bHas = b.unitCost !== null && b.unitCost > 0;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      return a.name.localeCompare(b.name);
    });

    return {
      allProductsCostRows: rows,
      allProductsPurchaseTotal: Math.round(total * 100) / 100,
      allProductsPricedCount: pricedCount,
    };
  }, [products, productCostLookup]);

  const filteredAllProductsCostRows = useMemo(() => {
    const q = costProductSearch.trim().toLowerCase();
    if (!q) return allProductsCostRows;
    return allProductsCostRows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        (row.sku || '').toLowerCase().includes(q) ||
        row.productId.toLowerCase().includes(q)
    );
  }, [allProductsCostRows, costProductSearch]);

  const handleSaveSoldItemCost = async (row: {
    key: string;
    productId: string;
    sku?: string;
    name: string;
    unitCost: number | null;
  }) => {
    const raw = costDrafts[row.key];
    const parsed = raw !== undefined ? Number(raw) : Number(row.unitCost ?? 0);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setCostFeedback({ type: 'error', text: 'Please enter a valid non-negative purchase price.' });
      return;
    }
    setSavingCostKey(row.key);
    setCostFeedback(null);
    try {
      await saveProductCostToFirestore({
        productId: row.productId,
        sku: row.sku,
        productName: row.name,
        purchasePrice: parsed,
        exists: Boolean(productCosts[row.productId]),
      });
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[row.key];
        return next;
      });
      setCostFeedback({
        type: 'success',
        text: `Saved purchase price (${formatBDT(parsed)}) for "${row.name}".`,
      });
    } catch (err) {
      setCostFeedback({
        type: 'error',
        text: extractFriendlyFirestoreError(err, 'Failed to save purchase price.'),
      });
    } finally {
      setSavingCostKey(null);
    }
  };

  // For table view, show only rows with activity (or all 12 months in year mode / 7 days in day mode)
  const tableRows = useMemo(() => {
    if (mode === 'month' || mode === 'range') {
      const nonEmpty = buckets.filter(
        (b) => b.sales > 0 || b.purchases > 0 || b.expenses > 0 || b.restockLogged > 0
      );
      return nonEmpty.length > 0 ? nonEmpty.slice().reverse() : buckets.slice(-7).reverse();
    }
    if (mode === 'day') {
      return buckets.slice().reverse();
    }
    return buckets;
  }, [buckets, mode]);

  const handlePrev = () => {
    if (mode === 'day') setSelectedDay((prev) => shiftDay(prev, -1));
    else if (mode === 'month') setSelectedMonth((prev) => shiftMonth(prev, -1));
    else if (mode === 'range') {
      setRangeStart(shiftDay(normalizedRangeStart, -rangeSpanDays));
      setRangeEnd(shiftDay(normalizedRangeEnd, -rangeSpanDays));
    } else setSelectedYear((prev) => prev - 1);
  };

  const handleNext = () => {
    if (mode === 'day') setSelectedDay((prev) => shiftDay(prev, 1));
    else if (mode === 'month') setSelectedMonth((prev) => shiftMonth(prev, 1));
    else if (mode === 'range') {
      setRangeStart(shiftDay(normalizedRangeStart, rangeSpanDays));
      setRangeEnd(shiftDay(normalizedRangeEnd, rangeSpanDays));
    } else setSelectedYear((prev) => prev + 1);
  };

  const isProfit = summary.profit >= 0;

  return (
    <section className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-5">
      {/* Header & Day / Month / Year Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-neutral-100">
              Purchase, Sales &amp; Profit / Loss
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60">
              <Lock className="w-3 h-3" />
              Admin Only
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            Breakdown for <span className="font-bold text-slate-700 dark:text-neutral-200">{periodLabel}</span> · Product Sales counts delivered orders only
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Day / Month / Year / Date Range Tabs */}
          <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700">
            {([
              { id: 'day', label: 'Day' },
              { id: 'month', label: 'Month' },
              { id: 'year', label: 'Year' },
              { id: 'range', label: 'Range' },
            ] as { id: BreakdownMode; label: string }[]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  mode === opt.id
                    ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs'
                    : 'text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Date Selector */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-1.5 py-1 max-w-full">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 cursor-pointer shrink-0"
              aria-label={`Previous ${mode === 'range' ? 'date range' : mode}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400 ml-0.5 shrink-0" />
            {mode === 'day' && (
              <input
                type="date"
                value={selectedDay}
                onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 dark:[color-scheme:dark] focus:outline-none px-1 cursor-pointer"
                aria-label="Select date"
              />
            )}
            {mode === 'month' && (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 dark:[color-scheme:dark] focus:outline-none px-1 cursor-pointer"
                aria-label="Select month"
              />
            )}
            {mode === 'year' && (
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none px-1.5 cursor-pointer"
                aria-label="Select year"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-white dark:bg-neutral-900">
                    {yr}
                  </option>
                ))}
              </select>
            )}
            {mode === 'range' && (
              <div className="flex flex-wrap items-center gap-1.5 px-1">
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => e.target.value && setRangeStart(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 dark:[color-scheme:dark] focus:outline-none cursor-pointer"
                  aria-label="Start date"
                />
                <span className="text-[11px] font-bold text-slate-400 dark:text-neutral-500">to</span>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => e.target.value && setRangeEnd(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 dark:[color-scheme:dark] focus:outline-none cursor-pointer"
                  aria-label="End date"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 cursor-pointer shrink-0"
              aria-label={`Next ${mode === 'range' ? 'date range' : mode}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 6 Summary KPI Cards (Day / Month / Year) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {/* Total Orders (Day / Month / Year) */}
        <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
              Total Orders
            </span>
            <span className="text-xl font-extrabold text-indigo-950 dark:text-white tabular-nums mt-0.5 block">
              {periodOrderStats.total}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium block mt-0.5">
              {periodOrderStats.pending} Pending Action
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        {/* Delivered Success (Day / Month / Year) */}
        <div className="p-4 rounded-2xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/50 dark:bg-teal-950/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 block">
              Delivered Success
            </span>
            <span className="text-xl font-extrabold text-teal-950 dark:text-white tabular-nums mt-0.5 block">
              {periodOrderStats.delivered}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium block mt-0.5">
              {periodOrderStats.total > 0
                ? `Fulfilled · ${periodOrderStats.deliveryRatePct}% rate`
                : 'Fulfilled Orders'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Sales */}
        <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">
              Product Sales
            </span>
            <span className="text-xl font-extrabold text-blue-950 dark:text-white tabular-nums mt-0.5 block">
              {formatBDT(summary.sales)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium block mt-0.5">
              {summary.ordersCount} delivered order{summary.ordersCount === 1 ? '' : 's'}
              {summary.deliveryCharges > 0
                ? ` · incl. ${formatBDT(summary.deliveryCharges)} delivery`
                : ''}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        {/* Product Purchases — shows All Products total (Total Stock × Purchase Price) */}
        <button
          type="button"
          onClick={() => setShowCostBreakdown((prev) => !prev)}
          title={`All Products Total (Stock × Purchase Price): ${formatBDT(allProductsPurchaseTotal)} | Sold cost (${periodLabel}): ${formatBDT(summary.purchases)}`}
          className={`text-left p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500/30 ${
            showCostBreakdown
              ? 'border-amber-500 bg-amber-100/70 dark:bg-amber-950/45 shadow-xs'
              : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/25 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
          }`}
          aria-expanded={showCostBreakdown}
        >
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
              <span>Purchase Cost (Sold)</span>
              {showCostBreakdown ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </span>
            <span className="text-xl font-extrabold text-amber-950 dark:text-white tabular-nums mt-0.5 block">
              {formatBDT(allProductsPurchaseTotal)}
            </span>
            <span
              className={`text-[11px] font-semibold block mt-0.5 truncate ${
                missingCostCount > 0 && allProductsPricedCount === 0
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-slate-500 dark:text-neutral-400'
              }`}
            >
              {allProductsPricedCount > 0
                ? `${allProductsPricedCount}/${products.length} priced · Sold: ${formatBDT(summary.purchases)}`
                : missingCostCount > 0
                ? `${missingCostCount} sold unit(s) missing cost · Click to set`
                : '0 products priced · Click to view'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </button>

        {/* Other Expenses */}
        <div className="p-4 rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/25 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 block">
              Operating Expenses
            </span>
            <span className="text-xl font-extrabold text-purple-950 dark:text-white tabular-nums mt-0.5 block">
              {formatBDT(summary.expenses)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium block mt-0.5">
              Packaging, ads, courier, etc.
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        {/* Net Profit / Loss */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            isProfit
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30'
              : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30'
          }`}
        >
          <div className="min-w-0">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider block ${
                isProfit ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'
              }`}
            >
              Net {isProfit ? 'Profit' : 'Loss'}
            </span>
            <span
              className={`text-xl font-extrabold tabular-nums mt-0.5 block ${
                isProfit ? 'text-emerald-700 dark:text-emerald-200' : 'text-rose-700 dark:text-rose-200'
              }`}
            >
              {isProfit ? '+' : '-'}
              {formatBDT(Math.abs(summary.profit))}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium block mt-0.5">
              Margin: {summary.marginPct}%
            </span>
          </div>
          <div
            className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
              isProfit ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          >
            {isProfit ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
          </div>
        </div>
      </div>

      {/* Expandable Inline Editor for All Products & Sold Items Purchase Cost */}
      {showCostBreakdown && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                {costPanelTab === 'all-products'
                  ? 'All Products — Stock × Purchase Price (৳)'
                  : `Sold Items Breakdown — ${periodLabel}`}
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-neutral-400">
                {costPanelTab === 'all-products'
                  ? `Combined Total Stock × Purchase Price (৳) across all ${products.length} products: ${formatBDT(allProductsPurchaseTotal)} (${allProductsPricedCount} priced).`
                  : `Private purchase prices for products sold in ${periodLabel}.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl p-1 bg-white dark:bg-neutral-900 border border-amber-200 dark:border-neutral-700 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setCostPanelTab('all-products')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    costPanelTab === 'all-products'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  All Products ({allProductsPricedCount}/{products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCostPanelTab('sold-items')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                    costPanelTab === 'sold-items'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  Sold Items ({soldProductRows.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCostBreakdown(false)}
                className="p-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-neutral-800 text-slate-500 cursor-pointer"
                aria-label="Close purchase cost panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {costFeedback && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2 border ${
                costFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
              }`}
            >
              {costFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{costFeedback.text}</span>
            </div>
          )}

          {costPanelTab === 'all-products' ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={costProductSearch}
                  onChange={(e) => setCostProductSearch(e.target.value)}
                  placeholder="Search product name or ID..."
                  className="px-3 py-1.5 rounded-xl border border-amber-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-slate-800 dark:text-neutral-100 focus:outline-none w-full sm:w-64"
                />
                <div className="text-xs font-extrabold text-amber-900 dark:text-amber-200 tabular-nums">
                  Total: {formatBDT(allProductsPurchaseTotal)}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto overflow-x-auto rounded-xl border border-amber-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-amber-50 dark:bg-neutral-950 border-b border-amber-200/80 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-2 text-right">Stock</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Sale Price</th>
                      <th className="py-2.5 px-3 text-right">Purchase Price (৳)</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Total Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                    {filteredAllProductsCostRows.map((row) => {
                      const draft =
                        costDrafts[row.key] !== undefined
                          ? costDrafts[row.key]
                          : row.unitCost !== null
                          ? String(row.unitCost)
                          : '';
                      const isSaving = savingCostKey === row.key;
                      return (
                        <tr key={row.key} className="hover:bg-slate-50/60 dark:hover:bg-neutral-800/30">
                          <td className="py-2 px-3 min-w-[180px]">
                            <div className="font-bold text-slate-900 dark:text-neutral-100">
                              {row.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="font-mono">{row.sku || row.productId}</span>
                              {row.costSource === 'expense' && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-bold">
                                  From expense log
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right font-bold tabular-nums text-slate-700 dark:text-neutral-300">
                            {row.stock}
                          </td>
                          <td className="py-2 px-3 text-right font-bold tabular-nums text-blue-700 dark:text-blue-300 whitespace-nowrap">
                            {formatBDT(row.salePrice)}
                          </td>
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={draft}
                                onChange={(e) =>
                                  setCostDrafts((prev) => ({ ...prev, [row.key]: e.target.value }))
                                }
                                placeholder="0"
                                className={`w-28 px-2.5 py-1.5 rounded-lg border font-bold text-slate-900 dark:text-neutral-100 bg-white dark:bg-neutral-800 focus:outline-none ${
                                  row.unitCost && row.unitCost > 0
                                    ? 'border-amber-400 dark:border-amber-700'
                                    : 'border-slate-200 dark:border-neutral-700'
                                }`}
                              />
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => handleSaveSoldItemCost(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                              >
                                <Save className="w-3 h-3" />
                                <span>{isSaving ? '...' : 'Save'}</span>
                              </button>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right font-extrabold tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
                            {row.unitCost !== null && row.unitCost > 0
                              ? formatBDT(row.stockCostTotal)
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-amber-50/80 dark:bg-neutral-950/70 border-t border-amber-200/80 dark:border-neutral-800 font-extrabold">
                      <td colSpan={4} className="py-2.5 px-3 text-slate-800 dark:text-neutral-100">
                        Total (Stock × Purchase Price) — All Products ({allProductsPricedCount} priced)
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-900 dark:text-amber-300 tabular-nums whitespace-nowrap">
                        {formatBDT(allProductsPurchaseTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : soldProductRows.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500 dark:text-neutral-400 bg-white dark:bg-neutral-900 rounded-xl border border-amber-100 dark:border-neutral-800">
              No delivered sold items found for {periodLabel}.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-amber-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-amber-50/70 dark:bg-neutral-950/60 border-b border-amber-200/80 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3">Sold Product</th>
                    <th className="py-2.5 px-2 text-right">Qty</th>
                    <th className="py-2.5 px-2 text-right">Sales</th>
                    <th className="py-2.5 px-3">Unit Purchase Price (৳)</th>
                    <th className="py-2.5 px-3 text-right">Cost Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                  {soldProductRows.map((row) => {
                    const draft =
                      costDrafts[row.key] !== undefined
                        ? costDrafts[row.key]
                        : row.unitCost !== null
                        ? String(row.unitCost)
                        : '';
                    const isSaving = savingCostKey === row.key;
                    const lineCost = row.unitCost !== null ? row.qty * row.unitCost : 0;
                    return (
                      <tr key={row.key} className="hover:bg-slate-50/60 dark:hover:bg-neutral-800/30">
                        <td className="py-2.5 px-3 min-w-[180px]">
                          <div className="font-bold text-slate-900 dark:text-neutral-100">
                            {row.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="font-mono">{row.sku || row.productId}</span>
                            {row.costSource === 'missing' ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-bold">
                                Missing cost
                              </span>
                            ) : row.costSource === 'expense' ? (
                              <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-bold">
                                From expense log
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums text-slate-800 dark:text-neutral-200">
                          {row.qty}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold tabular-nums text-blue-700 dark:text-blue-300 whitespace-nowrap">
                          {formatBDT(row.salesTotal)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={draft}
                              onChange={(e) =>
                                setCostDrafts((prev) => ({ ...prev, [row.key]: e.target.value }))
                              }
                              placeholder="Enter ৳ cost"
                              className={`w-28 px-2.5 py-1.5 rounded-lg border font-bold text-slate-900 dark:text-neutral-100 bg-white dark:bg-neutral-800 focus:outline-none ${
                                row.costSource === 'missing'
                                  ? 'border-amber-400 dark:border-amber-700'
                                  : 'border-slate-200 dark:border-neutral-700'
                              }`}
                            />
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveSoldItemCost(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                            >
                              <Save className="w-3 h-3" />
                              <span>{isSaving ? '...' : 'Save'}</span>
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-extrabold tabular-nums text-amber-800 dark:text-amber-300 whitespace-nowrap">
                          {row.unitCost !== null ? formatBDT(lineCost) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Chart */}
      <div className="h-[260px] w-full rounded-2xl border border-slate-100 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/40 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={buckets} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#262626' : '#e2e8f0'} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: isDarkMode ? '#a3a3a3' : '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatShortBDT(Number(v))}
              tick={{ fontSize: 11, fill: isDarkMode ? '#a3a3a3' : '#64748b' }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip
              formatter={(value: unknown, name: unknown) => [formatBDT(Number(value) || 0), String(name)]}
              contentStyle={{
                backgroundColor: isDarkMode ? '#171717' : '#ffffff',
                borderColor: isDarkMode ? '#404040' : '#e2e8f0',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="sales" name="Sales" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Bar dataKey="purchases" name="Purchase Cost" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Bar dataKey="expenses" name="Expenses" fill="#9333ea" radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Line
              type="monotone"
              dataKey="profit"
              name="Profit / Loss"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Period Breakdown Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-neutral-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-neutral-950/60 border-b border-slate-200 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
              <th className="py-2.5 px-4">
                {mode === 'year' || (mode === 'range' && rangeBucketGranularity === 'year')
                  ? mode === 'year'
                    ? 'Month'
                    : 'Year'
                  : mode === 'range' && rangeBucketGranularity === 'month'
                  ? 'Month'
                  : 'Date'}
              </th>
              <th className="py-2.5 px-3 text-right">Delivered</th>
              <th className="py-2.5 px-3 text-right">Sales</th>
              <th className="py-2.5 px-3 text-right">Purchase Cost</th>
              <th className="py-2.5 px-3 text-right">Expenses</th>
              <th className="py-2.5 px-4 text-right">Profit / Loss</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
            {tableRows.map((row) => (
              <tr
                key={row.key}
                className="hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors"
              >
                <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-neutral-200 whitespace-nowrap">
                  {mode === 'year'
                    ? `${FULL_MONTH_LABELS[Number(row.key.slice(5, 7)) - 1]} ${selectedYear}`
                    : mode === 'range'
                    ? rangeBucketGranularity === 'month'
                      ? `${FULL_MONTH_LABELS[Number(row.key.slice(5, 7)) - 1]} ${row.key.slice(0, 4)}`
                      : rangeBucketGranularity === 'year'
                      ? row.key
                      : formatDisplayDateDMY(row.key)
                    : row.key}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums text-slate-600 dark:text-neutral-400">
                  {row.ordersCount}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums font-bold text-blue-700 dark:text-blue-300">
                  {formatBDT(row.sales)}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                  {formatBDT(row.purchases)}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-purple-700 dark:text-purple-300">
                  {formatBDT(row.expenses)}
                </td>
                <td
                  className={`py-2.5 px-4 text-right tabular-nums font-extrabold ${
                    row.profit >= 0
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {row.profit >= 0 ? '+' : '-'}
                  {formatBDT(Math.abs(row.profit))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
