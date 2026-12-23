import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Edit,
  Lock,
  Plus,
  Receipt,
  Save,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Product } from '../../types';
import { formatBDT } from '../../data/bangladeshData';
import {
  BusinessExpenseInput,
  BusinessExpenseRecord,
  createBusinessExpenseInFirestore,
  deleteBusinessExpenseFromFirestore,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  getTodayDhakaDateString,
  ProductCostRecord,
  saveProductCostToFirestore,
  updateBusinessExpenseInFirestore,
} from '../../lib/adminFinance';
import { extractFriendlyFirestoreError } from '../../lib/firebase';

interface ExpensesManagerProps {
  products: Product[];
  productCosts: Record<string, ProductCostRecord>;
  expenses: BusinessExpenseRecord[];
  financeError?: string | null;
}

type FilterPeriod = 'day' | 'month' | 'year' | 'all';

const CATEGORY_BADGE_STYLES: Record<ExpenseCategory, string> = {
  'Product Purchase': 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  Packaging: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  'Delivery / Courier': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200',
  'Ads / Marketing': 'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-200',
  Salary: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  'Rent & Utilities': 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-200',
  Maintenance: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200',
  Other: 'bg-slate-100 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300',
};

export const ExpensesManager: React.FC<ExpensesManagerProps> = ({
  products,
  productCosts,
  expenses,
  financeError,
}) => {
  const todayStr = useMemo(() => getTodayDhakaDateString(), []);

  // Expense Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState<string>(todayStr);
  const [category, setCategory] = useState<ExpenseCategory>('Packaging');
  const [title, setTitle] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [unitCost, setUnitCost] = useState<string>('');

  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filters
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('month');
  const [filterDay, setFilterDay] = useState<string>(todayStr);
  const [filterMonth, setFilterMonth] = useState<string>(todayStr.slice(0, 7));
  const [filterYear, setFilterYear] = useState<string>(todayStr.slice(0, 4));
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'All'>('All');

  const resetForm = () => {
    setEditingId(null);
    setDate(todayStr);
    setCategory('Packaging');
    setTitle('');
    setAmount('');
    setNotes('');
    setSelectedProductId('');
    setQuantity('');
    setUnitCost('');
  };

  const handleQtyOrUnitChange = (nextQty: string, nextUnit: string) => {
    setQuantity(nextQty);
    setUnitCost(nextUnit);
    const q = Number(nextQty);
    const u = Number(nextUnit);
    if (Number.isFinite(q) && q > 0 && Number.isFinite(u) && u > 0) {
      setAmount(String(Math.round(q * u * 100) / 100));
    }
  };

  const handleStartEdit = (exp: BusinessExpenseRecord) => {
    setEditingId(exp.id);
    setDate(exp.date);
    setCategory(exp.category);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setNotes(exp.notes || '');
    setSelectedProductId(exp.productId || '');
    setQuantity(exp.quantity !== undefined ? String(exp.quantity) : '');
    setUnitCost(exp.unitCost !== undefined ? String(exp.unitCost) : '');
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const parsedAmount = Number(amount);
    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Please enter an expense title.' });
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFeedback({ type: 'error', text: 'Please enter a valid expense amount.' });
      return;
    }

    const payload: BusinessExpenseInput = {
      date,
      category,
      title: title.trim(),
      amount: parsedAmount,
      ...(notes.trim() ? { notes: notes.trim() } : editingId ? { notes: '' } : {}),
      ...(category === 'Product Purchase' && selectedProductId ? { productId: selectedProductId } : {}),
      ...(category === 'Product Purchase' && quantity !== '' ? { quantity: Number(quantity) || 0 } : {}),
      ...(category === 'Product Purchase' && unitCost !== '' ? { unitCost: Number(unitCost) || 0 } : {}),
    };

    setIsSaving(true);
    try {
      if (editingId) {
        await updateBusinessExpenseInFirestore(editingId, payload);
        setFeedback({ type: 'success', text: 'Expense entry updated.' });
      } else {
        await createBusinessExpenseInFirestore(payload);
        setFeedback({ type: 'success', text: 'Expense entry saved.' });
      }
      if (category === 'Product Purchase' && selectedProductId) {
        const parsedQty = Number(quantity);
        const parsedUnit = Number(unitCost);
        const derivedUnitCost =
          Number.isFinite(parsedUnit) && parsedUnit > 0
            ? parsedUnit
            : Number.isFinite(parsedQty) && parsedQty > 0
            ? Math.round((parsedAmount / parsedQty) * 100) / 100
            : 0;
        if (derivedUnitCost > 0) {
          const matchedProd = products.find((p) => p.id === selectedProductId);
          await saveProductCostToFirestore({
            productId: selectedProductId,
            sku: matchedProd?.sku,
            productName: matchedProd?.name,
            purchasePrice: derivedUnitCost,
            exists: Boolean(productCosts[selectedProductId]),
          });
        }
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractFriendlyFirestoreError(err, 'Failed to save expense entry.'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setFeedback(null);
    try {
      await deleteBusinessExpenseFromFirestore(id);
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Expense deleted.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: extractFriendlyFirestoreError(err, 'Failed to delete expense.'),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const availableYears = useMemo(() => {
    const set = new Set<string>([todayStr.slice(0, 4)]);
    expenses.forEach((exp) => set.add(exp.date.slice(0, 4)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses, todayStr]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (filterCategory !== 'All' && exp.category !== filterCategory) return false;
      if (filterPeriod === 'day') return exp.date === filterDay;
      if (filterPeriod === 'month') return exp.date.startsWith(filterMonth);
      if (filterPeriod === 'year') return exp.date.startsWith(filterYear);
      return true;
    });
  }, [expenses, filterCategory, filterPeriod, filterDay, filterMonth, filterYear]);

  const { totalFiltered, operatingTotal, byCategory } = useMemo(() => {
    let total = 0;
    let opTotal = 0;
    const catMap: Record<string, number> = {};
    filteredExpenses.forEach((exp) => {
      total += exp.amount;
      if (exp.category !== 'Product Purchase') opTotal += exp.amount;
      catMap[exp.category] = (catMap[exp.category] || 0) + exp.amount;
    });
    return {
      totalFiltered: total,
      operatingTotal: opTotal,
      byCategory: Object.entries(catMap).sort((a, b) => b[1] - a[1]),
    };
  }, [filteredExpenses]);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">
              Expenses &amp; Purchase Records
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60">
              <Lock className="w-3 h-3" />
              Admin Only · Private
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            Record daily business expenses (packaging, courier, ads, salary, rent, product restocks) and review totals by day, month, or year.
          </p>
        </div>
      </div>

      {/* Notices */}
      {(financeError || feedback) && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 border ${
            feedback?.type === 'success' && !financeError
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback?.type === 'success' && !financeError ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{financeError || feedback?.text}</span>
          </div>
          {feedback && (
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Main Grid: Add/Edit Form + Expense Records List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Edit Expense Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white dark:bg-neutral-900 p-5 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
              <span>{editingId ? 'Edit Expense' : 'Record New Expense'}</span>
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:text-neutral-400 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-semibold text-slate-900 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-semibold text-slate-900 dark:text-neutral-100 focus:outline-none"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Expense Title / Purpose *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'Product Purchase'
                  ? 'e.g. Restock baby dress batch'
                  : 'e.g. Poly bags, Facebook ads, courier fee'
              }
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          {category === 'Product Purchase' && (
            <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/50 space-y-2.5">
              <div>
                <label className="block font-bold text-amber-900 dark:text-amber-200 mb-1">
                  Linked Product (Optional)
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setSelectedProductId(pid);
                    const matched = products.find((p) => p.id === pid);
                    if (matched && !title.trim()) {
                      setTitle(`Stock purchase: ${matched.name}`);
                    }
                    const knownCost = productCosts[pid]?.purchasePrice;
                    if (knownCost !== undefined && knownCost > 0 && !unitCost) {
                      handleQtyOrUnitChange(quantity, String(knownCost));
                    }
                  }}
                  className="w-full py-2 px-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none"
                >
                  <option value="">-- Select product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku ? `[${p.sku}] ` : ''}
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-amber-900 dark:text-amber-200 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quantity}
                    onChange={(e) => handleQtyOrUnitChange(e.target.value, unitCost)}
                    placeholder="0"
                    className="w-full py-1.5 px-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-neutral-800 font-bold text-slate-900 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-amber-900 dark:text-amber-200 mb-1">
                    Unit Cost (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={unitCost}
                    onChange={(e) => handleQtyOrUnitChange(quantity, e.target.value)}
                    placeholder="0"
                    className="w-full py-1.5 px-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-neutral-800 font-bold text-slate-900 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[10px] text-amber-800 dark:text-amber-300">
                Stock purchase logs are tracked separately so they are not double-counted, and the unit cost automatically updates the linked product&apos;s private Purchase Price.
              </p>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Amount (৳) *
            </label>
            <input
              type="number"
              required
              min="0.01"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full py-2.5 px-3 rounded-xl border border-blue-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 font-extrabold text-sm text-slate-900 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Supplier name, voucher no., or details..."
              className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isSaving ? 'Saving...' : editingId ? 'Update Expense' : 'Add Expense'}</span>
          </button>
        </form>

        {/* Right: Filters, Totals, Category Breakdown, Expense List */}
        <div className="lg:col-span-8 space-y-4">
          {/* Filter Controls */}
          <div className="bg-white dark:bg-neutral-900 p-4 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700">
              {(['day', 'month', 'year', 'all'] as FilterPeriod[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilterPeriod(opt)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    filterPeriod === opt
                      ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950'
                      : 'text-slate-600 dark:text-neutral-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {filterPeriod === 'day' && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-neutral-700 px-2.5 py-1.5 bg-white dark:bg-neutral-800">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="date"
                    value={filterDay}
                    onChange={(e) => e.target.value && setFilterDay(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
              )}
              {filterPeriod === 'month' && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-neutral-700 px-2.5 py-1.5 bg-white dark:bg-neutral-800">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="month"
                    value={filterMonth}
                    onChange={(e) => e.target.value && setFilterMonth(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none"
                  />
                </div>
              )}
              {filterPeriod === 'year' && (
                <select
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="rounded-xl border border-slate-200 dark:border-neutral-700 px-3 py-1.5 bg-white dark:bg-neutral-800 text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as ExpenseCategory | 'All')}
                className="rounded-xl border border-slate-200 dark:border-neutral-700 px-3 py-1.5 bg-white dark:bg-neutral-800 text-xs font-bold text-slate-800 dark:text-neutral-100 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Totals Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                Total Recorded ({filteredExpenses.length})
              </span>
              <div className="text-lg font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-0.5">
                {formatBDT(totalFiltered)}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-900/50">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300">
                Operating Expenses
              </span>
              <div className="text-lg font-extrabold text-purple-950 dark:text-white tabular-nums mt-0.5">
                {formatBDT(operatingTotal)}
              </div>
            </div>
          </div>

          {/* Category Summary */}
          {byCategory.length > 0 && (
            <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800 flex flex-wrap gap-2">
              {byCategory.map(([cat, amt]) => (
                <div
                  key={cat}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs"
                >
                  <span className="font-semibold text-slate-600 dark:text-neutral-300">{cat}:</span>
                  <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                    {formatBDT(amt)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Expense Table */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-hidden">
            {filteredExpenses.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-neutral-400">
                No expenses recorded for this period yet. Use the form on the left to add your first entry.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-neutral-950/60 border-b border-slate-200 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Title &amp; Notes</th>
                      <th className="py-3 px-3 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-neutral-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-neutral-300 whitespace-nowrap">
                          {exp.date}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              CATEGORY_BADGE_STYLES[exp.category]
                            }`}
                          >
                            {exp.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <div className="font-bold text-slate-900 dark:text-neutral-100">
                            {exp.title}
                          </div>
                          {(exp.quantity || exp.notes) && (
                            <div className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                              {exp.quantity && exp.unitCost
                                ? `${exp.quantity} × ${formatBDT(exp.unitCost)}`
                                : ''}
                              {exp.quantity && exp.unitCost && exp.notes ? ' · ' : ''}
                              {exp.notes || ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums whitespace-nowrap">
                          {formatBDT(exp.amount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === exp.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === exp.id}
                                onClick={() => handleDelete(exp.id)}
                                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                              >
                                {deletingId === exp.id ? '...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-[10px] font-bold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(exp)}
                                className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-neutral-800 cursor-pointer"
                                title="Edit expense"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(exp.id)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-neutral-800 cursor-pointer"
                                title="Delete expense"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
