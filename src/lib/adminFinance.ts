import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  sanitizeDocId,
  VALID_DOC_ID_REGEX,
} from './firebase';
import { verifyAdminClaimsOrUid } from './security';

export const EXPENSE_CATEGORIES = [
  'Product Purchase',
  'Packaging',
  'Delivery / Courier',
  'Ads / Marketing',
  'Salary',
  'Rent & Utilities',
  'Maintenance',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface ProductCostRecord {
  productId: string;
  sku?: string;
  productName?: string;
  purchasePrice: number;
  updatedByUid: string;
  updatedByEmail: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface BusinessExpenseRecord {
  id: string;
  date: string; // YYYY-MM-DD (Asia/Dhaka)
  category: ExpenseCategory;
  title: string;
  amount: number;
  notes?: string;
  productId?: string;
  quantity?: number;
  unitCost?: number;
  updatedByUid: string;
  updatedByEmail: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

const DATE_ISO_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MAX_AMOUNT = 100000000;
const MAX_QTY = 1000000;

export function getTodayDhakaDateString(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const formatted = formatter.format(new Date());
  if (DATE_ISO_REGEX.test(formatted)) {
    return formatted;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDhakaDateStringFromMs(ms: number): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const formatted = formatter.format(new Date(ms));
  if (DATE_ISO_REGEX.test(formatted)) {
    return formatted;
  }
  const dObj = new Date(ms);
  return `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}-${String(
    dObj.getDate()
  ).padStart(2, '0')}`;
}

export function normalizeSkuKey(raw?: string): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/^pbd-/i, '');
}

async function assertAdminSession(): Promise<{
  uid: string;
  email: string;
  refreshToken: () => Promise<void>;
}> {
  const currentUser = auth.currentUser;
  const isAdmin = await verifyAdminClaimsOrUid(currentUser);
  if (!currentUser || !currentUser.email || !isAdmin) {
    throw new Error('Unauthorized: Administrator authentication is required.');
  }
  return {
    uid: currentUser.uid,
    email: currentUser.email,
    refreshToken: async () => {
      await currentUser.getIdToken(true);
    },
  };
}

export function subscribeProductCosts(
  onUpdate: (costsMap: Record<string, ProductCostRecord>) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = 'productCosts';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const nextMap: Record<string, ProductCostRecord> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<ProductCostRecord>;
        const price = Number(data.purchasePrice);
        nextMap[docSnap.id] = {
          productId: data.productId || docSnap.id,
          sku: typeof data.sku === 'string' ? data.sku : undefined,
          productName: typeof data.productName === 'string' ? data.productName : undefined,
          purchasePrice: Number.isFinite(price) && price >= 0 ? price : 0,
          updatedByUid: data.updatedByUid || '',
          updatedByEmail: data.updatedByEmail || '',
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
        };
      });
      onUpdate(nextMap);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (structuredErr) {
        if (onError) {
          onError(
            structuredErr instanceof Error
              ? structuredErr.message
              : 'Missing or insufficient permissions to read product purchase prices.'
          );
        }
      }
    }
  );
}

