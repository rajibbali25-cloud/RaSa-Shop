import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  increment,
  onSnapshot,
  Unsubscribe,
  QueryDocumentSnapshot,
  DocumentData,
  Timestamp,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  sanitizeDocId,
} from './firebase';
import { verifyAdminClaimsOrUid } from './security';
import { resolvePublicAssetUrl } from '../utils';
import {
  CartItem,
  Category,
  Coupon,
  CustomerChatConversation,
  CustomerInfo,
  Order,
  OrderItem,
  OrderNotification,
  OrderStatus,
  PaymentMethod,
  PaymentMethodConfig,
  Product,
  Review,
  SocialMediaLink,
  TopCategoryProduct,
  UserProfile,
} from '../types';
import { sortCategoriesByCanonicalOrder } from '../data/mockData';
import { BANGLADESH_DISTRICTS } from '../data/bangladeshData';
import { isValidImageUrl } from '../utils/fileUpload';
import { formatRaSaOrderCode } from '../utils';
import { computeProductStockAdjustment, StockAdjustmentItem } from '../utils/stockUtils';

export interface WebsiteSettingsDoc {
  websiteLogo: string;
  websiteLogoText: string;
  footerLogo: string;
  footerLogoText: string;
  paymentMethods: PaymentMethodConfig[];
  socialMediaLinks: SocialMediaLink[];
  insideDhakaDelivery: number;
  outsideDhakaDelivery: number;
  freeShippingThreshold: number;
  announcementEn: string;
  announcementBn: string;
  hotline: string;
  heroBannerImage: string;
  heroBannerButtonText: string;
  heroBannerButtonTextBn: string;
  heroBannerButtonUrl: string;
  bannerSlides: Record<string, unknown>[];
  specialOfferProductIds: string[];
  socialLinks: Record<string, string>;
  footerEmail: string;
  footerPhone: string;
  footerAddressEn: string;
  footerAddressBn: string;
  getAppUrl?: string;
  mobileAppUrl: string;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned as T;
}

function tsToIso(value: unknown, fallback?: string): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string' && value) return value;
  return fallback || new Date().toISOString();
}

async function assertVerifiedEmailUser(
  actionDesc: string
): Promise<NonNullable<typeof auth.currentUser>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error(`Please sign in to ${actionDesc}.`);
  }
  if (!user.emailVerified) {
    await user.reload().catch(() => undefined);
  }
  if (!user.emailVerified) {
    throw new Error(`Please verify your email address before you ${actionDesc}.`);
  }
  try {
    let tokenResult = await user.getIdTokenResult();
    if (tokenResult.claims?.email_verified !== true) {
      tokenResult = await user.getIdTokenResult(true);
    }
    if (tokenResult.claims?.email_verified !== true) {
      throw new Error(`Please sign out and sign back in to refresh email verification before you ${actionDesc}.`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Please sign out')) {
      throw err;
    }
    await user.getIdToken(true).catch(() => undefined);
  }
  return user;
}

async function assertVerifiedAdminSession(): Promise<NonNullable<typeof auth.currentUser>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Unauthorized: Administrator authentication is required.');
  }
  const hasClaimOrUid = await verifyAdminClaimsOrUid(user);
  if (hasClaimOrUid) {
    return user;
  }
  if (user.emailVerified) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', sanitizeDocId(user.uid, 'usr')));
      if (adminSnap.exists()) {
        return user;
      }
    } catch {
      // Fall through to denial
    }
  }
  throw new Error('Unauthorized: Administrator privileges (admin: true claim or configured admin UID) required.');
}

// --- Schema-Safe Serializers (matching firebase-blueprint.json limits) ---

function serializeCategory(cat: Category, safeId: string): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: safeId,
    name: String(cat.name || '').slice(0, 100),
    nameBn: String(cat.nameBn || cat.name || '').slice(0, 100),
    slug: String(cat.slug || safeId).slice(0, 100),
    iconName: String(cat.iconName || 'Package').slice(0, 64),
    isActive: cat.isActive !== false,
    productCount: Math.max(0, Number(cat.productCount) || 0),
    subcategories: Array.isArray(cat.subcategories)
      ? cat.subcategories.slice(0, 50).map((s) => {
          const subPayload: Record<string, unknown> = {
            id: String(s.id || '').slice(0, 64),
            name: String(s.name || '').slice(0, 100),
            nameBn: String(s.nameBn || '').slice(0, 100),
            slug: String(s.slug || '').slice(0, 100),
            isActive: s.isActive !== false,
            productCount: Math.max(0, Number(s.productCount) || 0),
          };
          if (typeof s.sortOrder === 'number' && Number.isFinite(s.sortOrder)) {
            subPayload.sortOrder = Math.max(0, Math.min(10000, Math.round(s.sortOrder)));
          }
          if (typeof s.iconUrl === 'string' && s.iconUrl.trim()) {
            subPayload.iconUrl = s.iconUrl.slice(0, 45000);
          }
          return subPayload;
        })
      : [],
    updatedAt: serverTimestamp(),
  };
  if (typeof cat.sortOrder === 'number' && Number.isFinite(cat.sortOrder)) {
    payload.sortOrder = Math.max(0, Math.min(10000, Math.round(cat.sortOrder)));
  }
  if (typeof cat.image === 'string') payload.image = cat.image.slice(0, 350000);
  if (typeof cat.iconUrl === 'string' && cat.iconUrl.trim()) payload.iconUrl = cat.iconUrl.slice(0, 350000);
  return payload;
}

const ALLOWED_PRODUCT_KEYS = new Set([
  'id', 'name', 'nameBn', 'slug', 'description', 'descriptionBn',
  'regularPrice', 'discountPrice', 'discountPercentage', 'rating',
  'reviewsCount', 'stock', 'sku', 'brand', 'category', 'categoryBn',
  'subcategory', 'subcategoryBn', 'images', 'videos', 'specifications', 'sizes',
  'sizeVariants', 'colors', 'inStock', 'isActive', 'isFlashSale',
  'flashSaleEnds', 'isTrending', 'isBestSeller', 'isNewArrival',
  'isRecommended', 'warranty', 'warrantyBn', 'sourceOrigin', 'weightKg',
  'soldCount', 'soldPercentage', 'isSpecialOffer', 'specialOfferBadge',
  'specialOfferBadgeBn', 'createdAt', 'updatedAt',
]);

// Optional product keys that can be physically deleted via deleteField() when cleared
const DELETABLE_OPTIONAL_PRODUCT_KEYS = [
  'description',
  'descriptionBn',
  'categoryBn',
  'subcategory',
  'subcategoryBn',
  'videos',
  'sizes',
  'sizeVariants',
  'colors',
  'flashSaleEnds',
  'warranty',
  'warrantyBn',
  'sourceOrigin',
  'weightKg',
  'soldCount',
  'soldPercentage',
  'specialOfferBadge',
  'specialOfferBadgeBn',
] as const;

function safeNonNegNumber(val: unknown, fallback = 0, max?: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.max(0, n);
  return typeof max === 'number' ? Math.min(max, clamped) : clamped;
}

function sanitizeNestedListOfMaps(items: unknown[], maxLen: number): Record<string, unknown>[] {
  return items
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry))
    .slice(0, maxLen)
    .map((entry) => {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(entry)) {
        if (v === undefined) continue;
        if (typeof v === 'number' && !Number.isFinite(v)) continue;
        if (Array.isArray(v)) {
          clean[k] = v.filter((el) => el !== undefined && (typeof el !== 'number' || Number.isFinite(el)));
        } else {
          clean[k] = v;
        }
      }
      return clean;
    });
}

function serializeProduct(p: Product, safeId: string, isNew: boolean, existingCreatedAt?: unknown): Record<string, unknown> {
  const safeName = String(p.name || '').trim() || 'Untitled Product';
  const safeNameBn = String(p.nameBn || '').trim() || safeName;
  const safeSlug = String(p.slug || '').trim() || safeId;
  const safeSku = String(p.sku || '').trim() || safeId.toUpperCase();
  const safeBrand = String(p.brand || '').trim() || 'RaSa';
  const safeCategory = String(p.category || '').trim() || 'General';

  const payload: Record<string, unknown> = {
    id: safeId,
    name: safeName.slice(0, 200),
    nameBn: safeNameBn.slice(0, 200),
    slug: safeSlug.slice(0, 200),
    regularPrice: safeNonNegNumber(p.regularPrice, 0),
    discountPrice: safeNonNegNumber(p.discountPrice, 0),
    discountPercentage: safeNonNegNumber(p.discountPercentage, 0, 100),
    rating: safeNonNegNumber(p.rating, 0, 5),
    reviewsCount: safeNonNegNumber(p.reviewsCount, 0),
    stock: safeNonNegNumber(p.stock, 0),
    sku: safeSku.slice(0, 64),
    brand: safeBrand.slice(0, 100),
    category: safeCategory.slice(0, 100),
    images: Array.isArray(p.images)
      ? p.images
          .map((u) => String(u || '').trim())
          .filter((u) => Boolean(u) && !u.startsWith('blob:'))
          .slice(0, 12)
          .map((u) => u.slice(0, 350000))
      : [],
    specifications: Array.isArray(p.specifications) ? sanitizeNestedListOfMaps(p.specifications, 30) : [],
    inStock: Boolean(p.inStock),
    isActive: p.isActive !== undefined ? Boolean(p.isActive) : true,
    isFlashSale: Boolean(p.isFlashSale),
    isTrending: Boolean(p.isTrending),
    isBestSeller: Boolean(p.isBestSeller),
    isNewArrival: Boolean(p.isNewArrival),
    isRecommended: Boolean(p.isRecommended),
    isSpecialOffer: Boolean(p.isSpecialOffer),
    createdAt: isNew ? serverTimestamp() : existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const trimmedDesc = String(p.description || '').trim();
  if (trimmedDesc) payload.description = trimmedDesc.slice(0, 4000);
  const trimmedDescBn = String(p.descriptionBn || '').trim();
  if (trimmedDescBn) payload.descriptionBn = trimmedDescBn.slice(0, 4000);
  const trimmedCategoryBn = String(p.categoryBn || '').trim();
  if (trimmedCategoryBn) payload.categoryBn = trimmedCategoryBn.slice(0, 100);
  const trimmedSubcategory = String(p.subcategory || '').trim();
  if (trimmedSubcategory) payload.subcategory = trimmedSubcategory.slice(0, 100);
  const trimmedSubcategoryBn = String(p.subcategoryBn || '').trim();
  if (trimmedSubcategoryBn) payload.subcategoryBn = trimmedSubcategoryBn.slice(0, 100);

  if (Array.isArray(p.sizes)) {
    const safeSizes = p.sizes
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .slice(0, 25)
      .map((s) => s.slice(0, 64));
    if (safeSizes.length > 0) payload.sizes = safeSizes;
  }
  if (Array.isArray(p.sizeVariants)) {
    const safeVariants = sanitizeNestedListOfMaps(p.sizeVariants, 25);
    if (safeVariants.length > 0) payload.sizeVariants = safeVariants;
  }
  if (Array.isArray(p.colors)) {
    const safeColors = sanitizeNestedListOfMaps(p.colors, 20);
    if (safeColors.length > 0) payload.colors = safeColors;
  }
  if (typeof p.flashSaleEnds === 'string' && p.flashSaleEnds.trim()) {
    payload.flashSaleEnds = p.flashSaleEnds.trim().slice(0, 64);
  }
  if (typeof p.warranty === 'string' && p.warranty.trim()) {
    payload.warranty = p.warranty.trim().slice(0, 120);
  }
  if (typeof p.warrantyBn === 'string' && p.warrantyBn.trim()) {
    payload.warrantyBn = p.warrantyBn.trim().slice(0, 120);
  }
  if (typeof p.sourceOrigin === 'string' && p.sourceOrigin.trim()) {
    payload.sourceOrigin = p.sourceOrigin.trim().slice(0, 120);
  }
  if (typeof p.weightKg === 'number' && Number.isFinite(p.weightKg)) payload.weightKg = Math.max(0, p.weightKg);
  if (typeof p.soldCount === 'number' && Number.isFinite(p.soldCount)) payload.soldCount = Math.max(0, p.soldCount);
  if (typeof p.soldPercentage === 'number' && Number.isFinite(p.soldPercentage)) payload.soldPercentage = Math.min(100, Math.max(0, p.soldPercentage));
  if (typeof p.specialOfferBadge === 'string' && p.specialOfferBadge.trim()) {
    payload.specialOfferBadge = p.specialOfferBadge.trim().slice(0, 64);
  }
  if (typeof p.specialOfferBadgeBn === 'string' && p.specialOfferBadgeBn.trim()) {
    payload.specialOfferBadgeBn = p.specialOfferBadgeBn.trim().slice(0, 64);
  }

  if (Array.isArray(p.videos)) {
    const safeVideos = p.videos
      .map((v) => String(v || '').trim())
      .filter((v) => Boolean(v) && !v.startsWith('blob:') && v.length <= 500_000)
      .slice(0, 6);
    if (safeVideos.length > 0) {
      payload.videos = safeVideos;
    }
  }

  return stripUndefined(payload);
}

// --- Public Storefront Queries (Spark-Plan Quota Friendly) ---

export async function fetchCategoriesFromFirestore(): Promise<Category[]> {
  try {
    const snap = await getDocs(collection(db, 'categories'));
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        nameBn: String(data.nameBn || ''),
        slug: String(data.slug || ''),
        image: resolvePublicAssetUrl(String(data.image || '')),
        iconName: String(data.iconName || 'Package'),
        iconUrl: data.iconUrl ? resolvePublicAssetUrl(String(data.iconUrl)) : undefined,
        isActive: data.isActive !== false,
        ...(typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
          ? { sortOrder: data.sortOrder }
          : {}),
        productCount: Number(data.productCount) || 0,
        subcategories: Array.isArray(data.subcategories)
          ? data.subcategories.map((s: any) => ({
              id: String(s?.id || ''),
              name: String(s?.name || ''),
              nameBn: String(s?.nameBn || ''),
              slug: String(s?.slug || ''),
              ...(s?.iconUrl ? { iconUrl: resolvePublicAssetUrl(String(s.iconUrl)) } : {}),
              isActive: s?.isActive !== false,
              ...(typeof s?.sortOrder === 'number' && Number.isFinite(s.sortOrder)
                ? { sortOrder: s.sortOrder }
                : {}),
              productCount: Number(s?.productCount) || 0,
            }))
          : [],
      } as Category;
    });
    return sortCategoriesByCanonicalOrder(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

function getProductCreatedTimeMs(rawCreatedAt: unknown, docId: string): number {
  if (rawCreatedAt && typeof rawCreatedAt === 'object') {
    const maybeTs = rawCreatedAt as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      const ms = maybeTs.toMillis();
      if (Number.isFinite(ms)) return ms;
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return maybeTs.seconds * 1000;
    }
  }
  if (typeof rawCreatedAt === 'number' && Number.isFinite(rawCreatedAt)) {
    return rawCreatedAt;
  }
  if (typeof rawCreatedAt === 'string') {
    const parsed = Date.parse(rawCreatedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const idMatch = docId.match(/(\d{10,})$/);
  if (idMatch) {
    return Number(idMatch[1]) || 0;
  }
  return 0;
}

function normalizeProductDocAssets(data: Omit<Product, 'id'>, id: string): Product {
  return {
    ...data,
    id,
    images: Array.isArray(data.images) ? data.images.map((u) => resolvePublicAssetUrl(u)) : [],
    ...(Array.isArray(data.videos)
      ? { videos: data.videos.map((u) => resolvePublicAssetUrl(u)) }
      : {}),
    ...(Array.isArray(data.colors)
      ? {
          colors: data.colors.map((c) =>
            c && typeof c === 'object' && 'image' in c && typeof c.image === 'string'
              ? { ...c, image: resolvePublicAssetUrl(c.image) }
              : c
          ),
        }
      : {}),
  } as Product;
}

function normalizeWebsiteSettingsAssets(raw: Partial<WebsiteSettingsDoc>): Partial<WebsiteSettingsDoc> {
  return {
    ...raw,
    ...(typeof raw.websiteLogo === 'string' ? { websiteLogo: resolvePublicAssetUrl(raw.websiteLogo) } : {}),
    ...(typeof raw.footerLogo === 'string' ? { footerLogo: resolvePublicAssetUrl(raw.footerLogo) } : {}),
    ...(typeof raw.heroBannerImage === 'string'
      ? { heroBannerImage: resolvePublicAssetUrl(raw.heroBannerImage) }
      : {}),
    ...(Array.isArray(raw.bannerSlides)
      ? {
          bannerSlides: raw.bannerSlides.map((slide) =>
            slide && typeof slide === 'object' && 'imageUrl' in slide && typeof slide.imageUrl === 'string'
              ? { ...slide, imageUrl: resolvePublicAssetUrl(slide.imageUrl) }
              : slide
          ),
        }
      : {}),
    ...(Array.isArray(raw.paymentMethods)
      ? {
          paymentMethods: raw.paymentMethods.map((pm) =>
            pm && typeof pm === 'object' && typeof pm.logoUrl === 'string'
              ? { ...pm, logoUrl: resolvePublicAssetUrl(pm.logoUrl) }
              : pm
          ),
        }
      : {}),
  };
}

export async function fetchProductsFromFirestore(maxCount = 200): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const sortMs = getProductCreatedTimeMs(data.createdAt, d.id);
        return {
          sortMs,
          product: normalizeProductDocAssets(data as Omit<Product, 'id'>, d.id),
        };
      })
      .sort((a, b) => b.sortMs - a.sortMs)
      .map((entry) => entry.product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductsPage(params: {
  pageSize: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData> | null;
  categoryName?: string;
}): Promise<{
  products: Product[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  try {
    const constraints = [];
    if (params.categoryName) {
      constraints.push(where('category', '==', params.categoryName));
    }
    constraints.push(orderBy('createdAt', 'desc'));
    if (params.lastDoc) {
      constraints.push(startAfter(params.lastDoc));
    }
    constraints.push(limit(params.pageSize + 1));

    const q = query(collection(db, 'products'), ...constraints);
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > params.pageSize;
    const docs = hasMore ? snap.docs.slice(0, params.pageSize) : snap.docs;

    return {
      products: docs.map((d) => normalizeProductDocAssets(d.data() as Omit<Product, 'id'>, d.id)),
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchTopCategoryProductsFromFirestore(): Promise<TopCategoryProduct[]> {
  try {
    const snap = await getDocs(collection(db, 'topCategoryProducts'));
    return snap.docs.map((d) => {
      const data = d.data() as Omit<TopCategoryProduct, 'id'>;
      return {
        ...data,
        id: d.id,
        imageUrl: resolvePublicAssetUrl(data.imageUrl),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'topCategoryProducts');
  }
}

export async function fetchCouponsFromFirestore(): Promise<Coupon[]> {
  try {
    const snap = await getDocs(collection(db, 'coupons'));
    return snap.docs.map((d) => ({ ...(d.data() as Coupon), code: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'coupons');
  }
}

function sortReviewsNewestFirst(list: Review[]): Review[] {
  return [...list].sort((a, b) => {
    const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
    if (dateCmp !== 0) return dateCmp;
    return String(b.id || '').localeCompare(String(a.id || ''));
  });
}

export async function fetchReviewsFromFirestore(maxCount = 200): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(maxCount));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id }));
    return sortReviewsNewestFirst(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export function subscribeReviewsFromFirestore(
  onUpdate: (reviews: Review[]) => void,
  onError?: (err: unknown) => void,
  maxCount = 200
): Unsubscribe {
  const q = query(collection(db, 'reviews'), limit(maxCount));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id }));
      onUpdate(sortReviewsNewestFirst(list));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

export async function fetchWebsiteSettingsFromFirestore(): Promise<Partial<WebsiteSettingsDoc> | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'storefront'));
    if (!snap.exists()) return null;
    return normalizeWebsiteSettingsAssets(snap.data() as Partial<WebsiteSettingsDoc>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/storefront');
  }
}

export function subscribeWebsiteSettings(
  onUpdate: (settings: Partial<WebsiteSettingsDoc> | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'storefront'),
    (snap) => {
      onUpdate(
        snap.exists()
          ? normalizeWebsiteSettingsAssets(snap.data() as Partial<WebsiteSettingsDoc>)
          : null
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'settings/storefront');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

// --- Admin Catalog & Storefront Mutations ---

export async function upsertCategoryInFirestore(cat: Category): Promise<string> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(cat.id || cat.slug || `cat-${Date.now()}`, 'cat');
  const path = `categories/${safeId}`;
  try {
    await setDoc(doc(db, 'categories', safeId), serializeCategory(cat, safeId));
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(categoryId, 'cat');
  try {
    await deleteDoc(doc(db, 'categories', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${safeId}`);
  }
}

export async function upsertProductInFirestore(product: Product, isNew: boolean): Promise<string> {
  const adminUser = await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(product.id || `prod-${Date.now()}`, 'prod');
  const path = `products/${safeId}`;
  const docRef = doc(db, 'products', safeId);

  const performWrite = async (): Promise<OperationType> => {
    let op = isNew ? OperationType.CREATE : OperationType.UPDATE;
    if (!isNew) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        op = OperationType.UPDATE;
        const existingData = existingSnap.data();
        const rawCreatedAt = existingData.createdAt;
        const hasValidTimestamp = rawCreatedAt instanceof Timestamp;
        const hasMatchingId = existingData.id === safeId;
        const hasOnlyAllowedKeys = Object.keys(existingData).every((k) =>
          ALLOWED_PRODUCT_KEYS.has(k)
        );

        if (hasValidTimestamp && hasMatchingId && hasOnlyAllowedKeys) {
          const updatePayload = serializeProduct(product, safeId, false, rawCreatedAt);
          delete updatePayload.id;
          delete updatePayload.createdAt;
          for (const optKey of DELETABLE_OPTIONAL_PRODUCT_KEYS) {
            if (optKey in existingData && !(optKey in updatePayload)) {
              updatePayload[optKey] = deleteField();
            }
          }
          await updateDoc(docRef, updatePayload);
          return op;
        }

        const payload = serializeProduct(
          product,
          safeId,
          !hasValidTimestamp,
          hasValidTimestamp ? rawCreatedAt : undefined
        );
        await setDoc(docRef, payload);
        return op;
      }
      op = OperationType.CREATE;
    }
    await setDoc(docRef, serializeProduct(product, safeId, true));
    return op;
  };

  let actualOp = isNew ? OperationType.CREATE : OperationType.UPDATE;
  try {
    actualOp = await performWrite();
    return safeId;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      try {
        await adminUser.getIdToken(true);
        actualOp = await performWrite();
        return safeId;
      } catch (retryError) {
        handleFirestoreError(retryError, actualOp, path);
      }
    }
    handleFirestoreError(error, actualOp, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(productId, 'prod');
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${safeId}`);
  }

  // Cascade-clean orphaned records tied to the deleted product so Firestore stays lean.
  await Promise.allSettled([
    // 1. Delete private admin purchase cost doc if it exists.
    deleteDoc(doc(db, 'productCosts', safeId)),
    // 2. Delete all reviews (including embedded base64 photos) referencing this product.
    (async () => {
      const reviewSnap = await getDocs(
        query(collection(db, 'reviews'), where('productId', '==', safeId))
      );
      if (reviewSnap.empty) return;
      const docs = reviewSnap.docs;
      for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db);
        docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    })(),
    // 3. Remove deleted product ID from settings/storefront.specialOfferProductIds if present.
    (async () => {
      const settingsRef = doc(db, 'settings', 'storefront');
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) return;
      const data = settingsSnap.data();
      const currentOffers = Array.isArray(data.specialOfferProductIds)
        ? data.specialOfferProductIds.filter((id): id is string => typeof id === 'string')
        : [];
      if (!currentOffers.includes(safeId)) return;
      const nextOffers = currentOffers.filter((id) => id !== safeId);
      await updateDoc(settingsRef, {
        specialOfferProductIds: nextOffers,
        updatedAt: serverTimestamp(),
      });
    })(),
  ]);
}

export async function upsertTopCategoryProductInFirestore(item: TopCategoryProduct): Promise<string> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(item.id || `tcat-${Date.now()}`, 'tcat');
  const path = `topCategoryProducts/${safeId}`;
  const payload = stripUndefined({
    id: safeId,
    name: String(item.name || '').slice(0, 120),
    nameBn: String(item.nameBn || item.name || '').slice(0, 120),
    price: Math.max(0, Number(item.price) || 0),
    sku: item.sku ? String(item.sku).slice(0, 64) : undefined,
    categorySlug: String(item.categorySlug || 'all').slice(0, 100),
    imageUrl: String(item.imageUrl || '').slice(0, 350000),
    badge: item.badge ? String(item.badge).slice(0, 64) : undefined,
    isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'topCategoryProducts', safeId), payload);
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTopCategoryProductFromFirestore(itemId: string): Promise<void> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(itemId, 'tcat');
  try {
    await deleteDoc(doc(db, 'topCategoryProducts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `topCategoryProducts/${safeId}`);
  }
}

export async function upsertCouponInFirestore(coupon: Coupon): Promise<string> {
  await assertVerifiedAdminSession();
  const safeCode = sanitizeDocId(coupon.code.toUpperCase(), 'CPN').slice(0, 32);
  const path = `coupons/${safeCode}`;
  const payload = stripUndefined({
    code: safeCode,
    discountType: coupon.discountType === 'fixed' ? 'fixed' : 'percentage',
    value: Math.max(0, Number(coupon.value) || 0),
    minOrder: Math.max(0, Number(coupon.minOrder) || 0),
    maxDiscount: coupon.maxDiscount !== undefined ? Math.max(0, Number(coupon.maxDiscount) || 0) : undefined,
    expiryDate: String(coupon.expiryDate || '2027-12-31').slice(0, 32),
    active: Boolean(coupon.active),
    description: String(coupon.description || '').slice(0, 300),
    descriptionBn: String(coupon.descriptionBn || '').slice(0, 300),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'coupons', safeCode), payload);
    return safeCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCouponFromFirestore(code: string): Promise<void> {
  await assertVerifiedAdminSession();
  const safeCode = sanitizeDocId(code.toUpperCase(), 'CPN');
  try {
    await deleteDoc(doc(db, 'coupons', safeCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${safeCode}`);
  }
}

export async function saveWebsiteSettingsInFirestore(settings: WebsiteSettingsDoc): Promise<void> {
  await assertVerifiedAdminSession();
  const path = 'settings/storefront';

  const sanitizedBannerSlides = Array.isArray(settings.bannerSlides)
    ? settings.bannerSlides.slice(0, 10).map((rawSlide, idx) => {
        const s = (rawSlide || {}) as Record<string, unknown>;
        const rawImage = String(s.imageUrl || '').trim();
        const safeImage =
          rawImage.startsWith('data:video/') || rawImage.startsWith('blob:')
            ? ''
            : rawImage.slice(0, 350000);
        const rawVideo = typeof s.videoUrl === 'string' ? s.videoUrl.trim() : '';
        const safeVideo =
          rawVideo && !rawVideo.startsWith('blob:') && rawVideo.length <= 500000
            ? rawVideo
            : undefined;
        const safeMediaType =
          s.mediaType === 'video' && (safeVideo || rawVideo.startsWith('blob:'))
            ? safeVideo
              ? 'video'
              : 'image'
            : safeVideo
              ? 'video'
              : 'image';

        return stripUndefined({
          id: String(s.id || `slide-${idx + 1}`).slice(0, 80),
          imageUrl: safeImage,
          videoUrl: safeVideo,
          mediaType: safeMediaType,
          title: String(s.title || `Featured Banner Slide #${idx + 1}`).slice(0, 120),
          titleBn: s.titleBn ? String(s.titleBn).slice(0, 120) : undefined,
          subtitle: s.subtitle ? String(s.subtitle).slice(0, 200) : undefined,
          subtitleBn: s.subtitleBn ? String(s.subtitleBn).slice(0, 200) : undefined,
          tag: s.tag ? String(s.tag).slice(0, 40) : undefined,
          productId: s.productId ? String(s.productId).slice(0, 80) : undefined,
        });
      })
    : [];

  const rawHeroBanner = String(settings.heroBannerImage || '').trim();
  const slideImages = new Set(
    sanitizedBannerSlides
      .map((slide) => (typeof slide.imageUrl === 'string' ? slide.imageUrl : ''))
      .filter(Boolean)
  );
  const firstSlideImage = String(sanitizedBannerSlides[0]?.imageUrl || '').slice(0, 350000);
  const isOrphanedInlineHero =
    rawHeroBanner.startsWith('data:image/') && !slideImages.has(rawHeroBanner);
  const safeHeroBanner =
    rawHeroBanner.startsWith('data:video/') ||
    rawHeroBanner.startsWith('blob:') ||
    isOrphanedInlineHero
      ? firstSlideImage
      : rawHeroBanner.slice(0, 350000);

  const payload = stripUndefined({
    websiteLogo: String(settings.websiteLogo || '').slice(0, 350000),
    websiteLogoText: String(settings.websiteLogoText || '').slice(0, 80),
    footerLogo: String(settings.footerLogo || '').slice(0, 350000),
    footerLogoText: String(settings.footerLogoText || '').slice(0, 80),
    paymentMethods: Array.isArray(settings.paymentMethods) ? settings.paymentMethods.slice(0, 20) : [],
    socialMediaLinks: Array.isArray(settings.socialMediaLinks) ? settings.socialMediaLinks.slice(0, 30) : [],
    insideDhakaDelivery: Math.max(0, Number(settings.insideDhakaDelivery) || 0),
    outsideDhakaDelivery: Math.max(0, Number(settings.outsideDhakaDelivery) || 0),
    freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold) || 0),
    announcementEn: String(settings.announcementEn || '').slice(0, 300),
    announcementBn: String(settings.announcementBn || '').slice(0, 300),
    hotline: String(settings.hotline || '').slice(0, 40),
    heroBannerImage: safeHeroBanner,
    heroBannerButtonText: String(settings.heroBannerButtonText || '').slice(0, 80),
    heroBannerButtonTextBn: String(settings.heroBannerButtonTextBn || '').slice(0, 80),
    heroBannerButtonUrl: String(settings.heroBannerButtonUrl || '').slice(0, 200),
    bannerSlides: sanitizedBannerSlides,
    specialOfferProductIds: Array.isArray(settings.specialOfferProductIds)
      ? Array.from(new Set(settings.specialOfferProductIds.filter(Boolean))).slice(0, 100)
      : [],
    socialLinks: settings.socialLinks || {},
    footerEmail: String(settings.footerEmail || '').slice(0, 254),
    footerPhone: String(settings.footerPhone || '').slice(0, 40),
    footerAddressEn: String(settings.footerAddressEn || '').slice(0, 300),
    footerAddressBn: String(settings.footerAddressBn || '').slice(0, 300),
    getAppUrl: String(settings.getAppUrl || '').slice(0, 500),
    mobileAppUrl: String(settings.mobileAppUrl || '').slice(0, 500),
    updatedAt: serverTimestamp(),
  });

  // Guard against Firestore 1 MiB (1,048,576 bytes) document size limit when multiple inline videos/images exist
  const approxPayloadBytes = JSON.stringify({ ...payload, updatedAt: 'ts' }).length;
  if (approxPayloadBytes > 900000) {
    throw new Error(
      'Total banner media size exceeds cloud storage limit (900 KB per storefront document). Please use external video links (YouTube/Vimeo/MP4 URL) or smaller clips.'
    );
  }

  try {
    await setDoc(doc(db, 'settings', 'storefront'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialCatalogIfEmpty(defaults: {
  categories: Category[];
  products: Product[];
  topCategoryProducts: TopCategoryProduct[];
  coupons: Coupon[];
  settings: WebsiteSettingsDoc;
}): Promise<boolean> {
  try {
    const existingCats = await getDocs(query(collection(db, 'categories'), limit(1)));
    const existingProds = await getDocs(query(collection(db, 'products'), limit(1)));
    if (!existingCats.empty && !existingProds.empty) {
      return false;
    }

    const tasks: Promise<unknown>[] = [];
    if (existingCats.empty) {
      for (const cat of defaults.categories) {
        tasks.push(upsertCategoryInFirestore(cat));
      }
    }
    if (existingProds.empty) {
      for (const prod of defaults.products) {
        tasks.push(upsertProductInFirestore(prod, true));
      }
    }

    const existingTop = await getDocs(query(collection(db, 'topCategoryProducts'), limit(1)));
    if (existingTop.empty) {
      for (const item of defaults.topCategoryProducts) {
        tasks.push(upsertTopCategoryProductInFirestore(item));
      }
    }

    const existingCoupons = await getDocs(query(collection(db, 'coupons'), limit(1)));
    if (existingCoupons.empty) {
      for (const coupon of defaults.coupons) {
        tasks.push(upsertCouponInFirestore(coupon));
      }
    }

    const existingSettings = await getDoc(doc(db, 'settings', 'storefront'));
    if (!existingSettings.exists()) {
      tasks.push(saveWebsiteSettingsInFirestore(defaults.settings));
    }

    await Promise.all(tasks);
    return true;
  } catch (error) {
    console.warn('Initial catalog seeding note:', error);
    return false;
  }
}

// --- Customer Cart & Wishlist Persistence ---

export async function fetchUserCart(uid: string): Promise<CartItem[]> {
  const safeUid = sanitizeDocId(uid, 'usr');
  const path = `carts/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'carts', safeUid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.items) ? (data.items as CartItem[]) : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCart(uid: string, items: CartItem[]): Promise<void> {
  const safeUid = sanitizeDocId(uid, 'usr');
  const path = `carts/${safeUid}`;
  const compactItems = items.slice(0, 50).map((item) => ({
    product: {
      id: item.product.id,
      name: item.product.name,
      nameBn: item.product.nameBn,
      slug: item.product.slug,
      regularPrice: item.product.regularPrice,
      discountPrice: item.product.discountPrice,
      discountPercentage: item.product.discountPercentage,
      sku: item.product.sku,
      brand: item.product.brand,
      category: item.product.category,
      categoryBn: item.product.categoryBn,
      subcategory: item.product.subcategory,
      subcategoryBn: item.product.subcategoryBn,
      images: (item.product.images || []).slice(0, 2),
      inStock: item.product.inStock,
      stock: item.product.stock,
      rating: item.product.rating,
      reviewsCount: item.product.reviewsCount,
      specifications: [],
      sizeVariants: item.product.sizeVariants || [],
      description: '',
      descriptionBn: '',
    },
    quantity: Math.max(1, Number(item.quantity) || 1),
    selectedSize: item.selectedSize || undefined,
    selectedColor: item.selectedColor || undefined,
    sourceLocation: item.sourceLocation || undefined,
    sourceLocationBn: item.sourceLocationBn || undefined,
    sourceSectionId: item.sourceSectionId || undefined,
  }));

  try {
    await setDoc(doc(db, 'carts', safeUid), {
      userId: safeUid,
      items: JSON.parse(JSON.stringify(compactItems)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserWishlist(uid: string): Promise<{
  productIds: string[];
  wishlistAddedAt: Record<string, string>;
}> {
  const safeUid = sanitizeDocId(uid, 'usr');
  const path = `wishlists/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'wishlists', safeUid));
    if (!snap.exists()) return { productIds: [], wishlistAddedAt: {} };
    const data = snap.data();
    return {
      productIds: Array.isArray(data.productIds) ? (data.productIds as string[]) : [],
      wishlistAddedAt:
        data.wishlistAddedAt && typeof data.wishlistAddedAt === 'object'
          ? (data.wishlistAddedAt as Record<string, string>)
          : {},
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWishlist(
  uid: string,
  productIds: string[],
  wishlistAddedAt: Record<string, string>
): Promise<void> {
  const safeUid = sanitizeDocId(uid, 'usr');
  const path = `wishlists/${safeUid}`;
  try {
    await setDoc(doc(db, 'wishlists', safeUid), {
      userId: safeUid,
      productIds: productIds.slice(0, 100),
      wishlistAddedAt: wishlistAddedAt || {},
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Authoritative Server-Verified Order Placement & Fulfillment ---

class StockValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StockValidationError';
  }
}

export async function placeVerifiedOrderInFirestore(params: {
  customer: CustomerInfo;
  cartItems: CartItem[];
  paymentMethod: PaymentMethod;
  transactionId?: string;
  couponCode?: string;
  insideDhakaFallback: number;
  outsideDhakaFallback: number;
  freeShippingFallback: number;
}): Promise<Order> {
  const currentUser = await assertVerifiedEmailUser('place an order');
  if (!params.cartItems || params.cartItems.length === 0) {
    throw new Error('Your shopping cart is empty.');
  }

  const safeUid = sanitizeDocId(currentUser.uid, 'usr');
  const cartSlice = params.cartItems.slice(0, 50);

  // 1. Pre-fetch optional coupon & authoritative delivery fee settings before transaction
  let couponDocData: Coupon | null = null;
  const cleanCode = (params.couponCode || '').trim().toUpperCase();
  if (cleanCode && /^[a-zA-Z0-9_\-]+$/.test(cleanCode)) {
    try {
      const couponSnap = await getDocFromServer(doc(db, 'coupons', cleanCode));
      if (couponSnap.exists()) {
        couponDocData = couponSnap.data() as Coupon;
      }
    } catch {
      // Ignore unreachable optional coupon lookup
    }
  }

  let insideRate = params.insideDhakaFallback;
  let outsideRate = params.outsideDhakaFallback;
  let freeThreshold = params.freeShippingFallback;
  try {
    const settingsSnap = await getDocFromServer(doc(db, 'settings', 'storefront'));
    if (settingsSnap.exists()) {
      const s = settingsSnap.data();
      if (typeof s.insideDhakaDelivery === 'number') insideRate = s.insideDhakaDelivery;
      if (typeof s.outsideDhakaDelivery === 'number') outsideRate = s.outsideDhakaDelivery;
      if (typeof s.freeShippingThreshold === 'number') freeThreshold = s.freeShippingThreshold;
    }
  } catch {
    // Use fallback settings if settings/storefront hasn't been seeded yet
  }

  const now = new Date();
  const orderId = sanitizeDocId(`ord-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`, 'ord');
  const orderNumber = `RaSa-${Math.floor(101 + Math.random() * 899)}`;
  const dateDisplay = now.toISOString().split('T')[0];
  const paymentStatus: Order['paymentStatus'] =
    params.paymentMethod === 'COD' ? 'Due on Delivery' : 'Pending Verification';
  const orderPath = `orders/${orderId}`;

  const uniqueProdIds = Array.from(
    new Set(cartSlice.map((item) => sanitizeDocId(item.product.id, 'prod')))
  );

  const executeOrderTransaction = (): Promise<Order> =>
    runTransaction(db, async (transaction) => {
      // A. Read all ordered product documents first (Firestore requires all reads before writes)
      const firestoreProducts = new Map<string, Product>();
      for (const safeProdId of uniqueProdIds) {
        const prodSnap = await transaction.get(doc(db, 'products', safeProdId));
        if (prodSnap.exists()) {
          firestoreProducts.set(safeProdId, {
            ...(prodSnap.data() as Omit<Product, 'id'>),
            id: prodSnap.id,
          });
        }
      }

      // B. Validate live stock & pricing across all cart items
      const verifiedItems: OrderItem[] = [];
      const stockAdjustmentsByProdId: Record<string, StockAdjustmentItem[]> = {};
      const cumulativeQtyByProduct: Record<string, number> = {};
      const cumulativeQtyBySize: Record<string, number> = {};
      let computedSubtotal = 0;

      for (const item of cartSlice) {
        const safeProdId = sanitizeDocId(item.product.id, 'prod');
        const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
        const authProduct = firestoreProducts.get(safeProdId) || item.product;

        const totalProductStock =
          authProduct.inStock === false
            ? 0
            : Math.max(0, Math.floor(Number(authProduct.stock) || 0));

        if (totalProductStock <= 0) {
          throw new StockValidationError(`"${authProduct.name}" is currently out of stock.`);
        }

        const nextProdTotal = (cumulativeQtyByProduct[safeProdId] || 0) + qty;
        if (nextProdTotal > totalProductStock) {
          throw new StockValidationError(
            `Only ${totalProductStock} unit(s) available in stock for "${authProduct.name}".`
          );
        }
        cumulativeQtyByProduct[safeProdId] = nextProdTotal;

        if (
          Array.isArray(authProduct.colors) &&
          authProduct.colors.length > 1 &&
          (!item.selectedColor || !item.selectedColor.name?.trim())
        ) {
          throw new StockValidationError(
            `Please select a preferred color for "${authProduct.name}" before placing an order.`
          );
        }

        const matchedColor =
          Array.isArray(authProduct.colors) && item.selectedColor
            ? authProduct.colors.find(
                (c) =>
                  (item.selectedColor?.hex &&
                    c.hex?.toLowerCase() === item.selectedColor.hex.toLowerCase()) ||
                  (item.selectedColor?.name &&
                    c.name?.toLowerCase() === item.selectedColor.name.toLowerCase())
              )
            : undefined;

        const availableVariantSizes =
          matchedColor?.sizes && matchedColor.sizes.length > 0
            ? matchedColor.sizes
            : authProduct.sizes || [];
        if (availableVariantSizes.length > 1 && !item.selectedSize?.trim()) {
          throw new StockValidationError(
            `Please select a specific size for "${authProduct.name}" before placing an order.`
          );
        }

        if (matchedColor && typeof matchedColor.stock === 'number') {
          const colorStock = Math.min(
            totalProductStock,
            Math.max(0, Math.floor(Number(matchedColor.stock)))
          );
          const colorKey = `${safeProdId}::color::${matchedColor.hex || matchedColor.name}`;
          const nextColorTotal = (cumulativeQtyBySize[colorKey] || 0) + qty;
          if (nextColorTotal > colorStock) {
            throw new StockValidationError(
              `Only ${colorStock} unit(s) available for "${authProduct.name}" (${matchedColor.name}).`
            );
          }
          cumulativeQtyBySize[colorKey] = nextColorTotal;
        }

        let unitPrice = Number(authProduct.discountPrice) || Number(authProduct.regularPrice) || 0;
        let unitRegularPrice = Number(authProduct.regularPrice) || unitPrice;
        if (item.selectedSize && Array.isArray(authProduct.sizeVariants)) {
          const matchedVariant = authProduct.sizeVariants.find(
            (sv) => sv.size === item.selectedSize
          );
          if (matchedVariant) {
            if (typeof matchedVariant.stock === 'number') {
              const sizeKey = `${safeProdId}::${item.selectedSize}`;
              const nextSizeTotal = (cumulativeQtyBySize[sizeKey] || 0) + qty;
              const variantStock = Math.min(
                totalProductStock,
                Math.max(0, Math.floor(Number(matchedVariant.stock)))
              );
              if (nextSizeTotal > variantStock) {
                throw new StockValidationError(
                  `Only ${variantStock} unit(s) available for "${authProduct.name}" (${item.selectedSize}).`
                );
              }
              cumulativeQtyBySize[sizeKey] = nextSizeTotal;
            }
            unitPrice = Number(matchedVariant.price) || unitPrice;
            unitRegularPrice = Number(matchedVariant.regularPrice) || unitRegularPrice;
          }
        }

        unitPrice = Math.max(0, Math.round(unitPrice * 100) / 100);
        unitRegularPrice = Math.max(unitPrice, Math.round(unitRegularPrice * 100) / 100);
        computedSubtotal += unitPrice * qty;

        verifiedItems.push({
          productId: authProduct.id,
          sku: authProduct.sku || 'N/A',
          name: authProduct.name,
          nameBn: authProduct.nameBn || authProduct.name,
          price: unitPrice,
          regularPrice: unitRegularPrice,
          quantity: qty,
          size: item.selectedSize,
          color: item.selectedColor?.name,
          image: matchedColor?.image || item.selectedColor?.image || authProduct.images?.[0] || '',
        });

        if (!stockAdjustmentsByProdId[safeProdId]) {
          stockAdjustmentsByProdId[safeProdId] = [];
        }
        stockAdjustmentsByProdId[safeProdId].push({
          productId: authProduct.id,
          quantity: qty,
          size: item.selectedSize,
          colorName: matchedColor?.name || item.selectedColor?.name,
          colorHex: matchedColor?.hex || item.selectedColor?.hex,
        });
      }

      computedSubtotal = Math.round(computedSubtotal * 100) / 100;

      // C. Validate coupon & compute delivery & total
      let computedDiscount = 0;
      let appliedCouponCode: string | undefined = undefined;
      if (couponDocData) {
        const notExpired =
          !couponDocData.expiryDate ||
          new Date(couponDocData.expiryDate).getTime() >= Date.now() - 86_400_000;
        if (
          couponDocData.active &&
          notExpired &&
          computedSubtotal >= (Number(couponDocData.minOrder) || 0)
        ) {
          if (couponDocData.discountType === 'percentage') {
            let rawDisc = Math.round((computedSubtotal * Number(couponDocData.value || 0)) / 100);
            if (couponDocData.maxDiscount && rawDisc > couponDocData.maxDiscount) {
              rawDisc = Number(couponDocData.maxDiscount);
            }
            computedDiscount = rawDisc;
          } else {
            computedDiscount = Number(couponDocData.value) || 0;
          }
          computedDiscount = Math.max(0, Math.min(computedSubtotal, computedDiscount));
          appliedCouponCode = cleanCode;
        }
      }

      const districtNormalized = params.customer.district.trim().toLowerCase();
      const matchedDistrict = BANGLADESH_DISTRICTS.find(
        (d) => d.name.toLowerCase() === districtNormalized
      );
      const isInsideDhaka = matchedDistrict
        ? matchedDistrict.deliveryZone === 'inside_dhaka'
        : districtNormalized === 'dhaka' || districtNormalized === 'dhaka metro';
      const rawDelivery = isInsideDhaka ? insideRate : outsideRate;
      const computedDelivery =
        freeThreshold > 0 && computedSubtotal >= freeThreshold ? 0 : Math.max(0, rawDelivery);
      const computedTotal = Math.max(
        0,
        Math.round((computedSubtotal - computedDiscount + computedDelivery) * 100) / 100
      );

      const sanitizedCustomer: CustomerInfo = {
        name: String(params.customer.name || '').slice(0, 120),
        phone: String(params.customer.phone || '').slice(0, 40),
        email: String(params.customer.email || currentUser.email || '').slice(0, 254),
        division: String(params.customer.division || '').slice(0, 64),
        district: String(params.customer.district || '').slice(0, 64),
        thana: String(params.customer.thana || '').slice(0, 64),
        streetAddress: String(params.customer.streetAddress || '').slice(0, 500),
        orderNotes: params.customer.orderNotes ? String(params.customer.orderNotes).slice(0, 500) : '',
      };

      const orderDocPayload = stripUndefined({
        id: orderId,
        orderNumber,
        userId: safeUid,
        date: dateDisplay,
        status: 'Pending' as OrderStatus,
        customer: sanitizedCustomer,
        items: JSON.parse(JSON.stringify(verifiedItems)),
        subtotal: computedSubtotal,
        discount: computedDiscount,
        couponCode: appliedCouponCode,
        deliveryCharge: computedDelivery,
        totalAmount: computedTotal,
        paymentMethod: String(params.paymentMethod || 'COD').slice(0, 64),
        paymentStatus,
        transactionId: params.transactionId ? String(params.transactionId).trim().slice(0, 128) : undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // D. Atomically decrement stock on each ordered Firestore product & create the order
      for (const safeProdId of uniqueProdIds) {
        const existingProd = firestoreProducts.get(safeProdId);
        const adjItems = stockAdjustmentsByProdId[safeProdId];
        if (!existingProd || !adjItems || adjItems.length === 0) continue;

        const adjusted = computeProductStockAdjustment(existingProd, adjItems, 'decrement');
        const stockUpdatePayload: Record<string, unknown> = {
          stock: adjusted.stock,
          inStock: adjusted.inStock,
          soldCount: adjusted.soldCount,
          updatedAt: serverTimestamp(),
        };
        if (adjusted.sizeVariantsChanged && adjusted.sizeVariants) {
          stockUpdatePayload.sizeVariants = adjusted.sizeVariants;
        }
        if (adjusted.colorsChanged && adjusted.colors) {
          stockUpdatePayload.colors = adjusted.colors;
        }
        transaction.update(doc(db, 'products', safeProdId), stockUpdatePayload);
      }

      transaction.set(doc(db, 'orders', orderId), orderDocPayload);

      return {
        id: orderId,
        orderNumber,
        userId: safeUid,
        date: dateDisplay,
        status: 'Pending',
        customer: sanitizedCustomer,
        items: verifiedItems,
        subtotal: computedSubtotal,
        discount: computedDiscount,
        couponCode: appliedCouponCode,
        deliveryCharge: computedDelivery,
        totalAmount: computedTotal,
        paymentMethod: params.paymentMethod,
        paymentStatus,
        transactionId: params.transactionId,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
    });

  let finalOrder: Order;

  try {
    finalOrder = await executeOrderTransaction();
  } catch (error) {
    if (error instanceof StockValidationError) {
      throw error;
    }
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      try {
        await currentUser.getIdToken(true);
        finalOrder = await executeOrderTransaction();
      } catch (retryError) {
        if (retryError instanceof StockValidationError) {
          throw retryError;
        }
        handleFirestoreError(retryError, OperationType.WRITE, orderPath);
      }
    } else {
      handleFirestoreError(error, OperationType.WRITE, orderPath);
    }
  }

  // Create customer notification asynchronously (non-blocking if quota/rules fail silently)
  const notifId = sanitizeDocId(`notif-${orderId}-placed`, 'notif');
  void setDoc(doc(db, 'notifications', notifId), {
    id: notifId,
    userId: safeUid,
    type: 'order',
    orderId,
    orderNumber,
    newStatus: 'Pending',
    title: `Order ID: #${orderNumber}`,
    message: `Thank you! Your order #${orderNumber} (${finalOrder.totalAmount} BDT) has been received and is pending confirmation.`,
    timestamp: now.toISOString(),
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }).catch(() => undefined);

  return finalOrder;
}

function getOrderSortTimestampMs(orderData: {
  createdAt?: unknown;
  date?: unknown;
  id?: unknown;
}): number {
  const rawCreated = orderData.createdAt;
  if (rawCreated instanceof Timestamp) {
    return rawCreated.toMillis();
  }
  if (rawCreated && typeof rawCreated === 'object') {
    const tsObj = rawCreated as { toMillis?: () => number; seconds?: number };
    if (typeof tsObj.toMillis === 'function') {
      const ms = tsObj.toMillis();
      if (Number.isFinite(ms)) return ms;
    }
    if (typeof tsObj.seconds === 'number' && Number.isFinite(tsObj.seconds)) {
      return tsObj.seconds * 1000;
    }
  }
  if (typeof rawCreated === 'number' && Number.isFinite(rawCreated)) {
    return rawCreated;
  }
  if (typeof rawCreated === 'string' && rawCreated) {
    const parsed = Date.parse(rawCreated);
    if (!Number.isNaN(parsed)) return parsed;
  }

  const idMatch = String(orderData.id || '').match(/(\d{12,15})/);
  if (idMatch) {
    const idMs = Number(idMatch[1]);
    if (Number.isFinite(idMs) && idMs > 0) return idMs;
  }

  if (typeof orderData.date === 'string' && orderData.date) {
    const parsedDate = Date.parse(orderData.date);
    if (!Number.isNaN(parsedDate)) return parsedDate;
  }

  return 0;
}

export function sortOrdersNewestFirst(list: Order[]): Order[] {
  return [...list].sort((a, b) => {
    const timeDiff = getOrderSortTimestampMs(b) - getOrderSortTimestampMs(a);
    if (timeDiff !== 0) return timeDiff;
    const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
    if (dateCmp !== 0) return dateCmp;
    return String(b.id || '').localeCompare(String(a.id || ''));
  });
}

function mapOrderDoc(d: QueryDocumentSnapshot<DocumentData>): Order {
  const data = d.data();
  const sortMs = getOrderSortTimestampMs({
    createdAt: data.createdAt,
    date: data.date,
    id: d.id,
  });
  return {
    ...(data as Omit<Order, 'id'>),
    id: d.id,
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : typeof data.createdAt === 'string' && data.createdAt
          ? data.createdAt
          : sortMs > 0
            ? new Date(sortMs).toISOString()
            : undefined,
    updatedAt:
      data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate().toISOString()
        : typeof data.updatedAt === 'string' && data.updatedAt
          ? data.updatedAt
          : undefined,
  };
}

export async function fetchOrdersForUser(uid: string): Promise<Order[]> {
  const safeUid = sanitizeDocId(uid, 'usr');
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', safeUid));
    const snap = await getDocs(q);
    return sortOrdersNewestFirst(snap.docs.map(mapOrderDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  await assertVerifiedAdminSession();
  try {
    const q = query(collection(db, 'orders'), limit(500));
    const snap = await getDocs(q);
    return sortOrdersNewestFirst(snap.docs.map(mapOrderDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export function subscribeOrdersForUser(
  uid: string,
  onUpdate: (orders: Order[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeDocId(uid, 'usr');
  const q = query(collection(db, 'orders'), where('userId', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(sortOrdersNewestFirst(snap.docs.map(mapOrderDoc)));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

export function subscribeAllOrdersForAdmin(
  onUpdate: (orders: Order[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'orders'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(sortOrdersNewestFirst(snap.docs.map(mapOrderDoc)));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

export async function updateOrderInFirestore(
  orderId: string,
  updates: {
    status?: OrderStatus;
    paymentStatus?: Order['paymentStatus'];
    courierDetails?: Order['courierDetails'];
  },
  orderContext?: {
    userId?: string;
    orderNumber?: string;
    oldStatus?: OrderStatus;
    items?: OrderItem[];
  }
): Promise<void> {
  await assertVerifiedAdminSession();
  const safeId = sanitizeDocId(orderId, 'ord');
  const path = `orders/${safeId}`;
  const payload = stripUndefined({
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    courierDetails: updates.courierDetails,
    updatedAt: serverTimestamp(),
  });

  const wasInactive =
    orderContext?.oldStatus === 'Cancelled' || orderContext?.oldStatus === 'Returned';
  const willBeInactive = updates.status === 'Cancelled' || updates.status === 'Returned';
  const stockMode: 'restore' | 'decrement' | null =
    updates.status && !wasInactive && willBeInactive
      ? 'restore'
      : updates.status && wasInactive && !willBeInactive
        ? 'decrement'
        : null;

  try {
    if (stockMode && orderContext?.items && orderContext.items.length > 0) {
      const itemsByProdId: Record<string, StockAdjustmentItem[]> = {};
      for (const item of orderContext.items) {
        const safeProdId = sanitizeDocId(item.productId, 'prod');
        if (!itemsByProdId[safeProdId]) itemsByProdId[safeProdId] = [];
        itemsByProdId[safeProdId].push({
          productId: item.productId,
          quantity: item.quantity,
          size: item.size,
          colorName: item.color,
        });
      }
      const uniqueProdIds = Object.keys(itemsByProdId);

      await runTransaction(db, async (transaction) => {
        const firestoreProducts = new Map<string, Product>();
        for (const safeProdId of uniqueProdIds) {
          const snap = await transaction.get(doc(db, 'products', safeProdId));
          if (snap.exists()) {
            firestoreProducts.set(safeProdId, {
              ...(snap.data() as Omit<Product, 'id'>),
              id: snap.id,
            });
          }
        }

        for (const safeProdId of uniqueProdIds) {
          const existingProd = firestoreProducts.get(safeProdId);
          if (!existingProd) continue;
          const adjusted = computeProductStockAdjustment(
            existingProd,
            itemsByProdId[safeProdId],
            stockMode
          );
          const stockUpdatePayload: Record<string, unknown> = {
            stock: adjusted.stock,
            inStock: adjusted.inStock,
            soldCount: adjusted.soldCount,
            updatedAt: serverTimestamp(),
          };
          if (adjusted.sizeVariantsChanged && adjusted.sizeVariants) {
            stockUpdatePayload.sizeVariants = adjusted.sizeVariants;
          }
          if (adjusted.colorsChanged && adjusted.colors) {
            stockUpdatePayload.colors = adjusted.colors;
          }
          transaction.update(doc(db, 'products', safeProdId), stockUpdatePayload);
        }

        transaction.update(doc(db, 'orders', safeId), payload);
      });
    } else {
      await updateDoc(doc(db, 'orders', safeId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (updates.status && orderContext?.userId) {
    const safeUid = sanitizeDocId(orderContext.userId, 'usr');
    const notifId = sanitizeDocId(`notif-${safeId}-${updates.status}-${Date.now()}`, 'notif');
    const formattedOrderNo = formatRaSaOrderCode(orderContext.orderNumber || safeId);
    void setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: safeUid,
      type: 'order',
      orderId: safeId,
      orderNumber: orderContext.orderNumber || safeId,
      oldStatus: orderContext.oldStatus || 'Pending',
      newStatus: updates.status,
      title: `Order ID: ${formattedOrderNo} · ${updates.status}`,
      message: `Your order ${formattedOrderNo} status has been updated to ${updates.status}.`,
      timestamp: new Date().toISOString(),
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }
}

export class OrderCancellationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderCancellationError';
  }
}

export async function cancelOrderByCustomerInFirestore(
  orderId: string,
  orderContext?: {
    orderNumber?: string;
    oldStatus?: OrderStatus;
  }
): Promise<void> {
  const currentUser = await assertVerifiedEmailUser('cancel this order');
  const safeUid = sanitizeDocId(currentUser.uid, 'usr');
  const safeId = sanitizeDocId(orderId, 'ord');
  const path = `orders/${safeId}`;

  try {
    await runTransaction(db, async (transaction) => {
      const orderRef = doc(db, 'orders', safeId);
      const snap = await transaction.get(orderRef);
      if (!snap.exists()) {
        throw new OrderCancellationError('Order not found.');
      }
      const data = snap.data();
      if (data.userId !== safeUid) {
        throw new OrderCancellationError('You can only cancel your own orders.');
      }
      const currentStatus = String(data.status || '') as OrderStatus;
      if (currentStatus === 'Cancelled') {
        throw new OrderCancellationError('This order is already cancelled.');
      }
      if (!['Pending', 'Confirmed', 'Processing'].includes(currentStatus)) {
        throw new OrderCancellationError(
          'This order has already been dispatched and can no longer be cancelled.'
        );
      }
      const placedMs = getOrderSortTimestampMs({
        createdAt: data.createdAt,
        date: data.date,
        id: snap.id,
      });
      if (placedMs <= 0 || Date.now() > placedMs + 3 * 60 * 60 * 1000) {
        throw new OrderCancellationError(
          'The 3-hour cancellation window for this order has expired.'
        );
      }
      transaction.update(orderRef, {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof OrderCancellationError) {
      throw error;
    }
    const errCode = (error as { code?: string })?.code;
    if (errCode === 'permission-denied') {
      throw new OrderCancellationError(
        'Cancellation is no longer available for this order (the 3-hour window may have expired).'
      );
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const formattedOrderNo = formatRaSaOrderCode(orderContext?.orderNumber || safeId);
  const notifId = sanitizeDocId(`notif-${safeId}-Cancelled-${Date.now()}`, 'notif');
  void setDoc(doc(db, 'notifications', notifId), {
    id: notifId,
    userId: safeUid,
    type: 'order',
    orderId: safeId,
    orderNumber: orderContext?.orderNumber || safeId,
    oldStatus: orderContext?.oldStatus || 'Pending',
    newStatus: 'Cancelled',
    title: `Order ID: ${formattedOrderNo} · Cancelled`,
    message: `You cancelled order ${formattedOrderNo} within the 3-hour cancellation window.`,
    timestamp: new Date().toISOString(),
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }).catch(() => undefined);
}

export async function fetchAllCustomersForAdmin(): Promise<UserProfile[]> {
  await assertVerifiedAdminSession();
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(250)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || 'Customer'),
        email: String(data.email || ''),
        phone: String(data.phone || ''),
        division: data.division ? String(data.division) : undefined,
        district: data.district ? String(data.district) : undefined,
        thana: data.thana ? String(data.thana) : undefined,
        address: data.address ? String(data.address) : undefined,
        photo: data.photo ? String(data.photo) : undefined,
        role: 'customer',
        emailVerified: Boolean(data.emailVerified),
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
        savedAddresses: Array.isArray(data.savedAddresses) ? data.savedAddresses : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

// --- Reviews ---

export async function createReviewInFirestore(review: Omit<Review, 'id'>): Promise<Review> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to submit a product review.');
  }
  const isAdminSession = await verifyAdminClaimsOrUid(currentUser);
  if (!currentUser.emailVerified && !isAdminSession) {
    throw new Error('Please verify your email address before you submit a product review.');
  }
  const safeUid = sanitizeDocId(currentUser.uid, 'usr');
  const reviewId = sanitizeDocId(`rev-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`, 'rev');
  const dateStr = review.date || new Date().toISOString().split('T')[0];

  const payload = stripUndefined({
    id: reviewId,
    productId: String(review.productId || '').slice(0, 128),
    userId: safeUid,
    userName: String(review.userName || currentUser.displayName || 'Customer').slice(0, 100),
    city: String(review.city || 'Dhaka').slice(0, 64),
    rating: Math.min(5, Math.max(1, Number(review.rating) || 5)),
    date: String(dateStr).slice(0, 64),
    comment: String(review.comment || '').slice(0, 2000),
    verifiedBuyer: Boolean(review.verifiedBuyer),
    photos: Array.isArray(review.photos) ? review.photos.slice(0, 4) : [],
    helpfulCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }

  return {
    id: reviewId,
    productId: payload.productId,
    userId: safeUid,
    userName: payload.userName,
    city: payload.city,
    rating: payload.rating,
    date: payload.date,
    comment: payload.comment,
    verifiedBuyer: payload.verifiedBuyer,
    photos: review.photos || [],
    helpfulCount: 0,
  };
}

export async function incrementReviewHelpfulInFirestore(reviewId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to mark reviews helpful.');
  }
  const safeId = sanitizeDocId(reviewId, 'rev');
  try {
    await updateDoc(doc(db, 'reviews', safeId), {
      helpfulCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${safeId}`);
  }
}

export async function updateReviewInFirestore(
  reviewId: string,
  updates: {
    userName?: string;
    city?: string;
    rating?: number;
    comment?: string;
    photos?: string[];
    verifiedBuyer?: boolean;
  }
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to edit a product review.');
  }
  const isAdminSession = await verifyAdminClaimsOrUid(currentUser);
  if (!currentUser.emailVerified && !isAdminSession) {
    throw new Error('Please verify your email address before you edit a product review.');
  }

  const safeId = sanitizeDocId(reviewId, 'rev');
  const ref = doc(db, 'reviews', safeId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      // Seeded/local-only review without a Firestore document
      return;
    }

    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.userName !== undefined) {
      const trimmedName = updates.userName.trim().slice(0, 100);
      if (trimmedName.length > 0) {
        payload.userName = trimmedName;
      }
    }
    if (updates.city !== undefined) {
      const trimmedCity = updates.city.trim().slice(0, 64);
      if (trimmedCity.length > 0) {
        payload.city = trimmedCity;
      }
    }
    if (updates.rating !== undefined) {
      payload.rating = Math.min(5, Math.max(1, Number(updates.rating) || 5));
    }
    if (updates.comment !== undefined) {
      const trimmedComment = updates.comment.trim().slice(0, 2000);
      if (trimmedComment.length > 0) {
        payload.comment = trimmedComment;
      }
    }
    if (updates.photos !== undefined) {
      payload.photos = Array.isArray(updates.photos) ? updates.photos.slice(0, 4) : [];
    }
    if (updates.verifiedBuyer !== undefined && isAdminSession) {
      payload.verifiedBuyer = Boolean(updates.verifiedBuyer);
    }

    await updateDoc(ref, stripUndefined(payload));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${safeId}`);
  }
}

export async function deleteReviewFromFirestore(reviewId: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to delete a product review.');
  }
  const isAdminSession = await verifyAdminClaimsOrUid(currentUser);
  if (!currentUser.emailVerified && !isAdminSession) {
    throw new Error('Please verify your email address before you delete a product review.');
  }

  const safeId = sanitizeDocId(reviewId, 'rev');
  const ref = doc(db, 'reviews', safeId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return;
    }
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${safeId}`);
  }
}

// --- Notifications & Chat Subscriptions ---

export function subscribeUserNotifications(
  uid: string,
  onUpdate: (items: OrderNotification[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeDocId(uid, 'usr');
  const q = query(collection(db, 'notifications'), where('userId', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<OrderNotification, 'id'>), id: d.id }))
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

export async function markNotificationReadInFirestore(id: string): Promise<void> {
  const safeId = sanitizeDocId(id, 'notif');
  try {
    await updateDoc(doc(db, 'notifications', safeId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${safeId}`);
  }
}

export async function deleteNotificationsForUserInFirestore(ids: string[]): Promise<void> {
  if (!ids || ids.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of ids.slice(0, 400)) {
      const safeId = sanitizeDocId(id, 'notif');
      batch.delete(doc(db, 'notifications', safeId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'notifications');
  }
}

export async function createNotificationInFirestore(
  notif: Omit<OrderNotification, 'id'>,
  targetUserId: string
): Promise<OrderNotification> {
  const safeUid = sanitizeDocId(targetUserId, 'usr');
  const notifId = sanitizeDocId(`notif-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`, 'notif');
  const timestamp = notif.timestamp || new Date().toISOString();
  const payload = stripUndefined({
    ...notif,
    id: notifId,
    userId: safeUid,
    timestamp,
    read: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'notifications', notifId), payload);
    return { ...notif, id: notifId, userId: safeUid, timestamp };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

export function subscribeChatsFromFirestore(
  uid: string,
  isAdmin: boolean,
  onUpdate: (chats: CustomerChatConversation[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeDocId(uid, 'usr');
  const q = isAdmin
    ? query(collection(db, 'chats'), limit(100))
    : query(collection(db, 'chats'), where('customerId', '==', safeUid));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<CustomerChatConversation, 'id'>),
        id: d.id,
      }));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'chats');
      } catch (err) {
        onError?.(err);
      }
    }
  );
}

export async function upsertChatConversationInFirestore(
  conv: CustomerChatConversation
): Promise<void> {
  const safeId = sanitizeDocId(conv.id, 'chat');
  const safeCustomerId = sanitizeDocId(conv.customerId, 'usr');
  const docRef = doc(db, 'chats', safeId);
  const existing = await getDoc(docRef);

  const rawMessages = Array.isArray(conv.messages) ? conv.messages.slice(-200) : [];
  const sanitizedMessages = rawMessages.map((msg) => {
    const cleanImage =
      typeof msg.imageUrl === 'string' && isValidImageUrl(msg.imageUrl)
        ? msg.imageUrl.trim().slice(0, 180_000)
        : undefined;
    return stripUndefined({
      id: String(msg.id || `msg-${Date.now()}`).slice(0, 128),
      sender: msg.sender === 'admin' || msg.sender === 'bot' ? msg.sender : 'customer',
      senderName: String(msg.senderName || 'User').slice(0, 120),
      text: String(msg.text || '').slice(0, 2000),
      imageUrl: cleanImage,
      time: String(msg.time || '').slice(0, 64),
      timestamp: String(msg.timestamp || new Date().toISOString()).slice(0, 64),
      readByAdmin: typeof msg.readByAdmin === 'boolean' ? msg.readByAdmin : undefined,
      readByCustomer: typeof msg.readByCustomer === 'boolean' ? msg.readByCustomer : undefined,
    });
  });

  // Guard total serialized messages size so Firestore doc stays safely below 1MB limit
  let totalImageBytes = 0;
  for (let i = sanitizedMessages.length - 1; i >= 0; i--) {
    const img = sanitizedMessages[i].imageUrl;
    if (typeof img === 'string') {
      if (totalImageBytes + img.length > 720_000) {
        delete sanitizedMessages[i].imageUrl;
        if (!sanitizedMessages[i].text) {
          sanitizedMessages[i].text = '[Earlier image]';
        }
      } else {
        totalImageBytes += img.length;
      }
    }
  }

  const baseFields = stripUndefined({
    id: safeId,
    customerId: safeCustomerId,
    customerName: String(conv.customerName || 'Customer').slice(0, 120),
    customerPhone: String(conv.customerPhone || '').slice(0, 40),
    customerEmail: String(conv.customerEmail || '').slice(0, 254),
    customerAvatar: conv.customerAvatar ? String(conv.customerAvatar).slice(0, 350000) : undefined,
    lastMessage: String(conv.lastMessage || '').slice(0, 1000),
    lastMessageTime: String(conv.lastMessageTime || '').slice(0, 64),
    unreadAdminCount: Math.max(0, Number(conv.unreadAdminCount) || 0),
    unreadCustomerCount: Math.max(0, Number(conv.unreadCustomerCount) || 0),
    online: Boolean(conv.online),
    messages: sanitizedMessages,
    ordersCount: Math.max(0, Number(conv.ordersCount) || 0),
    totalSpent: Math.max(0, Number(conv.totalSpent) || 0),
    updatedAt: serverTimestamp(),
  });

  try {
    if (existing.exists()) {
      await updateDoc(docRef, {
        lastMessage: baseFields.lastMessage,
        lastMessageTime: baseFields.lastMessageTime,
        unreadAdminCount: baseFields.unreadAdminCount,
        unreadCustomerCount: baseFields.unreadCustomerCount,
        online: baseFields.online,
        messages: baseFields.messages,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existing.exists() ? OperationType.UPDATE : OperationType.CREATE, `chats/${safeId}`);
  }
}