export async function saveProductCostToFirestore(params: {
  productId: string;
  sku?: string;
  productName?: string;
  purchasePrice: number;
  exists?: boolean;
}): Promise<void> {
  const admin = await assertAdminSession();
  const safeId = sanitizeDocId(params.productId, 'prod');
  if (!VALID_DOC_ID_REGEX.test(safeId)) {
    throw new Error('Invalid product identifier format.');
  }

  const parsedPrice = Number(params.purchasePrice);
  const safePrice = Number.isFinite(parsedPrice)
    ? Math.min(MAX_AMOUNT, Math.max(0, Math.round(parsedPrice * 100) / 100))
    : 0;

  const docPath = `productCosts/${safeId}`;
  const docRef = doc(db, 'productCosts', safeId);

  const optionalMeta: { sku?: string; productName?: string } = {};
  if (params.sku && params.sku.trim()) {
    optionalMeta.sku = params.sku.trim().slice(0, 64);
  }
  if (params.productName && params.productName.trim()) {
    optionalMeta.productName = params.productName.trim().slice(0, 200);
  }

  const performWrite = async (): Promise<OperationType> => {
    const snap = await getDoc(docRef);
    if (safePrice === 0) {
      if (snap.exists()) {
        await deleteDoc(docRef);
      }
      return OperationType.DELETE;
    }
    if (snap.exists()) {
      await updateDoc(docRef, {
        ...optionalMeta,
        purchasePrice: safePrice,
        updatedByUid: admin.uid,
        updatedByEmail: admin.email,
        updatedAt: serverTimestamp(),
      });
      return OperationType.UPDATE;
    }
    await setDoc(docRef, {
      productId: safeId,
      ...optionalMeta,
      purchasePrice: safePrice,
      updatedByUid: admin.uid,
      updatedByEmail: admin.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return OperationType.CREATE;
  };

  let op: OperationType =
    safePrice === 0
      ? OperationType.DELETE
      : params.exists
        ? OperationType.UPDATE
        : OperationType.CREATE;
  try {
    op = await performWrite();
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      try {
        await admin.refreshToken();
        op = await performWrite();
        return;
      } catch (retryError) {
        handleFirestoreError(retryError, op, docPath);
      }
    }
    handleFirestoreError(error, op, docPath);
  }
}

export async function deleteProductCostFromFirestore(productId: string): Promise<void> {
  await assertAdminSession();
  const safeId = sanitizeDocId(productId, 'prod');
  if (!VALID_DOC_ID_REGEX.test(safeId)) {
    throw new Error('Invalid product identifier format.');
  }
  const docPath = `productCosts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'productCosts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export function subscribeBusinessExpenses(
  onUpdate: (expenses: BusinessExpenseRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = 'businessExpenses';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: BusinessExpenseRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<BusinessExpenseRecord>;
        const amount = Number(data.amount);
        const category = EXPENSE_CATEGORIES.includes(data.category as ExpenseCategory)
          ? (data.category as ExpenseCategory)
          : 'Other';
        list.push({
          id: data.id || docSnap.id,
          date:
            typeof data.date === 'string' && DATE_ISO_REGEX.test(data.date)
              ? data.date
              : getTodayDhakaDateString(),
          category,
          title: typeof data.title === 'string' ? data.title : 'Expense',
          amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          productId: typeof data.productId === 'string' ? data.productId : undefined,
          quantity:
            typeof data.quantity === 'number' && Number.isFinite(data.quantity)
              ? data.quantity
              : undefined,
          unitCost:
            typeof data.unitCost === 'number' && Number.isFinite(data.unitCost)
              ? data.unitCost
              : undefined,
          updatedByUid: data.updatedByUid || '',
          updatedByEmail: data.updatedByEmail || '',
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
        });
      });

      list.sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        const aMs = a.createdAt?.toMillis?.() ?? 0;
        const bMs = b.createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });

      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (structuredErr) {
        if (onError) {
          onError(
            structuredErr instanceof Error
              ? structuredErr.message
              : 'Missing or insufficient permissions to read expenses.'
          );
        }
      }
    }
  );
}

export interface BusinessExpenseInput {
  date: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  notes?: string;
  productId?: string;
  quantity?: number;
  unitCost?: number;
}

function normalizeExpenseInput(input: BusinessExpenseInput) {
  const cleanDate = DATE_ISO_REGEX.test(input.date.trim())
    ? input.date.trim()
    : getTodayDhakaDateString();
  const cleanCategory: ExpenseCategory = EXPENSE_CATEGORIES.includes(input.category)
    ? input.category
    : 'Other';
  const cleanTitle = input.title.trim().slice(0, 160);
  if (!cleanTitle) {
    throw new Error('Please enter an expense title or description.');
  }
  const parsedAmount = Number(input.amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > MAX_AMOUNT) {
    throw new Error('Please enter a valid positive amount.');
  }
  const cleanAmount = Math.round(parsedAmount * 100) / 100;

  const optional: {
    notes?: string;
    productId?: string;
    quantity?: number;
    unitCost?: number;
  } = {};

  if (input.notes !== undefined) {
    optional.notes = input.notes.trim().slice(0, 500);
  }
  if (input.productId !== undefined && input.productId.trim()) {
    optional.productId = input.productId.trim().slice(0, 128);
  }
  if (input.quantity !== undefined && Number.isFinite(Number(input.quantity))) {
    optional.quantity = Math.min(MAX_QTY, Math.max(0, Math.round(Number(input.quantity))));
  }
  if (input.unitCost !== undefined && Number.isFinite(Number(input.unitCost))) {
    optional.unitCost = Math.min(MAX_AMOUNT, Math.max(0, Math.round(Number(input.unitCost) * 100) / 100));
  }

  return {
    date: cleanDate,
    category: cleanCategory,
    title: cleanTitle,
    amount: cleanAmount,
    ...optional,
  };
}

export async function createBusinessExpenseInFirestore(
  input: BusinessExpenseInput
): Promise<string> {
  const admin = await assertAdminSession();
  const normalized = normalizeExpenseInput(input);
  const expenseId = `exp-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  const docPath = `businessExpenses/${expenseId}`;
  try {
    await setDoc(doc(db, 'businessExpenses', expenseId), {
      id: expenseId,
      ...normalized,
      updatedByUid: admin.uid,
      updatedByEmail: admin.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
  return expenseId;
}

export async function updateBusinessExpenseInFirestore(
  expenseId: string,
  input: BusinessExpenseInput
): Promise<void> {
  const admin = await assertAdminSession();
  const safeId = sanitizeDocId(expenseId, 'exp');
  const normalized = normalizeExpenseInput(input);
  const docPath = `businessExpenses/${safeId}`;
  try {
    await updateDoc(doc(db, 'businessExpenses', safeId), {
      ...normalized,
      updatedByUid: admin.uid,
      updatedByEmail: admin.email,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteBusinessExpenseFromFirestore(expenseId: string): Promise<void> {
  await assertAdminSession();
  const safeId = sanitizeDocId(expenseId, 'exp');
  const docPath = `businessExpenses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'businessExpenses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
