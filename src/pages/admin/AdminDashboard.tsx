import React, { useState, useRef, useEffect } from 'react';
import {
  Shield,
  Package,
  ShoppingBag,
  Users,
  Plus,
  Trash2,
  Edit,
  Printer,
  CheckCircle,
  Search,
  Truck,
  Clock,
  XCircle,
  RotateCcw,
  Image,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Flame,
  Upload,
  Video,
  Play,
  Eye,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Layers,
  CreditCard,
  Share2,
  Smartphone,
  RefreshCw,
  X,
  CheckCircle2,
  Globe,
  Palette,
  UploadCloud,
  MessageCircle,
  EyeOff,
  Save,
  LogIn,
  LogOut,
  AlertCircle,
  BadgePercent,
  Mail,
  Lock,
  Power,
  AlertTriangle,
  Download,
  Star,
  Receipt,
} from 'lucide-react';
import {
  auth,
  extractFriendlyFirestoreError,
  signInAdminWithGoogle,
  subscribeOrderInternalNotes,
  saveOrderInternalNoteToFirestore,
  OrderInternalNoteRecord,
} from '../../lib/firebase';
import {
  subscribeProductCosts,
  saveProductCostToFirestore,
  subscribeBusinessExpenses,
  ProductCostRecord,
  BusinessExpenseRecord,
} from '../../lib/adminFinance';
import { formatFirebaseAuthError } from '../../lib/firebaseAuth';
import { isBootstrappedAdminIdentity } from '../../lib/security';
import { useShop, BannerSlide, DEFAULT_BANNER_SLIDES, DEFAULT_TOP_CATEGORY_PRODUCTS } from '../../context/ShopContext';
import { sortOrdersNewestFirst } from '../../lib/firestoreStore';
import { AdminWhatsAppChats } from '../../components/admin/AdminWhatsAppChats';
import { SalesAnalyticsChart } from '../../components/admin/SalesAnalyticsChart';
import { ProfitLossAnalytics, type AnalyticsPeriodFilter } from '../../components/admin/ProfitLossAnalytics';
import { ExpensesManager } from '../../components/admin/ExpensesManager';
import { formatBDT } from '../../data/bangladeshData';
import {
  readFileAsDataUrl,
  readMultipleFilesAsDataUrls,
  readVideoFile,
  readMultipleVideoFiles,
  isVideoFile,
  isVideoSource,
  isValidImageUrl,
  isValidVideoUrl,
  isGoogleDriveFolderUrl,
  extractGoogleDriveFileId,
  isGoogleDriveUrl,
  getGoogleDriveImageUrl,
  getGoogleDriveVideoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
  probeGoogleDriveVideo,
  getYouTubeEmbedUrl,
  getVimeoEmbedUrl,
  getVideoEmbedUrl,
  getVideoThumbnailUrl,
  sanitizeAppUrl,
  formatRaSaOrderCode,
  formatOrderDateTime,
} from '../../utils';
import { generateColorNameFromHex, getAutoProductColor } from '../../utils/colorGenerator';
import { PrintableInvoice } from '../../components/common/PrintableInvoice';
import { HorizontalScrollBar } from '../../components/common/HorizontalScrollBar';
import {
  Product,
  Category,
  Subcategory,
  Order,
  OrderStatus,
  Coupon,
  TopCategoryProduct,
  PaymentMethodConfig,
  SocialMediaLink,
  SocialPlatform,
  ProductColor,
} from '../../types';

export interface ProductUploadVariantRow {
  id: string;
  imageUrl: string;
  colorName: string;
  colorNameBn: string;
  colorHex: string;
  clothingSizes: string[];
  shoeSizes: string[];
  stock: number;
}

type AdminSolidIconName =
  | 'overview'
  | 'orders'
  | 'messages'
  | 'create-product'
  | 'banner'
  | 'coupons'
  | 'menus'
  | 'settings'
  | 'revenue'
  | 'delivered'
  | 'lock';

const SolidAdminIcon: React.FC<{ name: AdminSolidIconName; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  switch (name) {
    case 'overview':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <rect x="3" y="11" width="4.5" height="10" rx="1.2" />
          <rect x="9.75" y="6" width="4.5" height="15" rx="1.2" />
          <rect x="16.5" y="3" width="4.5" height="18" rx="1.2" />
        </svg>
      );
    case 'orders':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M7 7V6a5 5 0 0 1 10 0v1h2.25A1.75 1.75 0 0 1 21 8.75v10.5A2.75 2.75 0 0 1 18.25 22H5.75A2.75 2.75 0 0 1 3 19.25V8.75A1.75 1.75 0 0 1 4.75 7H7Zm2 0h6V6a3 3 0 1 0-6 0v1Zm0 4a1 1 0 1 0-2 0 5 5 0 0 0 10 0 1 1 0 1 0-2 0 3 3 0 1 1-6 0Z"
          />
        </svg>
      );
    case 'messages':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4.5 3.5h15A2.5 2.5 0 0 1 22 6v10a2.5 2.5 0 0 1-2.5 2.5H8.9l-4.2 3.15A.9.9 0 0 1 3.25 21V18.3A2.5 2.5 0 0 1 2 16V6a2.5 2.5 0 0 1 2.5-2.5Z" />
        </svg>
      );
    case 'create-product':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.75 2.3a1.5 1.5 0 0 0-1.5 0L3.9 6.53a.75.75 0 0 0 0 1.3L12 12.5l8.1-4.67a.75.75 0 0 0 0-1.3L12.75 2.3ZM3 9.45v7.3a1.5 1.5 0 0 0 .75 1.3l7.5 4.33v-8.15L3 9.45Zm9.75 4.78v8.15l7.5-4.33a1.5 1.5 0 0 0 .75-1.3v-7.3l-8.25 4.78Z" />
        </svg>
      );
    case 'banner':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M4.5 3.5h15A2.5 2.5 0 0 1 22 6v12a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 18V6a2.5 2.5 0 0 1 2.5-2.5Zm4 6.5a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Zm-4 7.5 4.3-4.6a1 1 0 0 1 1.44-.03l2.46 2.4 3.4-3.95a1 1 0 0 1 1.54.03L19.5 17.5h-15Z"
          />
        </svg>
      );
    case 'coupons':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M3 5.25A2.25 2.25 0 0 1 5.25 3h5.38a2.25 2.25 0 0 1 1.59.66l8.12 8.12a2.25 2.25 0 0 1 0 3.18l-5.38 5.38a2.25 2.25 0 0 1-3.18 0L3.66 12.22A2.25 2.25 0 0 1 3 10.63V5.25Zm5.25 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"
          />
        </svg>
      );
    case 'menus':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M11.27 2.4a1.5 1.5 0 0 1 1.46 0l8.5 4.63a.75.75 0 0 1 0 1.32l-8.5 4.63a1.5 1.5 0 0 1-1.46 0L2.77 8.35a.75.75 0 0 1 0-1.32l8.5-4.63Z" />
          <path d="M3.15 11.42a.75.75 0 0 1 1.02-.29L12 15.4l7.83-4.27a.75.75 0 1 1 .72 1.32l-8.19 4.46a.75.75 0 0 1-.72 0l-8.2-4.46a.75.75 0 0 1-.29-1.03Z" />
          <path d="M3.15 15.42a.75.75 0 0 1 1.02-.29L12 19.4l7.83-4.27a.75.75 0 1 1 .72 1.32l-8.19 4.46a.75.75 0 0 1-.72 0l-8.2-4.46a.75.75 0 0 1-.29-1.03Z" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10.4 2.25a1.5 1.5 0 0 0-1.47 1.21l-.27 1.36a7.7 7.7 0 0 0-1.66.96l-1.3-.47a1.5 1.5 0 0 0-1.82.66l-1.6 2.77a1.5 1.5 0 0 0 .33 1.9l1.04.88a7.9 7.9 0 0 0 0 1.92l-1.04.88a1.5 1.5 0 0 0-.33 1.9l1.6 2.77a1.5 1.5 0 0 0 1.82.66l1.3-.47c.51.39 1.07.72 1.66.96l.27 1.36a1.5 1.5 0 0 0 1.47 1.21h3.2a1.5 1.5 0 0 0 1.47-1.21l.27-1.36c.59-.24 1.15-.57 1.66-.96l1.3.47a1.5 1.5 0 0 0 1.82-.66l1.6-2.77a1.5 1.5 0 0 0-.33-1.9l-1.04-.88a7.9 7.9 0 0 0 0-1.92l1.04-.88a1.5 1.5 0 0 0 .33-1.9l-1.6-2.77a1.5 1.5 0 0 0-1.82-.66l-1.3.47a7.7 7.7 0 0 0-1.66-.96l-.27-1.36a1.5 1.5 0 0 0-1.47-1.21h-3.2ZM12 15.25a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5Z"
          />
        </svg>
      );
    case 'revenue':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a9.75 9.75 0 1 0 0 19.5 9.75 9.75 0 0 0 0-19.5ZM12.75 6a.75.75 0 0 0-1.5 0v.78c-1.7.26-2.9 1.4-2.9 2.9 0 1.63 1.17 2.47 3.03 2.93l.17.04c1.48.37 1.98.82 1.98 1.6 0 .82-.74 1.4-1.85 1.4-1.05 0-1.78-.45-2.06-1.2a.75.75 0 1 0-1.41.51c.43 1.18 1.52 1.98 3.04 2.15V18a.75.75 0 0 0 1.5 0v-.86c1.73-.28 2.86-1.46 2.86-2.96 0-1.6-.96-2.55-3.16-3.1l-.17-.04c-1.33-.33-1.83-.72-1.83-1.44 0-.73.65-1.28 1.62-1.28.9 0 1.5.38 1.76.96a.75.75 0 1 0 1.37-.62c-.41-.9-1.25-1.56-2.55-1.8V6Z"
          />
        </svg>
      );
    case 'delivered':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a9.75 9.75 0 1 0 0 19.5 9.75 9.75 0 0 0 0-19.5Zm4.28 7.97a.75.75 0 0 0-1.06-1.06L11 13.38l-2.22-2.22a.75.75 0 1 0-1.06 1.06l2.75 2.75a.75.75 0 0 0 1.06 0l4.75-4.75Z"
          />
        </svg>
      );
    case 'lock':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25a4.75 4.75 0 0 0-4.75 4.75V9.5H6a2.5 2.5 0 0 0-2.5 2.5v7.5A2.5 2.5 0 0 0 6 22h12a2.5 2.5 0 0 0 2.5-2.5V12A2.5 2.5 0 0 0 18 9.5h-1.25V7A4.75 4.75 0 0 0 12 2.25Zm3.25 7.25V7a3.25 3.25 0 0 0-6.5 0v2.5h6.5ZM12 13.75a1.5 1.5 0 0 0-.75 2.8v1.7a.75.75 0 0 0 1.5 0v-1.7a1.5 1.5 0 0 0-.75-2.8Z"
          />
        </svg>
      );
  }
};

export const AdminDashboard: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryActive,
    moveCategory,
    addSubcategory,
    updateSubcategory,
    deleteSubcategory,
    toggleSubcategoryActive,
    moveSubcategory,
    orders,
    updateOrderStatus,
    coupons,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    toggleCouponStatus,
    adminSettings,
    updateAdminSettings,
    addPaymentMethod,
    updatePaymentMethod,
    deletePaymentMethod,
    addSocialMediaLink,
    updateSocialMediaLink,
    deleteSocialMediaLink,
    updateWebsiteLogo,
    deleteWebsiteLogo,
    updateFooterLogo,
    deleteFooterLogo,
    setActivePage,
    specialOfferProducts,
    toggleProductSpecialOffer,
    updateBannerSlides,
    openSpecialOfferPanel,
    topCategoryProducts,
    addTopCategoryProduct,
    updateTopCategoryProduct,
    deleteTopCategoryProduct,
    openTopCategoryPanel,
    openTopCategoryProductOrder,
    totalUnreadChatCount,
    firebaseUser,
    authLoading,
    isAdminVerified,
    firestoreSyncError,
    clearFirestoreSyncError,
    sessionNotice,
    clearSessionNotice,
    customers,
    refreshCustomers,
    refreshOrders,
    loginWithEmail,
    loginWithGoogle,
    resendVerificationEmail,
    reloadVerificationStatus,
    logoutUser,
    reviews,
    deleteReview,
    refreshReviews,
    navigateToProduct,
    isDarkMode,
  } = useShop();

  const [activeAdminTab, setActiveAdminTab] = useState<
    'overview' | 'expenses' | 'customers' | 'reviews' | 'create-product' | 'orders' | 'messages' | 'products' | 'top-category' | 'special-offers' | 'banner' | 'categories' | 'coupons' | 'menus' | 'settings'
  >('overview');
  const [adminNotice, setAdminNotice] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isRefreshingCustomers, setIsRefreshingCustomers] = useState(false);
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'verified' | 'with-photos' | '5' | '4' | '3' | '2' | '1'>('all');
  const [isRefreshingReviews, setIsRefreshingReviews] = useState(false);
  const [confirmDeleteAdminReviewId, setConfirmDeleteAdminReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [adminReviewLightboxPhoto, setAdminReviewLightboxPhoto] = useState<string | null>(null);
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [showAdminLoginPassword, setShowAdminLoginPassword] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminVerifyMsg, setAdminVerifyMsg] = useState<string | null>(null);
  const [isLoggingInAdmin, setIsLoggingInAdmin] = useState(false);

  const [createProductType, setCreateProductType] = useState<
    'catalog' | 'top-category' | 'special-offer'
  >('catalog');
  const [targetDestinations, setTargetDestinations] = useState<{
    catalog: boolean;
    topCategory: boolean;
    specialOffer: boolean;
  }>({
    catalog: true,
    topCategory: false,
    specialOffer: false,
  });
  const [productCreationSuccessMessage, setProductCreationSuccessMessage] = useState<string | null>(null);
  const [productSavedCheckmark, setProductSavedCheckmark] = useState<{
    mode: 'created' | 'updated';
    name: string;
  } | null>(null);
  const productSavedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (productSavedTimerRef.current) {
        window.clearTimeout(productSavedTimerRef.current);
      }
    };
  }, []);

  const [invoiceToPrint, setInvoiceToPrint] = useState<Order | null>(null);

  // Admin-Only Order Internal Notes State
  const [internalNotesMap, setInternalNotesMap] = useState<Record<string, OrderInternalNoteRecord>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingNoteOrderId, setSavingNoteOrderId] = useState<string | null>(null);
  const [savedNoteOrderId, setSavedNoteOrderId] = useState<string | null>(null);
  const [noteDbError, setNoteDbError] = useState<string | null>(null);
  const [isSigningInFirebase, setIsSigningInFirebase] = useState(false);

  // Admin-Only Finance State (Private Purchase Prices & Business Expenses)
  const [productCostsMap, setProductCostsMap] = useState<Record<string, ProductCostRecord>>({});
  const [businessExpenses, setBusinessExpenses] = useState<BusinessExpenseRecord[]>([]);
  const [financeDbError, setFinanceDbError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !firebaseUser || !isAdminVerified) {
      setInternalNotesMap({});
      setProductCostsMap({});
      setBusinessExpenses([]);
      return;
    }
    setNoteDbError(null);
    setFinanceDbError(null);
    const unsubNotes = subscribeOrderInternalNotes(
      (notesMap) => {
        setInternalNotesMap(notesMap);
        setNoteDbError(null);
      },
      (errMessage) => {
        setNoteDbError(
          extractFriendlyFirestoreError(
            new Error(errMessage),
            'Missing or insufficient permissions to read internal notes.'
          )
        );
      }
    );
    const unsubCosts = subscribeProductCosts(
      (costsMap) => {
        setProductCostsMap(costsMap);
      },
      (errMessage) => {
        setFinanceDbError(
          extractFriendlyFirestoreError(
            new Error(errMessage),
            'Missing or insufficient permissions to read private purchase prices.'
          )
        );
      }
    );
    const unsubExpenses = subscribeBusinessExpenses(
      (list) => {
        setBusinessExpenses(list);
      },
      (errMessage) => {
        setFinanceDbError(
          extractFriendlyFirestoreError(
            new Error(errMessage),
            'Missing or insufficient permissions to read business expenses.'
          )
        );
      }
    );
    return () => {
      unsubNotes();
      unsubCosts();
      unsubExpenses();
    };
  }, [authLoading, firebaseUser, isAdminVerified]);

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminLoginEmail.trim() || !adminLoginPassword) {
      setAdminLoginError('Please enter your administrator email and password.');
      return;
    }
    setIsLoggingInAdmin(true);
    setAdminLoginError(null);
    setAdminVerifyMsg(null);
    clearSessionNotice();
    try {
      await loginWithEmail(adminLoginEmail.trim(), adminLoginPassword, 'admin');
    } catch (err) {
      setAdminLoginError(formatFirebaseAuthError(err));
    } finally {
      setIsLoggingInAdmin(false);
    }
  };

  const handleAdminFirebaseSignIn = async () => {
    setIsSigningInFirebase(true);
    setNoteDbError(null);
    setAdminLoginError(null);
    setAdminVerifyMsg(null);
    clearSessionNotice();
    try {
      await loginWithGoogle('admin');
    } catch (err) {
      const msg = formatFirebaseAuthError(err);
      setNoteDbError(msg);
      setAdminLoginError(msg);
    } finally {
      setIsSigningInFirebase(false);
    }
  };

  const handleSaveInternalNote = async (ord: Order) => {
    const currentNoteValue =
      draftNotes[ord.id] !== undefined
        ? draftNotes[ord.id]
        : internalNotesMap[ord.id]?.note || '';

    setSavingNoteOrderId(ord.id);
    setNoteDbError(null);

    try {
      if (!auth.currentUser) {
        await signInAdminWithGoogle();
      }
      await saveOrderInternalNoteToFirestore({
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        note: currentNoteValue,
        exists: Boolean(internalNotesMap[ord.id]),
      });
      setDraftNotes((prev) => {
        const next = { ...prev };
        delete next[ord.id];
        return next;
      });
      setSavedNoteOrderId(ord.id);
      window.setTimeout(() => {
        setSavedNoteOrderId((curr) => (curr === ord.id ? null : curr));
      }, 2500);
    } catch (err) {
      setNoteDbError(
        extractFriendlyFirestoreError(err, 'Unable to save internal order note to Firestore.')
      );
    } finally {
      setSavingNoteOrderId(null);
    }
  };

  // Settings Sub-tab: 'logos' | 'payments' | 'socials' | 'app-links' | 'delivery'
  const [settingsSubTab, setSettingsSubTab] = useState<'logos' | 'payments' | 'socials' | 'app-links' | 'delivery'>('logos');

  // App Download Links Draft State ('Get App' sidebar button & 'Mobile Apps' footer badge)
  const [getAppUrlDraft, setGetAppUrlDraft] = useState<string>(adminSettings.getAppUrl || '');
  const [mobileAppUrlDraft, setMobileAppUrlDraft] = useState<string>(adminSettings.mobileAppUrl || '');
  const [appLinksActionMsg, setAppLinksActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setGetAppUrlDraft(adminSettings.getAppUrl || '');
  }, [adminSettings.getAppUrl]);

  useEffect(() => {
    setMobileAppUrlDraft(adminSettings.mobileAppUrl || '');
  }, [adminSettings.mobileAppUrl]);

  const handleSaveAppLinks = (target: 'getApp' | 'mobileApp' | 'both') => {
    const rawGetApp = getAppUrlDraft.trim();
    const rawMobileApp = mobileAppUrlDraft.trim();

    let nextGetApp = adminSettings.getAppUrl || '';
    let nextMobileApp = adminSettings.mobileAppUrl || '';

    if (target === 'getApp' || target === 'both') {
      if (rawGetApp) {
        const sanitized = sanitizeAppUrl(rawGetApp);
        if (!sanitized) {
          setAppLinksActionMsg({
            type: 'error',
            text: "Please enter a valid URL for the 'Get App' section (e.g., https://play.google.com/...).",
          });
          return;
        }
        nextGetApp = sanitized;
        setGetAppUrlDraft(sanitized);
      } else {
        nextGetApp = '';
      }
    }

    if (target === 'mobileApp' || target === 'both') {
      if (rawMobileApp) {
        const sanitized = sanitizeAppUrl(rawMobileApp);
        if (!sanitized) {
          setAppLinksActionMsg({
            type: 'error',
            text: "Please enter a valid URL for the footer 'Mobile Apps' section (e.g., https://play.google.com/...).",
          });
          return;
        }
        nextMobileApp = sanitized;
        setMobileAppUrlDraft(sanitized);
      } else {
        nextMobileApp = '';
      }
    }

    const updates: Partial<typeof adminSettings> = {};
    if (target === 'getApp' || target === 'both') updates.getAppUrl = nextGetApp;
    if (target === 'mobileApp' || target === 'both') updates.mobileAppUrl = nextMobileApp;

    updateAdminSettings(updates);
    setAppLinksActionMsg({
      type: 'success',
      text:
        target === 'getApp'
          ? nextGetApp
            ? "Sidebar 'Get App' link saved and synced to the storefront."
            : "Sidebar 'Get App' link cleared (opens built-in QR modal)."
          : target === 'mobileApp'
          ? nextMobileApp
            ? "Footer 'Mobile Apps' link saved and synced to the storefront."
            : "Footer 'Mobile Apps' link cleared (opens built-in Get App modal)."
          : "App links for 'Get App' and footer 'Mobile Apps' saved and synced.",
    });
    setTimeout(() => setAppLinksActionMsg(null), 4000);
  };

  // Delivery Fees & Contact Info Draft State
  const [deliveryDraft, setDeliveryDraft] = useState({
    insideDhakaDelivery: String(adminSettings.insideDhakaDelivery ?? 60),
    outsideDhakaDelivery: String(adminSettings.outsideDhakaDelivery ?? 120),
    freeShippingThreshold: String(adminSettings.freeShippingThreshold ?? 3000),
    hotline: adminSettings.hotline || '',
    announcementEn: adminSettings.announcementEn || '',
    announcementBn: adminSettings.announcementBn || '',
    footerEmail: adminSettings.footerEmail || '',
    footerPhone: adminSettings.footerPhone || '',
    footerAddressEn: adminSettings.footerAddressEn || '',
    footerAddressBn: adminSettings.footerAddressBn || '',
  });
  const [deliveryActionMsg, setDeliveryActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDeliveryDraft({
      insideDhakaDelivery: String(adminSettings.insideDhakaDelivery ?? 60),
      outsideDhakaDelivery: String(adminSettings.outsideDhakaDelivery ?? 120),
      freeShippingThreshold: String(adminSettings.freeShippingThreshold ?? 3000),
      hotline: adminSettings.hotline || '',
      announcementEn: adminSettings.announcementEn || '',
      announcementBn: adminSettings.announcementBn || '',
      footerEmail: adminSettings.footerEmail || '',
      footerPhone: adminSettings.footerPhone || '',
      footerAddressEn: adminSettings.footerAddressEn || '',
      footerAddressBn: adminSettings.footerAddressBn || '',
    });
  }, [
    adminSettings.insideDhakaDelivery,
    adminSettings.outsideDhakaDelivery,
    adminSettings.freeShippingThreshold,
    adminSettings.hotline,
    adminSettings.announcementEn,
    adminSettings.announcementBn,
    adminSettings.footerEmail,
    adminSettings.footerPhone,
    adminSettings.footerAddressEn,
    adminSettings.footerAddressBn,
  ]);

  const hasDeliveryChanges =
    Number(deliveryDraft.insideDhakaDelivery || 0) !== Number(adminSettings.insideDhakaDelivery ?? 0) ||
    Number(deliveryDraft.outsideDhakaDelivery || 0) !== Number(adminSettings.outsideDhakaDelivery ?? 0) ||
    Number(deliveryDraft.freeShippingThreshold || 0) !== Number(adminSettings.freeShippingThreshold ?? 0) ||
    deliveryDraft.hotline !== (adminSettings.hotline || '') ||
    deliveryDraft.announcementEn !== (adminSettings.announcementEn || '') ||
    deliveryDraft.announcementBn !== (adminSettings.announcementBn || '') ||
    deliveryDraft.footerEmail !== (adminSettings.footerEmail || '') ||
    deliveryDraft.footerPhone !== (adminSettings.footerPhone || '') ||
    deliveryDraft.footerAddressEn !== (adminSettings.footerAddressEn || '') ||
    deliveryDraft.footerAddressBn !== (adminSettings.footerAddressBn || '');

  const handleSaveDeliverySettings = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const inside = Number(deliveryDraft.insideDhakaDelivery);
    const outside = Number(deliveryDraft.outsideDhakaDelivery);
    const threshold = Number(deliveryDraft.freeShippingThreshold);

    if (!Number.isFinite(inside) || inside < 0 || !Number.isFinite(outside) || outside < 0 || !Number.isFinite(threshold) || threshold < 0) {
      setDeliveryActionMsg({
        type: 'error',
        text: 'Delivery charges and free delivery threshold must be valid numbers of 0 or greater.',
      });
      return;
    }

    const emailTrimmed = deliveryDraft.footerEmail.trim();
    if (emailTrimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setDeliveryActionMsg({
        type: 'error',
        text: 'Please enter a valid Footer Email address.',
      });
      return;
    }

    updateAdminSettings({
      insideDhakaDelivery: Math.round(inside),
      outsideDhakaDelivery: Math.round(outside),
      freeShippingThreshold: Math.round(threshold),
      hotline: deliveryDraft.hotline.trim(),
      announcementEn: deliveryDraft.announcementEn.trim(),
      announcementBn: deliveryDraft.announcementBn.trim(),
      footerEmail: emailTrimmed,
      footerPhone: deliveryDraft.footerPhone.trim(),
      footerAddressEn: deliveryDraft.footerAddressEn.trim(),
      footerAddressBn: deliveryDraft.footerAddressBn.trim(),
    });

    setDeliveryActionMsg({
      type: 'success',
      text: 'Delivery charges and contact details saved successfully.',
    });
    setTimeout(() => setDeliveryActionMsg(null), 4000);
  };

  const handleResetDeliveryDraft = () => {
    setDeliveryDraft({
      insideDhakaDelivery: String(adminSettings.insideDhakaDelivery ?? 60),
      outsideDhakaDelivery: String(adminSettings.outsideDhakaDelivery ?? 120),
      freeShippingThreshold: String(adminSettings.freeShippingThreshold ?? 3000),
      hotline: adminSettings.hotline || '',
      announcementEn: adminSettings.announcementEn || '',
      announcementBn: adminSettings.announcementBn || '',
      footerEmail: adminSettings.footerEmail || '',
      footerPhone: adminSettings.footerPhone || '',
      footerAddressEn: adminSettings.footerAddressEn || '',
      footerAddressBn: adminSettings.footerAddressBn || '',
    });
    setDeliveryActionMsg(null);
  };

  // Website & Footer Logo Edit States
  const [logoActionMsg, setLogoActionMsg] = useState<{ type: 'web' | 'footer' | 'error'; text: string } | null>(null);
  const [dragTargetLogo, setDragTargetLogo] = useState<'web' | 'footer' | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState<'web' | 'footer' | null>(null);

  // Payment Method Create State
  const [showAddPaymentModal, setShowAddPaymentModal] = useState<boolean>(false);
  const [newPayName, setNewPayName] = useState<string>('');
  const [newPayNameBn, setNewPayNameBn] = useState<string>('');
  const [newPayType, setNewPayType] = useState<PaymentMethodConfig['type']>('mobile_banking');
  const [newPayAccountNumber, setNewPayAccountNumber] = useState<string>('');
  const [newPayBadge, setNewPayBadge] = useState<string>('');
  const [newPayLogoUrl, setNewPayLogoUrl] = useState<string>('');
  const [newPayInstructions, setNewPayInstructions] = useState<string>('');
  const [newPayInstructionsBn, setNewPayInstructionsBn] = useState<string>('');
  const [paymentActionMsg, setPaymentActionMsg] = useState<string | null>(null);

  // Payment Method Edit State
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<PaymentMethodConfig | null>(null);
  const [editPayName, setEditPayName] = useState<string>('');
  const [editPayNameBn, setEditPayNameBn] = useState<string>('');
  const [editPayType, setEditPayType] = useState<PaymentMethodConfig['type']>('mobile_banking');
  const [editPayAccountNumber, setEditPayAccountNumber] = useState<string>('');
  const [editPayBadge, setEditPayBadge] = useState<string>('');
  const [editPayLogoUrl, setEditPayLogoUrl] = useState<string>('');
  const [editPayInstructions, setEditPayInstructions] = useState<string>('');
  const [editPayInstructionsBn, setEditPayInstructionsBn] = useState<string>('');
  const [editPayIsActive, setEditPayIsActive] = useState<boolean>(true);

  // Social Media Link Create State
  const [showAddSocialModal, setShowAddSocialModal] = useState<boolean>(false);
  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialPlatform>('facebook');
  const [newSocialLabel, setNewSocialLabel] = useState<string>('');
  const [newSocialUrl, setNewSocialUrl] = useState<string>('');
  const [socialActionMsg, setSocialActionMsg] = useState<string | null>(null);

  // Social Media Edit State
  const [editingSocialMedia, setEditingSocialMedia] = useState<SocialMediaLink | null>(null);
  const [editSocialPlatform, setEditSocialPlatform] = useState<SocialPlatform>('facebook');
  const [editSocialLabel, setEditSocialLabel] = useState<string>('');
  const [editSocialUrl, setEditSocialUrl] = useState<string>('');
  const [editSocialIsActive, setEditSocialIsActive] = useState<boolean>(true);

  const handleSaveWebsiteLogo = (urlToSave: string) => {
    updateWebsiteLogo(urlToSave);
    setLogoActionMsg({ type: 'web', text: 'Website header logo uploaded and updated successfully!' });
    setTimeout(() => setLogoActionMsg(null), 3500);
  };

  const handleDeleteWebsiteLogo = () => {
    deleteWebsiteLogo();
    setLogoActionMsg({ type: 'web', text: 'Website logo deleted. Header now displays clean "RaSa Shop" text logo.' });
    setTimeout(() => setLogoActionMsg(null), 4000);
  };

  const handleSaveFooterLogo = (urlToSave: string) => {
    updateFooterLogo(urlToSave);
    setLogoActionMsg({ type: 'footer', text: 'Footer logo uploaded and updated successfully!' });
    setTimeout(() => setLogoActionMsg(null), 3500);
  };

  const handleDeleteFooterLogo = () => {
    deleteFooterLogo();
    setLogoActionMsg({ type: 'footer', text: 'Footer logo deleted. Footer now displays "RaSa Shop" branding.' });
    setTimeout(() => setLogoActionMsg(null), 4000);
  };

  const handleCreatePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayName.trim()) return;

    addPaymentMethod({
      name: newPayName.trim(),
      nameBn: newPayNameBn.trim() || newPayName.trim(),
      type: newPayType,
      accountNumber: newPayAccountNumber.trim() || undefined,
      badgeText: newPayBadge.trim() || undefined,
      logoUrl: newPayLogoUrl.trim() || undefined,
      instructions: newPayInstructions.trim() || undefined,
      instructionsBn: newPayInstructionsBn.trim() || undefined,
      isActive: true,
      isCustom: true,
    });

    setPaymentActionMsg(`Payment method "${newPayName.trim()}" added successfully!`);
    setShowAddPaymentModal(false);
    setNewPayName('');
    setNewPayNameBn('');
    setNewPayAccountNumber('');
    setNewPayBadge('');
    setNewPayLogoUrl('');
    setNewPayInstructions('');
    setNewPayInstructionsBn('');
    setTimeout(() => setPaymentActionMsg(null), 4000);
  };

  const handleCreateSocialLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSocialUrl.trim()) return;

    const platformDefaultLabels: Record<SocialPlatform, string> = {
      facebook: 'Facebook',
      youtube: 'YouTube',
      linkedin: 'LinkedIn',
      instagram: 'Instagram',
      messenger: 'Messenger',
      whatsapp: 'WhatsApp',
      telegram: 'Telegram',
      twitter: 'Twitter',
      tiktok: 'TikTok',
      pinterest: 'Pinterest',
      discord: 'Discord',
      reddit: 'Reddit',
      threads: 'Threads',
      other: 'Social Channel',
    };

    addSocialMediaLink({
      platform: newSocialPlatform,
      label: newSocialLabel.trim() || platformDefaultLabels[newSocialPlatform] || 'Social Channel',
      url: newSocialUrl.trim(),
      isActive: true,
    });

    setSocialActionMsg(`Added ${platformDefaultLabels[newSocialPlatform] || 'Social channel'} to footer links!`);
    setShowAddSocialModal(false);
    setNewSocialUrl('');
    setNewSocialLabel('');
    setTimeout(() => setSocialActionMsg(null), 4000);
  };

  const handleOpenEditPaymentModal = (method: PaymentMethodConfig) => {
    setEditingPaymentMethod(method);
    setEditPayName(method.name);
    setEditPayNameBn(method.nameBn || method.name);
    setEditPayType(method.type || 'mobile_banking');
    setEditPayAccountNumber(method.accountNumber || '');
    setEditPayBadge(method.badgeText || '');
    setEditPayLogoUrl(method.logoUrl || '');
    setEditPayInstructions(method.instructions || '');
    setEditPayInstructionsBn(method.instructionsBn || '');
    setEditPayIsActive(method.isActive !== false);
  };

  const handleSaveEditedPaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaymentMethod || !editPayName.trim()) return;

    updatePaymentMethod(editingPaymentMethod.id, {
      name: editPayName.trim(),
      nameBn: editPayNameBn.trim() || editPayName.trim(),
      type: editPayType,
      accountNumber: editPayAccountNumber.trim() || undefined,
      badgeText: editPayBadge.trim() || undefined,
      logoUrl: editPayLogoUrl.trim() || undefined,
      instructions: editPayInstructions.trim() || undefined,
      instructionsBn: editPayInstructionsBn.trim() || undefined,
      isActive: editPayIsActive,
    });

    setPaymentActionMsg(`Payment method "${editPayName.trim()}" updated successfully!`);
    setEditingPaymentMethod(null);
    setTimeout(() => setPaymentActionMsg(null), 3500);
  };

  const handleOpenEditSocialModal = (link: SocialMediaLink) => {
    setEditingSocialMedia(link);
    setEditSocialPlatform(link.platform);
    setEditSocialLabel(link.label);
    setEditSocialUrl(link.url);
    setEditSocialIsActive(link.isActive !== false);
  };

  const handleSaveEditedSocialMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSocialMedia || !editSocialUrl.trim()) return;

    const platformDefaultLabels: Record<SocialPlatform, string> = {
      facebook: 'Facebook',
      youtube: 'YouTube',
      linkedin: 'LinkedIn',
      instagram: 'Instagram',
      messenger: 'Messenger',
      whatsapp: 'WhatsApp',
      telegram: 'Telegram',
      twitter: 'Twitter',
      tiktok: 'TikTok',
      pinterest: 'Pinterest',
      discord: 'Discord',
      reddit: 'Reddit',
      threads: 'Threads',
      other: 'Social Channel',
    };

    updateSocialMediaLink(editingSocialMedia.id, {
      platform: editSocialPlatform,
      label: editSocialLabel.trim() || platformDefaultLabels[editSocialPlatform] || 'Social Channel',
      url: editSocialUrl.trim(),
      isActive: editSocialIsActive,
    });

    setSocialActionMsg(`Social channel "${editSocialLabel || editSocialPlatform}" updated successfully!`);
    setEditingSocialMedia(null);
    setTimeout(() => setSocialActionMsg(null), 3500);
  };

  // Auto-Sliding Banner Slides State for "Banner Photo & Video Upload" (Firestore allows up to 10 slides)
  const MAX_BANNER_SLIDES = 10;
  const hasUnsavedBannerChangesRef = useRef(false);
  const [bannerSlidesList, setBannerSlidesList] = useState<BannerSlide[]>(() => {
    const existing = adminSettings.bannerSlides;
    if (Array.isArray(existing) && existing.length > 0) {
      return existing.slice(0, MAX_BANNER_SLIDES);
    }
    return DEFAULT_BANNER_SLIDES;
  });
  const [activeSlideEditIdx, setActiveSlideEditIdx] = useState<number>(0);
  const [previewSlideIdx, setPreviewSlideIdx] = useState<number>(0);
  const [bannerSaveSuccess, setBannerSaveSuccess] = useState<string | null>(null);
  const [previewLang, setPreviewLang] = useState<'en' | 'bn'>('en');
  const [isUploadingBannerSlide, setIsUploadingBannerSlide] = useState(false);
  const [isDraggingBannerSlide, setIsDraggingBannerSlide] = useState(false);
  const [isDraggingBannerVideo, setIsDraggingBannerVideo] = useState(false);
  const [bannerUploadError, setBannerUploadError] = useState<string | null>(null);
  const [bannerMediaTab, setBannerMediaTab] = useState<'image' | 'video'>('image');
  const [bannerVideoUrlInput, setBannerVideoUrlInput] = useState('');
  const [bannerVideoNotice, setBannerVideoNotice] = useState<string | null>(null);

  // Create New Banner Slide Modal State
  const [showCreateBannerModal, setShowCreateBannerModal] = useState(false);
  const [newSlideMediaType, setNewSlideMediaType] = useState<'image' | 'video'>('image');
  const [newSlideImageUrl, setNewSlideImageUrl] = useState('');
  const [newSlideVideoUrl, setNewSlideVideoUrl] = useState('');
  const [newSlideVideoNotice, setNewSlideVideoNotice] = useState<string | null>(null);
  const [newSlideTitle, setNewSlideTitle] = useState('');
  const [newSlideSubtitle, setNewSlideSubtitle] = useState('');
  const [newSlideTag, setNewSlideTag] = useState('SPECIAL OFFER');
  const [newSlideProductId, setNewSlideProductId] = useState('');
  const [isUploadingNewBannerSlide, setIsUploadingNewBannerSlide] = useState(false);
  const [isDraggingNewBannerSlide, setIsDraggingNewBannerSlide] = useState(false);
  const [isDraggingNewBannerVideo, setIsDraggingNewBannerVideo] = useState(false);
  const [newSlideUploadError, setNewSlideUploadError] = useState<string | null>(null);

  const isBannerSlideVideoActive = (slide?: BannerSlide | null): boolean => {
    if (!slide) return false;
    const vid = (slide.videoUrl || '').trim();
    if (!vid) return false;
    if (slide.mediaType === 'image') return false;
    return slide.mediaType === 'video' || Boolean(vid);
  };

  const getAdminBannerEmbedPlaybackUrl = (rawUrl: string): string | null => {
    const ytEmbed = getYouTubeEmbedUrl(rawUrl);
    if (ytEmbed) {
      const vidId = ytEmbed.split('/').pop() || '';
      return `${ytEmbed}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&rel=0${vidId ? `&playlist=${vidId}` : ''}`;
    }
    const vimeoEmbed = getVimeoEmbedUrl(rawUrl);
    if (vimeoEmbed) {
      return `${vimeoEmbed}?autoplay=1&muted=1&loop=1&background=1`;
    }
    return getVideoEmbedUrl(rawUrl);
  };

  useEffect(() => {
    const activeSlide = bannerSlidesList[activeSlideEditIdx];
    if (!activeSlide) return;
    const vid = (activeSlide.videoUrl || '').trim();
    setBannerMediaTab(vid && activeSlide.mediaType !== 'image' ? 'video' : 'image');
    setBannerVideoUrlInput(
      vid && !vid.startsWith('data:') && !vid.startsWith('blob:') ? vid : ''
    );
    setBannerVideoNotice(null);
    setBannerUploadError(null);
  }, [activeSlideEditIdx]);

  useEffect(() => {
    if (hasUnsavedBannerChangesRef.current) return;
    const existing = adminSettings.bannerSlides;
    if (Array.isArray(existing) && existing.length > 0) {
      const next = existing.slice(0, MAX_BANNER_SLIDES);
      setBannerSlidesList(next);
      setActiveSlideEditIdx((prev) => Math.min(prev, next.length - 1));
      setPreviewSlideIdx((prev) => Math.min(prev, next.length - 1));
    }
  }, [adminSettings.bannerSlides]);

  // Menus & Sub-Menus State
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuNameBn, setNewMenuNameBn] = useState('');
  const [newMenuIconUrl, setNewMenuIconUrl] = useState('');
  const [selectedParentMenuSlug, setSelectedParentMenuSlug] = useState(
    categories[0]?.slug || 'mens-wear'
  );
  const [newSubMenuName, setNewSubMenuName] = useState('');
  const [newSubMenuNameBn, setNewSubMenuNameBn] = useState('');
  const [newSubMenuIconUrl, setNewSubMenuIconUrl] = useState('');
  const [isUploadingMenuIcon, setIsUploadingMenuIcon] = useState<
    'menu' | 'submenu' | 'edit-menu' | 'edit-submenu' | null
  >(null);
  const [menuIconError, setMenuIconError] = useState<{
    target: 'menu' | 'submenu' | 'edit-menu' | 'edit-submenu';
    text: string;
  } | null>(null);
  const [menuManageNotice, setMenuManageNotice] = useState<string | null>(null);

  // Edit & Delete Main Menu State
  const [editingMenu, setEditingMenu] = useState<Category | null>(null);
  const [editMenuName, setEditMenuName] = useState('');
  const [editMenuNameBn, setEditMenuNameBn] = useState('');
  const [editMenuIconUrl, setEditMenuIconUrl] = useState('');
  const [editMenuIsActive, setEditMenuIsActive] = useState(true);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);

  // Edit & Delete Sub-Menu State
  const [editingSubMenu, setEditingSubMenu] = useState<{
    categoryId: string;
    categoryName: string;
    sub: Subcategory;
  } | null>(null);
  const [editSubMenuName, setEditSubMenuName] = useState('');
  const [editSubMenuNameBn, setEditSubMenuNameBn] = useState('');
  const [editSubMenuIconUrl, setEditSubMenuIconUrl] = useState('');
  const [editSubMenuIsActive, setEditSubMenuIsActive] = useState(true);
  const [confirmDeleteSubMenuKey, setConfirmDeleteSubMenuKey] = useState<string | null>(null);

  // Dedicated "Special Offer Products" Upload Form State
  const [showAddOfferModal, setShowAddOfferModal] = useState<boolean>(false);
  const [offerProdName, setOfferProdName] = useState<string>('');
  const [offerProdNameBn, setOfferProdNameBn] = useState<string>('');
  const [offerProdCategory, setOfferProdCategory] = useState<string>('mens-wear');
  const [offerProdSubcategory, setOfferProdSubcategory] = useState<string>('Shirt');
  const [offerProdRegularPrice, setOfferProdRegularPrice] = useState<number>(2400);
  const [offerProdDiscountPrice, setOfferProdDiscountPrice] = useState<number>(1200);
  const [offerProdStock, setOfferProdStock] = useState<number>(40);
  const [offerProdSku, setOfferProdSku] = useState<string>(() => `MEN-${Math.floor(1000 + Math.random() * 9000)}`);
  const [offerProdBadge, setOfferProdBadge] = useState<string>('50% OFF');
  const [offerProdImage, setOfferProdImage] = useState<string>(
    'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80'
  );
  const [offerProdDiscountPercent, setOfferProdDiscountPercent] = useState<number>(50);
  const [offerProdDesc, setOfferProdDesc] = useState<string>('');
  const [specialOfferSearch, setSpecialOfferSearch] = useState<string>('');
  const [specialOfferStatusFilter, setSpecialOfferStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [offerUploadSuccess, setOfferUploadSuccess] = useState<string | null>(null);

  const handleOfferRegularPriceChange = (val: number) => {
    const reg = Number(val) || 0;
    setOfferProdRegularPrice(reg);
    if (offerProdDiscountPercent > 0) {
      const sale = Math.round(reg * (1 - offerProdDiscountPercent / 100));
      setOfferProdDiscountPrice(Math.max(0, sale));
    }
  };

  const handleOfferDiscountPercentChange = (val: number) => {
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setOfferProdDiscountPercent(pct);
    if (offerProdRegularPrice > 0) {
      const sale = Math.round(offerProdRegularPrice * (1 - pct / 100));
      setOfferProdDiscountPrice(Math.max(0, sale));
    }
    setOfferProdBadge(pct > 0 ? `${pct}% OFF` : 'SPECIAL OFFER');
  };

  const handleOfferDiscountPriceChange = (val: number) => {
    const sale = Math.max(0, Number(val) || 0);
    setOfferProdDiscountPrice(sale);
    if (offerProdRegularPrice > 0 && sale < offerProdRegularPrice) {
      const pct = Math.round(((offerProdRegularPrice - sale) / offerProdRegularPrice) * 100);
      setOfferProdDiscountPercent(pct);
      setOfferProdBadge(pct > 0 ? `${pct}% OFF` : 'SPECIAL OFFER');
    }
  };

  // Dedicated "Top Category Products" Upload & Management State
  const [showAddTopCatModal, setShowAddTopCatModal] = useState<boolean>(false);
  const [topCatName, setTopCatName] = useState<string>('');
  const [topCatNameBn, setTopCatNameBn] = useState<string>('');
  const [topCatPrice, setTopCatPrice] = useState<number>(550);
  const [topCatCategorySlug, setTopCatCategorySlug] = useState<string>('stationery');
  const [topCatSku, setTopCatSku] = useState<string>(() => `STN-${Math.floor(1000 + Math.random() * 9000)}`);
  const [topCatImageUrl, setTopCatImageUrl] = useState<string>(
    'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80'
  );
  const [topCatBadge, setTopCatBadge] = useState<string>('Popular');
  const [topCatSearch, setTopCatSearch] = useState<string>('');
  const [topCatStatusFilter, setTopCatStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [topCatSuccessMessage, setTopCatSuccessMessage] = useState<string | null>(null);

  const handleCreateTopCategoryProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topCatName.trim() || !topCatPrice) return;

    addTopCategoryProduct({
      name: topCatName.trim(),
      nameBn: topCatNameBn.trim() || topCatName.trim(),
      price: Number(topCatPrice) || 550,
      sku: topCatSku.trim() || `TC-${Math.floor(1000 + Math.random() * 9000)}`,
      categorySlug: topCatCategorySlug || 'all',
      imageUrl: topCatImageUrl.trim() || 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80',
      badge: topCatBadge.trim() || undefined,
    });

    setTopCatSuccessMessage(`Successfully uploaded "${topCatName.trim()}" to Top Category Products!`);
    setProductCreationSuccessMessage(`Top Category Product "${topCatName.trim()}" was successfully uploaded with ৳${topCatPrice} price pill!`);
    setShowAddTopCatModal(false);
    setTopCatName('');
    setTopCatNameBn('');
    setTopCatPrice(550);
    setTopCatSku(`STN-${Math.floor(1000 + Math.random() * 9000)}`);
    setTimeout(() => {
      setTopCatSuccessMessage(null);
      setProductCreationSuccessMessage(null);
    }, 5000);
  };

  const resolveSafeHeroBannerImage = (slides: BannerSlide[]): string => {
    const firstImgSlide = slides.find(
      (s) =>
        s.imageUrl &&
        !s.imageUrl.startsWith('data:video/') &&
        !s.imageUrl.startsWith('blob:')
    );
    const fallbackCurrent =
      adminSettings.heroBannerImage &&
      !adminSettings.heroBannerImage.startsWith('data:video/') &&
      !adminSettings.heroBannerImage.startsWith('blob:')
        ? adminSettings.heroBannerImage
        : DEFAULT_BANNER_SLIDES[0]?.imageUrl || '';
    return firstImgSlide?.imageUrl || fallbackCurrent;
  };

  const getPersistedBannerSlidesBytes = (slides: BannerSlide[]): number => {
    const simulated = slides.map((s) => ({
      ...s,
      videoUrl:
        s.videoUrl && !s.videoUrl.startsWith('blob:') ? s.videoUrl : undefined,
    }));
    return JSON.stringify(simulated).length;
  };

  const handleUpdateSlideField = (
    index: number,
    field: keyof BannerSlide,
    value: string | undefined
  ) => {
    hasUnsavedBannerChangesRef.current = true;
    setBannerSlidesList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSaveBannerSlides = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanedSlides = bannerSlidesList.slice(0, MAX_BANNER_SLIDES);
    if (getPersistedBannerSlidesBytes(cleanedSlides) > 780_000) {
      setBannerUploadError(
        'Combined banner media exceeds cloud storage size (~780 KB). Use an external video link (MP4/YouTube/Vimeo) or smaller clips.'
      );
      return;
    }
    hasUnsavedBannerChangesRef.current = false;
    updateAdminSettings({
      bannerSlides: cleanedSlides,
      heroBannerImage: resolveSafeHeroBannerImage(cleanedSlides),
      heroBannerButtonText: 'Offer Collections',
      heroBannerButtonTextBn: 'অফার কালেকশনস',
    });
    const hasSessionVideo = cleanedSlides.some((s) => s.videoUrl?.startsWith('blob:'));
    setBannerSaveSuccess(
      hasSessionVideo
        ? `All ${cleanedSlides.length} banner slides updated! Large local video (>450KB) plays in this browser session.`
        : `All ${cleanedSlides.length} banner slide${cleanedSlides.length === 1 ? '' : 's'} have been saved and are live on the home page!`
    );
    setTimeout(() => setBannerSaveSuccess(null), 4500);
  };

  const openCreateBannerSlideModal = () => {
    if (bannerSlidesList.length >= MAX_BANNER_SLIDES) {
      setBannerUploadError(`Maximum of ${MAX_BANNER_SLIDES} banner slides reached.`);
      return;
    }
    setNewSlideMediaType('image');
    setNewSlideImageUrl('');
    setNewSlideVideoUrl('');
    setNewSlideVideoNotice(null);
    setNewSlideTitle('');
    setNewSlideSubtitle('');
    setNewSlideTag('SPECIAL OFFER');
    setNewSlideProductId(products[0]?.id || '');
    setNewSlideUploadError(null);
    setShowCreateBannerModal(true);
  };

  const handleCreateBannerSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (bannerSlidesList.length >= MAX_BANNER_SLIDES) {
      setNewSlideUploadError(`Maximum of ${MAX_BANNER_SLIDES} banner slides reached.`);
      return;
    }

    const cleanImg = newSlideImageUrl.trim();
    const cleanVid = newSlideVideoUrl.trim();

    if (newSlideMediaType === 'video') {
      if (isGoogleDriveFolderUrl(cleanVid)) {
        setNewSlideUploadError('Google Drive folder links cannot be embedded. Please paste a single video file link.');
        return;
      }
      if (!cleanVid || !isValidVideoUrl(cleanVid)) {
        setNewSlideUploadError('Please upload a banner video file or enter a valid video URL.');
        return;
      }
    } else if (!cleanImg || !isValidImageUrl(cleanImg)) {
      setNewSlideUploadError('Please upload a banner photo or enter a valid image URL.');
      return;
    }

    const fallbackPoster =
      (cleanImg && isValidImageUrl(cleanImg) ? cleanImg : '') ||
      (cleanVid ? getVideoThumbnailUrl(cleanVid) || '' : '') ||
      DEFAULT_BANNER_SLIDES[0]?.imageUrl ||
      '';

    const nextIdx = bannerSlidesList.length + 1;
    const cleanTitle = newSlideTitle.trim() || `Featured Banner Slide #${nextIdx}`;
    const cleanSubtitle =
      newSlideSubtitle.trim() || 'Shop trending collections & exclusive seasonal offers';
    const createdSlide: BannerSlide = {
      id: `slide-${Date.now()}`,
      imageUrl: newSlideMediaType === 'video' ? fallbackPoster : cleanImg,
      ...(newSlideMediaType === 'video'
        ? { videoUrl: cleanVid, mediaType: 'video' as const }
        : { mediaType: 'image' as const }),
      title: cleanTitle.slice(0, 120),
      titleBn: cleanTitle.slice(0, 120),
      subtitle: cleanSubtitle.slice(0, 200),
      subtitleBn: cleanSubtitle.slice(0, 200),
      tag: (newSlideTag.trim() || 'SPECIAL OFFER').slice(0, 40),
      productId: newSlideProductId.trim() || products[0]?.id || 'prod-001',
    };

    const nextSlides = [...bannerSlidesList, createdSlide].slice(0, MAX_BANNER_SLIDES);
    if (getPersistedBannerSlidesBytes(nextSlides) > 780_000) {
      setNewSlideUploadError(
        'Combined banner media exceeds cloud storage size (~780 KB). Use an external video link (MP4/YouTube/Vimeo) or smaller clip.'
      );
      return;
    }

    hasUnsavedBannerChangesRef.current = false;
    setBannerSlidesList(nextSlides);
    setActiveSlideEditIdx(nextSlides.length - 1);
    setPreviewSlideIdx(nextSlides.length - 1);
    updateAdminSettings({
      bannerSlides: nextSlides,
      heroBannerImage: resolveSafeHeroBannerImage(nextSlides),
      heroBannerButtonText: 'Offer Collections',
      heroBannerButtonTextBn: 'অফার কালেকশনস',
    });
    setShowCreateBannerModal(false);
    setNewSlideImageUrl('');
    setNewSlideVideoUrl('');
    setNewSlideVideoNotice(null);
    setNewSlideTitle('');
    setNewSlideSubtitle('');
    setNewSlideUploadError(null);
    setBannerSaveSuccess(
      `Banner ${newSlideMediaType === 'video' ? 'video ' : ''}Slide #${nextSlides.length} created and saved live on the home page!`
    );
    setTimeout(() => setBannerSaveSuccess(null), 4000);
  };

  const handleDeleteBannerSlide = (slideIndex: number) => {
    if (bannerSlidesList.length <= 1) {
      setBannerUploadError('At least 1 banner slide is required for the home page.');
      return;
    }
    const nextSlides = bannerSlidesList.filter((_, idx) => idx !== slideIndex);
    hasUnsavedBannerChangesRef.current = false;
    setBannerSlidesList(nextSlides);
    setActiveSlideEditIdx((prev) => {
      if (prev === slideIndex) return Math.max(0, slideIndex - 1);
      if (prev > slideIndex) return prev - 1;
      return Math.min(prev, nextSlides.length - 1);
    });
    setPreviewSlideIdx((prev) => {
      if (prev === slideIndex) return Math.max(0, slideIndex - 1);
      if (prev > slideIndex) return prev - 1;
      return Math.min(prev, nextSlides.length - 1);
    });
    updateAdminSettings({
      bannerSlides: nextSlides,
      heroBannerImage: resolveSafeHeroBannerImage(nextSlides),
    });
    setBannerSaveSuccess(
      `Slide #${slideIndex + 1} removed. Storefront slider updated (${nextSlides.length} slides).`
    );
    setTimeout(() => setBannerSaveSuccess(null), 4000);
  };

  const handleCreateSpecialOfferProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerProdName.trim() || !offerProdDiscountPrice) return;
    const cleanSlug = offerProdName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');

    const regPrice = Number(offerProdRegularPrice) || Number(offerProdDiscountPrice) * 1.5;
    const discPrice = Number(offerProdDiscountPrice);
    const discPct =
      offerProdDiscountPercent > 0
        ? offerProdDiscountPercent
        : Math.round(((regPrice - discPrice) / regPrice) * 100) || 50;

    const newOfferProd: Omit<Product, 'id'> = {
      name: offerProdName.trim(),
      nameBn: offerProdNameBn.trim() || offerProdName.trim(),
      slug: `${cleanSlug}-${Date.now()}`,
      description:
        offerProdDesc.trim() ||
        'Premium quality Special Offer Collection product directly imported with exclusive factory rate.',
      descriptionBn:
        offerProdDesc.trim() ||
        'প্রিমিয়াম স্পেশাল অফার কালেকশন পণ্য সরাসরি ফ্যাক্টরি ইমপোর্ট ও বিশেষ মূল্যছাড়ে।',
      regularPrice: regPrice,
      discountPrice: discPrice,
      discountPercentage: discPct,
      category: offerProdCategory,
      categoryBn: categories.find((c) => c.slug === offerProdCategory)?.nameBn || offerProdCategory,
      subcategory: offerProdSubcategory,
      subcategoryBn: offerProdSubcategory,
      brand: 'Probaho Exclusive',
      stock: Number(offerProdStock) || 25,
      sku: offerProdSku.trim() || `OFFER-${Math.floor(1000 + Math.random() * 9000)}`,
      images: [
        offerProdImage.trim() ||
          'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80',
      ],
      specifications: [
        {
          label: 'Special Feature',
          labelBn: 'বিশেষ সুবিধা',
          value: 'Direct Factory Offer Rate',
          valueBn: 'সরাসরি ফ্যাক্টরি অফার রেট',
        },
      ],
      inStock: true,
      rating: 5.0,
      reviewsCount: 1,
      isSpecialOffer: true,
      specialOfferBadge: offerProdBadge.trim() || `${discPct}% OFF`,
      specialOfferBadgeBn: 'স্পেশাল অফার',
    };

    addProduct(newOfferProd);
    setOfferUploadSuccess(newOfferProd.name);
    setProductCreationSuccessMessage(`Special Offer Product "${newOfferProd.name}" was successfully uploaded with ${discPct}% discount!`);
    setTimeout(() => {
      setOfferUploadSuccess(null);
      setProductCreationSuccessMessage(null);
    }, 5000);

    // Reset Form
    setOfferProdName('');
    setOfferProdNameBn('');
    setOfferProdDesc('');
    setOfferProdSku(`OFFER-${Math.floor(1000 + Math.random() * 9000)}`);
    setShowAddOfferModal(false);
  };

  // New Product Modal State
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodNameBn, setProdNameBn] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState(
    categories.find((c) => c.slug === 'baby-items')?.slug || categories[0]?.slug || 'baby-items'
  );
  const [prodSubcategory, setProdSubcategory] = useState('');
  const [prodRegularPrice, setProdRegularPrice] = useState(0);
  const [prodDiscountPercent, setProdDiscountPercent] = useState(0);
  const [prodDiscountPrice, setProdDiscountPrice] = useState(0);
  const [prodPurchasePrice, setProdPurchasePrice] = useState(0);
  const [prodStock, setProdStock] = useState(0);
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodAlsoAddToTopCategory, setProdAlsoAddToTopCategory] = useState(false);
  const [prodAlsoAddToSpecialOffer, setProdAlsoAddToSpecialOffer] = useState(false);
  const [prodSpecialOfferBadge, setProdSpecialOfferBadge] = useState('SPECIAL OFFER');
  const [prodSku, setProdSku] = useState(() => {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    return `BBY-${suffix}`;
  });
  const [prodImage, setProdImage] = useState('');
  const [prodDesc, setProdDesc] = useState('');

  // Dedicated Product Upload Variant Rows (Clean default row when creating a new product)
  const [uploadVariantRows, setUploadVariantRows] = useState<ProductUploadVariantRow[]>([
    {
      id: 'row-1',
      imageUrl: '',
      colorName: '',
      colorNameBn: '',
      colorHex: '#111827',
      clothingSizes: [],
      shoeSizes: [],
      stock: 0,
    },
  ]);
  const rowFileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Quick View & Edit list state from Create Product top bar
  const [quickProductListTab, setQuickProductListTab] = useState<'all' | 'topCategory' | 'specialOffer'>('all');
  const [quickProductSearch, setQuickProductSearch] = useState('');
  const [expandedAdminMenus, setExpandedAdminMenus] = useState<Record<string, boolean>>({});
  const [expandedAdminSubMenus, setExpandedAdminSubMenus] = useState<Record<string, boolean>>({});
  const [skuGeneratedNotice, setSkuGeneratedNotice] = useState(false);

  // Auto-generate unique SKU based on category and current date
  const generateUniqueSku = (categorySlug?: string) => {
    const selectedCat = categorySlug || prodCategory || 'GEN';

    // Map common categories to recognizable short codes
    const categoryCodeMap: Record<string, string> = {
      'baby-items': 'BBY',
      'electronics': 'ELEC',
      'smartphones': 'PHON',
      'computers': 'COMP',
      'fashion': 'FASH',
      'mens-fashion': 'MEN',
      'womens-fashion': 'WMN',
      'health-beauty': 'BEAU',
      'home-living': 'HOME',
      'kitchen': 'KTCH',
      'sports-outdoors': 'SPRT',
      'watches': 'WCH',
      'audio': 'AUD',
      'accessories': 'ACC',
      'groceries': 'GROC',
      'automotive': 'AUTO',
      'books-stationery': 'BOOK',
      'toys': 'TOYS',
    };

    const catCode =
      categoryCodeMap[selectedCat] ||
      selectedCat
        .split('-')
        .map((w) => w.slice(0, 3).toUpperCase())
        .join('')
        .slice(0, 4) ||
      'PROD';

    // Generate a 4-digit unique suffix that does not collide with any existing product SKU
    let randomSuffix = Math.floor(1000 + Math.random() * 9000);
    let candidateSku = `${catCode}-${randomSuffix}`;

    while (products.some((p) => p.sku === candidateSku)) {
      randomSuffix = Math.floor(1000 + Math.random() * 9000);
      candidateSku = `${catCode}-${randomSuffix}`;
    }

    setProdSku(candidateSku);
    setSkuGeneratedNotice(true);
    setTimeout(() => setSkuGeneratedNotice(false), 2500);
    return candidateSku;
  };

  const resetCreateProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdNameBn('');
    setProdBrand('');
    const defaultCat =
      categories.find((c) => c.slug === 'baby-items')?.slug || categories[0]?.slug || 'baby-items';
    setProdCategory(defaultCat);
    setProdSubcategory('');
    setProdRegularPrice(0);
    setProdDiscountPercent(0);
    setProdDiscountPrice(0);
    setProdPurchasePrice(0);
    setProdStock(0);
    setProdImage('');
    setProdGalleryImages([]);
    setProdVideos([]);
    setRowMediaLinkInputs({});
    setVideoUploadNotice(null);
    setProdColors([]);
    setProdSizes([]);
    generateUniqueSku(defaultCat);
    setProdDesc('');
    setTargetDestinations({
      catalog: true,
      topCategory: false,
      specialOffer: false,
    });
    setUploadVariantRows([
      {
        id: 'row-1',
        imageUrl: '',
        colorName: '',
        colorNameBn: '',
        colorHex: '#111827',
        clothingSizes: [],
        shoeSizes: [],
        stock: 0,
      },
    ]);
  };

  const doesProductMatchMenuCategory = (p: Product, catSlug: string): boolean => {
    const pCat = (p.category || '').toLowerCase().trim();
    const normalizedCat = catSlug.toLowerCase().trim();
    return (
      pCat === normalizedCat ||
      (normalizedCat === 'baby-items' && (pCat === 'baby-items' || pCat === 'kids-baby')) ||
      (normalizedCat === 'mens-wear' &&
        (pCat === 'mens-wear' || pCat === 'mens-clothing' || pCat === 'mens-fashion')) ||
      (normalizedCat === 'womens-wear' &&
        (pCat === 'womens-wear' || pCat === 'womens-clothing' || pCat === 'clothing')) ||
      (normalizedCat === 'shoes' && (pCat === 'shoes' || pCat === 'footwear')) ||
      (normalizedCat === 'beauty' &&
        (pCat === 'beauty' || pCat === 'beauty-care' || pCat === 'beauty-personal-care')) ||
      (normalizedCat === 'stationery' &&
        (pCat === 'stationery' || pCat === 'office-school')) ||
      (normalizedCat === 'home-kitchen' &&
        (pCat === 'home-kitchen' || pCat === 'home-living'))
    );
  };

  const doesProductMatchSubMenu = (
    p: Product,
    subSlug: string,
    subName?: string
  ): boolean => {
    const pSub = (p.subcategory || '').toLowerCase().trim();
    const normalizedSub = subSlug.toLowerCase().trim();
    const normalizedName = (subName || '').toLowerCase().trim();
    if (!pSub) return false;
    return (
      pSub === normalizedSub ||
      (normalizedName && pSub === normalizedName) ||
      (normalizedSub === 'shirt' && (pSub === 'shirt' || pSub === 'shirts')) ||
      (normalizedSub === 'shirts' && (pSub === 'shirt' || pSub === 'shirts')) ||
      (normalizedSub === 't-shirt' && (pSub === 't-shirt' || pSub === 't-shirts')) ||
      (normalizedSub === 't-shirts' && (pSub === 't-shirt' || pSub === 't-shirts')) ||
      (normalizedSub === 'jacket' &&
        (pSub === 'jacket' || pSub === 'jackets' || pSub === 'jackets-blazers')) ||
      (normalizedSub === 'jackets' &&
        (pSub === 'jacket' || pSub === 'jackets' || pSub === 'jackets-blazers')) ||
      (normalizedSub === 'pants' &&
        (pSub === 'pants' || pSub === 'jeans' || pSub === 'trousers')) ||
      (normalizedSub === 'boxer-shorts' &&
        (pSub === 'boxer-shorts' || pSub === 'boxers')) ||
      (normalizedSub === 'dress' && (pSub === 'dress' || pSub === 'dresses')) ||
      (normalizedSub === 'dresses' && (pSub === 'dress' || pSub === 'dresses')) ||
      (normalizedSub === 'bra-panties' &&
        (pSub === 'bra-panties' || pSub === 'lingerie')) ||
      (normalizedSub === 'mens-shoes' &&
        (pSub === 'mens-shoes' || pSub === 'canvas-sneakers' || pSub === 'loafers-oxfords')) ||
      (normalizedSub === 'audio-headphones' &&
        (pSub === 'audio-headphones' || pSub === 'smart-audio')) ||
      (normalizedSub === 'cookware' &&
        (pSub === 'cookware' || pSub === 'coffee-tea-makers'))
    );
  };

  const startUploadForDestination = (destination: 'catalog' | 'topCategory' | 'specialOffer') => {
    resetCreateProductForm();
    if (destination === 'catalog') {
      setTargetDestinations({ catalog: true, topCategory: false, specialOffer: false });
    } else if (destination === 'topCategory') {
      setTargetDestinations({ catalog: false, topCategory: true, specialOffer: false });
    } else if (destination === 'specialOffer') {
      setTargetDestinations({ catalog: true, topCategory: false, specialOffer: true });
    }
    setActiveAdminTab('create-product');
    setTimeout(() => {
      const formElem = document.getElementById('create-product-form-section');
      if (formElem) {
        formElem.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 350, behavior: 'smooth' });
      }
    }, 100);
  };

  const startUploadInMenu = (categorySlug?: string, subcategoryName?: string) => {
    resetCreateProductForm();
    setTargetDestinations({ catalog: true, topCategory: false, specialOffer: false });
    if (categorySlug && categorySlug !== 'all' && categorySlug !== 'other') {
      setProdCategory(categorySlug);
      generateUniqueSku(categorySlug);
    }
    if (subcategoryName) {
      setProdSubcategory(subcategoryName);
    }
    setActiveAdminTab('create-product');
    setTimeout(() => {
      const formElem = document.getElementById('create-product-form-section');
      if (formElem) {
        formElem.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 350, behavior: 'smooth' });
      }
    }, 100);
  };

  const handleAddVariantRow = () => {
    const newId = `row-${Date.now()}`;
    setUploadVariantRows((prev) => [
      ...prev,
      {
        id: newId,
        imageUrl: '',
        colorName: '',
        colorNameBn: '',
        colorHex: '#111827',
        clothingSizes: [],
        shoeSizes: [],
        stock: 0,
      },
    ]);
  };

  const handleRemoveVariantRow = (rowId: string) => {
    if (uploadVariantRows.length <= 1) return;
    const next = uploadVariantRows.filter((r) => r.id !== rowId);
    setUploadVariantRows(next);
    setProdStock(
      next.reduce((sum, r) => sum + Math.max(0, Math.floor(Number(r.stock) || 0)), 0)
    );
  };

  const handleRowFileUpload = async (rowId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const videoFiles = files.filter((f) => isVideoFile(f));
    const imageFiles = files.filter((f) => !isVideoFile(f));

    try {
      setIsUploading(true);
      if (imageFiles.length > 0) {
        const uploadedImgs = await readMultipleFilesAsDataUrls(imageFiles);
        if (uploadedImgs.length > 0) {
          const [primaryImg, ...extraImgs] = uploadedImgs;
          let shouldUpdateMainImg = false;
          setUploadVariantRows((prev) => {
            if (prev[0]?.id === rowId) shouldUpdateMainImg = true;
            return prev.map((r) => (r.id === rowId ? { ...r, imageUrl: primaryImg } : r));
          });
          setProdImage((prev) => (shouldUpdateMainImg || !prev ? primaryImg : prev));
          if (extraImgs.length > 0) {
            setProdGalleryImages((prev) =>
              Array.from(new Set([...prev, ...extraImgs])).slice(0, 12)
            );
          }
        } else {
          setAdminNotice({
            type: 'error',
            text: 'Could not read the selected image file. Try a PNG, JPG, or WEBP under 5MB.',
          });
        }
      }

      if (videoFiles.length > 0) {
        await processVideoFilesUpload(videoFiles);
      }
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload media file' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleToggleRowClothingSize = (rowId: string, size: string) => {
    setUploadVariantRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const exists = r.clothingSizes.includes(size);
        return {
          ...r,
          clothingSizes: exists
            ? r.clothingSizes.filter((s) => s !== size)
            : [...r.clothingSizes, size],
        };
      })
    );
  };

  const handleToggleRowShoeSize = (rowId: string, size: string) => {
    setUploadVariantRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        const exists = r.shoeSizes.includes(size);
        return {
          ...r,
          shoeSizes: exists
            ? r.shoeSizes.filter((s) => s !== size)
            : [...r.shoeSizes, size],
        };
      })
    );
  };

  const handleRowStockChange = (rowId: string, stockVal: number) => {
    const val = Math.max(0, Math.floor(Number(stockVal) || 0));
    const next = uploadVariantRows.map((r) => (r.id === rowId ? { ...r, stock: val } : r));
    setUploadVariantRows(next);
    setProdStock(
      next.reduce((sum, r) => sum + Math.max(0, Math.floor(Number(r.stock) || 0)), 0)
    );
  };

  const handleRowColorChange = (
    rowId: string,
    patch: Partial<Pick<ProductUploadVariantRow, 'colorName' | 'colorNameBn' | 'colorHex'>>
  ) => {
    setUploadVariantRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, ...patch } : r))
    );
  };

  // Multiple Gallery Images & Videos State
  const [prodGalleryImages, setProdGalleryImages] = useState<string[]>([]);
  const [prodVideos, setProdVideos] = useState<string[]>([]);
  const [rowMediaLinkInputs, setRowMediaLinkInputs] = useState<Record<string, string>>({});
  const [videoUploadNotice, setVideoUploadNotice] = useState<string | null>(null);

  // Product Color Variants State (with Color Images)
  const [prodColors, setProdColors] = useState<ProductColor[]>([]);

  // Product Sizes State
  const [prodSizes, setProdSizes] = useState<string[]>([]);
  const [newCustomSize, setNewCustomSize] = useState<string>('');

  // Edit Product Modal State
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdNameBn, setEditProdNameBn] = useState('');
  const [editProdBrand, setEditProdBrand] = useState('');
  const [editProdCategory, setEditProdCategory] = useState(categories[0]?.slug || 'electronics');
  const [editProdSubcategory, setEditProdSubcategory] = useState('Smart Gadgets');
  const [editProdRegularPrice, setEditProdRegularPrice] = useState(3000);
  const [editProdDiscountPercent, setEditProdDiscountPercent] = useState(30);
  const [editProdDiscountPrice, setEditProdDiscountPrice] = useState(2100);
  const [editProdPurchasePrice, setEditProdPurchasePrice] = useState(0);
  const [editProdStock, setEditProdStock] = useState(20);
  const [editProdSku, setEditProdSku] = useState('');
  const [editProdIsActive, setEditProdIsActive] = useState(true);
  const [editProdImage, setEditProdImage] = useState('');
  const [editProdDesc, setEditProdDesc] = useState('');
  const [editProdGalleryImages, setEditProdGalleryImages] = useState<string[]>([]);
  const [editNewGalleryImageUrl, setEditNewGalleryImageUrl] = useState<string>('');
  const [editProdColors, setEditProdColors] = useState<ProductColor[]>([]);
  const [editNewColorName, setEditNewColorName] = useState<string>('');
  const [editNewColorNameBn, setEditNewColorNameBn] = useState<string>('');
  const [editNewColorHex, setEditNewColorHex] = useState<string>('#111827');
  const [editNewColorImage, setEditNewColorImage] = useState<string>('');
  const [editProdSizes, setEditProdSizes] = useState<string[]>([]);
  const [editNewCustomSize, setEditNewCustomSize] = useState<string>('');

  // File Upload Input Refs for Create Product
  const prodPrimaryFileInputRef = useRef<HTMLInputElement | null>(null);
  const prodColorFileInputRef = useRef<HTMLInputElement | null>(null);

  // File Upload Input Refs for Edit Modal
  const editProdPrimaryFileInputRef = useRef<HTMLInputElement | null>(null);
  const editProdGalleryFileInputRef = useRef<HTMLInputElement | null>(null);
  const editProdColorFileInputRef = useRef<HTMLInputElement | null>(null);

  // File Upload Input Refs for Logos & Banners
  const websiteLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const footerLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const bannerSlideFileInputRef = useRef<HTMLInputElement | null>(null);
  const bannerSlideVideoInputRef = useRef<HTMLInputElement | null>(null);
  const newBannerSlideFileInputRef = useRef<HTMLInputElement | null>(null);
  const newBannerSlideVideoInputRef = useRef<HTMLInputElement | null>(null);
  const addPayLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const editPayLogoFileInputRef = useRef<HTMLInputElement | null>(null);
  const menuIconFileInputRef = useRef<HTMLInputElement | null>(null);
  const subMenuIconFileInputRef = useRef<HTMLInputElement | null>(null);
  const editMenuIconFileInputRef = useRef<HTMLInputElement | null>(null);
  const editSubMenuIconFileInputRef = useRef<HTMLInputElement | null>(null);

  // Drag states for visual dropzones
  const [isDraggingPrimary, setIsDraggingPrimary] = useState(false);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [analyticsPeriod, setAnalyticsPeriod] = useState<AnalyticsPeriodFilter | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingPayLogo, setIsUploadingPayLogo] = useState<'add' | 'edit' | null>(null);
  const [payLogoUploadError, setPayLogoUploadError] = useState<string | null>(null);

  // Direct File Upload Handlers for Create Product
  const handleSelectPrimaryImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const dataUrl = await readFileAsDataUrl(file);
      setProdImage(dataUrl);
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload image file' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectGalleryImageFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setIsUploading(true);
      const dataUrls = await readMultipleFilesAsDataUrls(files);
      setProdGalleryImages((prev) => [...prev, ...dataUrls]);
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload gallery image files' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  // Direct File Upload Handlers for Edit Product Modal
  const handleSelectEditPrimaryImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const dataUrl = await readFileAsDataUrl(file);
      setEditProdImage(dataUrl);
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload image file' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectEditGalleryImageFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      setIsUploading(true);
      const dataUrls = await readMultipleFilesAsDataUrls(files);
      setEditProdGalleryImages((prev) => [...prev, ...dataUrls]);
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload gallery image files' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectEditColorVariantImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploading(true);
      const dataUrl = await readFileAsDataUrl(file);
      setEditNewColorImage(dataUrl);
    } catch (err: any) {
      setAdminNotice({ type: 'error', text: err.message || 'Failed to upload color variant photo' });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = '';
    }
  };

  // Direct File Upload for Logos & Banners
  const processWebsiteLogoFile = async (file: File) => {
    try {
      setIsUploading(true);
      setIsUploadingLogo('web');
      const dataUrl = await readFileAsDataUrl(file, { maxWidth: 600, maxHeight: 300 });
      handleSaveWebsiteLogo(dataUrl);
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload website logo image file.';
      setLogoActionMsg({ type: 'error', text: msg });
      setAdminNotice({ type: 'error', text: msg });
    } finally {
      setIsUploading(false);
      setIsUploadingLogo(null);
    }
  };

  const processFooterLogoFile = async (file: File) => {
    try {
      setIsUploading(true);
      setIsUploadingLogo('footer');
      const dataUrl = await readFileAsDataUrl(file, { maxWidth: 600, maxHeight: 300 });
      handleSaveFooterLogo(dataUrl);
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload footer logo image file.';
      setLogoActionMsg({ type: 'error', text: msg });
      setAdminNotice({ type: 'error', text: msg });
    } finally {
      setIsUploading(false);
      setIsUploadingLogo(null);
    }
  };

  const handleSelectWebsiteLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processWebsiteLogoFile(file);
    if (e.target) e.target.value = '';
  };

  const handleSelectFooterLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFooterLogoFile(file);
    if (e.target) e.target.value = '';
  };

  const handleSelectAddPayLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPayLogoUploadError(null);
      setIsUploadingPayLogo('add');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 240,
        maxHeight: 160,
        maxBytes: 45_000,
      });
      setNewPayLogoUrl(dataUrl);
    } catch (err: any) {
      setPayLogoUploadError(err?.message || 'Failed to upload gateway logo.');
    } finally {
      setIsUploadingPayLogo(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectEditPayLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPayLogoUploadError(null);
      setIsUploadingPayLogo('edit');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 240,
        maxHeight: 160,
        maxBytes: 45_000,
      });
      setEditPayLogoUrl(dataUrl);
    } catch (err: any) {
      setPayLogoUploadError(err?.message || 'Failed to upload gateway logo.');
    } finally {
      setIsUploadingPayLogo(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectMenuIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setMenuIconError(null);
      setIsUploadingMenuIcon('menu');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 160,
        maxHeight: 160,
        maxBytes: 25_000,
      });
      setNewMenuIconUrl(dataUrl);
    } catch (err: any) {
      setMenuIconError({
        target: 'menu',
        text: err?.message || 'Failed to upload menu icon.',
      });
    } finally {
      setIsUploadingMenuIcon(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectSubMenuIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setMenuIconError(null);
      setIsUploadingMenuIcon('submenu');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 160,
        maxHeight: 160,
        maxBytes: 25_000,
      });
      setNewSubMenuIconUrl(dataUrl);
    } catch (err: any) {
      setMenuIconError({
        target: 'submenu',
        text: err?.message || 'Failed to upload sub-menu icon.',
      });
    } finally {
      setIsUploadingMenuIcon(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectEditMenuIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setMenuIconError(null);
      setIsUploadingMenuIcon('edit-menu');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 160,
        maxHeight: 160,
        maxBytes: 25_000,
      });
      setEditMenuIconUrl(dataUrl);
    } catch (err: any) {
      setMenuIconError({
        target: 'edit-menu',
        text: err?.message || 'Failed to upload menu icon.',
      });
    } finally {
      setIsUploadingMenuIcon(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectEditSubMenuIconFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setMenuIconError(null);
      setIsUploadingMenuIcon('edit-submenu');
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 160,
        maxHeight: 160,
        maxBytes: 25_000,
      });
      setEditSubMenuIconUrl(dataUrl);
    } catch (err: any) {
      setMenuIconError({
        target: 'edit-submenu',
        text: err?.message || 'Failed to upload sub-menu icon.',
      });
    } finally {
      setIsUploadingMenuIcon(null);
      if (e.target) e.target.value = '';
    }
  };

  const showMenuActionToast = (message: string) => {
    setMenuManageNotice(message);
    setTimeout(() => {
      setMenuManageNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  const handleOpenEditMenuModal = (cat: Category) => {
    setMenuIconError(null);
    setConfirmDeleteMenuId(null);
    setEditingMenu(cat);
    setEditMenuName(cat.name);
    setEditMenuNameBn(cat.nameBn || cat.name);
    setEditMenuIconUrl(cat.iconUrl || '');
    setEditMenuIsActive(cat.isActive !== false);
  };

  const handleSaveEditedMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenu || !editMenuName.trim()) return;
    updateCategory(editingMenu.id, {
      name: editMenuName.trim(),
      nameBn: editMenuNameBn.trim() || editMenuName.trim(),
      iconUrl: editMenuIconUrl || '',
      isActive: editMenuIsActive,
    });
    showMenuActionToast(`Main menu "${editMenuName.trim()}" updated.`);
    setEditingMenu(null);
    setMenuIconError(null);
  };

  const handleOpenEditSubMenuModal = (cat: Category, sub: Subcategory) => {
    setMenuIconError(null);
    setConfirmDeleteSubMenuKey(null);
    setEditingSubMenu({
      categoryId: cat.id,
      categoryName: cat.name,
      sub,
    });
    setEditSubMenuName(sub.name);
    setEditSubMenuNameBn(sub.nameBn || sub.name);
    setEditSubMenuIconUrl(sub.iconUrl || '');
    setEditSubMenuIsActive(sub.isActive !== false);
  };

  const handleSaveEditedSubMenu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubMenu || !editSubMenuName.trim()) return;
    updateSubcategory(editingSubMenu.categoryId, editingSubMenu.sub.id, {
      name: editSubMenuName.trim(),
      nameBn: editSubMenuNameBn.trim() || editSubMenuName.trim(),
      iconUrl: editSubMenuIconUrl || '',
      isActive: editSubMenuIsActive,
    });
    showMenuActionToast(`Sub-menu "${editSubMenuName.trim()}" updated.`);
    setEditingSubMenu(null);
    setMenuIconError(null);
  };

  const processBannerSlideVideoFile = async (slideIndex: number, file: File) => {
    try {
      setBannerUploadError(null);
      setBannerVideoNotice(null);
      setIsUploadingBannerSlide(true);
      setIsUploading(true);
      const result = await readVideoFile(file);

      const candidateSlides = bannerSlidesList.map((slide, idx) =>
        idx === slideIndex
          ? { ...slide, videoUrl: result.url, mediaType: 'video' as const }
          : slide
      );
      if (!result.isSessionOnly && getPersistedBannerSlidesBytes(candidateSlides) > 780_000) {
        setBannerUploadError(
          'Adding this inline video would exceed the storefront cloud storage limit (~780 KB). Use an external MP4/YouTube/Vimeo link or remove an existing inline video first.'
        );
        return;
      }

      hasUnsavedBannerChangesRef.current = true;
      setBannerSlidesList(candidateSlides);
      setBannerMediaTab('video');
      setBannerVideoUrlInput('');
      setBannerVideoNotice(
        result.isSessionOnly
          ? `Large video "${result.name}" (>450KB) loaded for instant preview in this browser session. For permanent cloud playback across devices, use a clip under 450KB or paste an MP4/YouTube/Vimeo link.`
          : `Video "${result.name}" uploaded and ready to save live!`
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload banner video file.';
      setBannerUploadError(msg);
      setAdminNotice({ type: 'error', text: msg });
    } finally {
      setIsUploadingBannerSlide(false);
      setIsUploading(false);
    }
  };

  const handleSelectBannerSlideVideoFile = async (
    slideIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processBannerSlideVideoFile(slideIndex, file);
    if (e.target) e.target.value = '';
  };

  const handleApplyBannerVideoUrl = (slideIndex: number, rawInput?: string) => {
    const trimmed = (rawInput ?? bannerVideoUrlInput).trim();
    if (!trimmed) {
      setBannerUploadError('Please enter a valid video URL (MP4, WebM, YouTube, Vimeo, or Google Drive).');
      return;
    }
    if (isGoogleDriveFolderUrl(trimmed)) {
      setBannerUploadError('Google Drive folder links cannot be embedded. Please paste a single video file link.');
      return;
    }
    const normalized = isGoogleDriveUrl(trimmed)
      ? getGoogleDriveVideoEmbedUrl(trimmed) || trimmed
      : trimmed;
    if (!isValidVideoUrl(normalized)) {
      setBannerUploadError('Please enter a valid http/https video link.');
      return;
    }
    setBannerUploadError(null);
    hasUnsavedBannerChangesRef.current = true;
    setBannerSlidesList((prev) =>
      prev.map((slide, idx) =>
        idx === slideIndex
          ? {
              ...slide,
              videoUrl: normalized,
              mediaType: 'video',
              imageUrl:
                slide.imageUrl ||
                getVideoThumbnailUrl(normalized) ||
                DEFAULT_BANNER_SLIDES[0]?.imageUrl ||
                '',
            }
          : slide
      )
    );
    setBannerMediaTab('video');
    setBannerVideoUrlInput(normalized);
    setBannerVideoNotice('Banner video link applied! Click Save Banner Slides to publish it live.');
  };

  const handleRemoveBannerSlideVideo = (slideIndex: number) => {
    hasUnsavedBannerChangesRef.current = true;
    setBannerSlidesList((prev) =>
      prev.map((slide, idx) =>
        idx === slideIndex ? { ...slide, videoUrl: undefined, mediaType: 'image' } : slide
      )
    );
    setBannerVideoUrlInput('');
    setBannerVideoNotice(null);
    setBannerUploadError(null);
    setBannerMediaTab('image');
  };

  const processBannerSlideFile = async (slideIndex: number, file: File) => {
    if (isVideoFile(file)) {
      await processBannerSlideVideoFile(slideIndex, file);
      return;
    }
    try {
      setBannerUploadError(null);
      setIsUploadingBannerSlide(true);
      setIsUploading(true);
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 500,
        maxBytes: 90_000,
      });
      hasUnsavedBannerChangesRef.current = true;
      setBannerSlidesList((prev) =>
        prev.map((slide, idx) =>
          idx === slideIndex
            ? { ...slide, imageUrl: dataUrl, mediaType: 'image' }
            : slide
        )
      );
      setBannerMediaTab('image');
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload banner image file.';
      setBannerUploadError(msg);
      setAdminNotice({ type: 'error', text: msg });
    } finally {
      setIsUploadingBannerSlide(false);
      setIsUploading(false);
    }
  };

  const handleSelectBannerSlideFile = async (
    slideIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processBannerSlideFile(slideIndex, file);
    if (e.target) e.target.value = '';
  };

  const processNewBannerSlideVideoFile = async (file: File) => {
    try {
      setNewSlideUploadError(null);
      setNewSlideVideoNotice(null);
      setIsUploadingNewBannerSlide(true);
      setIsUploading(true);
      const result = await readVideoFile(file);
      setNewSlideMediaType('video');
      setNewSlideVideoUrl(result.url);
      setNewSlideVideoNotice(
        result.isSessionOnly
          ? `Large video "${result.name}" (>450KB) loaded for instant session preview. Clips ≤450KB or external links save across reloads.`
          : `Video "${result.name}" uploaded and ready to create!`
      );
    } catch (err: any) {
      setNewSlideUploadError(err?.message || 'Failed to upload banner video file.');
    } finally {
      setIsUploadingNewBannerSlide(false);
      setIsUploading(false);
    }
  };

  const handleSelectNewBannerSlideVideoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processNewBannerSlideVideoFile(file);
    if (e.target) e.target.value = '';
  };

  const processNewBannerSlideFile = async (file: File) => {
    if (isVideoFile(file)) {
      await processNewBannerSlideVideoFile(file);
      return;
    }
    try {
      setNewSlideUploadError(null);
      setIsUploadingNewBannerSlide(true);
      setIsUploading(true);
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 500,
        maxBytes: 90_000,
      });
      setNewSlideMediaType('image');
      setNewSlideImageUrl(dataUrl);
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload banner image file.';
      setNewSlideUploadError(msg);
    } finally {
      setIsUploadingNewBannerSlide(false);
      setIsUploading(false);
    }
  };

  const handleSelectNewBannerSlideFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processNewBannerSlideFile(file);
    if (e.target) e.target.value = '';
  };

  // Unified Product Image & Video helpers
  const handleRemoveGalleryImage = (index: number) => {
    setProdGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const processVideoFilesUpload = async (files: FileList | File[]) => {
    const results = await readMultipleVideoFiles(files);
    if (results.length === 0) {
      setAdminNotice({
        type: 'error',
        text: 'Please select valid video files (MP4, WebM, MOV, or OGG under 50MB).',
      });
      return;
    }
    const newUrls = results.map((r) => r.url);
    setProdVideos((prev) => Array.from(new Set([...prev, ...newUrls])).slice(0, 6));
    const hasSessionOnly = results.some((r) => r.isSessionOnly);
    if (hasSessionOnly) {
      setVideoUploadNotice(
        'Large local video (>450KB) loaded for instant preview in this session. For permanent cloud playback, use a clip under 450KB or paste an MP4/YouTube/Vimeo link.'
      );
    } else {
      setVideoUploadNotice('Video uploaded and ready to save with your product.');
    }
  };

  const handleAddRowMediaLink = (rowId: string, forceKind?: 'image' | 'video') => {
    const trimmed = (rowMediaLinkInputs[rowId] || '').trim();
    if (!trimmed) return;

    if (isGoogleDriveFolderUrl(trimmed)) {
      setAdminNotice({
        type: 'error',
        text: 'Google Drive folder links cannot be added directly. Please share an individual image or video file link instead.',
      });
      return;
    }

    const driveFileId = extractGoogleDriveFileId(trimmed);
    if (driveFileId) {
      const explicitPreviewOrDownload =
        /\/file\/d\/[a-zA-Z0-9_-]{10,}\/preview/i.test(trimmed) ||
        /export=download/i.test(trimmed);
      const explicitThumbnailOrGuc =
        /drive\.google\.com\/thumbnail/i.test(trimmed) ||
        /googleusercontent\.com\/d\//i.test(trimmed) ||
        /export=view/i.test(trimmed);

      const targetKind: 'image' | 'video' =
        forceKind || (explicitPreviewOrDownload ? 'video' : 'image');

      const driveVideoUrl = getGoogleDriveVideoEmbedUrl(trimmed);
      const driveImageUrl = getGoogleDriveImageUrl(trimmed, 1600);
      if (!driveVideoUrl || !driveImageUrl) return;

      if (targetKind === 'video') {
        setProdVideos((prev) => Array.from(new Set([...prev, driveVideoUrl])).slice(0, 6));
        setRowMediaLinkInputs((prev) => ({ ...prev, [rowId]: '' }));
        setVideoUploadNotice(
          'Google Drive video added. Make sure Drive sharing is set to "Anyone with the link".'
        );
        return;
      }

      let assignedToRow = false;
      let shouldUpdateMainImg = false;
      setUploadVariantRows((prev) =>
        prev.map((r, idx) => {
          if (r.id !== rowId) return r;
          if (!r.imageUrl) {
            assignedToRow = true;
            if (idx === 0) shouldUpdateMainImg = true;
            return { ...r, imageUrl: driveImageUrl };
          }
          return r;
        })
      );
      if (assignedToRow) {
        setProdImage((prev) => (shouldUpdateMainImg || !prev ? driveImageUrl : prev));
      } else {
        setProdGalleryImages((prev) =>
          Array.from(new Set([...prev, driveImageUrl])).slice(0, 12)
        );
        setProdImage((prev) => prev || driveImageUrl);
      }
      setRowMediaLinkInputs((prev) => ({ ...prev, [rowId]: '' }));
      setVideoUploadNotice(null);

      // Background check: if user clicked generic Add on a standard Drive share URL,
      // auto-upgrade to Drive video player if the file streams video metadata.
      if (!forceKind && !explicitThumbnailOrGuc) {
        probeGoogleDriveVideo(driveFileId).then((isPlayableVideo) => {
          if (!isPlayableVideo) return;
          let foundInRow = false;
          setUploadVariantRows((prev) =>
            prev.map((r) => {
              if (r.id === rowId && r.imageUrl === driveImageUrl) {
                foundInRow = true;
                return { ...r, imageUrl: '' };
              }
              return r;
            })
          );
          if (foundInRow) {
            setProdImage((prev) => (prev === driveImageUrl ? '' : prev));
          }
          let foundInGallery = false;
          setProdGalleryImages((prev) => {
            if (!prev.includes(driveImageUrl)) return prev;
            foundInGallery = true;
            return prev.filter((img) => img !== driveImageUrl);
          });
          if (foundInRow || foundInGallery) {
            setProdVideos((prev) =>
              Array.from(new Set([...prev, driveVideoUrl])).slice(0, 6)
            );
            setVideoUploadNotice('Google Drive video detected and loaded in video player.');
          }
        });
      }
      return;
    }

    if (isVideoSource(trimmed)) {
      if (!isValidVideoUrl(trimmed)) {
        setAdminNotice({
          type: 'error',
          text: 'Please enter a valid video URL (MP4, WebM, YouTube, Vimeo, or Google Drive).',
        });
        return;
      }
      setProdVideos((prev) => Array.from(new Set([...prev, trimmed])).slice(0, 6));
      setRowMediaLinkInputs((prev) => ({ ...prev, [rowId]: '' }));
      setVideoUploadNotice(null);
      return;
    }

    if (isValidImageUrl(trimmed)) {
      let assignedToRow = false;
      let shouldUpdateMainImg = false;
      setUploadVariantRows((prev) =>
        prev.map((r, idx) => {
          if (r.id !== rowId) return r;
          if (!r.imageUrl) {
            assignedToRow = true;
            if (idx === 0) shouldUpdateMainImg = true;
            return { ...r, imageUrl: trimmed };
          }
          return r;
        })
      );
      if (assignedToRow) {
        setProdImage((prev) => (shouldUpdateMainImg || !prev ? trimmed : prev));
      } else {
        setProdGalleryImages((prev) => Array.from(new Set([...prev, trimmed])).slice(0, 12));
        setProdImage((prev) => prev || trimmed);
      }
      setRowMediaLinkInputs((prev) => ({ ...prev, [rowId]: '' }));
      return;
    }

    setAdminNotice({
      type: 'error',
      text: 'Please enter a valid image URL or MP4/YouTube/Vimeo/Google Drive link.',
    });
  };

  const handleSwitchDriveImageToVideo = (
    sourceUrl: string,
    options: { rowId?: string; rowIdx?: number; galleryIndex?: number }
  ) => {
    const driveVideoUrl = getGoogleDriveVideoEmbedUrl(sourceUrl);
    if (!driveVideoUrl) return;
    if (options.rowId !== undefined) {
      setUploadVariantRows((prev) =>
        prev.map((r) => (r.id === options.rowId ? { ...r, imageUrl: '' } : r))
      );
      if (options.rowIdx === 0) {
        setProdImage((prev) => (prev === sourceUrl ? '' : prev));
      }
    }
    if (options.galleryIndex !== undefined) {
      setProdGalleryImages((prev) => prev.filter((_, i) => i !== options.galleryIndex));
    }
    setProdVideos((prev) => Array.from(new Set([...prev, driveVideoUrl])).slice(0, 6));
    setVideoUploadNotice(
      'Switched Google Drive link to Video Player. Make sure Drive sharing is set to "Anyone with the link".'
    );
  };

  const handleSwitchDriveVideoToImage = (
    videoUrl: string,
    videoIndex: number,
    targetRowId: string
  ) => {
    const driveImageUrl = getGoogleDriveImageUrl(videoUrl, 1600);
    if (!driveImageUrl) return;
    setProdVideos((prev) => prev.filter((_, i) => i !== videoIndex));
    let assignedToRow = false;
    let shouldUpdateMainImg = false;
    setUploadVariantRows((prev) =>
      prev.map((r, idx) => {
        if (r.id !== targetRowId) return r;
        if (!r.imageUrl) {
          assignedToRow = true;
          if (idx === 0) shouldUpdateMainImg = true;
          return { ...r, imageUrl: driveImageUrl };
        }
        return r;
      })
    );
    if (assignedToRow) {
      setProdImage((prev) => (shouldUpdateMainImg || !prev ? driveImageUrl : prev));
    } else {
      setProdGalleryImages((prev) => Array.from(new Set([...prev, driveImageUrl])).slice(0, 12));
      setProdImage((prev) => prev || driveImageUrl);
    }
    setVideoUploadNotice(null);
  };

  const handleRemoveVideo = (index: number) => {
    setProdVideos((prev) => prev.filter((_, i) => i !== index));
  };

  // Size helpers
  const handleToggleSize = (size: string) => {
    const trimmed = size.trim();
    if (!trimmed) return;
    setProdSizes((prev) =>
      prev.includes(trimmed)
        ? prev.filter((s) => s !== trimmed)
        : [...prev, trimmed]
    );
  };

  const handleAddCustomSize = () => {
    const trimmed = newCustomSize.trim().toUpperCase();
    if (!trimmed) return;
    if (!prodSizes.includes(trimmed)) {
      setProdSizes((prev) => [...prev, trimmed]);
    }
    setNewCustomSize('');
  };

  // Edit Modal Helpers for Gallery Images, Colors, and Sizes
  const handleEditAddGalleryImage = (urlToAdd?: string) => {
    const finalUrl = (urlToAdd || editNewGalleryImageUrl).trim();
    if (!finalUrl) return;
    if (!editProdGalleryImages.includes(finalUrl)) {
      setEditProdGalleryImages((prev) => [...prev, finalUrl]);
    }
    setEditNewGalleryImageUrl('');
  };

  const handleEditRemoveGalleryImage = (index: number) => {
    setEditProdGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditAddColorVariant = (preset?: { name: string; nameBn: string; hex: string; image?: string }) => {
    const hex = preset?.hex || editNewColorHex || '#111827';
    const rawName = (preset?.name || editNewColorName).trim();
    const autoGenerated = generateColorNameFromHex(hex);
    const name = rawName && rawName.toLowerCase() !== 'default' ? rawName : autoGenerated.name;
    const nameBn =
      (preset?.nameBn || editNewColorNameBn).trim() ||
      (rawName && rawName.toLowerCase() !== 'default' ? rawName : autoGenerated.nameBn);
    const image = (preset?.image || editNewColorImage).trim() || undefined;

    setEditProdColors((prev) => [
      ...prev,
      { name, nameBn, hex, image },
    ]);

    setEditNewColorName('');
    setEditNewColorNameBn('');
    setEditNewColorHex('#111827');
    setEditNewColorImage('');
  };

  const handleEditRemoveColorVariant = (index: number) => {
    setEditProdColors((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditToggleSize = (size: string) => {
    const trimmed = size.trim();
    if (!trimmed) return;
    setEditProdSizes((prev) =>
      prev.includes(trimmed)
        ? prev.filter((s) => s !== trimmed)
        : [...prev, trimmed]
    );
  };

  const handleEditAddCustomSize = () => {
    const trimmed = editNewCustomSize.trim().toUpperCase();
    if (!trimmed) return;
    if (!editProdSizes.includes(trimmed)) {
      setEditProdSizes((prev) => [...prev, trimmed]);
    }
    setEditNewCustomSize('');
  };

  // Catalog search, status filter & low-stock alert threshold
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogStatusFilter, setCatalogStatusFilter] = useState<'all' | 'active' | 'inactive' | 'low-stock'>('all');
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(3);

  // Auto calculate Sale Price from Regular Price and Percentage (Add modal)
  const handleRegularPriceChange = (val: number) => {
    const regPrice = Math.max(0, Number(val) || 0);
    setProdRegularPrice(regPrice);
    if (prodDiscountPercent > 0) {
      const calculatedSale = Math.round(regPrice * (1 - prodDiscountPercent / 100));
      setProdDiscountPrice(Math.max(0, calculatedSale));
    } else {
      setProdDiscountPrice(regPrice);
    }
  };

  const handleDiscountPercentChange = (val: number) => {
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setProdDiscountPercent(pct);
    if (prodRegularPrice > 0) {
      const calculatedSale = Math.round(prodRegularPrice * (1 - pct / 100));
      setProdDiscountPrice(Math.max(0, calculatedSale));
    }
  };

  const handleDiscountPriceChange = (val: number) => {
    const sale = Math.max(0, Number(val) || 0);
    setProdDiscountPrice(sale);
    if (prodRegularPrice > 0 && sale < prodRegularPrice) {
      const calcPercent = Math.round(((prodRegularPrice - sale) / prodRegularPrice) * 100);
      setProdDiscountPercent(Math.max(0, calcPercent));
    } else if (sale >= prodRegularPrice) {
      setProdDiscountPercent(0);
    }
  };

  // Auto calculate Sale Price from Regular Price and Percentage (Edit modal)
  const handleEditRegularPriceChange = (val: number) => {
    const regPrice = Number(val) || 0;
    setEditProdRegularPrice(regPrice);
    if (editProdDiscountPercent > 0) {
      const calculatedSale = Math.round(regPrice * (1 - editProdDiscountPercent / 100));
      setEditProdDiscountPrice(Math.max(0, calculatedSale));
    }
  };

  const handleEditDiscountPercentChange = (val: number) => {
    const pct = Math.min(100, Math.max(0, Number(val) || 0));
    setEditProdDiscountPercent(pct);
    if (editProdRegularPrice > 0) {
      const calculatedSale = Math.round(editProdRegularPrice * (1 - pct / 100));
      setEditProdDiscountPrice(Math.max(0, calculatedSale));
    }
  };

  const handleEditDiscountPriceChange = (val: number) => {
    const sale = Math.max(0, Number(val) || 0);
    setEditProdDiscountPrice(sale);
    if (editProdRegularPrice > 0 && sale < editProdRegularPrice) {
      const calcPercent = Math.round(((editProdRegularPrice - sale) / editProdRegularPrice) * 100);
      setEditProdDiscountPercent(Math.max(0, calcPercent));
    } else if (sale >= editProdRegularPrice) {
      setEditProdDiscountPercent(0);
    }
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdNameBn(product.nameBn || product.name);
    setProdBrand(product.brand || 'Probaho Exclusive');
    setProdCategory(product.category || categories[0]?.slug || 'baby-items');
    setProdSubcategory(product.subcategory || 'Smart Gadgets');
    
    const reg = product.regularPrice > 0 ? product.regularPrice : product.discountPrice;
    setProdRegularPrice(reg);
    
    const pct =
      product.discountPercentage > 0
        ? product.discountPercentage
        : reg > product.discountPrice
        ? Math.round(((reg - product.discountPrice) / reg) * 100)
        : 0;
    setProdDiscountPercent(pct);
    const existingPurchasePrice = productCostsMap[product.id]?.purchasePrice || 0;
    setProdDiscountPrice(product.discountPrice);
    setProdPurchasePrice(existingPurchasePrice);
    setProdStock(product.stock);
    setProdSku(product.sku || `PROD-${Math.floor(1000 + Math.random() * 9000)}`);
    setProdDesc(product.description || '');

    // Synchronize for edit modal backup as well
    setEditProdName(product.name);
    setEditProdNameBn(product.nameBn || product.name);
    setEditProdBrand(product.brand || '');
    setEditProdCategory(product.category || categories[0]?.slug || 'electronics');
    setEditProdSubcategory(product.subcategory || '');
    setEditProdRegularPrice(reg);
    setEditProdDiscountPercent(pct);
    setEditProdDiscountPrice(product.discountPrice);
    setEditProdPurchasePrice(existingPurchasePrice);
    setEditProdStock(product.stock);
    setEditProdSku(product.sku || `PROD-${Math.floor(1000 + Math.random() * 9000)}`);
    const primaryImg = product.images?.[0] || '';
    const additionalImgs = (product.images || []).slice(1);
    setEditProdImage(primaryImg);
    setEditProdGalleryImages(additionalImgs);
    setEditProdColors(product.colors ? [...product.colors] : []);
    setEditProdSizes(product.sizes ? [...product.sizes] : []);
    setEditProdDesc(product.description || '');

    // Placements
    const isTopCategory = topCategoryProducts.some(
      (tc) => tc.id === product.id || tc.name.toLowerCase() === product.name.toLowerCase()
    );
    const isSpecialOffer = Boolean(
      product.isSpecialOffer ||
      specialOfferProducts.some(
        (so) => so.id === product.id || so.name.toLowerCase() === product.name.toLowerCase()
      ) ||
      adminSettings.specialOfferProductIds?.includes(product.id)
    );
    const isCatalog = products.some(
      (p) => p.id === product.id || p.name.toLowerCase() === product.name.toLowerCase()
    );
    setTargetDestinations({
      catalog: isCatalog || (!isTopCategory && !isSpecialOffer),
      topCategory: isTopCategory,
      specialOffer: isSpecialOffer,
    });

    // Populate sizes into variant rows
    const ALL_CLOTHING_SIZES = ['Baby', 'Free Size', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
    const ALL_SHOE_SIZES = ['Baby', '38', '39', '40', '41', '42', '43', '44', '45'];
    const prodSizesList = product.sizes || [];
    const matchedClothing = prodSizesList.filter((s) => ALL_CLOTHING_SIZES.includes(s));
    const matchedShoe = prodSizesList.filter((s) => ALL_SHOE_SIZES.includes(s));
    const finalClothing = matchedClothing;
    const finalShoe = matchedShoe;

    // Populate variant rows with image, color, sizes, and stock
    const prodImages =
      product.images && product.images.length > 0
        ? product.images
        : [''];
    const existingColors = Array.isArray(product.colors) ? product.colors : [];
    setProdColors(existingColors);

    const rowCount = Math.max(prodImages.length, existingColors.length, 1);
    const baseRowStock = Math.floor(Math.max(0, Number(product.stock) || 0) / rowCount);
    const remainderRowStock = Math.max(0, Number(product.stock) || 0) - baseRowStock * rowCount;

    const newRows: ProductUploadVariantRow[] = Array.from({ length: rowCount }, (_, idx) => {
      const matchedColor = existingColors[idx];
      const imgUrl = matchedColor?.image || prodImages[idx] || prodImages[0] || '';
      const rowSizesList =
        matchedColor?.sizes && matchedColor.sizes.length > 0
          ? matchedColor.sizes
          : prodSizesList;
      const rowClothing = rowSizesList.filter((s) => ALL_CLOTHING_SIZES.includes(s));
      const rowShoe = rowSizesList.filter((s) => ALL_SHOE_SIZES.includes(s));
      const rowStockVal =
        typeof matchedColor?.stock === 'number'
          ? Math.max(0, Math.floor(matchedColor.stock))
          : baseRowStock + (idx === 0 ? remainderRowStock : 0);

      return {
        id: `row-edit-${product.id}-${idx + 1}`,
        imageUrl: imgUrl,
        colorName: matchedColor?.name || '',
        colorNameBn: matchedColor?.nameBn || '',
        colorHex: matchedColor?.hex || '#111827',
        clothingSizes: [...rowClothing],
        shoeSizes: [...rowShoe],
        stock: rowStockVal,
      };
    });

    if (newRows.length === 0) {
      newRows.push({
        id: `row-edit-${product.id}-1`,
        imageUrl: '',
        colorName: '',
        colorNameBn: '',
        colorHex: '#111827',
        clothingSizes: [...finalClothing],
        shoeSizes: [...finalShoe],
        stock: Math.max(0, Number(product.stock) || 0),
      });
    }

    const rowImgSet = new Set(newRows.map((r) => r.imageUrl).filter(Boolean));
    setProdImage(primaryImg);
    setProdGalleryImages(
      (product.images || []).filter((img) => Boolean(img) && !rowImgSet.has(img))
    );
    setProdVideos(Array.isArray(product.videos) ? [...product.videos] : []);
    setRowMediaLinkInputs({});
    setVideoUploadNotice(null);
    setUploadVariantRows(newRows);
    setShowEditProductModal(false);
    setActiveAdminTab('create-product');
    setTimeout(() => {
      const formElem = document.getElementById('create-product-form-section');
      if (formElem) {
        formElem.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 350, behavior: 'smooth' });
      }
    }, 100);
  };

  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProductId || !editProdName || !editProdDiscountPrice) return;

    const discountPct =
      editProdDiscountPercent > 0
        ? editProdDiscountPercent
        : editProdRegularPrice > editProdDiscountPrice
        ? Math.round(((editProdRegularPrice - editProdDiscountPrice) / editProdRegularPrice) * 100)
        : 0;

    const allImages = [
      normalizeProductImageUrl(editProdImage),
      ...editProdGalleryImages.map((img) => normalizeProductImageUrl(img)).filter(Boolean),
    ].filter((val, idx, arr) => arr.indexOf(val) === idx && Boolean(val));

    updateProduct(editingProductId, {
      name: editProdName,
      nameBn: editProdNameBn || editProdName,
      brand: editProdBrand,
      category: editProdCategory,
      subcategory: editProdSubcategory,
      regularPrice: Number(editProdRegularPrice),
      discountPrice: Number(editProdDiscountPrice),
      discountPercentage: discountPct,
      stock: Number(editProdStock),
      inStock: Number(editProdStock) > 0,
      sku: editProdSku.trim() || `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
      isActive: editProdIsActive,
      images: allImages.length > 0 ? allImages : undefined,
      colors:
        editProdColors.length > 0
          ? editProdColors
          : [
              getAutoProductColor({
                id: editingProductId,
                name: editProdName,
                nameBn: editProdNameBn,
                description: editProdDesc,
                category: editProdCategory,
                images: allImages,
              }),
            ],
      sizes: editProdSizes.length > 0 ? editProdSizes : undefined,
      sizeVariants: editProdSizes.length > 0
        ? editProdSizes.map((s) => ({
            size: s,
            price: Number(editProdDiscountPrice),
            regularPrice: Number(editProdRegularPrice),
            stock: Math.max(0, Math.floor(Number(editProdStock) || 0)),
          }))
        : undefined,
      description: editProdDesc,
    });

    const editPurchaseVal = Math.max(0, Number(editProdPurchasePrice) || 0);
    if (editPurchaseVal > 0 || productCostsMap[editingProductId]) {
      void saveProductCostToFirestore({
        productId: editingProductId,
        sku: editProdSku.trim() || undefined,
        productName: editProdName.trim(),
        purchasePrice: editPurchaseVal,
        exists: Boolean(productCostsMap[editingProductId]),
      }).catch((err) => {
        setFinanceDbError(
          extractFriendlyFirestoreError(err, 'Failed to save private purchase price.')
        );
      });
    }

    setShowEditProductModal(false);
    setEditingProductId(null);
  };

  // New & Edit Coupon Modal State
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponValue, setCouponValue] = useState(10);
  const [couponMinOrder, setCouponMinOrder] = useState(1500);
  const [couponMaxDiscount, setCouponMaxDiscount] = useState<string>('');
  const [couponExpiryDate, setCouponExpiryDate] = useState('2026-12-31');
  const [couponDescription, setCouponDescription] = useState('');
  const [couponActive, setCouponActive] = useState(true);

  const [editingCouponOriginalCode, setEditingCouponOriginalCode] = useState<string | null>(null);
  const [editCouponCode, setEditCouponCode] = useState('');
  const [editCouponType, setEditCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [editCouponValue, setEditCouponValue] = useState(10);
  const [editCouponMinOrder, setEditCouponMinOrder] = useState(1500);
  const [editCouponMaxDiscount, setEditCouponMaxDiscount] = useState<string>('');
  const [editCouponExpiryDate, setEditCouponExpiryDate] = useState('2026-12-31');
  const [editCouponDescription, setEditCouponDescription] = useState('');
  const [editCouponDescriptionBn, setEditCouponDescriptionBn] = useState('');
  const [editCouponActive, setEditCouponActive] = useState(true);

  const [confirmDeleteCouponCode, setConfirmDeleteCouponCode] = useState<string | null>(null);
  const [couponActionMsg, setCouponActionMsg] = useState<string | null>(null);

  // Order status filter in admin table
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const ordersTableScrollRef = useRef<HTMLDivElement | null>(null);

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveDiscountPrice = Number(prodDiscountPrice) || Number(prodRegularPrice);
    const effectiveRegularPrice = Number(prodRegularPrice) || effectiveDiscountPrice;
    if (!prodName.trim() || !effectiveDiscountPrice) return;

    const { catalog, topCategory, specialOffer } = targetDestinations;
    if (!catalog && !topCategory && !specialOffer) {
      setAdminNotice({
        type: 'error',
        text: 'Please select at least one category: Product catalog, Top Category products, or Special offer products.',
      });
      return;
    }

    const discountPct =
      prodDiscountPercent > 0
        ? prodDiscountPercent
        : effectiveRegularPrice > effectiveDiscountPrice
        ? Math.round(((effectiveRegularPrice - effectiveDiscountPrice) / effectiveRegularPrice) * 100)
        : 0;

    const createdList: string[] = [];

    const activeVariantRows = uploadVariantRows.filter(
      (r, idx) =>
        idx === 0 ||
        Boolean(r.imageUrl.trim()) ||
        Boolean(r.colorName.trim()) ||
        (r.colorHex || '#111827').toLowerCase() !== '#111827' ||
        r.clothingSizes.length > 0 ||
        r.shoeSizes.length > 0 ||
        r.stock > 0
    );

    // Collect all images from the variant rows + primary/additional gallery uploads
    const rowImages = activeVariantRows
      .map((r) => normalizeProductImageUrl(r.imageUrl))
      .filter(Boolean);

    const extraGallery = prodGalleryImages
      .map((img) => normalizeProductImageUrl(img))
      .filter(Boolean);
    const normalizedMainProdImage = normalizeProductImageUrl(prodImage);
    const mergedImages = Array.from(
      new Set([
        ...rowImages,
        ...(normalizedMainProdImage ? [normalizedMainProdImage] : []),
        ...extraGallery,
      ])
    ).slice(0, 12);

    const allVideos = Array.from(
      new Set(prodVideos.map((v) => v.trim()).filter(Boolean))
    ).slice(0, 6);

    const allImages =
      mergedImages.length > 0
        ? mergedImages
        : allVideos.length > 0
        ? []
        : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80'];

    // Collect all selected clothing and shoe sizes across rows + cumulative per-size stock
    const allRowSizes: string[] = [];
    const sizeStockMap: Record<string, number> = {};
    activeVariantRows.forEach((r) => {
      const rSizes = [
        ...r.clothingSizes,
        ...r.shoeSizes.filter((s) => !r.clothingSizes.includes(s)),
      ];
      const rStock = Math.max(0, Math.floor(Number(r.stock) || 0));
      rSizes.forEach((s) => {
        if (!allRowSizes.includes(s)) allRowSizes.push(s);
        sizeStockMap[s] = (sizeStockMap[s] || 0) + rStock;
      });
    });

    const finalSizes = allRowSizes.length > 0 ? allRowSizes : prodSizes;
    const totalRowStock = activeVariantRows.reduce(
      (sum, r) => sum + Math.max(0, Math.floor(Number(r.stock) || 0)),
      0
    );
    const finalStock = totalRowStock > 0 ? totalRowStock : Math.max(0, Math.floor(Number(prodStock) || 0));

    // Build per-variant colors directly from Product Upload rows
    const hasAnyRowColor = activeVariantRows.some(
      (r) =>
        Boolean(r.colorName.trim()) ||
        (r.colorHex || '#111827').toLowerCase() !== '#111827'
    );
    const resolvedRowColors: ProductColor[] =
      activeVariantRows.length > 1 || hasAnyRowColor
        ? activeVariantRows.map((r, idx) => {
            const hex = (r.colorHex || '#111827').trim() || '#111827';
            const autoFromHex = generateColorNameFromHex(hex);
            const fallbackSingle = getAutoProductColor({
              id: editingProductId || undefined,
              name: prodName,
              nameBn: prodNameBn,
              description: prodDesc,
              category: prodCategory,
              images: allImages,
            });
            const trimmedName = r.colorName.trim();
            const trimmedNameBn = r.colorNameBn.trim();
            const isCustomHex = hex.toLowerCase() !== '#111827';

            const name =
              trimmedName ||
              (isCustomHex
                ? autoFromHex.name
                : activeVariantRows.length > 1
                ? `Variant ${idx + 1}`
                : fallbackSingle.name);
            const nameBn =
              trimmedNameBn ||
              (trimmedName
                ? trimmedName
                : isCustomHex
                ? autoFromHex.nameBn
                : activeVariantRows.length > 1
                ? `ভ্যারিয়েন্ট ${idx + 1}`
                : fallbackSingle.nameBn);

            const rSizes = [
              ...r.clothingSizes,
              ...r.shoeSizes.filter((s) => !r.clothingSizes.includes(s)),
            ];
            const rowImg = r.imageUrl.trim() || allImages[idx] || allImages[0];
            const rowStockVal = Math.max(0, Math.floor(Number(r.stock) || 0));

            const entry: ProductColor = {
              name,
              nameBn,
              hex,
              ...(rowImg ? { image: rowImg } : {}),
              ...(rSizes.length > 0 ? { sizes: rSizes } : {}),
              ...(totalRowStock > 0 || activeVariantRows.length > 1 ? { stock: rowStockVal } : {}),
            };
            return entry;
          })
        : prodColors.length > 0
        ? prodColors
        : [
            getAutoProductColor({
              id: editingProductId || undefined,
              name: prodName,
              nameBn: prodNameBn,
              description: prodDesc,
              category: prodCategory,
              images: allImages,
            }),
          ];

    const computedSizeVariants =
      finalSizes.length > 0
        ? finalSizes.map((s) => ({
            size: s,
            price: effectiveDiscountPrice,
            regularPrice: effectiveRegularPrice,
            stock: Math.min(
              finalStock,
              sizeStockMap[s] > 0 ? sizeStockMap[s] : finalStock
            ),
          }))
        : undefined;

    // If in Edit Mode, update the existing product
    if (editingProductId) {
      const existsInProducts = products.some((p) => p.id === editingProductId);
      if (existsInProducts) {
        updateProduct(editingProductId, {
          name: prodName.trim(),
          nameBn: prodNameBn.trim() || prodName.trim(),
          description: prodDesc.trim() || 'Imported premium high quality product.',
          descriptionBn: 'উচ্চমানের প্রিমিয়াম পণ্য।',
          regularPrice: effectiveRegularPrice,
          discountPrice: effectiveDiscountPrice,
          discountPercentage: discountPct > 0 ? discountPct : 0,
          stock: finalStock,
          inStock: finalStock > 0,
          sku: prodSku.trim() || `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
          brand: prodBrand.trim() || 'RaSa Exclusive',
          category: prodCategory,
          categoryBn: categories.find((c) => c.slug === prodCategory)?.nameBn || prodCategory,
          subcategory: prodSubcategory,
          subcategoryBn: prodSubcategory,
          images: allImages,
          videos: allVideos,
          colors: resolvedRowColors,
          sizes: finalSizes.length > 0 ? finalSizes : undefined,
          sizeVariants: computedSizeVariants,
          isSpecialOffer: specialOffer,
          specialOfferBadge: specialOffer
            ? prodSpecialOfferBadge.trim() || (discountPct > 0 ? `${discountPct}% OFF` : 'SPECIAL OFFER')
            : undefined,
          specialOfferBadgeBn: specialOffer ? 'স্পেশাল অফার' : undefined,
        });
        const editPurchaseVal = Math.max(0, Number(prodPurchasePrice) || 0);
        if (editPurchaseVal > 0 || productCostsMap[editingProductId]) {
          void saveProductCostToFirestore({
            productId: editingProductId,
            sku: prodSku.trim() || undefined,
            productName: prodName.trim(),
            purchasePrice: editPurchaseVal,
            exists: Boolean(productCostsMap[editingProductId]),
          }).catch((err) => {
            setFinanceDbError(
              extractFriendlyFirestoreError(err, 'Failed to save private purchase price.')
            );
          });
        }
      } else if (catalog || specialOffer) {
        // If it was a top category product only, add to Catalog
        const createdFromTopCatId = addProduct({
          name: prodName.trim(),
          nameBn: prodNameBn.trim() || prodName.trim(),
          slug: `${prodName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
          description: prodDesc.trim() || 'Imported premium high quality product.',
          descriptionBn: 'উচ্চমানের প্রিমিয়াম পণ্য।',
          regularPrice: effectiveRegularPrice,
          discountPrice: effectiveDiscountPrice,
          discountPercentage: discountPct > 0 ? discountPct : 0,
          rating: 5.0,
          reviewsCount: 1,
          stock: finalStock,
          sku: prodSku.trim() || `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
          brand: prodBrand.trim() || 'RaSa Exclusive',
          category: prodCategory,
          categoryBn: categories.find((c) => c.slug === prodCategory)?.nameBn || prodCategory,
          subcategory: prodSubcategory,
          subcategoryBn: prodSubcategory,
          images: allImages,
          ...(allVideos.length > 0 ? { videos: allVideos } : {}),
          colors: resolvedRowColors,
          sizes: finalSizes.length > 0 ? finalSizes : undefined,
          sizeVariants: computedSizeVariants,
          specifications: [
            { label: 'Quality', labelBn: 'মান', value: '100% Factory Inspected', valueBn: '১০০% ফ্যাক্টরি টেস্টেড' },
          ],
          inStock: finalStock > 0,
          isActive: prodIsActive,
          isNewArrival: true,
          warranty: '1 Year Warranty',
          warrantyBn: '১ বছরের ওয়ারেন্টি',
          isSpecialOffer: specialOffer,
          specialOfferBadge: specialOffer
            ? prodSpecialOfferBadge.trim() || (discountPct > 0 ? `${discountPct}% OFF` : 'SPECIAL OFFER')
            : undefined,
          specialOfferBadgeBn: specialOffer ? 'স্পেশাল অফার' : undefined,
        });
        const newPurchaseVal = Math.max(0, Number(prodPurchasePrice) || 0);
        if (createdFromTopCatId && newPurchaseVal > 0) {
          void saveProductCostToFirestore({
            productId: createdFromTopCatId,
            sku: prodSku.trim() || undefined,
            productName: prodName.trim(),
            purchasePrice: newPurchaseVal,
            exists: false,
          }).catch((err) => {
            setFinanceDbError(
              extractFriendlyFirestoreError(err, 'Failed to save private purchase price.')
            );
          });
        }
      }

      if (catalog) createdList.push('Product Catalog');

      // Sync Special Offers
      const currentOfferIds = adminSettings.specialOfferProductIds || [];
      if (specialOffer) {
        if (!currentOfferIds.includes(editingProductId)) {
          updateAdminSettings({ specialOfferProductIds: [...currentOfferIds, editingProductId] });
        }
        createdList.push('Special Offer Products');
      } else {
        if (currentOfferIds.includes(editingProductId)) {
          updateAdminSettings({ specialOfferProductIds: currentOfferIds.filter((id) => id !== editingProductId) });
        }
      }

      // Sync Top Category
      const existingTopCat = topCategoryProducts.find(
        (tc) => tc.id === editingProductId || tc.name.toLowerCase() === prodName.trim().toLowerCase()
      );
      if (topCategory) {
        if (existingTopCat) {
          updateTopCategoryProduct(existingTopCat.id, {
            name: prodName.trim(),
            nameBn: prodNameBn.trim() || prodName.trim(),
            price: Number(topCatPrice) || Number(prodDiscountPrice) || Number(prodRegularPrice) || 550,
            sku: prodSku.trim() || existingTopCat.sku || `TC-${Math.floor(1000 + Math.random() * 9000)}`,
            categorySlug: prodCategory || 'all',
            imageUrl:
              allImages[0] ||
              (allVideos[0] &&
              !allVideos[0].startsWith('blob:') &&
              allVideos[0].length <= 340000
                ? allVideos[0]
                : 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80'),
            badge: discountPct > 0 ? `${discountPct}% OFF` : undefined,
          });
        } else {
          addTopCategoryProduct({
            name: prodName.trim(),
            nameBn: prodNameBn.trim() || prodName.trim(),
            price: Number(topCatPrice) || Number(prodDiscountPrice) || Number(prodRegularPrice) || 550,
            sku: prodSku.trim() || `TC-${Math.floor(1000 + Math.random() * 9000)}`,
            categorySlug: prodCategory || 'all',
            imageUrl:
              allImages[0] ||
              (allVideos[0] &&
              !allVideos[0].startsWith('blob:') &&
              allVideos[0].length <= 340000
                ? allVideos[0]
                : 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80'),
            badge: discountPct > 0 ? `${discountPct}% OFF` : undefined,
          });
        }
        createdList.push('Top Category Products');
      } else if (existingTopCat) {
        deleteTopCategoryProduct(existingTopCat.id);
      }

      const savedName = prodName.trim();
      setProductCreationSuccessMessage(
        `Product "${savedName}" was successfully updated in ${createdList.join(' & ') || 'Catalog'}!`
      );
      setProductSavedCheckmark({ mode: 'updated', name: savedName });
      if (productSavedTimerRef.current) window.clearTimeout(productSavedTimerRef.current);
      productSavedTimerRef.current = window.setTimeout(() => {
        setProductCreationSuccessMessage(null);
        setProductSavedCheckmark(null);
      }, 6000);
      resetCreateProductForm();
      return;
    }

    // Add to Catalog or Special Offer products
    if (catalog || specialOffer) {
      const createdProdId = addProduct({
        name: prodName.trim(),
        nameBn: prodNameBn.trim() || prodName.trim(),
        slug: `${prodName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        description: prodDesc.trim() || 'Imported premium high quality product.',
        descriptionBn: 'উচ্চমানের প্রিমিয়াম পণ্য।',
        regularPrice: effectiveRegularPrice,
        discountPrice: effectiveDiscountPrice,
        discountPercentage: discountPct > 0 ? discountPct : 0,
        rating: 5.0,
        reviewsCount: 1,
        stock: finalStock,
        sku: prodSku.trim() || `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
        brand: prodBrand.trim() || 'RaSa Exclusive',
        category: prodCategory,
        categoryBn: categories.find((c) => c.slug === prodCategory)?.nameBn || prodCategory,
        subcategory: prodSubcategory,
        subcategoryBn: prodSubcategory,
        images: allImages,
        ...(allVideos.length > 0 ? { videos: allVideos } : {}),
        colors: resolvedRowColors,
        sizes: finalSizes.length > 0 ? finalSizes : undefined,
        sizeVariants: computedSizeVariants,
        specifications: [
          { label: 'Quality', labelBn: 'মান', value: '100% Factory Inspected', valueBn: '১০০% ফ্যাক্টরি টেস্টেড' },
        ],
        inStock: finalStock > 0,
        isActive: prodIsActive,
        isNewArrival: true,
        warranty: '1 Year Warranty',
        warrantyBn: '১ বছরের ওয়ারেন্টি',
        isSpecialOffer: specialOffer,
        specialOfferBadge: specialOffer
          ? prodSpecialOfferBadge.trim() || (discountPct > 0 ? `${discountPct}% OFF` : 'SPECIAL OFFER')
          : undefined,
        specialOfferBadgeBn: specialOffer ? 'স্পেশাল অফার' : undefined,
      });

      const newPurchaseVal = Math.max(0, Number(prodPurchasePrice) || 0);
      if (createdProdId && newPurchaseVal > 0) {
        void saveProductCostToFirestore({
          productId: createdProdId,
          sku: prodSku.trim() || undefined,
          productName: prodName.trim(),
          purchasePrice: newPurchaseVal,
          exists: false,
        }).catch((err) => {
          setFinanceDbError(
            extractFriendlyFirestoreError(err, 'Failed to save private purchase price.')
          );
        });
      }

      if (catalog) createdList.push('Product Catalog');
      if (specialOffer) createdList.push('Special Offer Products');
    }

    // Add to Top Category Products
    if (topCategory) {
      addTopCategoryProduct({
        name: prodName.trim(),
        nameBn: prodNameBn.trim() || prodName.trim(),
        price: Number(topCatPrice) || Number(prodDiscountPrice) || Number(prodRegularPrice) || 550,
        categorySlug: prodCategory || 'all',
        imageUrl:
          allImages[0] ||
          (allVideos[0] &&
          !allVideos[0].startsWith('blob:') &&
          allVideos[0].length <= 340000
            ? allVideos[0]
            : 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80'),
        badge: topCatBadge.trim() || (discountPct > 0 ? `${discountPct}% OFF` : undefined),
      });
      createdList.push('Top Category Products');
    }

    const savedName = prodName.trim();
    setShowAddProductModal(false);
    const summary = createdList.join(' & ');
    setProductCreationSuccessMessage(`Product "${savedName}" was successfully created in ${summary}!`);
    setProductSavedCheckmark({ mode: 'created', name: savedName });
    if (productSavedTimerRef.current) window.clearTimeout(productSavedTimerRef.current);
    productSavedTimerRef.current = window.setTimeout(() => {
      setProductCreationSuccessMessage(null);
      setProductSavedCheckmark(null);
    }, 6000);

    // Reset fields
    resetCreateProductForm();
  };

  const showCouponFeedback = (msg: string) => {
    setCouponActionMsg(msg);
    setTimeout(() => setCouponActionMsg(null), 4000);
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) return;
    const parsedMaxDiscount =
      couponType === 'percentage' && couponMaxDiscount.trim() !== ''
        ? Math.max(0, Number(couponMaxDiscount) || 0)
        : undefined;
    const autoDesc =
      couponDescription.trim() ||
      `${couponValue}${couponType === 'percentage' ? '%' : ' BDT'} OFF on orders over ৳${couponMinOrder}${
        parsedMaxDiscount ? ` (up to ৳${parsedMaxDiscount})` : ''
      }`;
    addCoupon({
      code: cleanCode,
      discountType: couponType,
      value: Math.max(0, Number(couponValue) || 0),
      minOrder: Math.max(0, Number(couponMinOrder) || 0),
      ...(parsedMaxDiscount !== undefined ? { maxDiscount: parsedMaxDiscount } : {}),
      expiryDate: couponExpiryDate || '2026-12-31',
      active: couponActive,
      description: autoDesc,
      descriptionBn: `৳${couponMinOrder} টাকার অর্ডারে স্পেশাল ডিসকাউন্ট`,
    });
    setShowAddCouponModal(false);
    setCouponCode('');
    setCouponMaxDiscount('');
    setCouponExpiryDate('2026-12-31');
    setCouponDescription('');
    setCouponActive(true);
    showCouponFeedback(`Promo code "${cleanCode}" created.`);
  };

  const handleOpenEditCouponModal = (c: Coupon) => {
    setEditingCouponOriginalCode(c.code);
    setEditCouponCode(c.code);
    setEditCouponType(c.discountType);
    setEditCouponValue(c.value);
    setEditCouponMinOrder(c.minOrder);
    setEditCouponMaxDiscount(c.maxDiscount !== undefined ? String(c.maxDiscount) : '');
    setEditCouponExpiryDate(c.expiryDate || '2026-12-31');
    setEditCouponDescription(c.description || '');
    setEditCouponDescriptionBn(c.descriptionBn || '');
    setEditCouponActive(c.active);
    setConfirmDeleteCouponCode(null);
  };

  const handleSaveEditedCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCouponOriginalCode) return;
    const cleanCode = editCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) return;
    const parsedMaxDiscount =
      editCouponType === 'percentage' && editCouponMaxDiscount.trim() !== ''
        ? Math.max(0, Number(editCouponMaxDiscount) || 0)
        : undefined;
    const autoDesc =
      editCouponDescription.trim() ||
      `${editCouponValue}${editCouponType === 'percentage' ? '%' : ' BDT'} OFF on orders over ৳${editCouponMinOrder}${
        parsedMaxDiscount ? ` (up to ৳${parsedMaxDiscount})` : ''
      }`;

    updateCoupon(editingCouponOriginalCode, {
      code: cleanCode,
      discountType: editCouponType,
      value: Math.max(0, Number(editCouponValue) || 0),
      minOrder: Math.max(0, Number(editCouponMinOrder) || 0),
      ...(parsedMaxDiscount !== undefined ? { maxDiscount: parsedMaxDiscount } : {}),
      expiryDate: editCouponExpiryDate || '2026-12-31',
      active: editCouponActive,
      description: autoDesc,
      descriptionBn: editCouponDescriptionBn.trim() || `৳${editCouponMinOrder} টাকার অর্ডারে স্পেশাল ডিসকাউন্ট`,
    });
    setEditingCouponOriginalCode(null);
    showCouponFeedback(`Promo code "${cleanCode}" updated.`);
  };

  const filteredOrders = sortOrdersNewestFirst(
    orders.filter((ord) => {
      const matchStatus = orderStatusFilter === 'all' || ord.status === orderStatusFilter;
      const q = orderSearch.toLowerCase();
      const matchSearch =
        !q ||
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.customer.name.toLowerCase().includes(q) ||
        ord.customer.phone.includes(q);
      return matchStatus && matchSearch;
    })
  );

  const renderProductViewListsBar = () => (
    <div className="bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3 animate-fadeIn">
      {/* Headline & Quick Action Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2.5 border-b border-slate-100 dark:border-neutral-800">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-neutral-100 tracking-tight">
          Product View List
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {editingProductId && activeAdminTab === 'create-product' && (
            <button
              type="button"
              onClick={resetCreateProductForm}
              className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-neutral-700 text-rose-700 dark:text-neutral-200 text-xs font-bold border border-rose-200 dark:border-neutral-700 transition-colors cursor-pointer shrink-0"
              title="Exit edit mode and start a new product"
            >
              Exit Edit
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              startUploadForDestination(
                quickProductListTab === 'topCategory'
                  ? 'topCategory'
                  : quickProductListTab === 'specialOffer'
                  ? 'specialOffer'
                  : 'catalog'
              )
            }
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="Start a new product creation for this destination"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              Upload to{' '}
              {quickProductListTab === 'topCategory'
                ? 'Top Category'
                : quickProductListTab === 'specialOffer'
                ? 'Special Offers'
                : 'Catalog'}
            </span>
          </button>

          <div className="relative flex-1 sm:flex-initial min-w-[200px] sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-neutral-500" />
            <input
              type="text"
              placeholder="Search products to edit..."
              value={quickProductSearch}
              onChange={(e) => setQuickProductSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-neutral-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-500/40 bg-slate-50 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:bg-white dark:focus:bg-neutral-800"
            />
          </div>
        </div>
      </div>

      {/* Quick Product Browse & Edit Drawer */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-50 dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800 rounded-2xl text-xs font-bold w-fit max-w-full">
          <button
            type="button"
            onClick={() => {
              setQuickProductListTab('all');
              if (activeAdminTab === 'create-product') {
                setTargetDestinations({ catalog: true, topCategory: false, specialOffer: false });
              }
            }}
            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer border flex items-center gap-1.5 shadow-2xs ${
              quickProductListTab === 'all'
                ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-blue-500/20 dark:shadow-none'
                : 'bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200/80 dark:border-neutral-800'
            }`}
          >
            <Package
              className={`w-3.5 h-3.5 shrink-0 ${
                quickProductListTab === 'all' ? 'text-white dark:text-neutral-950' : 'text-blue-600 dark:text-neutral-400'
              }`}
            />
            <span>All Catalog ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickProductListTab('topCategory');
              if (activeAdminTab === 'create-product') {
                setTargetDestinations({ catalog: false, topCategory: true, specialOffer: false });
              }
            }}
            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer border flex items-center gap-1.5 shadow-2xs ${
              quickProductListTab === 'topCategory'
                ? 'bg-indigo-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-indigo-600 dark:border-neutral-100 shadow-indigo-500/20 dark:shadow-none'
                : 'bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200/80 dark:border-neutral-800'
            }`}
          >
            <Layers
              className={`w-3.5 h-3.5 shrink-0 ${
                quickProductListTab === 'topCategory' ? 'text-white dark:text-neutral-950' : 'text-indigo-600 dark:text-neutral-400'
              }`}
            />
            <span>Top Category ({topCategoryProducts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickProductListTab('specialOffer');
              if (activeAdminTab === 'create-product') {
                setTargetDestinations({ catalog: true, topCategory: false, specialOffer: true });
              }
            }}
            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer border flex items-center gap-1.5 shadow-2xs ${
              quickProductListTab === 'specialOffer'
                ? 'bg-amber-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-amber-600 dark:border-neutral-100 shadow-amber-500/20 dark:shadow-none'
                : 'bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200/80 dark:border-neutral-800'
            }`}
          >
            <Flame
              className={`w-3.5 h-3.5 shrink-0 ${
                quickProductListTab === 'specialOffer'
                  ? 'text-white dark:text-neutral-950 fill-white dark:fill-neutral-950'
                  : 'text-amber-500 dark:text-neutral-400 fill-amber-500 dark:fill-neutral-400'
              }`}
            />
            <span>Special Offers ({specialOfferProducts.length})</span>
          </button>
        </div>

          {/* Filtered Products List */}
          {quickProductListTab === 'all' ? (
            (() => {
              const q = quickProductSearch.trim().toLowerCase();
              const matchesSearch = (p: Product) => {
                if (!q) return true;
                return (
                  p.name.toLowerCase().includes(q) ||
                  (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
                  p.sku.toLowerCase().includes(q) ||
                  p.category.toLowerCase().includes(q) ||
                  (p.subcategory && p.subcategory.toLowerCase().includes(q))
                );
              };

              const searchedCatalog = products.filter(matchesSearch);
              const uncategorizedProducts = searchedCatalog.filter(
                (p) => !categories.some((cat) => doesProductMatchMenuCategory(p, cat.slug))
              );

              const renderCatalogItemRow = (p: Product) => {
                const isCurrentlyEditing = editingProductId === p.id;
                const isInactive = p.isActive === false;
                return (
                  <div
                    key={p.id}
                    className={`p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/40 dark:hover:bg-neutral-800/60 transition-colors ${
                      isCurrentlyEditing ? 'bg-blue-50/80 dark:bg-neutral-800 border-l-4 border-l-blue-600 dark:border-l-neutral-100' : ''
                    } ${isInactive ? 'opacity-70 bg-slate-50/60 dark:bg-neutral-900/50' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          p.images?.[0] ||
                          '/src/assets/images/category_fashion_collection_1793440491638.jpg'
                        }
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-neutral-700 shrink-0 bg-slate-100 dark:bg-neutral-800"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-neutral-100 truncate">{p.name}</h4>
                          {isInactive && (
                            <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">
                          <span className="font-mono bg-slate-100 dark:bg-neutral-800 px-1 py-0.2 rounded">
                            {p.sku}
                          </span>
                          <span>•</span>
                          <span className="capitalize font-medium text-slate-700 dark:text-neutral-300">
                            {p.category.replace(/-/g, ' ')}
                          </span>
                          {p.subcategory && (
                            <>
                              <span className="text-slate-400 dark:text-neutral-500">›</span>
                              <span className="capitalize px-1.5 py-0.2 rounded bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 font-semibold">
                                {p.subcategory.replace(/-/g, ' ')}
                              </span>
                            </>
                          )}
                          <span>•</span>
                          <span className="font-bold text-blue-700 dark:text-neutral-100">
                            {formatBDT(p.discountPrice)}
                          </span>
                          <span>•</span>
                          <span>Stock: {p.stock}</span>
                          {Math.max(0, Math.floor(Number(p.stock) || 0)) <= 0 ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 font-bold text-[9px] uppercase tracking-wide">
                              <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                              Out of Stock
                            </span>
                          ) : Math.max(0, Math.floor(Number(p.stock) || 0)) < lowStockThreshold ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 font-bold text-[9px] uppercase tracking-wide">
                              <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                              Low Stock
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateProduct(p.id, {
                            isActive: isInactive ? true : false,
                          })
                        }
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                          !isInactive
                            ? 'bg-emerald-50 dark:bg-neutral-100 text-emerald-700 dark:text-neutral-950 hover:bg-emerald-100 dark:hover:bg-white border border-emerald-300 dark:border-neutral-200'
                            : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                        }`}
                        title={!isInactive ? 'Click to make Inactive' : 'Click to make Active'}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            !isInactive ? 'bg-emerald-500 dark:bg-neutral-950' : 'bg-slate-400 dark:bg-neutral-500'
                          }`}
                        />
                        <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(p)}
                        className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 font-bold text-[11px] border border-blue-200 dark:border-neutral-700 transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="Edit this product in the Create Product form"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit in Form</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete "${p.name}"?`)) {
                            deleteProduct(p.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-red-600 dark:hover:text-neutral-100 hover:bg-red-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              };

              const expandAllMenusAndSubMenus = () => {
                const nextMenus: Record<string, boolean> = { other: true };
                const nextSubMenus: Record<string, boolean> = {};
                categories.forEach((c) => {
                  nextMenus[c.slug] = true;
                  c.subcategories.forEach((s) => {
                    nextSubMenus[`${c.slug}::${s.slug}`] = true;
                  });
                  nextSubMenus[`${c.slug}::__other__`] = true;
                });
                setExpandedAdminMenus(nextMenus);
                setExpandedAdminSubMenus(nextSubMenus);
              };

              const collapseAllMenusAndSubMenus = () => {
                setExpandedAdminMenus({});
                setExpandedAdminSubMenus({});
              };

              return (
                <div className="space-y-2.5">
                  {/* Compact Tree Controls Header */}
                  <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-neutral-950 border border-slate-200/80 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-neutral-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                      <span>
                        Menus &amp; Sub-Menus ({categories.length} Menus • {searchedCatalog.length} Products)
                      </span>
                    </span>

                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={expandAllMenusAndSubMenus}
                        className="text-blue-600 dark:text-neutral-200 hover:underline font-bold cursor-pointer"
                      >
                        Expand All
                      </button>
                      <span className="text-slate-300 dark:text-neutral-700">|</span>
                      <button
                        type="button"
                        onClick={collapseAllMenusAndSubMenus}
                        className="text-slate-500 dark:text-neutral-400 hover:underline font-semibold cursor-pointer"
                      >
                        Collapse All
                      </button>
                    </div>
                  </div>

                  {/* Nested Menu -> Sub-Menu -> Products Structure */}
                  <div className="max-h-[540px] overflow-y-auto border border-slate-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 shadow-inner divide-y divide-slate-200 dark:divide-neutral-800">
                    {categories.map((cat) => {
                      const menuProducts = searchedCatalog.filter((p) =>
                        doesProductMatchMenuCategory(p, cat.slug)
                      );
                      if (q && menuProducts.length === 0) return null;

                      const isMenuExpanded = q ? true : Boolean(expandedAdminMenus[cat.slug]);
                      const unassignedProducts = menuProducts.filter(
                        (p) =>
                          !cat.subcategories.some((sub) =>
                            doesProductMatchSubMenu(p, sub.slug, sub.name)
                          )
                      );

                      return (
                        <div key={cat.id} className="bg-white dark:bg-neutral-900">
                          {/* Level 1: Menu Header */}
                          <div className="px-3.5 py-2.5 bg-slate-50/90 dark:bg-neutral-950 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10 border-b border-slate-100/80 dark:border-neutral-800/80">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAdminMenus((prev) => ({
                                  ...prev,
                                  [cat.slug]: !prev[cat.slug],
                                }))
                              }
                              className="flex items-center gap-2 text-left cursor-pointer group flex-1 min-w-0"
                            >
                              {isMenuExpanded ? (
                                <ChevronDown className="w-4 h-4 text-blue-600 dark:text-neutral-300 shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-400 dark:text-neutral-500 group-hover:text-blue-600 dark:group-hover:text-neutral-200 shrink-0" />
                              )}
                              {cat.iconUrl ? (
                                <img
                                  src={cat.iconUrl}
                                  alt=""
                                  className="w-5 h-5 object-contain shrink-0 dark:bg-white dark:rounded dark:p-0.5"
                                />
                              ) : (
                                <Layers className="w-4 h-4 text-blue-600 dark:text-neutral-300 shrink-0" />
                              )}
                              <span className="font-extrabold text-xs text-slate-900 dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-white transition-colors truncate">
                                {cat.name}
                              </span>
                              {cat.nameBn && (
                                <span className="text-[11px] text-slate-500 dark:text-neutral-400 truncate hidden sm:inline">
                                  ({cat.nameBn})
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  menuProducts.length > 0
                                    ? 'bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200'
                                    : 'bg-slate-200 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400'
                                }`}
                              >
                                {menuProducts.length}{' '}
                                {menuProducts.length === 1 ? 'Product' : 'Products'}
                              </span>
                              {cat.subcategories.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 shrink-0">
                                  {cat.subcategories.length} Sub-Menus
                                </span>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => startUploadInMenu(cat.slug)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-neutral-800 hover:bg-emerald-100 dark:hover:bg-neutral-700 text-emerald-700 dark:text-neutral-200 border border-emerald-200 dark:border-neutral-700 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add in {cat.name}</span>
                            </button>
                          </div>

                          {/* Level 2: Sub-Menus (or direct products if no sub-menus exist) */}
                          {isMenuExpanded && (
                            <div className="bg-slate-50/30 dark:bg-neutral-950/30 divide-y divide-slate-100 dark:divide-neutral-800/80">
                              {cat.subcategories.length > 0 ? (
                                <>
                                  {cat.subcategories.map((sub) => {
                                    const subProducts = menuProducts.filter((p) =>
                                      doesProductMatchSubMenu(p, sub.slug, sub.name)
                                    );
                                    if (q && subProducts.length === 0) return null;

                                    const subKey = `${cat.slug}::${sub.slug}`;
                                    const isSubExpanded = q
                                      ? true
                                      : Boolean(expandedAdminSubMenus[subKey]);

                                    return (
                                      <div key={sub.id} className="pl-4 sm:pl-6">
                                        {/* Sub-Menu Header */}
                                        <div className="pr-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-l-2 border-blue-200 dark:border-neutral-700 pl-3 hover:bg-blue-50/30 dark:hover:bg-neutral-800/40 transition-colors">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedAdminSubMenus((prev) => ({
                                                ...prev,
                                                [subKey]: !prev[subKey],
                                              }))
                                            }
                                            className="flex items-center gap-2 text-left cursor-pointer group flex-1 min-w-0"
                                          >
                                            {isSubExpanded ? (
                                              <ChevronDown className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300 shrink-0" />
                                            ) : (
                                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 group-hover:text-blue-600 dark:group-hover:text-neutral-200 shrink-0" />
                                            )}
                                            {sub.iconUrl ? (
                                              <img
                                                src={sub.iconUrl}
                                                alt=""
                                                className="w-4 h-4 object-contain shrink-0 rounded dark:bg-white dark:p-0.2"
                                              />
                                            ) : (
                                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-neutral-400 shrink-0" />
                                            )}
                                            <span className="font-bold text-[11px] text-slate-800 dark:text-neutral-200 group-hover:text-blue-600 dark:group-hover:text-white truncate">
                                              {sub.name}
                                            </span>
                                            {sub.nameBn && (
                                              <span className="text-[10px] text-slate-400 dark:text-neutral-500 truncate hidden sm:inline">
                                                ({sub.nameBn})
                                              </span>
                                            )}
                                            <span
                                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold shrink-0 ${
                                                subProducts.length > 0
                                                  ? 'bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200/70 dark:border-neutral-700'
                                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500'
                                              }`}
                                            >
                                              {subProducts.length}
                                            </span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => startUploadInMenu(cat.slug, sub.name)}
                                            className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-blue-600 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                          >
                                            <Plus className="w-2.5 h-2.5" />
                                            <span>Add</span>
                                          </button>
                                        </div>

                                        {/* Level 3: Products inside Sub-Menu */}
                                        {isSubExpanded && (
                                          <div className="border-l-2 border-blue-100 dark:border-neutral-800 pl-2 bg-white dark:bg-neutral-900 divide-y divide-slate-100 dark:divide-neutral-800">
                                            {subProducts.length > 0 ? (
                                              subProducts.map(renderCatalogItemRow)
                                            ) : (
                                              <div className="px-3.5 py-2.5 text-[11px] text-slate-400 dark:text-neutral-500 flex items-center justify-between gap-2">
                                                <span>No products in "{sub.name}" yet.</span>
                                                <button
                                                  type="button"
                                                  onClick={() => startUploadInMenu(cat.slug, sub.name)}
                                                  className="text-blue-600 dark:text-neutral-200 font-bold hover:underline cursor-pointer"
                                                >
                                                  + Create in {sub.name}
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}

                                  {/* Products under this Menu whose subcategory doesn't match an existing Sub-Menu */}
                                  {unassignedProducts.length > 0 && (() => {
                                    const otherSubKey = `${cat.slug}::__other__`;
                                    const isOtherSubExpanded = q
                                      ? true
                                      : Boolean(expandedAdminSubMenus[otherSubKey]);
                                    return (
                                      <div className="pl-4 sm:pl-6">
                                        <div className="pr-3.5 py-2 flex items-center justify-between gap-2 border-l-2 border-slate-200 dark:border-neutral-700 pl-3 hover:bg-slate-100/60 dark:hover:bg-neutral-800/40 transition-colors">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedAdminSubMenus((prev) => ({
                                                ...prev,
                                                [otherSubKey]: !prev[otherSubKey],
                                              }))
                                            }
                                            className="flex items-center gap-2 text-left cursor-pointer group flex-1 min-w-0"
                                          >
                                            {isOtherSubExpanded ? (
                                              <ChevronDown className="w-3.5 h-3.5 text-slate-600 dark:text-neutral-300 shrink-0" />
                                            ) : (
                                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 shrink-0" />
                                            )}
                                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-neutral-500 shrink-0" />
                                            <span className="font-bold text-[11px] text-slate-700 dark:text-neutral-300">
                                              Other / General in {cat.name}
                                            </span>
                                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300">
                                              {unassignedProducts.length}
                                            </span>
                                          </button>
                                        </div>
                                        {isOtherSubExpanded && (
                                          <div className="border-l-2 border-slate-100 dark:border-neutral-800 pl-2 bg-white dark:bg-neutral-900 divide-y divide-slate-100 dark:divide-neutral-800">
                                            {unassignedProducts.map(renderCatalogItemRow)}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </>
                              ) : menuProducts.length > 0 ? (
                                <div className="pl-4 sm:pl-6 divide-y divide-slate-100 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
                                  {menuProducts.map(renderCatalogItemRow)}
                                </div>
                              ) : (
                                <div className="px-6 py-3 text-[11px] text-slate-400 dark:text-neutral-500 flex items-center justify-between">
                                  <span>No products listed under "{cat.name}" yet.</span>
                                  <button
                                    type="button"
                                    onClick={() => startUploadInMenu(cat.slug)}
                                    className="text-blue-600 dark:text-neutral-200 font-bold hover:underline cursor-pointer"
                                  >
                                    + Create in {cat.name}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Uncategorized / Additional Categories Group */}
                    {uncategorizedProducts.length > 0 && (() => {
                      const isOtherExpanded = q ? true : Boolean(expandedAdminMenus.other);
                      return (
                        <div className="bg-white dark:bg-neutral-900">
                          <div className="px-3.5 py-2.5 bg-slate-50/90 dark:bg-neutral-950 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAdminMenus((prev) => ({
                                  ...prev,
                                  other: !prev.other,
                                }))
                              }
                              className="flex items-center gap-2 text-left cursor-pointer group"
                            >
                              {isOtherExpanded ? (
                                <ChevronDown className="w-4 h-4 text-slate-600 dark:text-neutral-300 shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-400 dark:text-neutral-500 shrink-0" />
                              )}
                              <Package className="w-4 h-4 text-slate-500 dark:text-neutral-400 shrink-0" />
                              <span className="font-extrabold text-xs text-slate-900 dark:text-neutral-100">
                                Other Categories
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300">
                                {uncategorizedProducts.length}
                              </span>
                            </button>
                          </div>
                          {isOtherExpanded && (
                            <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                              {uncategorizedProducts.map(renderCatalogItemRow)}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {searchedCatalog.length === 0 && (
                      <div className="p-8 text-center text-xs text-slate-400 dark:text-neutral-500">
                        No catalog products matched "{quickProductSearch}".
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-neutral-800 border border-slate-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 shadow-inner">
              {quickProductListTab === 'topCategory'
                ? topCategoryProducts
                    .filter((item) =>
                      quickProductSearch
                        ? item.name.toLowerCase().includes(quickProductSearch.toLowerCase()) ||
                          item.nameBn.includes(quickProductSearch) ||
                          item.categorySlug.toLowerCase().includes(quickProductSearch.toLowerCase())
                        : true
                    )
                    .map((item) => {
                      const isInactive = item.isActive === false;
                      const matched = products.find(
                        (p) => p.name.toLowerCase() === item.name.toLowerCase() || p.id === item.id
                      );
                      const isCurrentlyEditing = editingProductId === (matched?.id || item.id);
                      return (
                        <div
                          key={item.id}
                          className={`p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/40 dark:hover:bg-neutral-800/60 transition-colors ${
                            isCurrentlyEditing ? 'bg-blue-50/80 dark:bg-neutral-800 border-l-4 border-l-blue-600 dark:border-l-neutral-100' : ''
                          } ${isInactive ? 'opacity-70 bg-slate-50/60 dark:bg-neutral-900/50' : ''}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover border-2 border-blue-400 dark:border-neutral-700 shrink-0 bg-slate-100 dark:bg-neutral-800"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-xs text-slate-900 dark:text-neutral-100 truncate">{item.name}</h4>
                                {isInactive && (
                                  <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">
                                <span className="font-mono bg-slate-100 dark:bg-neutral-800 px-1 py-0.2 rounded">
                                  {item.sku || matched?.sku || `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`}
                                </span>
                                <span>•</span>
                                <span className="capitalize">{item.categorySlug.replace(/-/g, ' ')}</span>
                                <span>•</span>
                                <span className="font-bold text-blue-700 dark:text-neutral-100">{formatBDT(item.price)}</span>
                                {item.badge && (
                                  <>
                                    <span>•</span>
                                    <span className="text-amber-700 dark:text-neutral-300 font-semibold">{item.badge}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateTopCategoryProduct(item.id, {
                                  isActive: isInactive ? true : false,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                !isInactive
                                  ? 'bg-emerald-50 dark:bg-neutral-100 text-emerald-700 dark:text-neutral-950 hover:bg-emerald-100 dark:hover:bg-white border border-emerald-300 dark:border-neutral-200'
                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                              }`}
                              title={!isInactive ? 'Click to make Inactive' : 'Click to make Active'}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  !isInactive ? 'bg-emerald-500 dark:bg-neutral-950' : 'bg-slate-400 dark:bg-neutral-500'
                                }`}
                              />
                              <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (matched) {
                                  handleOpenEditModal(matched);
                                } else {
                                  handleOpenEditModal({
                                    id: item.id,
                                    name: item.name,
                                    nameBn: item.nameBn || item.name,
                                    slug: item.id,
                                    description: '',
                                    descriptionBn: '',
                                    sku: item.sku || `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`,
                                    subcategory: '',
                                    subcategoryBn: '',
                                    specifications: [],
                                    regularPrice: item.price + 200,
                                    discountPrice: item.price,
                                    discountPercentage: 0,
                                    rating: 5,
                                    reviewsCount: 1,
                                    stock: 24,
                                    category: item.categorySlug,
                                    categoryBn: item.categorySlug,
                                    brand: 'Probaho Exclusive',
                                    images: [item.imageUrl],
                                    inStock: true,
                                    isActive: item.isActive !== false,
                                  });
                                }
                              }}
                              className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 font-bold text-[11px] border border-blue-200 dark:border-neutral-700 transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Edit this Top Category product in the Create Product form"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit in Form</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${item.name}" from Top Category?`)) {
                                  deleteTopCategoryProduct(item.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-red-600 dark:hover:text-neutral-100 hover:bg-red-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                : specialOfferProducts
                    .filter((p) =>
                      quickProductSearch
                        ? p.name.toLowerCase().includes(quickProductSearch.toLowerCase()) ||
                          p.sku.toLowerCase().includes(quickProductSearch.toLowerCase()) ||
                          p.category.toLowerCase().includes(quickProductSearch.toLowerCase())
                        : true
                    )
                    .map((p) => {
                      const isCurrentlyEditing = editingProductId === p.id;
                      const isInactive = p.isActive === false;
                      return (
                        <div
                          key={p.id}
                          className={`p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-blue-50/40 dark:hover:bg-neutral-800/60 transition-colors ${
                            isCurrentlyEditing ? 'bg-blue-50/80 dark:bg-neutral-800 border-l-4 border-l-blue-600 dark:border-l-neutral-100' : ''
                          } ${isInactive ? 'opacity-70 bg-slate-50/60 dark:bg-neutral-900/50' : ''}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={
                                p.images?.[0] ||
                                '/src/assets/images/category_fashion_collection_1793440491638.jpg'
                              }
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-neutral-700 shrink-0 bg-slate-100 dark:bg-neutral-800"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-xs text-slate-900 dark:text-neutral-100 truncate">{p.name}</h4>
                                {isInactive && (
                                  <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">
                                <span className="font-mono bg-slate-100 dark:bg-neutral-800 px-1 py-0.2 rounded">{p.sku}</span>
                                <span>•</span>
                                <span className="capitalize">{p.category.replace(/-/g, ' ')}</span>
                                <span>•</span>
                                <span className="font-bold text-blue-700 dark:text-neutral-100">{formatBDT(p.discountPrice)}</span>
                                <span>•</span>
                                <span>Stock: {p.stock}</span>
                                {Math.max(0, Math.floor(Number(p.stock) || 0)) <= 0 ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 font-bold text-[9px] uppercase tracking-wide">
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    Out of Stock
                                  </span>
                                ) : Math.max(0, Math.floor(Number(p.stock) || 0)) < lowStockThreshold ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 font-bold text-[9px] uppercase tracking-wide">
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    Low Stock
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateProduct(p.id, {
                                  isActive: isInactive ? true : false,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                !isInactive
                                  ? 'bg-emerald-50 dark:bg-neutral-100 text-emerald-700 dark:text-neutral-950 hover:bg-emerald-100 dark:hover:bg-white border border-emerald-300 dark:border-neutral-200'
                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                              }`}
                              title={!isInactive ? 'Click to make Inactive' : 'Click to make Active'}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  !isInactive ? 'bg-emerald-500 dark:bg-neutral-950' : 'bg-slate-400 dark:bg-neutral-500'
                                }`}
                              />
                              <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(p)}
                              className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 font-bold text-[11px] border border-blue-200 dark:border-neutral-700 transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="Edit this product in the Create Product form"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit in Form</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Remove "${p.name}" from Special Offers?`)) {
                                  toggleProductSpecialOffer(p.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-red-600 dark:hover:text-neutral-100 hover:bg-red-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                              title="Remove from offers"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
            </div>
          )}
      </div>
    </div>
  );

  const renderAdminMenuItems = () => (
    <>
      <button
        type="button"
        onClick={() => setActiveAdminTab('overview')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'overview'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="overview" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Dashboard Overview</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('expenses')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'expenses'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <Receipt className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Expenses ({businessExpenses.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('orders')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'orders'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="orders" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Orders Management ({orders.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('customers')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'customers'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <Users className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Customers ({customers.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('reviews')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'reviews'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <Star className="w-4 h-4 shrink-0 text-current fill-current" />
        <span className="truncate">Product Reviews ({reviews.length})</span>
      </button>

      {/* Customer Messages Menu Item */}
      <button
        type="button"
        onClick={() => setActiveAdminTab('messages')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center justify-between text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'messages'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <SolidAdminIcon name="messages" className="w-4 h-4 shrink-0 text-current" />
          <span className="truncate">Customer Messages</span>
        </div>
        {totalUnreadChatCount > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-blue-900 dark:bg-neutral-800 text-white dark:text-neutral-100 font-black text-[10px] shadow-xs">
            {totalUnreadChatCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          resetCreateProductForm();
          setActiveAdminTab('create-product');
        }}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'create-product'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="create-product" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Create Product</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('banner')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'banner'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="banner" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Banner Photo Upload</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('coupons')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'coupons'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="coupons" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Coupons &amp; Promos ({coupons.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('menus')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'menus'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="menus" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">Menus &amp; Sub-Menus ({categories.length})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveAdminTab('settings')}
        className={`w-full py-3 px-4 text-xs font-bold flex items-center gap-3 text-left transition-colors cursor-pointer text-white ${
          activeAdminTab === 'settings'
            ? 'bg-blue-800 dark:bg-neutral-100 dark:text-neutral-950 font-extrabold border-l-4 border-l-white dark:border-l-neutral-950'
            : 'hover:bg-blue-500 dark:hover:bg-neutral-800 dark:text-neutral-300'
        }`}
      >
        <SolidAdminIcon name="settings" className="w-4 h-4 shrink-0 text-current" />
        <span className="truncate">System &amp; Delivery Rates</span>
      </button>
    </>
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-neutral-950 p-6">
        <div className="bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-3xl p-8 max-w-md w-full text-center space-y-3 shadow-xl">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center animate-pulse">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
            Verifying Admin Authorization
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Checking Firebase Authentication &amp; administrator credentials...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdminVerified) {
    if (firebaseUser) {
      if (isBootstrappedAdminIdentity(firebaseUser)) {
        return (
          <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-neutral-950 px-4 py-12">
            <div className="max-w-md w-full bg-white dark:bg-neutral-900 border border-amber-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-md">
                <Shield className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-neutral-800 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                  Email Verification Required
                </span>
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-neutral-100">
                  Verify Your Admin Email
                </h1>
                <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                  Firebase Authentication still reports <span className="font-bold text-slate-700 dark:text-neutral-200">{firebaseUser.email}</span> as unverified on this email/password sign-in token. Click the verification link in your inbox, then refresh below.
                </p>
              </div>

              {adminVerifyMsg && (
                <div className="p-3 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-xs font-semibold text-blue-900 dark:text-neutral-100 text-left">
                  {adminVerifyMsg}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    setAdminVerifyMsg(null);
                    try {
                      const ok = await reloadVerificationStatus();
                      setAdminVerifyMsg(
                        ok
                          ? 'Email verified! Refreshing your admin dashboard...'
                          : 'Firebase Auth still shows this email as unverified. Please click the verification link sent to your inbox (check spam) and try again.'
                      );
                    } catch (err) {
                      setAdminVerifyMsg(formatFirebaseAuthError(err));
                    }
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-colors shadow-md cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>I&apos;ve Verified — Refresh Access</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setAdminVerifyMsg(null);
                    try {
                      await resendVerificationEmail();
                      setAdminVerifyMsg(
                        `Verification link sent to ${firebaseUser.email}. Check your inbox or spam folder, then click Refresh Access.`
                      );
                    } catch (err) {
                      setAdminVerifyMsg(formatFirebaseAuthError(err));
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-neutral-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={logoutUser}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-neutral-950 px-4 py-12">
          <div className="max-w-md w-full bg-white dark:bg-neutral-900 border border-rose-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-md">
              <Shield className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-neutral-800 text-rose-700 dark:text-rose-300 text-[10px] font-extrabold uppercase tracking-wider">
                403 · Unauthorized Access
              </span>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-neutral-100">
                Administrator Access Denied
              </h1>
              <p className="text-xs text-slate-500 dark:text-neutral-400 leading-relaxed">
                Signed in as <span className="font-bold text-slate-700 dark:text-neutral-200">{firebaseUser.email}</span>.
                This route is restricted strictly to authorized Firebase administrators.
              </p>
            </div>

            {sessionNotice && (
              <div className="p-3 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-xs font-semibold text-blue-900 dark:text-neutral-100 text-left flex items-start justify-between gap-2">
                <span>{sessionNotice}</span>
                <button
                  type="button"
                  onClick={clearSessionNotice}
                  className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActivePage('home')}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs transition-colors shadow-md cursor-pointer"
              >
                Return to Storefront
              </button>
              <button
                type="button"
                onClick={logoutUser}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of Customer Account</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-neutral-950 px-4 py-12">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center mx-auto dark:bg-neutral-100 dark:px-3 dark:py-1.5 dark:rounded-xl">
              {adminSettings.websiteLogo ? (
                <img
                  src={adminSettings.websiteLogo}
                  alt={adminSettings.websiteLogoText || 'RaSa Shop'}
                  className="h-14 sm:h-16 w-auto object-contain mx-auto"
                />
              ) : (
                <div className="flex items-center gap-2 py-2 px-3 rounded-xl bg-blue-50 dark:bg-neutral-900 border border-blue-100 dark:border-neutral-800">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center font-black text-sm">
                    RS
                  </div>
                  <span className="font-black text-lg text-blue-900 dark:text-neutral-100 tracking-tight">
                    {adminSettings.websiteLogoText || 'RaSa Shop'}
                  </span>
                </div>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-neutral-100">
              Admin Control Panel
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400">
              Sign in with an authorized administrator account to manage catalog, orders, customers, and settings.
            </p>
          </div>

          {sessionNotice && (
            <div className="p-3 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-xs font-semibold text-blue-900 dark:text-neutral-100 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-neutral-300" />
                <span>{sessionNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearSessionNotice}
                className="text-[11px] font-bold underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {adminLoginError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs font-semibold text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{adminLoginError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleAdminFirebaseSignIn()}
            disabled={isSigningInFirebase || isLoggingInAdmin}
            className="w-full py-3 px-4 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 font-bold text-xs flex items-center justify-center gap-2.5 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{isSigningInFirebase ? 'Signing in with Google...' : 'Continue with Google'}</span>
          </button>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-slate-200 dark:border-neutral-800" />
            <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
              or Email Admin Sign-In
            </span>
            <div className="grow border-t border-slate-200 dark:border-neutral-800" />
          </div>

          <form onSubmit={handleAdminEmailLogin} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={adminLoginEmail}
                  onChange={(e) => setAdminLoginEmail(e.target.value)}
                  placeholder="admin@rasashop.com"
                  className="w-full py-2.5 pl-9 pr-3 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showAdminLoginPassword ? 'text' : 'password'}
                  required
                  value={adminLoginPassword}
                  onChange={(e) => setAdminLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 pl-9 pr-10 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminLoginPassword((prev) => !prev)}
                  aria-label={showAdminLoginPassword ? 'Hide password' : 'Show password'}
                  title={showAdminLoginPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors cursor-pointer"
                >
                  {showAdminLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingInAdmin || isSigningInFirebase}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs transition-colors shadow-sm cursor-pointer disabled:opacity-60"
            >
              {isLoggingInAdmin ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="w-full py-2 text-xs font-bold text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
          >
            ← Back to Storefront
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen dark:bg-neutral-950">
      {/* Full-Height Fixed Left Admin Menu on Desktop */}
      <div className="hidden md:block fixed left-0 top-[67px] bottom-0 w-56 lg:w-60 z-30 p-1.5">
        <aside
          aria-label="Admin Panel Menu"
          className="w-full h-full bg-blue-600 dark:bg-neutral-900 text-white dark:text-neutral-100 rounded-2xl border border-blue-700 dark:border-neutral-800 shadow-lg flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-blue-500 dark:border-neutral-800 bg-blue-700 dark:bg-neutral-950 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white dark:text-neutral-200">
              Admin Menu
            </span>
          </div>
          <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-blue-500/50 dark:divide-neutral-800 admin-menu-scroll">
            {renderAdminMenuItems()}
          </nav>
        </aside>
      </div>

      {/* Main Content Area shifted right of Fixed Left Admin Menu */}
      <div className="md:pl-56 lg:pl-60">
        <div className="w-full px-3 sm:px-5 py-6 space-y-6">
          {/* 1. Header Banner */}
          <div className="p-6 md:p-8 rounded-3xl bg-blue-600 dark:bg-neutral-900 text-white border border-blue-700 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-700 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center font-extrabold text-2xl shadow-md">
                <Shield className="w-7 h-7 fill-current text-current" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white dark:text-neutral-100">
                    Operations & Admin Control Panel
                  </h1>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-800 dark:bg-neutral-800 dark:border dark:border-neutral-700 text-white dark:text-neutral-200">
                    LIVE
                  </span>
                </div>
                <p className="text-xs text-white/90 dark:text-neutral-400 mt-1">
                  Probaho BD Marketplace · Manage Inventory, Orders, Logistics & Rates
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setActiveAdminTab('messages')}
                className={`py-2.5 px-4 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs text-white ${
                  activeAdminTab === 'messages'
                    ? 'bg-blue-800 dark:bg-neutral-100 text-white dark:text-neutral-950 border border-white/40 dark:border-neutral-100'
                    : 'bg-blue-700 dark:bg-neutral-800 hover:bg-blue-800 dark:hover:bg-neutral-700 text-white dark:text-neutral-100 border border-blue-500 dark:border-neutral-700'
                }`}
                title="Open Customer Messages"
              >
                <SolidAdminIcon name="messages" className="w-4 h-4 text-current" />
                <span>Messages</span>
                {totalUnreadChatCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-blue-900 dark:bg-neutral-950 text-white dark:text-neutral-100 font-black text-[10px]">
                    {totalUnreadChatCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePage('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="py-2.5 px-4 bg-blue-700 dark:bg-neutral-800 hover:bg-blue-800 dark:hover:bg-neutral-700 text-white dark:text-neutral-100 text-xs font-bold rounded-xl transition-colors border border-blue-500 dark:border-neutral-700 cursor-pointer"
              >
                ← Back to Storefront
              </button>
            </div>
          </div>

          {/* Mobile Inline Admin Menu */}
          <aside
            aria-label="Admin Panel Menu"
            className="md:hidden w-full bg-blue-600 dark:bg-neutral-900 text-white dark:text-neutral-100 rounded-2xl border border-blue-700 dark:border-neutral-800 shadow-md overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-blue-500 dark:border-neutral-800 bg-blue-700 dark:bg-neutral-950">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white dark:text-neutral-200">
                Admin Menu
              </span>
            </div>
            <nav className="divide-y divide-blue-500/50 dark:divide-neutral-800">
              {renderAdminMenuItems()}
            </nav>
          </aside>

          {/* Dismissible Admin Notice Banner */}
          {adminNotice && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 border ${
                adminNotice.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{adminNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setAdminNotice(null)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 2. Right Content Panels */}
          <div className="min-w-0 w-full">

      {/* 3. TAB 1: Overview */}
      {activeAdminTab === 'overview' && (
        <div className="space-y-8">
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
                  Total Products
                </span>
                <span className="text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-1 block">
                  {products.length}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-neutral-400 font-semibold mt-1 block">
                  Across {categories.length} Categories
                </span>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs shrink-0">
                <SolidAdminIcon name="create-product" className="w-5 h-5 text-current" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveAdminTab('customers')}
              className="p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 shadow-xs flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <div>
                <span className="text-xs font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
                  Total Customers
                </span>
                <span className="text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums mt-1 block">
                  {customers.length}
                </span>
                <span className="text-[11px] text-blue-600 dark:text-neutral-300 font-semibold mt-1 block">
                  View Registered Users →
                </span>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs shrink-0">
                <Users className="w-5 h-5 text-current" />
              </div>
            </button>
          </div>

          {/* Private Purchase, Sales & Profit / Loss Analytics (Day / Month / Year / Range) */}
          <ProfitLossAnalytics
            orders={orders}
            products={products}
            productCosts={productCostsMap}
            expenses={businessExpenses}
            isDarkMode={isDarkMode}
            onPeriodChange={setAnalyticsPeriod}
          />

          {/* Revenue & Sales Analytics Chart (driven by Purchase, Sales & Profit / Loss period above) */}
          <SalesAnalyticsChart
            orders={orders}
            isDarkMode={isDarkMode}
            onViewAllOrders={() => setActiveAdminTab('orders')}
            periodFilter={analyticsPeriod}
          />

          {/* Quick Actions & Recent Orders Preview */}
          <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">Recent Customer Orders</h3>
              <button
                onClick={() => setActiveAdminTab('orders')}
                className="text-xs font-bold text-blue-900 dark:text-neutral-200 hover:underline cursor-pointer"
              >
                View All Orders →
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-neutral-800">
              {sortOrdersNewestFirst(orders).slice(0, 3).map((ord) => (
                <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center -space-x-2 shrink-0">
                      {ord.items.slice(0, 3).map((item, idx) => {
                        const matchedProduct = products.find(
                          (p) =>
                            p.id === item.productId ||
                            p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                        );
                        const itemImg = item.image || matchedProduct?.images?.[0] || '';
                        return itemImg ? (
                          <img
                            key={`${item.productId}-${idx}`}
                            src={itemImg}
                            alt={item.name}
                            className="w-8 h-8 rounded-lg object-cover border-2 border-white dark:border-neutral-900 shadow-2xs bg-slate-100 dark:bg-neutral-800"
                          />
                        ) : (
                          <div
                            key={`${item.productId}-${idx}`}
                            className="w-8 h-8 rounded-lg border-2 border-white dark:border-neutral-900 bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 flex items-center justify-center"
                          >
                            <Package className="w-3.5 h-3.5" />
                          </div>
                        );
                      })}
                    </div>
                    <div className="min-w-0 truncate">
                      <span className="font-mono font-bold text-slate-900 dark:text-neutral-100 mr-2">
                        {formatRaSaOrderCode(ord.orderNumber)}
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-neutral-300">{ord.customer.name}</span>
                      <span className="text-slate-400 dark:text-neutral-500 text-[11px] ml-2">
                        ({ord.customer.district})
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                      {formatBDT(ord.totalAmount)}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-neutral-800 text-blue-900 dark:text-neutral-200 dark:border dark:border-neutral-700">
                      {ord.status === 'Delivered' ? (
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                      ) : ord.status === 'Shipped' || ord.status === 'Out for Delivery' ? (
                        <Truck className="w-3 h-3 shrink-0" />
                      ) : ord.status === 'Cancelled' ? (
                        <XCircle className="w-3 h-3 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 shrink-0" />
                      )}
                      <span>{ord.status}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Customer Reviews Preview */}
          <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                Recent Customer Reviews ({reviews.length})
              </h3>
              <button
                type="button"
                onClick={() => setActiveAdminTab('reviews')}
                className="text-xs font-bold text-blue-900 dark:text-neutral-200 hover:underline cursor-pointer"
              >
                Moderate Reviews →
              </button>
            </div>

            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                No product reviews available yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                {reviews.slice(0, 3).map((rev) => {
                  const matchedProd = products.find(
                    (p) => p.id === rev.productId || p.slug === rev.productId
                  );
                  return (
                    <div key={rev.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-neutral-100">
                            {rev.userName}
                          </span>
                          <span className="text-[11px] text-amber-500 font-bold">
                            {'★'.repeat(rev.rating)}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-neutral-500 truncate">
                            {matchedProd ? `${matchedProd.name} (${matchedProd.sku})` : rev.productId}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-neutral-300 truncate mt-0.5">
                          {rev.comment}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteAdminReviewId(rev.id);
                          setActiveAdminTab('reviews');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-neutral-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-neutral-700 font-bold text-[11px] shrink-0 cursor-pointer"
                      >
                        Moderate
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. TAB 2: Orders Manager */}
      {activeAdminTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">Customer Orders Fulfillment</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Update statuses, manage consignments, and generate product order invoices
              </p>
            </div>

            {/* Filter and Search */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search Order ID / Phone"
                  className="py-1.5 pl-9 pr-3 text-xs border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="py-1.5 px-3 text-xs font-semibold bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none dark:focus:border-neutral-400"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Firebase Admin Internal Notes Connection Banner */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shrink-0">
                <SolidAdminIcon name="lock" className="w-4 h-4 text-white dark:text-neutral-950" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                  <span>Private Admin Order Notes Database</span>
                  {firebaseUser ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      Firestore Connected
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                      Sign In Required
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                  {firebaseUser
                    ? `Authenticated as ${firebaseUser.email} · Notes are saved in Firestore and strictly hidden from customers.`
                    : 'Sign in with your Google Admin account to read & save private internal order notes in Firestore.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {firebaseUser ? (
                <button
                  type="button"
                  onClick={logoutUser}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 dark:border dark:border-neutral-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleAdminFirebaseSignIn()}
                  disabled={isSigningInFirebase}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-950 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isSigningInFirebase ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )}
            </div>
          </div>

          {noteDbError && (
            <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="break-all">{noteDbError}</span>
              </div>
              <button
                type="button"
                onClick={() => setNoteDbError(null)}
                className="text-rose-500 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Orders Table */}
          <div className="space-y-2.5">
            <div
              ref={ordersTableScrollRef}
              className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-x-auto no-scrollbar"
            >
              <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4 min-w-[190px] whitespace-nowrap">Order ID & Date</th>
                  <th className="py-3 px-4 min-w-[160px]">Customer Details</th>
                  <th className="py-3 px-4 min-w-[240px]">Product Items</th>
                  <th className="py-3 px-4 min-w-[140px]">Amount & Payment</th>
                  <th className="py-3 px-4">Order Status</th>
                  <th className="py-3 px-4 min-w-[230px]">Internal Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {filteredOrders.map((ord) => {
                  const formattedOrderNo = formatRaSaOrderCode(ord.orderNumber);
                  const placedAt = formatOrderDateTime(ord, 'long');
                  return (
                  <tr key={ord.id} className="hover:bg-slate-50/50 dark:hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3 px-4 min-w-[190px] whitespace-nowrap align-top">
                      <span className="font-mono text-sm font-extrabold text-blue-700 dark:text-neutral-100 block whitespace-nowrap">
                        Order ID: {formattedOrderNo}
                      </span>
                      {ord.orderNumber !== formattedOrderNo.replace(/^#/, '') && (
                        <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-neutral-400 block whitespace-nowrap">
                          Ref: {ord.orderNumber}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 dark:text-neutral-500 block whitespace-nowrap mt-0.5 tabular-nums">
                        {placedAt.dateText}
                      </span>
                      {placedAt.timeText && (
                        <span className="text-[11px] text-slate-500 dark:text-neutral-400 block whitespace-nowrap tabular-nums">
                          {placedAt.timeText}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-800 dark:text-neutral-100 block">{ord.customer.name}</span>
                      <span className="text-slate-600 dark:text-neutral-300 block">{ord.customer.phone}</span>
                      <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                        {ord.customer.thana}, {ord.customer.district}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="space-y-2 max-w-[260px]">
                        {ord.items.map((item, itemIdx) => {
                          const matchedProduct = products.find(
                            (p) =>
                              p.id === item.productId ||
                              p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                          );
                          const itemImg = item.image || matchedProduct?.images?.[0] || '';
                          const itemSku = (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
                          return (
                            <div
                              key={`${item.productId}-${itemIdx}`}
                              className="flex items-center gap-2.5"
                            >
                              {itemImg ? (
                                <img
                                  src={itemImg}
                                  alt={item.name}
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 shrink-0 shadow-2xs"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 flex items-center justify-center shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <span
                                  className="font-semibold text-slate-800 dark:text-neutral-100 text-xs line-clamp-1 block"
                                  title={item.name}
                                >
                                  {item.name}
                                </span>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-neutral-400">
                                  <span className="font-bold text-slate-700 dark:text-neutral-300">
                                    Qty: {item.quantity}
                                  </span>
                                  {itemSku && (
                                    <span className="font-mono text-slate-500 dark:text-neutral-400">
                                      Product ID: {itemSku}
                                    </span>
                                  )}
                                  {item.size && <span>Size: {item.size}</span>}
                                  {item.color && <span>Color: {item.color}</span>}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        <span className="inline-block text-[10px] font-bold text-slate-400 dark:text-neutral-500">
                          Total: {ord.items.length} item(s)
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="font-extrabold text-blue-950 dark:text-neutral-100 tabular-nums block">
                        {formatBDT(ord.totalAmount)}
                      </span>
                      <span className="text-[11px] text-blue-600 dark:text-neutral-400 font-bold">
                        {ord.paymentMethod} ({ord.paymentStatus})
                      </span>
                    </td>

                    {/* Order Status Update Toggle */}
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-1">
                        <div
                          role="group"
                          aria-label={`Order Status for ${ord.orderNumber}`}
                          className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-neutral-800 p-1 border border-slate-200 dark:border-neutral-700 gap-1"
                        >
                          {(['Pending', 'Shipped', 'Delivered', 'Cancelled'] as const).map(
                            (statusOption) => {
                              const isActive = ord.status === statusOption;
                              const activeStyle =
                                statusOption === 'Pending'
                                  ? 'bg-amber-500 text-white shadow-2xs'
                                  : statusOption === 'Shipped'
                                    ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs'
                                    : statusOption === 'Delivered'
                                      ? 'bg-emerald-600 text-white shadow-2xs'
                                      : 'bg-rose-600 text-white shadow-2xs';
                              const statusIcon =
                                statusOption === 'Pending' ? (
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                ) : statusOption === 'Shipped' ? (
                                  <Truck className="w-3.5 h-3.5 shrink-0" />
                                ) : statusOption === 'Delivered' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                                );
                              return (
                                <button
                                  key={statusOption}
                                  type="button"
                                  aria-pressed={isActive}
                                  onClick={() => updateOrderStatus(ord.id, statusOption)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                                    isActive
                                      ? activeStyle
                                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-white/80 dark:hover:bg-neutral-700'
                                  }`}
                                >
                                  {statusIcon}
                                  <span>{statusOption}</span>
                                </button>
                              );
                            }
                          )}
                        </div>
                        {!(
                          ['Pending', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]
                        ).includes(ord.status) && (
                          <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400">
                            Current: <span className="text-slate-800 dark:text-neutral-200">{ord.status}</span>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Admin-Only Internal Notes (Saved in Firestore, Hidden from Customers) */}
                    <td className="py-3 px-4">
                      {(() => {
                        const savedRecord = internalNotesMap[ord.id];
                        const inputValue =
                          draftNotes[ord.id] !== undefined
                            ? draftNotes[ord.id]
                            : savedRecord?.note || '';
                        const isDirty =
                          draftNotes[ord.id] !== undefined &&
                          draftNotes[ord.id] !== (savedRecord?.note || '');
                        const isSaving = savingNoteOrderId === ord.id;
                        const justSaved = savedNoteOrderId === ord.id;

                        return (
                          <div className="space-y-1 min-w-[210px]">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={inputValue}
                                maxLength={1000}
                                onChange={(e) =>
                                  setDraftNotes((prev) => ({
                                    ...prev,
                                    [ord.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void handleSaveInternalNote(ord);
                                  }
                                }}
                                placeholder="Add internal note..."
                                aria-label={`Internal note for order ${ord.orderNumber}`}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 focus:bg-white dark:focus:bg-neutral-800 text-slate-800 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                              />
                              <button
                                type="button"
                                onClick={() => void handleSaveInternalNote(ord)}
                                disabled={isSaving || (!isDirty && Boolean(savedRecord))}
                                title="Save internal note to database"
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer ${
                                  justSaved
                                    ? 'bg-emerald-600 text-white'
                                    : isDirty || !savedRecord
                                      ? 'bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-950 text-white disabled:opacity-50'
                                      : 'bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-neutral-500 cursor-default'
                                }`}
                              >
                                {justSaved ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Saved</span>
                                  </>
                                ) : (
                                  <>
                                    <Save className="w-3 h-3" />
                                    <span>{isSaving ? '...' : 'Save'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 dark:text-neutral-500">
                              <span className="inline-flex items-center gap-1">
                                <EyeOff className="w-3 h-3 text-slate-400 dark:text-neutral-500" />
                                <span>Admin only · hidden from customer</span>
                              </span>
                              {savedRecord && (
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                                  In DB
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoiceToPrint(ord)}
                        className="py-1.5 px-3.5 bg-blue-50 hover:bg-blue-600 dark:bg-neutral-800 dark:hover:bg-neutral-100 text-blue-700 hover:text-white dark:text-neutral-100 dark:hover:text-neutral-950 border border-blue-200 dark:border-neutral-700 hover:border-blue-600 dark:hover:border-neutral-100 rounded-lg font-extrabold text-sm tracking-wide inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>INVOICE</span>
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
            <HorizontalScrollBar targetRef={ordersTableScrollRef} />
          </div>
        </div>
      )}

      {/* Customer Messages Tab (WhatsApp Web Style) */}
      {activeAdminTab === 'messages' && (
        <div className="space-y-6 animate-fadeIn">
          <AdminWhatsAppChats />
        </div>
      )}

      {/* Consolidated Product Creation Tab */}
      {activeAdminTab === 'create-product' && (
        <div className="space-y-6 animate-fadeIn">
          {/* 1. Top Bar: Product View Lists */}
          {renderProductViewListsBar()}

          {/* Success Notification Banner */}
          {productCreationSuccessMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{productCreationSuccessMessage}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {targetDestinations.catalog && (
                  <button
                    type="button"
                    onClick={() => setActiveAdminTab('products')}
                    className="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-950 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>View Catalog</span>
                  </button>
                )}
                {targetDestinations.topCategory && (
                  <button
                    type="button"
                    onClick={() => setActiveAdminTab('top-category')}
                    className="px-2.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 dark:bg-neutral-200 dark:hover:bg-white dark:text-neutral-950 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>View Top Category</span>
                  </button>
                )}
                {targetDestinations.specialOffer && (
                  <button
                    type="button"
                    onClick={() => setActiveAdminTab('special-offers')}
                    className="px-2.5 py-1.5 bg-amber-700 hover:bg-amber-800 dark:bg-neutral-300 dark:hover:bg-white dark:text-neutral-950 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span>View Special Offers</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProductCreationSuccessMessage(null);
                    setProductSavedCheckmark(null);
                  }}
                  className="p-1 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* 2. Main Create / Edit Product Card */}
          <div id="create-product-form-section" className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-6 scroll-mt-6">
            {/* Edit Mode Notification Banner */}
            {editingProductId && (
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-neutral-800/80 border-2 border-blue-600/30 dark:border-neutral-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center font-bold shadow-xs shrink-0">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-white dark:text-neutral-950 bg-blue-600 dark:bg-neutral-100 px-2 py-0.5 rounded-md">
                        Product Edit Mode
                      </span>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-neutral-100">
                        Editing: <span className="text-blue-700 dark:text-neutral-100">{prodName}</span>
                      </h3>
                      <span className="text-xs font-mono text-slate-600 dark:text-neutral-300 bg-white dark:bg-neutral-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-neutral-700">
                        {prodSku}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                      You are editing this product in the Product Create arranged layout. Adjust fields, sizes, photos, and pricing below, then click "Save &amp; Update Product".
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetCreateProductForm}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-neutral-900 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 font-bold text-xs border border-slate-200 dark:border-neutral-700 shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-200" />
                    <span>+ Create New Product Instead</span>
                  </button>
                </div>
              </div>
            )}

            {/* Header: Create / Edit Product Categories & Placement */}
            <div className="space-y-3.5">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                  {editingProductId ? `Edit Product Categories & Placement *` : `Create Product Categories & Placement *`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Select which categories this product belongs to (you can choose one or multiple):
                </p>
              </div>

              {/* All 3 Categories Toggle Button */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    const allActive =
                      targetDestinations.catalog &&
                      targetDestinations.topCategory &&
                      targetDestinations.specialOffer;
                    if (allActive) {
                      setTargetDestinations({ catalog: true, topCategory: false, specialOffer: false });
                    } else {
                      setTargetDestinations({ catalog: true, topCategory: true, specialOffer: true });
                    }
                  }}
                  className={`px-5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-2xs ${
                    targetDestinations.catalog &&
                    targetDestinations.topCategory &&
                    targetDestinations.specialOffer
                      ? 'bg-blue-50 dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 border-blue-300 dark:border-neutral-100 ring-2 ring-blue-500/20 dark:ring-neutral-100/20'
                      : 'bg-slate-50 hover:bg-slate-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700'
                  }`}
                >
                  All 3 Categories
                </button>
              </div>

              {/* 3 Categories Horizontal Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Product catalog */}
                <div
                  onClick={() => setTargetDestinations((prev) => ({ ...prev, catalog: !prev.catalog }))}
                  className={`px-4 py-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between select-none ${
                    targetDestinations.catalog
                      ? 'border-blue-600 dark:border-neutral-100 bg-blue-50/60 dark:bg-neutral-800 text-blue-900 dark:text-neutral-100 shadow-2xs'
                      : 'border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-600 text-slate-700 dark:text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Package className={`w-4 h-4 ${targetDestinations.catalog ? 'text-blue-600 dark:text-neutral-100' : 'text-slate-500 dark:text-neutral-400'}`} />
                    <span className="font-extrabold text-xs">1. Product catalog</span>
                  </div>
                  <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                    targetDestinations.catalog ? 'bg-blue-600 dark:bg-neutral-100 border-blue-600 dark:border-neutral-100 text-white dark:text-neutral-950' : 'border-slate-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
                  }`}>
                    {targetDestinations.catalog && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {/* 2. Top Category products */}
                <div
                  onClick={() => setTargetDestinations((prev) => ({ ...prev, topCategory: !prev.topCategory }))}
                  className={`px-4 py-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between select-none ${
                    targetDestinations.topCategory
                      ? 'border-blue-600 dark:border-neutral-100 bg-blue-50/60 dark:bg-neutral-800 text-blue-900 dark:text-neutral-100 shadow-2xs'
                      : 'border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-600 text-slate-700 dark:text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className={`w-4 h-4 ${targetDestinations.topCategory ? 'text-blue-600 dark:text-neutral-100' : 'text-slate-500 dark:text-neutral-400'}`} />
                    <span className="font-extrabold text-xs">2. Top Category products</span>
                  </div>
                  <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                    targetDestinations.topCategory ? 'bg-blue-600 dark:bg-neutral-100 border-blue-600 dark:border-neutral-100 text-white dark:text-neutral-950' : 'border-slate-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
                  }`}>
                    {targetDestinations.topCategory && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {/* 3. Special offer products */}
                <div
                  onClick={() => setTargetDestinations((prev) => ({ ...prev, specialOffer: !prev.specialOffer }))}
                  className={`px-4 py-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between select-none ${
                    targetDestinations.specialOffer
                      ? 'border-blue-600 dark:border-neutral-100 bg-blue-50/60 dark:bg-neutral-800 text-blue-900 dark:text-neutral-100 shadow-2xs'
                      : 'border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-600 text-slate-700 dark:text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Flame className={`w-4 h-4 ${targetDestinations.specialOffer ? 'text-blue-600 fill-blue-600 dark:text-neutral-100 dark:fill-neutral-100' : 'text-slate-500 dark:text-neutral-400'}`} />
                    <span className="font-extrabold text-xs">3. Special offer products</span>
                  </div>
                  <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                    targetDestinations.specialOffer ? 'bg-blue-600 dark:bg-neutral-100 border-blue-600 dark:border-neutral-100 text-white dark:text-neutral-950' : 'border-slate-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
                  }`}>
                    {targetDestinations.specialOffer && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Product Creation Form */}
            <form onSubmit={handleCreateProduct} className="space-y-5 text-xs">
              {/* BASIC PRODUCT INFORMATION */}
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-4">
                <span className="block font-black text-slate-800 dark:text-neutral-200 text-[11px] uppercase tracking-wider">
                  BASIC PRODUCT INFORMATION
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Title (English) *</label>
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="Product Name"
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Title (বাংলা - Optional)</label>
                    <input
                      type="text"
                      value={prodNameBn}
                      onChange={(e) => setProdNameBn(e.target.value)}
                      placeholder="বাংলা নাম লিখুন..."
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Brand</label>
                    <input
                      type="text"
                      value={prodBrand}
                      onChange={(e) => setProdBrand(e.target.value)}
                      placeholder="RaSa Exclusive"
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Store Department / Category *</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="w-full py-2.5 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 dark:text-neutral-100 font-medium focus:outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sub-category</label>
                    <input
                      type="text"
                      list="unified-subcategory-options"
                      value={prodSubcategory}
                      onChange={(e) => setProdSubcategory(e.target.value)}
                      placeholder="Select or enter sub-category"
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-medium focus:outline-none"
                    />
                    <datalist id="unified-subcategory-options">
                      {categories
                        .find((c) => c.slug === prodCategory)
                        ?.subcategories.map((sub) => (
                          <option key={sub.id} value={sub.name} />
                        ))}
                    </datalist>
                  </div>
                </div>
              </div>

              {/* PRICING & STOCK MANAGEMENT */}
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-4">
                <span className="block font-black text-slate-800 dark:text-neutral-200 text-[11px] uppercase tracking-wider">
                  PRICING &amp; STOCK MANAGEMENT
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Regular Price (৳) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={prodRegularPrice === 0 ? '' : prodRegularPrice}
                      onChange={(e) => handleRegularPriceChange(Number(e.target.value))}
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-xl font-bold text-slate-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Discount (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={prodDiscountPercent === 0 ? '' : prodDiscountPercent}
                        onChange={(e) => handleDiscountPercentChange(Number(e.target.value))}
                        className="w-full py-2.5 px-3 pr-8 bg-white dark:bg-neutral-800 border border-emerald-300 dark:border-emerald-700/70 rounded-xl font-bold text-emerald-700 dark:text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                        placeholder="0"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-extrabold text-emerald-600 dark:text-emerald-400 text-xs pointer-events-none">
                        %
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sale / Offer Price (৳) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={prodDiscountPrice === 0 ? '' : prodDiscountPrice}
                      onChange={(e) => handleDiscountPriceChange(Number(e.target.value))}
                      className="w-full py-2.5 px-3 bg-white dark:bg-neutral-800 border border-blue-300 dark:border-neutral-600 rounded-xl font-bold text-blue-700 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 mb-1">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Purchase Price (৳)</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={prodPurchasePrice === 0 ? '' : prodPurchasePrice}
                      onChange={(e) => setProdPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full py-2.5 px-3 bg-amber-50/50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/70 rounded-xl font-bold text-amber-950 dark:text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      placeholder="0"
                    />
                    <span className="block text-[10px] font-medium text-amber-700 dark:text-amber-300/90 mt-1">
                      Admin only · hidden from customers
                    </span>
                  </div>
                </div>

                {/* Auto-Aggregated Total Stock (summed live from Product Upload rows below) */}
                {(() => {
                  const variantBreakdown = uploadVariantRows.map((r, idx) => {
                    const rowQty = Math.max(0, Math.floor(Number(r.stock) || 0));
                    const label =
                      r.colorName.trim() ||
                      (uploadVariantRows.length > 1 ? `Variant ${idx + 1}` : 'Main');
                    return { id: r.id, label, hex: r.colorHex || '#111827', stock: rowQty };
                  });
                  const aggregatedTotalStock = variantBreakdown.reduce(
                    (sum, item) => sum + item.stock,
                    0
                  );
                  return (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-neutral-300 text-xs">
                          <span>Total Stock (Auto-Aggregated)</span>
                        </label>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-neutral-400">
                          Auto-summed from Product Upload stock below
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/70 border border-blue-200 dark:border-neutral-700">
                        <input
                          type="number"
                          readOnly
                          value={aggregatedTotalStock}
                          aria-label="Total Stock Auto-Aggregated"
                          className="w-full sm:w-28 py-2 px-3 bg-white dark:bg-neutral-900 border border-blue-300 dark:border-neutral-600 rounded-lg font-black text-sm text-blue-700 dark:text-neutral-100 text-center tabular-nums focus:outline-none cursor-default"
                        />
                        <div className="flex flex-wrap items-center gap-1.5 flex-1 text-[11px] text-slate-600 dark:text-neutral-300">
                          {variantBreakdown.map((item, idx) => (
                            <React.Fragment key={item.id}>
                              {idx > 0 && (
                                <span className="font-bold text-slate-400 dark:text-neutral-500">+</span>
                              )}
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 font-semibold tabular-nums">
                                <span
                                  className="w-2 h-2 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                                  style={{ backgroundColor: item.hex }}
                                />
                                <span>{item.label}:</span>
                                <strong className="text-slate-900 dark:text-neutral-100">{item.stock}</strong>
                              </span>
                            </React.Fragment>
                          ))}
                          <span className="font-bold text-slate-400 dark:text-neutral-500">=</span>
                          <strong className="text-blue-700 dark:text-neutral-100 font-black tabular-nums">
                            {aggregatedTotalStock}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-slate-700 dark:text-neutral-300 text-xs">
                      Product ID
                    </label>
                    <button
                      type="button"
                      onClick={() => generateUniqueSku()}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 dark:text-neutral-100 dark:hover:text-white bg-blue-50/80 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-blue-200 dark:border-neutral-700 px-3 py-1 rounded-lg transition-colors cursor-pointer shadow-2xs"
                      title="Auto-generate a unique Product ID based on selected category"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-200 animate-pulse" />
                      <span>Auto-Generate Product ID</span>
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={prodSku}
                      onChange={(e) => setProdSku(e.target.value)}
                      className="w-full py-2.5 px-3 pr-28 border border-slate-200 dark:border-neutral-700 rounded-xl font-mono text-xs text-slate-800 dark:text-neutral-100 bg-white dark:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                      placeholder="e.g. BBY-4821"
                    />
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {skuGeneratedNotice && (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-1.5 py-0.5 rounded-md flex items-center gap-1 animate-fadeIn">
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          Generated!
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => generateUniqueSku()}
                        className="px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:text-neutral-100 bg-blue-50 hover:bg-blue-100 dark:bg-neutral-700 dark:hover:bg-neutral-600 border border-blue-200 dark:border-neutral-600 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        title="Generate new unique Product ID"
                      >
                        <RefreshCw className="w-3 h-3 text-blue-600 dark:text-neutral-200" />
                        <span>Generate</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400 dark:text-neutral-500">
                    <span>
                      Formula: <strong className="font-mono text-slate-600 dark:text-neutral-300">[CATEGORY]-[UNIQUE]</strong>
                    </span>
                    <span className="text-slate-500 dark:text-neutral-400">
                      Based on: <strong className="text-blue-600 dark:text-neutral-200 font-semibold uppercase">{prodCategory}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Product Upload: (Variant Table with Product Image & Product Color) */}
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-neutral-100 text-sm tracking-tight">
                      Product Upload:
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                      Specify each product image, video, color, sizes, and stock. Click + to add multiple colors or variants (customers must select their specific product before ordering).
                    </p>
                  </div>
                  {prodSku && (
                    <span className="text-xs font-mono text-slate-600 dark:text-neutral-400 tabular-nums">
                      Product ID: <strong className="text-slate-900 dark:text-neutral-100">{prodSku}</strong>
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-neutral-800 rounded-xl">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200">
                        <th className="py-2.5 px-3 font-bold text-center border-r border-slate-200 dark:border-neutral-800 w-56 min-w-[205px]">
                          Product Upload Image &amp; Video
                        </th>
                        <th className="py-2.5 px-3 font-bold text-center border-r border-slate-200 dark:border-neutral-800 min-w-[270px]">
                          Product Color
                        </th>
                        <th className="py-2.5 px-3 font-bold text-center border-r border-slate-200 dark:border-neutral-800">
                          Clothing sizes
                        </th>
                        <th className="py-2.5 px-3 font-bold text-center border-r border-slate-200 dark:border-neutral-800">
                          Shoes
                        </th>
                        <th className="py-2.5 px-3 font-bold text-center border-r border-slate-200 dark:border-neutral-800 w-24">
                          STOCK
                        </th>
                        <th className="py-2.5 px-3 text-center w-14">
                          <button
                            type="button"
                            onClick={handleAddVariantRow}
                            className="w-7 h-7 bg-purple-600 hover:bg-purple-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-lg flex items-center justify-center font-bold text-base cursor-pointer shadow-xs transition-colors mx-auto"
                            title="Add variant row"
                          >
                            +
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
                      {uploadVariantRows.map((row, rowIdx) => (
                        <tr key={row.id} className="hover:bg-slate-50/50 dark:hover:bg-neutral-800/40 transition-colors">
                          {/* 1. Single Product Upload Image & Video cell (uploads, link input & live preview) */}
                          <td className="p-2.5 text-center border-r border-slate-200 dark:border-neutral-800 align-middle">
                            <input
                              type="file"
                              accept="image/*,video/*"
                              multiple
                              className="hidden"
                              ref={(el) => {
                                rowFileInputRefs.current[row.id] = el;
                              }}
                              onChange={(e) => handleRowFileUpload(row.id, e)}
                            />
                            <div className="space-y-2 max-w-[215px] mx-auto">
                              {(() => {
                                const primaryVideoUrl =
                                  !row.imageUrl && rowIdx === 0 && prodVideos.length > 0
                                    ? prodVideos[0]
                                    : null;
                                const primaryVideoEmbed = primaryVideoUrl
                                  ? getVideoEmbedUrl(primaryVideoUrl)
                                  : null;
                                const remainingVideos = primaryVideoUrl
                                  ? prodVideos.slice(1)
                                  : prodVideos;
                                const isInputDriveUrl = Boolean(
                                  extractGoogleDriveFileId(rowMediaLinkInputs[row.id] || '')
                                );

                                return (
                                  <>
                                    {row.imageUrl ? (
                                      <div className="space-y-1">
                                        <div
                                          onClick={() => rowFileInputRefs.current[row.id]?.click()}
                                          className="w-24 h-24 rounded-xl border border-slate-200 dark:border-neutral-700 overflow-hidden bg-slate-50 dark:bg-neutral-800 flex items-center justify-center mx-auto cursor-pointer hover:border-blue-400 dark:hover:border-neutral-500 shadow-2xs group relative transition-colors"
                                          title="Click to upload or change product image / video"
                                        >
                                          <img
                                            src={normalizeProductImageUrl(row.imageUrl)}
                                            alt="Product variant"
                                            referrerPolicy="no-referrer"
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                              if (!applyGoogleDriveImageFallback(e.currentTarget, row.imageUrl) && isGoogleDriveUrl(row.imageUrl)) {
                                                setVideoUploadNotice(
                                                  'Google Drive image could not load. Check that sharing is set to "Anyone with the link" (or switch to Video if this is a video file).'
                                                );
                                              }
                                            }}
                                          />
                                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                                            <Upload className="w-4 h-4 text-white" />
                                          </div>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setUploadVariantRows((prev) =>
                                                prev.map((r) =>
                                                  r.id === row.id ? { ...r, imageUrl: '' } : r
                                                )
                                              );
                                              if (rowIdx === 0) {
                                                setProdImage('');
                                              }
                                            }}
                                            className="absolute top-1 right-1 w-4 h-4 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                            title="Remove variant image"
                                          >
                                            <X className="w-2.5 h-2.5" />
                                          </button>
                                        </div>
                                        {isGoogleDriveUrl(row.imageUrl) && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSwitchDriveImageToVideo(row.imageUrl, {
                                                rowId: row.id,
                                                rowIdx,
                                              })
                                            }
                                            className="mx-auto px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-indigo-700 dark:text-neutral-200 border border-indigo-200 dark:border-neutral-700 text-[9px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                            title="If this Google Drive link is a video, switch to video player"
                                          >
                                            <Video className="w-2.5 h-2.5" />
                                            <span>Switch to Video</span>
                                          </button>
                                        )}
                                      </div>
                                    ) : primaryVideoUrl ? (
                                      <div className="space-y-1">
                                        <div className="w-28 h-24 rounded-xl border border-slate-200 dark:border-neutral-700 overflow-hidden bg-slate-950 flex items-center justify-center mx-auto shadow-2xs group relative">
                                          {primaryVideoEmbed ? (
                                            <iframe
                                              src={primaryVideoEmbed}
                                              title="Product video"
                                              className="w-full h-full border-0"
                                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                                              allowFullScreen
                                            />
                                          ) : (
                                            <video
                                              src={primaryVideoUrl}
                                              controls
                                              playsInline
                                              preload="metadata"
                                              className="w-full h-full object-cover"
                                            />
                                          )}
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleRemoveVideo(0);
                                            }}
                                            className="absolute top-1 right-1 z-10 w-4 h-4 rounded-full bg-slate-900/85 hover:bg-rose-600 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                                            title="Remove video"
                                          >
                                            <X className="w-2.5 h-2.5" />
                                          </button>
                                        </div>
                                        {isGoogleDriveUrl(primaryVideoUrl) && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSwitchDriveVideoToImage(primaryVideoUrl, 0, row.id)
                                            }
                                            className="mx-auto px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 text-[9px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                            title="Switch this Google Drive link back to an Image"
                                          >
                                            <Image className="w-2.5 h-2.5" />
                                            <span>Switch to Image</span>
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <div
                                        onClick={() => rowFileInputRefs.current[row.id]?.click()}
                                        className="w-24 h-24 rounded-xl border border-slate-200 dark:border-neutral-700 overflow-hidden bg-slate-50 dark:bg-neutral-800 flex items-center justify-center mx-auto cursor-pointer hover:border-blue-400 dark:hover:border-neutral-500 shadow-2xs group relative transition-colors"
                                        title="Click to upload product images or videos"
                                      >
                                        <div className="flex flex-col items-center justify-center text-slate-400 dark:text-neutral-500 p-1.5">
                                          <Upload className="w-5 h-5 stroke-[1.75] text-blue-600 dark:text-neutral-300" />
                                          <span className="text-[9px] font-semibold mt-1 leading-tight text-center">
                                            Image &amp; Video
                                          </span>
                                        </div>
                                      </div>
                                    )}

                                    {(row.imageUrl || primaryVideoUrl) && (
                                      <button
                                        type="button"
                                        onClick={() => rowFileInputRefs.current[row.id]?.click()}
                                        className="w-full py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                      >
                                        <Upload className="w-3 h-3 text-blue-600 dark:text-neutral-300" />
                                        <span>Upload Image / Video</span>
                                      </button>
                                    )}

                                    {/* Single URL input for Image or Video links (including Google Drive) */}
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="text"
                                        value={rowMediaLinkInputs[row.id] || ''}
                                        onChange={(e) =>
                                          setRowMediaLinkInputs((prev) => ({
                                            ...prev,
                                            [row.id]: e.target.value,
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddRowMediaLink(row.id);
                                          }
                                        }}
                                        placeholder="Image, video, or Drive URL..."
                                        className="w-full py-1 px-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-[10px] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddRowMediaLink(row.id)}
                                        className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-[10px] font-bold cursor-pointer shrink-0 transition-colors"
                                        title="Add image, video, or Google Drive URL"
                                      >
                                        Add
                                      </button>
                                    </div>

                                    {isInputDriveUrl && (
                                      <div className="flex items-center justify-between gap-1 text-[9px] text-slate-500 dark:text-neutral-400 px-0.5">
                                        <span className="font-medium truncate">Drive link:</span>
                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => handleAddRowMediaLink(row.id, 'image')}
                                            className="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 font-bold cursor-pointer"
                                          >
                                            + Image
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleAddRowMediaLink(row.id, 'video')}
                                            className="px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-indigo-700 dark:text-neutral-200 border border-indigo-200 dark:border-neutral-700 font-bold cursor-pointer"
                                          >
                                            + Video
                                          </button>
                                        </div>
                                      </div>
                                    )}

                                    {/* Display additional uploaded images and videos right in this designated area */}
                                    {rowIdx === 0 &&
                                      (prodGalleryImages.length > 0 ||
                                        remainingVideos.length > 0 ||
                                        videoUploadNotice) && (
                                        <div className="space-y-1.5 pt-1 text-left">
                                          {(prodGalleryImages.length > 0 ||
                                            remainingVideos.length > 0) && (
                                            <div className="flex flex-wrap gap-1.5 justify-center">
                                              {prodGalleryImages.map((imgUrl, gIdx) => (
                                                <div
                                                  key={`gal-${gIdx}-${imgUrl.slice(0, 16)}`}
                                                  className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 group shadow-2xs"
                                                >
                                                  <img
                                                    src={normalizeProductImageUrl(imgUrl)}
                                                    alt={`Product ${gIdx + 2}`}
                                                    referrerPolicy="no-referrer"
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                      applyGoogleDriveImageFallback(e.currentTarget, imgUrl);
                                                    }}
                                                  />
                                                  {isGoogleDriveUrl(imgUrl) && (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleSwitchDriveImageToVideo(imgUrl, {
                                                          galleryIndex: gIdx,
                                                        })
                                                      }
                                                      className="absolute bottom-0.5 left-0.5 px-1 py-0.2 rounded bg-indigo-600/90 hover:bg-indigo-700 text-white text-[8px] font-bold flex items-center gap-0.5 cursor-pointer shadow-xs"
                                                      title="Switch Drive image to Video player"
                                                    >
                                                      <Video className="w-2 h-2" />
                                                    </button>
                                                  )}
                                                  <button
                                                    type="button"
                                                    onClick={() => handleRemoveGalleryImage(gIdx)}
                                                    className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                    title="Remove image"
                                                  >
                                                    <X className="w-2.5 h-2.5" />
                                                  </button>
                                                </div>
                                              ))}

                                              {remainingVideos.map((vidUrl, rIdx) => {
                                                const actualIdx = primaryVideoUrl
                                                  ? rIdx + 1
                                                  : rIdx;
                                                const embedSrc = getVideoEmbedUrl(vidUrl);
                                                return (
                                                  <div
                                                    key={`vid-${actualIdx}-${vidUrl.slice(0, 16)}`}
                                                    className="relative w-20 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-950 group shadow-2xs"
                                                  >
                                                    {embedSrc ? (
                                                      <iframe
                                                        src={embedSrc}
                                                        title={`Product video ${actualIdx + 1}`}
                                                        className="w-full h-full border-0"
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                                                        allowFullScreen
                                                      />
                                                    ) : (
                                                      <video
                                                        src={vidUrl}
                                                        controls
                                                        playsInline
                                                        preload="metadata"
                                                        className="w-full h-full object-cover"
                                                      />
                                                    )}
                                                    {isGoogleDriveUrl(vidUrl) ? (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          handleSwitchDriveVideoToImage(
                                                            vidUrl,
                                                            actualIdx,
                                                            row.id
                                                          )
                                                        }
                                                        className="absolute bottom-0.5 left-0.5 z-10 px-1 py-0.2 rounded bg-blue-600/90 hover:bg-blue-700 text-white text-[8px] font-bold flex items-center gap-0.5 cursor-pointer shadow-xs"
                                                        title="Switch Drive video to Image"
                                                      >
                                                        <Image className="w-2 h-2" />
                                                      </button>
                                                    ) : (
                                                      <span className="pointer-events-none absolute bottom-0.5 left-0.5 px-1 py-0.2 rounded bg-slate-900/80 text-white text-[8px] font-bold flex items-center gap-0.5">
                                                        <Play className="w-2 h-2 fill-white" />
                                                        <Video className="w-2 h-2" />
                                                      </span>
                                                    )}
                                                    <button
                                                      type="button"
                                                      onClick={() => handleRemoveVideo(actualIdx)}
                                                      className="absolute top-0.5 right-0.5 z-10 w-3.5 h-3.5 rounded-full bg-slate-900/85 hover:bg-rose-600 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                                                      title="Remove video"
                                                    >
                                                      <X className="w-2.5 h-2.5" />
                                                    </button>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}

                                          {videoUploadNotice && (
                                            <p className="text-[9px] text-blue-700 dark:text-neutral-300 bg-blue-50/80 dark:bg-neutral-800 border border-blue-200/70 dark:border-neutral-700 rounded-md px-1.5 py-1 leading-tight">
                                              {videoUploadNotice}
                                            </p>
                                          )}
                                        </div>
                                      )}
                                  </>
                                );
                              })()}
                            </div>
                          </td>

                          {/* 3. Product Color specification column */}
                          <td className="p-2.5 border-r border-slate-200 dark:border-neutral-800 align-middle">
                            <div className="space-y-2 min-w-[250px] max-w-[300px] mx-auto">
                              <div className="grid grid-cols-2 gap-1.5">
                                <input
                                  type="text"
                                  value={row.colorName}
                                  onChange={(e) =>
                                    handleRowColorChange(row.id, { colorName: e.target.value })
                                  }
                                  placeholder="Color Name (e.g. Navy Blue)"
                                  className="py-1.5 px-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                                <input
                                  type="text"
                                  value={row.colorNameBn}
                                  onChange={(e) =>
                                    handleRowColorChange(row.id, { colorNameBn: e.target.value })
                                  }
                                  placeholder="রঙের নাম (বাংলা - Optional)"
                                  className="py-1.5 px-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                              </div>

                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={/^#[0-9a-fA-F]{6}$/.test(row.colorHex) ? row.colorHex : '#111827'}
                                  onChange={(e) =>
                                    handleRowColorChange(row.id, { colorHex: e.target.value })
                                  }
                                  className="w-7 h-7 rounded border border-slate-200 dark:border-neutral-700 bg-transparent cursor-pointer p-0 shrink-0"
                                  title="Pick product color"
                                />
                                <input
                                  type="text"
                                  value={row.colorHex}
                                  onChange={(e) =>
                                    handleRowColorChange(row.id, { colorHex: e.target.value })
                                  }
                                  placeholder="#111827"
                                  className="w-full py-1 px-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                                {(row.colorName.trim() ||
                                  row.colorNameBn.trim() ||
                                  row.colorHex.toLowerCase() !== '#111827') && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRowColorChange(row.id, {
                                        colorName: '',
                                        colorNameBn: '',
                                        colorHex: '#111827',
                                      })
                                    }
                                    className="px-1.5 py-1 text-[10px] font-semibold text-slate-500 hover:text-rose-600 dark:text-neutral-400 dark:hover:text-rose-400 cursor-pointer shrink-0"
                                    title="Clear color"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>

                              <div className="flex flex-wrap gap-1 justify-start">
                                {[
                                  { name: 'Black', nameBn: 'কালো', hex: '#111827' },
                                  { name: 'White', nameBn: 'সাদা', hex: '#f8fafc' },
                                  { name: 'Navy Blue', nameBn: 'নেভি ব্লু', hex: '#1e3a8a' },
                                  { name: 'Crimson Red', nameBn: 'লাল', hex: '#dc2626' },
                                  { name: 'Emerald Green', nameBn: 'সবুজ', hex: '#10b981' },
                                  { name: 'Rose Pink', nameBn: 'গোলাপি', hex: '#f472b6' },
                                ].map((p) => {
                                  const isPresetActive =
                                    row.colorName.trim().toLowerCase() === p.name.toLowerCase() &&
                                    row.colorHex.toLowerCase() === p.hex.toLowerCase();
                                  return (
                                    <button
                                      key={p.name}
                                      type="button"
                                      onClick={() =>
                                        handleRowColorChange(row.id, {
                                          colorName: p.name,
                                          colorNameBn: p.nameBn,
                                          colorHex: p.hex,
                                        })
                                      }
                                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-md flex items-center gap-1 cursor-pointer border transition-colors ${
                                        isPresetActive
                                          ? 'bg-blue-50 dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 border-blue-500 dark:border-neutral-100'
                                          : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      <span
                                        className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                                        style={{ backgroundColor: p.hex }}
                                      />
                                      <span>+ {p.name}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </td>

                          {/* 4. Clothing sizes column */}
                          <td className="p-3 border-r border-slate-200 dark:border-neutral-800 align-middle">
                            <div className="space-y-2 max-w-xs mx-auto">
                              {/* Top row: Baby, Free Size */}
                              <div className="flex items-center gap-2 justify-center">
                                {['Baby', 'Free Size'].map((size) => {
                                  const isSelected = row.clothingSizes.includes(size);
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      onClick={() => handleToggleRowClothingSize(row.id, size)}
                                      className={`px-3 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                          : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      {isSelected && <span className="mr-1">✓</span>}
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Bottom row: S, M, L, XL, XXL, 3XL */}
                              <div className="flex items-center gap-1.5 justify-center flex-wrap">
                                {['S', 'M', 'L', 'XL', 'XXL', '3XL'].map((size) => {
                                  const isSelected = row.clothingSizes.includes(size);
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      onClick={() => handleToggleRowClothingSize(row.id, size)}
                                      className={`min-w-7 px-2 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                          : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      {isSelected && <span className="mr-0.5">✓</span>}
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </td>

                          {/* 5. Shoes sizes column */}
                          <td className="p-3 border-r border-slate-200 dark:border-neutral-800 align-middle">
                            <div className="space-y-2 max-w-xs mx-auto">
                              {/* Top row: Baby, 38, 39, 40, 41 */}
                              <div className="flex items-center gap-1.5 justify-center flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleToggleRowShoeSize(row.id, 'Baby')}
                                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                    row.shoeSizes.includes('Baby')
                                      ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                      : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700'
                                  }`}
                                >
                                  {row.shoeSizes.includes('Baby') && <span className="mr-0.5">✓</span>}
                                  Baby
                                </button>
                                {['38', '39', '40', '41'].map((size) => {
                                  const isSelected = row.shoeSizes.includes(size);
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      onClick={() => handleToggleRowShoeSize(row.id, size)}
                                      className={`min-w-7 px-1.5 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                          : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Bottom row: 42, 43, 44, 45 */}
                              <div className="flex items-center gap-1.5 justify-center flex-wrap">
                                {['42', '43', '44', '45'].map((size) => {
                                  const isSelected = row.shoeSizes.includes(size);
                                  return (
                                    <button
                                      key={size}
                                      type="button"
                                      onClick={() => handleToggleRowShoeSize(row.id, size)}
                                      className={`min-w-7 px-1.5 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                          : 'bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      {size}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </td>

                          {/* 6. STOCK column */}
                          <td className="p-3 text-center border-r border-slate-200 dark:border-neutral-800 align-middle">
                            <input
                              type="number"
                              min="0"
                              value={row.stock === 0 ? '' : row.stock}
                              onChange={(e) => handleRowStockChange(row.id, Number(e.target.value))}
                              placeholder="0"
                              className="w-18 py-1.5 px-2 text-center border border-slate-200 dark:border-neutral-700 rounded-xl font-bold text-xs bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20 shadow-2xs mx-auto"
                            />
                          </td>

                          {/* 7. Action column: Red minus button */}
                          <td className="p-3 text-center align-middle">
                            <button
                              type="button"
                              onClick={() => handleRemoveVariantRow(row.id)}
                              disabled={uploadVariantRows.length <= 1}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-base transition-colors mx-auto shadow-xs ${
                                uploadVariantRows.length > 1
                                  ? 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'
                                  : 'bg-slate-200 dark:bg-neutral-800 text-slate-400 dark:text-neutral-600 cursor-not-allowed opacity-50'
                              }`}
                              title={uploadVariantRows.length > 1 ? 'Remove variant row' : 'At least one row required'}
                            >
                              —
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. PRODUCT DESCRIPTION */}
              <div className="p-5 rounded-2xl bg-white dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-3">
                <span className="block font-black text-slate-800 dark:text-neutral-200 text-[11px] uppercase tracking-wider">
                  Product Description &amp; Highlights
                </span>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Description (English &amp; বাংলা)</label>
                  <textarea
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Enter short description, key materials, warranty information, features, or specifications..."
                    className="w-full p-2.5 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
              </div>


              {/* Bottom Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setProductSavedCheckmark(null);
                    setProductCreationSuccessMessage(null);
                    resetCreateProductForm();
                    setActiveAdminTab('products');
                  }}
                  className="px-5 py-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  {editingProductId ? 'Cancel Edit & View Catalog' : 'Cancel & View Catalog'}
                </button>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {productSavedCheckmark && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-extrabold shadow-2xs animate-fadeIn"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <span>
                        {productSavedCheckmark.mode === 'updated' ? 'Product Updated!' : 'Product Created!'}
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!targetDestinations.catalog && !targetDestinations.topCategory && !targetDestinations.specialOffer}
                    className={`px-6 py-3 rounded-xl font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs ${
                      productSavedCheckmark
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                        : targetDestinations.catalog || targetDestinations.topCategory || targetDestinations.specialOffer
                        ? 'bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-950 text-white shadow-blue-500/20 dark:shadow-none'
                        : 'bg-slate-200 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 cursor-not-allowed'
                    }`}
                  >
                    {productSavedCheckmark ? (
                      <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    )}
                    <span>
                      {productSavedCheckmark
                        ? productSavedCheckmark.mode === 'updated'
                          ? 'Saved! Product Updated'
                          : 'Saved! Product Created'
                        : editingProductId
                        ? 'Save & Update Product In: '
                        : 'Save & Create Product In: '}
                      {!productSavedCheckmark &&
                        ([
                          targetDestinations.catalog ? 'Product Catalog' : null,
                          targetDestinations.topCategory ? 'Top Category' : null,
                          targetDestinations.specialOffer ? 'Special Offer' : null,
                        ]
                          .filter(Boolean)
                          .join(' + ') ||
                          'Select a Category')}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. TAB 3: Product Catalog CRUD */}
      {activeAdminTab === 'products' && (
        <div className="space-y-6">
          {/* Top Bar: Product View Lists */}
          {renderProductViewListsBar()}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">Product Inventory Management</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 font-extrabold text-xs">
                  {products.length} Items
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Add and edit products, set active/inactive status, adjust stock, modify pricing, and delete items
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                resetCreateProductForm();
                setTargetDestinations({ catalog: true, topCategory: false, specialOffer: false });
                setActiveAdminTab('create-product');
              }}
              className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer shrink-0"
              title="Open product creation hub"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>+ Create Product</span>
            </button>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search products by title, Product ID, brand, or category..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-auto">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-bold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                  Low Stock &lt;
                </span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  aria-label="Low stock threshold"
                  value={lowStockThreshold}
                  onChange={(e) =>
                    setLowStockThreshold(Math.max(1, Math.floor(Number(e.target.value) || 1)))
                  }
                  className="w-12 py-0.5 px-1.5 text-center font-extrabold text-xs bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 border border-amber-300 dark:border-amber-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <span className="text-xs font-bold text-slate-600 dark:text-neutral-400">Status:</span>
              <div className="flex flex-wrap items-center bg-slate-100 dark:bg-neutral-800 p-0.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs">
                <button
                  type="button"
                  onClick={() => setCatalogStatusFilter('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    catalogStatusFilter === 'all'
                      ? 'bg-white dark:bg-neutral-100 text-slate-900 dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  All ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogStatusFilter('active')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    catalogStatusFilter === 'active'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Active ({products.filter((p) => p.isActive !== false).length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogStatusFilter('inactive')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    catalogStatusFilter === 'inactive'
                      ? 'bg-slate-700 dark:bg-neutral-200 text-white dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Inactive ({products.filter((p) => p.isActive === false).length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogStatusFilter('low-stock')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1 ${
                    catalogStatusFilter === 'low-stock'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    Low Stock (
                    {
                      products.filter(
                        (p) =>
                          Math.max(0, Math.floor(Number(p.stock) || 0)) < lowStockThreshold ||
                          p.inStock === false
                      ).length
                    }
                    )
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Brand & Category</th>
                  <th className="py-3 px-4">Prices (Regular / Sale)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {products
                  .filter((prod) => {
                    const effectiveStock =
                      prod.inStock === false ? 0 : Math.max(0, Math.floor(Number(prod.stock) || 0));
                    if (catalogStatusFilter === 'active' && prod.isActive === false) return false;
                    if (catalogStatusFilter === 'inactive' && prod.isActive !== false) return false;
                    if (catalogStatusFilter === 'low-stock' && effectiveStock >= lowStockThreshold)
                      return false;
                    if (catalogSearch.trim()) {
                      const q = catalogSearch.toLowerCase().trim();
                      const match =
                        prod.name.toLowerCase().includes(q) ||
                        (prod.nameBn && prod.nameBn.toLowerCase().includes(q)) ||
                        prod.brand.toLowerCase().includes(q) ||
                        prod.sku.toLowerCase().includes(q) ||
                        prod.category.toLowerCase().includes(q) ||
                        (prod.subcategory && prod.subcategory.toLowerCase().includes(q));
                      if (!match) return false;
                    }
                    return true;
                  })
                  .map((prod) => {
                    const isInactive = prod.isActive === false;
                    const stockUnits = Math.max(0, Math.floor(Number(prod.stock) || 0));
                    const isOutOfStock = stockUnits <= 0 || prod.inStock === false;
                    const isLowStock = !isOutOfStock && stockUnits < lowStockThreshold;
                    return (
                      <tr
                        key={prod.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors ${
                          isInactive ? 'bg-slate-50/40 dark:bg-neutral-950/40 opacity-80' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {prod.images?.[0] ? (
                              <img
                                src={normalizeProductImageUrl(prod.images[0])}
                                alt=""
                                className="w-10 h-10 rounded-lg object-cover bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  applyGoogleDriveImageFallback(e.currentTarget, prod.images[0]);
                                }}
                              />
                            ) : prod.videos?.[0] ? (
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-900 border border-slate-200 dark:border-neutral-700 shrink-0 flex items-center justify-center relative">
                                {getVideoThumbnailUrl(prod.videos[0]) ? (
                                  <img
                                    src={getVideoThumbnailUrl(prod.videos[0]) || ''}
                                    alt=""
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      applyGoogleDriveImageFallback(e.currentTarget, prod.videos?.[0]);
                                    }}
                                  />
                                ) : getVideoEmbedUrl(prod.videos[0]) ? (
                                  <Video className="w-4 h-4 text-white" />
                                ) : (
                                  <video
                                    src={prod.videos[0]}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0 flex items-center justify-center text-slate-400">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                            <div>
                              <span className="font-bold text-slate-900 dark:text-neutral-100 line-clamp-1 max-w-[200px] block">
                                {prod.name}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-slate-400 dark:text-neutral-500 font-mono">
                                  Product ID: {prod.sku}
                                </span>
                                {isInactive && (
                                  <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase tracking-wide">
                                    Inactive
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 dark:text-neutral-200 block">{prod.brand}</span>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 block">
                            {prod.category}
                            {prod.subcategory ? ` · ${prod.subcategory}` : ''}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-blue-950 dark:text-neutral-100 tabular-nums">
                              {formatBDT(prod.discountPrice)}
                            </span>
                            {prod.discountPercentage > 0 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-sm tabular-nums">
                                -{prod.discountPercentage}%
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums block">
                            Regular: <span className="line-through">{formatBDT(prod.regularPrice)}</span>
                          </span>
                        </td>

                        {/* Stock input + Low Stock alert badge */}
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              value={prod.stock}
                              onChange={(e) => {
                                const nextStock = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                updateProduct(prod.id, {
                                  stock: nextStock,
                                  inStock: nextStock > 0,
                                });
                              }}
                              className={`w-16 py-1 px-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border rounded-lg font-bold focus:outline-none focus:ring-2 ${
                                isOutOfStock
                                  ? 'border-rose-400 dark:border-rose-700 text-rose-700 dark:text-rose-300 focus:ring-rose-500/20'
                                  : isLowStock
                                    ? 'border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 focus:ring-amber-500/20'
                                    : 'border-slate-300 dark:border-neutral-700 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20'
                              }`}
                            />
                            {isOutOfStock ? (
                              <span
                                title={`Out of stock (alert threshold: < ${lowStockThreshold} units)`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 font-extrabold text-[10px] whitespace-nowrap"
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Out of Stock</span>
                              </span>
                            ) : isLowStock ? (
                              <span
                                title={`Only ${stockUnits} unit${stockUnits === 1 ? '' : 's'} left (below ${lowStockThreshold})`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80 font-extrabold text-[10px] whitespace-nowrap"
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Low Stock</span>
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Actions column: Status toggle, Edit, Delete */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Status toggle pill button */}
                            <button
                              type="button"
                              onClick={() =>
                                updateProduct(prod.id, {
                                  isActive: isInactive ? true : false,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                !isInactive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/70'
                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                              }`}
                              title={!isInactive ? 'Click to make Inactive (hidden from store)' : 'Click to make Active (visible on store)'}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  !isInactive ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-neutral-500'
                                }`}
                              />
                              <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                            </button>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(prod)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 dark:text-neutral-300 dark:hover:text-neutral-100 rounded-lg hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer border border-transparent hover:border-blue-200 dark:hover:border-neutral-700"
                              title="Edit product details, prices, and status"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => deleteProduct(prod.id)}
                              className="p-1.5 text-slate-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-rose-400 rounded-lg hover:bg-red-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. TAB 4: Coupons Management */}
      {activeAdminTab === 'coupons' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">Promotional Vouchers & Coupons</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Create, activate, edit, and delete customer discount promo codes
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddCouponModal(true)}
              className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Promo Code</span>
            </button>
          </div>

          {couponActionMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
              <span>{couponActionMsg}</span>
              <button
                type="button"
                onClick={() => setCouponActionMsg(null)}
                className="p-0.5 hover:opacity-75 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {coupons.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700 dark:text-neutral-200">
                No promotional vouchers or coupons yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Click &ldquo;Create New Promo Code&rdquo; to add your first customer discount voucher.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {coupons.map((c) => {
                const isConfirmingDelete = confirmDeleteCouponCode === c.code;
                return (
                  <div
                    key={c.code}
                    className={`p-5 rounded-2xl bg-white dark:bg-neutral-900 border shadow-xs flex flex-col justify-between gap-3 transition-colors ${
                      c.active
                        ? 'border-slate-200 dark:border-neutral-800'
                        : 'border-slate-200/80 dark:border-neutral-800/80 opacity-85'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-mono font-extrabold text-base text-blue-900 dark:text-neutral-100 bg-blue-50 dark:bg-neutral-800 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-neutral-700">
                          {c.code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            c.active
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400'
                          }`}
                        >
                          {c.active ? 'Active' : 'Disabled'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-neutral-800 px-2 py-0.5 rounded-md tabular-nums">
                          {c.discountType === 'percentage' ? `${c.value}% OFF` : `${formatBDT(c.value)} OFF`}
                        </span>
                        {c.maxDiscount !== undefined && c.maxDiscount > 0 && (
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-neutral-400 tabular-nums">
                            Cap: {formatBDT(c.maxDiscount)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-slate-800 dark:text-neutral-200">
                        {c.description}
                      </p>

                      <div className="text-[11px] text-slate-500 dark:text-neutral-400 pt-2 border-t border-slate-100 dark:border-neutral-800 flex justify-between tabular-nums">
                        <span>Min Order: {formatBDT(c.minOrder)}</span>
                        <span>Expires: {c.expiryDate}</span>
                      </div>
                    </div>

                    {/* Activate / Edit / Delete Controls */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-neutral-800">
                      {isConfirmingDelete ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-red-600 dark:text-red-400 truncate">
                            Delete {c.code}?
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                deleteCoupon(c.code);
                                setConfirmDeleteCouponCode(null);
                                showCouponFeedback(`Promo code "${c.code}" deleted.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCouponCode(null)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800 text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const nextState = !c.active;
                              toggleCouponStatus(c.code);
                              showCouponFeedback(
                                `Promo code "${c.code}" ${nextState ? 'activated' : 'deactivated'}.`
                              );
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              c.active
                                ? 'bg-amber-50 hover:bg-amber-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-neutral-700'
                                : 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
                            }`}
                          >
                            {c.active ? (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCouponModal(c)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 hover:bg-blue-50 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 hover:text-blue-700 dark:text-neutral-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCouponCode(c.code)}
                              className="px-2.5 py-1.5 rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50/70 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: Dedicated Top Category Products Upload & Management */}
      {activeAdminTab === 'top-category' && (
        <div className="space-y-6">
          {/* Top Bar: Product View Lists */}
          {renderProductViewListsBar()}

          {/* 1. Header Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs">
                <SolidAdminIcon name="menus" className="w-6 h-6 text-white dark:text-neutral-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                    Top Category Products Management
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 font-extrabold text-xs">
                    {topCategoryProducts.length} Live Items
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Upload dedicated circular products, set price badges (৳ 550, ৳ 50, etc.), and manage the interactive panel.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openTopCategoryPanel}
                className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer border border-blue-200 dark:border-neutral-700"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Top Category Panel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset Top Category Products to the original 10 items from the layout?')) {
                    DEFAULT_TOP_CATEGORY_PRODUCTS.forEach((item) => {
                      if (!topCategoryProducts.some((p) => p.name === item.name)) {
                        addTopCategoryProduct(item);
                      }
                    });
                    setTopCatSuccessMessage('Restored default 10 Top Category products!');
                    setTimeout(() => setTopCatSuccessMessage(null), 3000);
                  }
                }}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Restore default 10 items"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset Defaults</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTargetDestinations({ catalog: false, topCategory: true, specialOffer: false });
                  setActiveAdminTab('create-product');
                }}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>+ Create Product</span>
              </button>
            </div>
          </div>

          {topCatSuccessMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{topCatSuccessMessage}</span>
            </div>
          )}

          {/* 2. Live Home Page Strip Preview */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-800 flex items-center justify-center border border-blue-200 dark:border-neutral-700 p-1 shrink-0">
                  <Layers className="w-5 h-5 text-blue-600 dark:text-neutral-200 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-blue-600 dark:text-neutral-100 tracking-tight">
                    Top Category Product
                  </h2>
                  <span className="text-[11px] text-slate-400 dark:text-neutral-500 block -mt-0.5">
                    Live Home Page Section Header & Carousel Preview
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-blue-600 dark:text-neutral-200 bg-blue-50 dark:bg-neutral-800 px-2.5 py-1 rounded-full border border-blue-200 dark:border-neutral-700">
                Home Page View
              </span>
            </div>

            <div className="p-4 bg-slate-50/70 dark:bg-neutral-950/70 rounded-2xl border border-slate-100 dark:border-neutral-800 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-5 sm:gap-6 min-w-max py-2 px-1">
                {topCategoryProducts.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => openTopCategoryProductOrder(item, 'Top Category Preview', 'টপ ক্যাটাগরি প্রিভিউ')}
                    className="flex flex-col items-center group cursor-pointer"
                    title={`Click to open order panel for ${item.name}`}
                  >
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full p-1 border-2 border-blue-400 dark:border-neutral-600 bg-white dark:bg-neutral-900 shadow-xs group-hover:border-blue-600 dark:group-hover:border-neutral-300 transition-colors">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    </div>
                    <div className="-mt-3.5 z-10 px-3 py-0.5 rounded-full bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[11px] font-black shadow-xs tracking-tight">
                      ৳ {item.price}
                    </div>
                    <span className="text-xs font-semibold text-slate-700 dark:text-neutral-300 mt-1.5 text-center line-clamp-1 max-w-[85px]">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search top category products by title, Product ID, or category..."
                value={topCatSearch}
                onChange={(e) => setTopCatSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-bold text-slate-600 dark:text-neutral-400">Status:</span>
              <div className="flex items-center bg-slate-100 dark:bg-neutral-800 p-0.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs">
                <button
                  type="button"
                  onClick={() => setTopCatStatusFilter('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    topCatStatusFilter === 'all'
                      ? 'bg-white dark:bg-neutral-100 text-slate-900 dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  All ({topCategoryProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTopCatStatusFilter('active')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    topCatStatusFilter === 'active'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Active ({topCategoryProducts.filter((p) => p.isActive !== false).length})
                </button>
                <button
                  type="button"
                  onClick={() => setTopCatStatusFilter('inactive')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    topCatStatusFilter === 'inactive'
                      ? 'bg-slate-700 dark:bg-neutral-200 text-white dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Inactive ({topCategoryProducts.filter((p) => p.isActive === false).length})
                </button>
              </div>
            </div>
          </div>

          {/* 4. Current Top Category Products Table (Arranged like Catalog) */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Brand &amp; Category</th>
                  <th className="py-3 px-4">Prices (Regular / Sale)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {topCategoryProducts
                  .filter((item) => {
                    if (topCatStatusFilter === 'active' && item.isActive === false) return false;
                    if (topCatStatusFilter === 'inactive' && item.isActive !== false) return false;
                    if (topCatSearch.trim()) {
                      const q = topCatSearch.toLowerCase().trim();
                      const match =
                        item.name.toLowerCase().includes(q) ||
                        (item.nameBn && item.nameBn.includes(q)) ||
                        item.categorySlug.toLowerCase().includes(q);
                      if (!match) return false;
                    }
                    return true;
                  })
                  .map((item) => {
                    const isInactive = item.isActive === false;
                    const matched = products.find(
                      (p) => p.name.toLowerCase() === item.name.toLowerCase()
                    );
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors ${
                          isInactive ? 'bg-slate-50/40 dark:bg-neutral-950/40 opacity-80' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-full p-0.5 border-2 border-blue-400 dark:border-neutral-600 bg-white dark:bg-neutral-900 shrink-0">
                              <img
                                src={item.imageUrl}
                                alt=""
                                className="w-full h-full rounded-full object-cover"
                              />
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 dark:text-neutral-100 line-clamp-1 max-w-[200px] block">
                                {item.name}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-slate-400 dark:text-neutral-500 font-mono">
                                  Product ID: {item.sku || matched?.sku || `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`}
                                </span>
                                {isInactive && (
                                  <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase tracking-wide">
                                    Inactive
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 dark:text-neutral-200 block">
                            {matched?.brand || 'Probaho Exclusive'}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 capitalize block">
                            {item.categorySlug.replace(/-/g, ' ')}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-blue-950 dark:text-neutral-100 tabular-nums">
                              {formatBDT(item.price)}
                            </span>
                            {item.badge && (
                              <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-sm tabular-nums">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums block">
                            Regular: <span className="line-through">{formatBDT(matched?.regularPrice || item.price + 200)}</span>
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-bold text-xs text-slate-800 dark:text-neutral-200">
                            {matched?.stock ?? 24}
                          </span>
                        </td>

                        {/* Actions column: Status toggle, Edit, Delete */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Status toggle pill button */}
                            <button
                              type="button"
                              onClick={() =>
                                updateTopCategoryProduct(item.id, {
                                  isActive: isInactive ? true : false,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                !isInactive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/70'
                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                              }`}
                              title={!isInactive ? 'Click to make Inactive (hidden from store)' : 'Click to make Active (visible on store)'}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  !isInactive ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-neutral-500'
                                }`}
                              />
                              <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                            </button>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (matched) {
                                  handleOpenEditModal(matched);
                                } else {
                                  handleOpenEditModal({
                                    id: item.id,
                                    name: item.name,
                                    nameBn: item.nameBn,
                                    slug: item.id,
                                    description: '',
                                    descriptionBn: '',
                                    sku: item.sku || `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`,
                                    subcategory: '',
                                    subcategoryBn: '',
                                    specifications: [],
                                    regularPrice: item.price + 200,
                                    discountPrice: item.price,
                                    discountPercentage: 0,
                                    rating: 5,
                                    reviewsCount: 1,
                                    stock: 24,
                                    category: item.categorySlug,
                                    categoryBn: item.categorySlug,
                                    brand: 'Probaho Exclusive',
                                    images: [item.imageUrl],
                                    inStock: true,
                                    isActive: item.isActive !== false,
                                  });
                                }
                              }}
                              className="p-1.5 text-blue-600 hover:text-blue-800 dark:text-neutral-300 dark:hover:text-neutral-100 rounded-lg hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer border border-transparent hover:border-blue-200 dark:hover:border-neutral-700"
                              title="Edit product in Create Product layout"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete "${item.name}" from Top Category?`)) {
                                  deleteTopCategoryProduct(item.id);
                                  setTopCatSuccessMessage(`Removed "${item.name}" from Top Category Products.`);
                                  setTimeout(() => setTopCatSuccessMessage(null), 3000);
                                }
                              }}
                              className="p-1.5 text-slate-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-rose-400 rounded-lg hover:bg-red-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* 5. Quick Add Section from Store Catalog */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                Quick Feature from Store Catalog
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Click "+ Add as Top Category" to instantly feature any catalog product in the circular top strip with its real price.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {products
                .filter((p) => !topCategoryProducts.some((tc) => tc.name === p.name))
                .slice(0, 8)
                .map((prod) => (
                  <div
                    key={prod.id}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 flex items-center justify-between gap-2.5 bg-slate-50/50 dark:bg-neutral-800/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={prod.images?.[0] || 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80'}
                        alt={prod.name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-blue-400 dark:border-neutral-600 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-800 dark:text-neutral-100 truncate block">
                          {prod.name}
                        </span>
                        <span className="text-[11px] text-blue-600 dark:text-neutral-300 font-extrabold tabular-nums">
                          ৳ {prod.discountPrice}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        addTopCategoryProduct({
                          name: prod.name,
                          nameBn: prod.nameBn,
                          price: prod.discountPrice,
                          categorySlug: prod.category,
                          imageUrl: prod.images?.[0] || 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80',
                          badge: 'Featured',
                        });
                        setTopCatSuccessMessage(`Added "${prod.name}" to Top Category Products!`);
                        setTimeout(() => setTopCatSuccessMessage(null), 3000);
                      }}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Dedicated Special Offer Products Upload & Management */}
      {activeAdminTab === 'special-offers' && (
        <div className="space-y-6">
          {/* Top Bar: Product View Lists */}
          {renderProductViewListsBar()}

          {/* Header Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs">
                <Flame className="w-6 h-6 fill-current text-white dark:text-neutral-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                    Special Offer Products Management
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 font-extrabold text-xs">
                    {specialOfferProducts.length} Active Offers
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                  Upload dedicated special offer items, assign promotional badges, and control the products displayed in the banner offer panel.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={openSpecialOfferPanel}
                className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer border border-blue-200 dark:border-neutral-700"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Offer Panel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTargetDestinations({ catalog: false, topCategory: false, specialOffer: true });
                  setActiveAdminTab('create-product');
                }}
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>+ Create Product</span>
              </button>
            </div>
          </div>

          {offerUploadSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Product <strong>"{offerUploadSuccess}"</strong> was successfully uploaded and added to the Special Offer Collections!
              </span>
            </div>
          )}

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search offer products by title, Product ID, brand, or category..."
                value={specialOfferSearch}
                onChange={(e) => setSpecialOfferSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-bold text-slate-600 dark:text-neutral-400">Status:</span>
              <div className="flex items-center bg-slate-100 dark:bg-neutral-800 p-0.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs">
                <button
                  type="button"
                  onClick={() => setSpecialOfferStatusFilter('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    specialOfferStatusFilter === 'all'
                      ? 'bg-white dark:bg-neutral-100 text-slate-900 dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  All ({specialOfferProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSpecialOfferStatusFilter('active')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    specialOfferStatusFilter === 'active'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Active ({specialOfferProducts.filter((p) => p.isActive !== false).length})
                </button>
                <button
                  type="button"
                  onClick={() => setSpecialOfferStatusFilter('inactive')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    specialOfferStatusFilter === 'inactive'
                      ? 'bg-slate-700 dark:bg-neutral-200 text-white dark:text-neutral-950 shadow-2xs'
                      : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                  }`}
                >
                  Inactive ({specialOfferProducts.filter((p) => p.isActive === false).length})
                </button>
              </div>
            </div>
          </div>

          {/* Current Special Offer Products Table (Arranged like Catalog) */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Brand &amp; Category</th>
                  <th className="py-3 px-4">Prices (Regular / Sale)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {specialOfferProducts
                  .filter((prod) => {
                    if (specialOfferStatusFilter === 'active' && prod.isActive === false) return false;
                    if (specialOfferStatusFilter === 'inactive' && prod.isActive !== false) return false;
                    if (specialOfferSearch.trim()) {
                      const q = specialOfferSearch.toLowerCase().trim();
                      const match =
                        prod.name.toLowerCase().includes(q) ||
                        (prod.nameBn && prod.nameBn.toLowerCase().includes(q)) ||
                        prod.brand.toLowerCase().includes(q) ||
                        prod.sku.toLowerCase().includes(q) ||
                        prod.category.toLowerCase().includes(q) ||
                        (prod.subcategory && prod.subcategory.toLowerCase().includes(q));
                      if (!match) return false;
                    }
                    return true;
                  })
                  .map((prod) => {
                    const isInactive = prod.isActive === false;
                    return (
                      <tr
                        key={prod.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-neutral-800/40 transition-colors ${
                          isInactive ? 'bg-slate-50/40 dark:bg-neutral-950/40 opacity-80' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.images?.[0] || 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80'}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0"
                            />
                            <div>
                              <span className="font-bold text-slate-900 dark:text-neutral-100 line-clamp-1 max-w-[200px] block">
                                {prod.name}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-slate-400 dark:text-neutral-500 font-mono">
                                  Product ID: {prod.sku}
                                </span>
                                {isInactive && (
                                  <span className="px-1.5 py-0.2 rounded-sm bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-bold text-[9px] uppercase tracking-wide">
                                    Inactive
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 dark:text-neutral-200 block">{prod.brand}</span>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 capitalize block">
                            {prod.category.replace(/-/g, ' ')}
                            {prod.subcategory ? ` · ${prod.subcategory}` : ''}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-blue-950 dark:text-neutral-100 tabular-nums">
                              {formatBDT(prod.discountPrice)}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-rose-600 text-white rounded-sm tabular-nums">
                              {prod.specialOfferBadge || `-${prod.discountPercentage || 25}%`}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums block">
                            Regular: <span className="line-through">{formatBDT(prod.regularPrice)}</span>
                          </span>
                        </td>

                        {/* Stock */}
                        <td className="py-3 px-4">
                          {(() => {
                            const offerStockUnits = Math.max(0, Math.floor(Number(prod.stock) || 0));
                            const isOfferOutOfStock = offerStockUnits <= 0 || prod.inStock === false;
                            const isOfferLowStock =
                              !isOfferOutOfStock && offerStockUnits < lowStockThreshold;
                            return (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={prod.stock}
                                  onChange={(e) => {
                                    const nextStock = Math.max(
                                      0,
                                      Math.floor(Number(e.target.value) || 0)
                                    );
                                    updateProduct(prod.id, {
                                      stock: nextStock,
                                      inStock: nextStock > 0,
                                    });
                                  }}
                                  className={`w-16 py-1 px-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border rounded-lg font-bold focus:outline-none focus:ring-2 ${
                                    isOfferOutOfStock
                                      ? 'border-rose-400 dark:border-rose-700 text-rose-700 dark:text-rose-300 focus:ring-rose-500/20'
                                      : isOfferLowStock
                                        ? 'border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 focus:ring-amber-500/20'
                                        : 'border-slate-300 dark:border-neutral-700 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20'
                                  }`}
                                />
                                {isOfferOutOfStock ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 font-extrabold text-[10px] whitespace-nowrap">
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                    <span>Out of Stock</span>
                                  </span>
                                ) : isOfferLowStock ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80 font-extrabold text-[10px] whitespace-nowrap">
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                    <span>Low Stock</span>
                                  </span>
                                ) : null}
                              </div>
                            );
                          })()}
                        </td>

                        {/* Actions column: Status toggle, Edit, Delete */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Status toggle pill button */}
                            <button
                              type="button"
                              onClick={() =>
                                updateProduct(prod.id, {
                                  isActive: isInactive ? true : false,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                !isInactive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/70'
                                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700'
                              }`}
                              title={!isInactive ? 'Click to make Inactive (hidden from store)' : 'Click to make Active (visible on store)'}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  !isInactive ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-neutral-500'
                                }`}
                              />
                              <span>{!isInactive ? 'Active' : 'Inactive'}</span>
                            </button>

                            {/* Edit Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(prod)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 dark:text-neutral-300 dark:hover:text-neutral-100 rounded-lg hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer border border-transparent hover:border-blue-200 dark:hover:border-neutral-700"
                              title="Edit product in Create Product layout"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to remove "${prod.name}" from Special Offers?`)) {
                                  toggleProductSpecialOffer(prod.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-rose-400 rounded-lg hover:bg-red-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                              title="Remove from Special Offers"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {/* Quick Add Section from Store Catalog */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                Quickly Feature Existing Catalog Products
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Click "+ Add to Special Offers" to immediately include any product in the Special Offer Collections drawer.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {products
                .filter((p) => !specialOfferProducts.some((so) => so.id === p.id))
                .slice(0, 8)
                .map((prod) => (
                  <div
                    key={prod.id}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 flex items-center justify-between gap-2.5 bg-slate-50/50 dark:bg-neutral-800/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={prod.images?.[0] || 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80'}
                        alt={prod.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-800 dark:text-neutral-100 truncate block">
                          {prod.name}
                        </span>
                        <span className="text-[11px] text-blue-600 dark:text-neutral-300 font-extrabold tabular-nums">
                          {formatBDT(prod.discountPrice)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleProductSpecialOffer(prod.id)}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Dedicated "Banner Photo Upload" Tab */}
      {activeAdminTab === 'banner' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 md:p-7 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-neutral-800 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs shrink-0">
                  <SolidAdminIcon name="banner" className="w-5 h-5 text-white dark:text-neutral-950" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                      Banner Photo &amp; Video Upload
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 font-bold text-[11px]">
                      {bannerSlidesList.length} Auto-Sliding {bannerSlidesList.length === 1 ? 'Slide' : 'Slides'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    Select any slide below to upload a banner photo or video, or create a new banner slide (up to {MAX_BANNER_SLIDES}).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openCreateBannerSlideModal}
                  disabled={bannerSlidesList.length >= MAX_BANNER_SLIDES}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Banner Slide</span>
                </button>

                <button
                  type="button"
                  onClick={openSpecialOfferPanel}
                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer border border-blue-200 dark:border-neutral-700"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>Test Offer Panel</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActivePage('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>View Live Home</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {bannerSaveSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{bannerSaveSuccess}</span>
              </div>
            )}

            {/* Slide Selection Navigation (1 to N) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-extrabold text-slate-700 dark:text-neutral-300 uppercase tracking-wider">
                  Select Slide to Configure &amp; Upload Media
                </label>
                <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400">
                  {bannerSlidesList.length}/{MAX_BANNER_SLIDES} Slides
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
                {bannerSlidesList.map((slide, sIdx) => {
                  const isSelected = activeSlideEditIdx === sIdx;
                  const slideHasVideo = isBannerSlideVideoActive(slide);
                  const slideVidUrl = (slide.videoUrl || '').trim();
                  const slideEmbed = slideHasVideo ? getVideoEmbedUrl(slideVidUrl) : null;
                  const slideThumbImg =
                    (slideHasVideo && slideVidUrl ? getVideoThumbnailUrl(slideVidUrl) : null) ||
                    slide.imageUrl;
                  return (
                    <div
                      key={slide.id || sIdx}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveSlideEditIdx(sIdx);
                        setPreviewSlideIdx(sIdx);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveSlideEditIdx(sIdx);
                          setPreviewSlideIdx(sIdx);
                        }
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 relative overflow-hidden ${
                        isSelected
                          ? 'border-blue-600 dark:border-neutral-100 bg-blue-50/70 dark:bg-neutral-800 ring-2 ring-blue-500/20 dark:ring-neutral-100/20 shadow-xs'
                          : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950/60 hover:border-blue-300 dark:hover:border-neutral-700 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`font-black text-xs ${
                            isSelected
                              ? 'text-blue-700 dark:text-white'
                              : 'text-slate-900 dark:text-neutral-100'
                          }`}
                        >
                          Slide #{sIdx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950'
                                : 'bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                          {bannerSlidesList.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBannerSlide(sIdx);
                              }}
                              title={`Remove Slide #${sIdx + 1}`}
                              aria-label={`Remove Slide #${sIdx + 1}`}
                              className="w-5 h-5 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-neutral-800 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="w-full h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-900 relative">
                        {slideHasVideo && !slideEmbed ? (
                          <video
                            src={slideVidUrl}
                            poster={slideThumbImg || undefined}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <img
                            src={slideThumbImg}
                            alt={`Slide ${sIdx + 1}`}
                            className="w-full h-full object-cover object-center"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1600&q=80';
                            }}
                          />
                        )}
                        {slideHasVideo && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-bold flex items-center gap-0.5">
                            <Video className="w-2.5 h-2.5" />
                            <span>Video</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {bannerSlidesList.length < MAX_BANNER_SLIDES && (
                  <button
                    type="button"
                    onClick={openCreateBannerSlideModal}
                    className="p-3 rounded-2xl border-2 border-dashed border-blue-300 dark:border-neutral-700 bg-blue-50/40 dark:bg-neutral-950/50 hover:border-blue-500 hover:bg-blue-50/80 dark:hover:border-neutral-500 dark:hover:bg-neutral-800/80 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 min-h-[104px]"
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                      <Plus className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-extrabold text-blue-700 dark:text-neutral-100">
                      Create Banner Slide
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-neutral-400">
                      Add Slide #{bannerSlidesList.length + 1}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Slide Banner Photo & Video Upload Box */}
            {bannerSlidesList[activeSlideEditIdx] && (() => {
              const activeSlide = bannerSlidesList[activeSlideEditIdx];
              const activeHasVideo = isBannerSlideVideoActive(activeSlide);
              const activeVideoUrl = (activeSlide.videoUrl || '').trim();
              const activeEmbedUrl = activeHasVideo ? getAdminBannerEmbedPlaybackUrl(activeVideoUrl) : null;
              const activeThumbFallback =
                activeSlide.imageUrl ||
                (activeVideoUrl ? getVideoThumbnailUrl(activeVideoUrl) || '' : '') ||
                DEFAULT_BANNER_SLIDES[0]?.imageUrl ||
                '';

              return (
                <div className="p-4 sm:p-5 bg-slate-50/80 dark:bg-neutral-950/60 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3.5">
                  <input
                    ref={bannerSlideFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={(e) => void handleSelectBannerSlideFile(activeSlideEditIdx, e)}
                    className="hidden"
                  />
                  <input
                    ref={bannerSlideVideoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.ogv,.m4v,.mkv"
                    onChange={(e) => void handleSelectBannerSlideVideoFile(activeSlideEditIdx, e)}
                    className="hidden"
                  />

                  {/* Mode Switcher: Banner Photo vs Banner Video */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={() => {
                          setBannerMediaTab('image');
                          if (activeSlide.videoUrl && activeSlide.mediaType !== 'image') {
                            handleUpdateSlideField(activeSlideEditIdx, 'mediaType', 'image');
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          bannerMediaTab === 'image'
                            ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                            : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        <Image className="w-3.5 h-3.5" />
                        <span>Banner Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBannerMediaTab('video');
                          if (activeSlide.videoUrl) {
                            handleUpdateSlideField(activeSlideEditIdx, 'mediaType', 'video');
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          bannerMediaTab === 'video'
                            ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                            : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Banner Video</span>
                      </button>
                    </div>

                    {activeVideoUrl && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBannerSlideVideo(activeSlideEditIdx)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-neutral-900 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-rose-200 dark:border-neutral-800 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Slide Video</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    {/* Current Slide Thumbnail / Video Preview */}
                    <div className="md:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-900 relative h-48 flex items-center justify-center shadow-2xs">
                      {activeHasVideo ? (
                        activeEmbedUrl ? (
                          <iframe
                            src={activeEmbedUrl}
                            title={`Slide ${activeSlideEditIdx + 1} video preview`}
                            className="w-full h-full border-0"
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={activeVideoUrl}
                            poster={activeThumbFallback || undefined}
                            autoPlay
                            muted
                            loop
                            playsInline
                            controls
                            className="w-full h-full object-cover object-center"
                          />
                        )
                      ) : (
                        <img
                          src={activeSlide.imageUrl}
                          alt={`Slide ${activeSlideEditIdx + 1} preview`}
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1600&q=80';
                          }}
                        />
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-slate-950/75 text-white text-[10px] font-bold backdrop-blur-xs pointer-events-none">
                        Slide #{activeSlideEditIdx + 1} Preview
                      </span>
                      {activeHasVideo && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-blue-600/90 text-white text-[10px] font-bold flex items-center gap-1 pointer-events-none">
                          <Video className="w-3 h-3" />
                          <span>Video</span>
                        </span>
                      )}
                    </div>

                    {/* Drag & Drop / File Picker Zone */}
                    {bannerMediaTab === 'image' ? (
                      <button
                        type="button"
                        disabled={isUploadingBannerSlide}
                        onClick={() => bannerSlideFileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingBannerSlide(true);
                        }}
                        onDragLeave={() => setIsDraggingBannerSlide(false)}
                        onDrop={async (e) => {
                          e.preventDefault();
                          setIsDraggingBannerSlide(false);
                          const droppedFile = e.dataTransfer.files?.[0];
                          if (droppedFile) {
                            await processBannerSlideFile(activeSlideEditIdx, droppedFile);
                          }
                        }}
                        className={`md:col-span-7 w-full h-48 rounded-2xl border-2 border-dashed p-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 disabled:opacity-60 ${
                          isDraggingBannerSlide
                            ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                            : 'border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900/70 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                          {isUploadingBannerSlide ? (
                            <RefreshCw className="w-5 h-5 animate-spin" />
                          ) : (
                            <UploadCloud className="w-5 h-5" />
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-extrabold text-slate-800 dark:text-neutral-100">
                            {isUploadingBannerSlide
                              ? 'Optimizing & Uploading Banner Image...'
                              : `Click to upload or drag & drop Slide #${activeSlideEditIdx + 1} banner photo`}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                            Recommended size: 1600 × 400 px (4:1 landscape) · PNG, JPG, WEBP, GIF, or SVG
                          </p>
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-[11px] shadow-xs">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Banner Image</span>
                        </span>
                      </button>
                    ) : (
                      <div className="md:col-span-7 flex flex-col justify-between gap-2.5">
                        <button
                          type="button"
                          disabled={isUploadingBannerSlide}
                          onClick={() => bannerSlideVideoInputRef.current?.click()}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDraggingBannerVideo(true);
                          }}
                          onDragLeave={() => setIsDraggingBannerVideo(false)}
                          onDrop={async (e) => {
                            e.preventDefault();
                            setIsDraggingBannerVideo(false);
                            const droppedFile = e.dataTransfer.files?.[0];
                            if (droppedFile) {
                              await processBannerSlideVideoFile(activeSlideEditIdx, droppedFile);
                            }
                          }}
                          className={`w-full flex-1 min-h-[126px] rounded-2xl border-2 border-dashed p-3.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 disabled:opacity-60 ${
                            isDraggingBannerVideo
                              ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                              : 'border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900/70 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                            {isUploadingBannerSlide ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Video className="w-4 h-4" />
                            )}
                          </div>
                          <p className="text-xs font-extrabold text-slate-800 dark:text-neutral-100">
                            {isUploadingBannerSlide
                              ? 'Processing Banner Video...'
                              : `Click to upload or drag & drop Slide #${activeSlideEditIdx + 1} video`}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                            MP4, WebM, MOV, OGG (up to 50MB; clips ≤450KB save permanently to cloud)
                          </p>
                          <span className="mt-0.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-[11px] shadow-xs">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Banner Video</span>
                          </span>
                        </button>

                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            value={bannerVideoUrlInput}
                            onChange={(e) => {
                              setBannerUploadError(null);
                              setBannerVideoUrlInput(e.target.value);
                            }}
                            placeholder="Or paste MP4, YouTube, Vimeo, or Google Drive video URL"
                            className="flex-1 py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                          />
                          <button
                            type="button"
                            onClick={() => handleApplyBannerVideoUrl(activeSlideEditIdx)}
                            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                          >
                            Apply Link
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {bannerVideoNotice && (
                    <p className="text-[11px] font-semibold text-blue-700 dark:text-neutral-300 bg-blue-50 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800 px-3 py-2 rounded-xl">
                      {bannerVideoNotice}
                    </p>
                  )}

                  {bannerUploadError && (
                    <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                      {bannerUploadError}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Live Interactive Storefront Banner Preview */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/60 dark:bg-neutral-950/40 border border-slate-200/80 dark:border-neutral-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 dark:text-neutral-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-200" />
                  Live Storefront Banner Preview
                </span>
                <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 p-1 rounded-xl text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      previewLang === 'en'
                        ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('bn')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      previewLang === 'bn'
                        ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                        : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              {/* Reduced Height Preview Box */}
              <div className="w-full relative overflow-hidden rounded-2xl shadow-sm border border-slate-200 dark:border-neutral-700 bg-slate-950 group h-36 sm:h-44 md:h-52">
                {bannerSlidesList.map((slide, pIdx) => {
                  const isCurrent = pIdx === previewSlideIdx;
                  const showVideo = isBannerSlideVideoActive(slide);
                  const rawVidUrl = (slide.videoUrl || '').trim();
                  const embedUrl = showVideo ? getAdminBannerEmbedPlaybackUrl(rawVidUrl) : null;
                  const fallbackPoster =
                    slide.imageUrl ||
                    (rawVidUrl ? getVideoThumbnailUrl(rawVidUrl) || '' : '') ||
                    DEFAULT_BANNER_SLIDES[0]?.imageUrl ||
                    '';
                  return (
                    <div
                      key={slide.id || pIdx}
                      className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                        isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      {showVideo ? (
                        embedUrl ? (
                          <>
                            {fallbackPoster && (
                              <img
                                src={fallbackPoster}
                                alt={slide.title}
                                className="w-full h-full object-cover object-center"
                              />
                            )}
                            {isCurrent && (
                              <iframe
                                src={embedUrl}
                                title={slide.title || `Slide ${pIdx + 1}`}
                                className="absolute inset-0 w-full h-full border-0"
                                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                allowFullScreen
                              />
                            )}
                          </>
                        ) : (
                          <video
                            src={rawVidUrl}
                            poster={fallbackPoster || undefined}
                            autoPlay={isCurrent}
                            muted
                            loop
                            playsInline
                            className="w-full h-full object-cover object-center"
                          />
                        )
                      ) : (
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1600&q=80';
                          }}
                        />
                      )}
                    </div>
                  );
                })}

                {/* Action Button - Positioned at Bottom Left (Pure image/video banner, NO text on banner) */}
                <div className="absolute bottom-3 left-4 z-20">
                  <button
                    type="button"
                    onClick={openSpecialOfferPanel}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer border border-blue-400/50 dark:border-neutral-300"
                  >
                    <BadgePercent className="w-4 h-4 shrink-0 stroke-[2.2]" aria-hidden="true" />
                    <span>
                      {previewLang === 'bn' ? 'অফার কালেকশনস' : 'Offer Collections'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Preview Prev / Next Controls */}
                <button
                  type="button"
                  onClick={() =>
                    setPreviewSlideIdx(
                      (prev) => (prev - 1 + bannerSlidesList.length) % bannerSlidesList.length
                    )
                  }
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-slate-950/55 text-white flex items-center justify-center cursor-pointer hover:bg-blue-600 dark:hover:bg-neutral-100 dark:hover:text-neutral-950 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPreviewSlideIdx((prev) => (prev + 1) % bannerSlidesList.length)
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-slate-950/55 text-white flex items-center justify-center cursor-pointer hover:bg-blue-600 dark:hover:bg-neutral-100 dark:hover:text-neutral-950 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Dot Indicators */}
                <div className="absolute bottom-2.5 right-4 z-20 flex items-center gap-1.5 bg-slate-950/60 backdrop-blur-xs px-2.5 py-1 rounded-full">
                  {bannerSlidesList.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setPreviewSlideIdx(dotIdx)}
                      className={`h-1.5 transition-all rounded-full cursor-pointer ${
                        dotIdx === previewSlideIdx ? 'w-5 bg-blue-500 dark:bg-white' : 'w-1.5 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Save Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-neutral-800">
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                Save your uploaded banner photos and videos to update the storefront slider immediately.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleSaveBannerSlides}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Save Banner Slides</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleSaveBannerSlides();
                    setActivePage('home');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:border dark:border-neutral-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Save &amp; Go To Home Page</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Menus & Sub-Menus */}
      {activeAdminTab === 'menus' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Create Main Menu (Category) */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                Create Main Menu (Category)
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMenuName.trim()) return;
                  const slug = newMenuName
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '');
                  if (!slug) return;
                  addCategory({
                    name: newMenuName.trim(),
                    nameBn: newMenuNameBn.trim() || newMenuName.trim(),
                    slug,
                    iconName: 'Package',
                    iconUrl: newMenuIconUrl || undefined,
                    image: '/src/assets/images/category_electronics_gadgets_1793440491272.jpg',
                    productCount: 0,
                    subcategories: [],
                  });
                  setNewMenuName('');
                  setNewMenuNameBn('');
                  setNewMenuIconUrl('');
                  setMenuIconError(null);
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Menu Name (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={newMenuName}
                    onChange={(e) => setNewMenuName(e.target.value)}
                    placeholder="e.g. Home Appliances"
                    className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Menu Name (Bangla - Optional)
                  </label>
                  <input
                    type="text"
                    value={newMenuNameBn}
                    onChange={(e) => setNewMenuNameBn(e.target.value)}
                    placeholder="e.g. হোম অ্যাপ্লায়েন্স"
                    className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                    Menu Icon (Optional)
                  </label>
                  <input
                    ref={menuIconFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={handleSelectMenuIconFile}
                    className="hidden"
                  />
                  <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/50">
                    <div className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                      {newMenuIconUrl ? (
                        <img
                          src={newMenuIconUrl}
                          alt="Menu icon preview"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isUploadingMenuIcon === 'menu'}
                          onClick={() => menuIconFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-blue-700 dark:text-neutral-100 font-bold text-[11px] border border-blue-200 dark:border-neutral-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isUploadingMenuIcon === 'menu' ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{isUploadingMenuIcon === 'menu' ? 'Uploading...' : 'Upload Icon'}</span>
                        </button>
                        {newMenuIconUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewMenuIconUrl('');
                              setMenuIconError(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-semibold text-[11px] border border-red-200 dark:border-red-900 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">
                        PNG, JPG, WEBP, SVG or GIF (auto-optimized)
                      </p>
                    </div>
                  </div>
                  {menuIconError?.target === 'menu' && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                      {menuIconError.text}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold rounded-xl transition-colors cursor-pointer"
                >
                  + Add Main Menu
                </button>
              </form>
            </div>

            {/* Create Sub-Menu (Subcategory) */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                Create Sub-Menu (Sub-Category)
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const effectiveParentSlug = categories.some(
                    (c) => c.slug === selectedParentMenuSlug
                  )
                    ? selectedParentMenuSlug
                    : categories[0]?.slug || '';
                  if (!effectiveParentSlug || !newSubMenuName.trim()) return;
                  addSubcategory(
                    effectiveParentSlug,
                    newSubMenuName.trim(),
                    newSubMenuNameBn.trim() || newSubMenuName.trim(),
                    newSubMenuIconUrl || undefined
                  );
                  setNewSubMenuName('');
                  setNewSubMenuNameBn('');
                  setNewSubMenuIconUrl('');
                  setMenuIconError(null);
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Parent Main Menu
                  </label>
                  <select
                    value={
                      categories.some((c) => c.slug === selectedParentMenuSlug)
                        ? selectedParentMenuSlug
                        : categories[0]?.slug || ''
                    }
                    onChange={(e) => setSelectedParentMenuSlug(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Sub-Menu Name (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={newSubMenuName}
                    onChange={(e) => setNewSubMenuName(e.target.value)}
                    placeholder="e.g. Air Conditioners"
                    className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Sub-Menu Name (Bangla - Optional)
                  </label>
                  <input
                    type="text"
                    value={newSubMenuNameBn}
                    onChange={(e) => setNewSubMenuNameBn(e.target.value)}
                    placeholder="e.g. এয়ার কন্ডিশনার"
                    className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                    Sub-Menu Icon (Optional)
                  </label>
                  <input
                    ref={subMenuIconFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={handleSelectSubMenuIconFile}
                    className="hidden"
                  />
                  <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/50">
                    <div className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                      {newSubMenuIconUrl ? (
                        <img
                          src={newSubMenuIconUrl}
                          alt="Sub-menu icon preview"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isUploadingMenuIcon === 'submenu'}
                          onClick={() => subMenuIconFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-slate-200/80 hover:bg-slate-200 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-slate-800 dark:text-neutral-100 font-bold text-[11px] border border-slate-300 dark:border-neutral-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isUploadingMenuIcon === 'submenu' ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>{isUploadingMenuIcon === 'submenu' ? 'Uploading...' : 'Upload Icon'}</span>
                        </button>
                        {newSubMenuIconUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewSubMenuIconUrl('');
                              setMenuIconError(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-semibold text-[11px] border border-red-200 dark:border-red-900 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">
                        PNG, JPG, WEBP, SVG or GIF (auto-optimized)
                      </p>
                    </div>
                  </div>
                  {menuIconError?.target === 'submenu' && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                      {menuIconError.text}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold rounded-xl transition-colors cursor-pointer"
                >
                  + Add Sub-Menu
                </button>
              </form>
            </div>
          </div>

          {/* Existing Menus & Sub-Menus Directory */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                  Active Storefront Menus &amp; Sub-Menus ({categories.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                  Use the arrow buttons to arrange menu and sub-menu order, edit details or icons, toggle visibility, or delete items.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                  {categories.filter((c) => c.isActive !== false).length} Active
                </span>
                {categories.some((c) => c.isActive === false) && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700">
                    {categories.filter((c) => c.isActive === false).length} Inactive
                  </span>
                )}
              </div>
            </div>

            {menuManageNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{menuManageNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMenuManageNotice(null)}
                  className="text-emerald-700 dark:text-emerald-300 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat, catIdx) => {
                const isMenuActive = cat.isActive !== false;
                const isFirstMenu = catIdx === 0;
                const isLastMenu = catIdx === categories.length - 1;
                const activeSubCount = (cat.subcategories || []).filter(
                  (s) => s.isActive !== false
                ).length;

                return (
                  <div
                    key={cat.id}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      isMenuActive
                        ? 'border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/60'
                        : 'border-amber-200/80 dark:border-neutral-800 bg-slate-100/70 dark:bg-neutral-950/40 opacity-80'
                    }`}
                  >
                    {/* Order Sequence Bar */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-neutral-800">
                      <span
                        className="text-[10px] font-mono font-bold text-slate-600 dark:text-neutral-300 bg-slate-200/70 dark:bg-neutral-800 px-2 py-0.5 rounded-md tabular-nums"
                        title={`Display order #${catIdx + 1}`}
                      >
                        Order #{catIdx + 1}
                      </span>
                      <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 overflow-hidden shadow-2xs">
                        <button
                          type="button"
                          disabled={isFirstMenu}
                          onClick={() => {
                            moveCategory(cat.id, 'prev');
                            showMenuActionToast(
                              `Moved "${cat.name}" to position #${catIdx}.`
                            );
                          }}
                          title="Move Menu Earlier"
                          aria-label={`Move ${cat.name} earlier`}
                          className={`px-1.5 py-1 inline-flex items-center gap-0.5 text-[10px] font-bold transition-colors ${
                            isFirstMenu
                              ? 'text-slate-300 dark:text-neutral-700 cursor-not-allowed'
                              : 'text-slate-600 dark:text-neutral-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-neutral-800 cursor-pointer'
                          }`}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isLastMenu}
                          onClick={() => {
                            moveCategory(cat.id, 'next');
                            showMenuActionToast(
                              `Moved "${cat.name}" to position #${catIdx + 2}.`
                            );
                          }}
                          title="Move Menu Later"
                          aria-label={`Move ${cat.name} later`}
                          className={`px-1.5 py-1 border-l border-slate-200 dark:border-neutral-700 inline-flex items-center gap-0.5 text-[10px] font-bold transition-colors ${
                            isLastMenu
                              ? 'text-slate-300 dark:text-neutral-700 cursor-not-allowed'
                              : 'text-slate-600 dark:text-neutral-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-neutral-800 cursor-pointer'
                          }`}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Main Menu Header + Action Controls */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {cat.iconUrl ? (
                          <img
                            src={cat.iconUrl}
                            alt={cat.name}
                            className="w-7 h-7 rounded-lg object-contain shrink-0 bg-white dark:bg-neutral-100 p-0.5 border border-slate-200 dark:border-neutral-700"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-neutral-800 border border-blue-100 dark:border-neutral-700 flex items-center justify-center shrink-0">
                            <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-xs text-slate-900 dark:text-neutral-100 truncate">
                              {cat.name}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                isMenuActive
                                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {isMenuActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          {cat.nameBn && cat.nameBn !== cat.name && (
                            <p className="text-[10px] text-slate-500 dark:text-neutral-400 truncate mt-0.5">
                              {cat.nameBn}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Main Menu Actions: Activate/Deactivate, Edit, Delete */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            toggleCategoryActive(cat.id);
                            showMenuActionToast(
                              `Main menu "${cat.name}" ${isMenuActive ? 'deactivated' : 'activated'}.`
                            );
                          }}
                          title={isMenuActive ? 'Deactivate Main Menu' : 'Activate Main Menu'}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer border ${
                            isMenuActive
                              ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 border-transparent'
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{isMenuActive ? 'Active' : 'Activate'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditMenuModal(cat)}
                          title="Edit Main Menu"
                          className="p-1.5 rounded-lg text-blue-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteMenuId((prev) => (prev === cat.id ? null : cat.id))
                          }
                          title="Delete Main Menu"
                          className="p-1.5 rounded-lg text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Main Menu Delete Confirmation */}
                    {confirmDeleteMenuId === cat.id && (
                      <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-red-700 dark:text-red-300">
                          Delete "{cat.name}" &amp; sub-menus?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              deleteCategory(cat.id);
                              setConfirmDeleteMenuId(null);
                              showMenuActionToast(`Main menu "${cat.name}" deleted.`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMenuId(null)}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Sub-Menus Header Count */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-neutral-400 pt-1 border-t border-slate-200/70 dark:border-neutral-800">
                      <span className="font-bold uppercase tracking-wider">Sub-Menus</span>
                      <span className="font-bold px-2 py-0.5 rounded-full bg-blue-100/80 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200">
                        {activeSubCount}/{cat.subcategories.length} active
                      </span>
                    </div>

                    {/* Sub-Menus List with Reorder / Edit / Activate / Delete */}
                    <div className="flex flex-wrap gap-1.5">
                      {cat.subcategories.length > 0 ? (
                        cat.subcategories.map((sub, subIdx) => {
                          const isSubActive = sub.isActive !== false;
                          const isFirstSub = subIdx === 0;
                          const isLastSub = subIdx === cat.subcategories.length - 1;
                          const subKey = `${cat.id}:${sub.id}`;

                          if (confirmDeleteSubMenuKey === subKey) {
                            return (
                              <div
                                key={sub.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[10px]"
                              >
                                <span className="font-bold text-red-700 dark:text-red-300">
                                  Delete "{sub.name}"?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteSubcategory(cat.id, sub.id);
                                    setConfirmDeleteSubMenuKey(null);
                                    showMenuActionToast(`Sub-menu "${sub.name}" deleted.`);
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSubMenuKey(null)}
                                  className="px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700 font-semibold cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={sub.id}
                              className={`inline-flex items-center gap-1.5 text-[11px] font-medium pl-2 pr-1.5 py-1 rounded-lg border transition-colors ${
                                isSubActive
                                  ? 'bg-white dark:bg-neutral-800 border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200'
                                  : 'bg-slate-100 dark:bg-neutral-900 border-dashed border-amber-300 dark:border-neutral-700 text-slate-400 dark:text-neutral-500'
                              }`}
                            >
                              <span
                                className="text-[10px] font-mono font-bold text-slate-400 dark:text-neutral-500 tabular-nums"
                                title={`Sub-menu position ${subIdx + 1}`}
                              >
                                {subIdx + 1}.
                              </span>
                              {sub.iconUrl && (
                                <img
                                  src={sub.iconUrl}
                                  alt={sub.name}
                                  className={`w-3.5 h-3.5 rounded object-contain shrink-0 dark:bg-neutral-100 ${
                                    isSubActive ? '' : 'opacity-50'
                                  }`}
                                />
                              )}
                              <span className={isSubActive ? '' : 'line-through'}>
                                {sub.name}
                              </span>
                              <div className="inline-flex items-center gap-0.5 pl-1 border-l border-slate-200 dark:border-neutral-700">
                                <button
                                  type="button"
                                  disabled={isFirstSub}
                                  onClick={() => {
                                    moveSubcategory(cat.id, sub.id, 'prev');
                                    showMenuActionToast(
                                      `Moved sub-menu "${sub.name}" to position #${subIdx}.`
                                    );
                                  }}
                                  title="Move Sub-Menu Earlier"
                                  aria-label={`Move ${sub.name} earlier`}
                                  className={`p-0.5 rounded transition-colors ${
                                    isFirstSub
                                      ? 'text-slate-300 dark:text-neutral-700 cursor-not-allowed'
                                      : 'text-slate-500 dark:text-neutral-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-neutral-700 cursor-pointer'
                                  }`}
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isLastSub}
                                  onClick={() => {
                                    moveSubcategory(cat.id, sub.id, 'next');
                                    showMenuActionToast(
                                      `Moved sub-menu "${sub.name}" to position #${subIdx + 2}.`
                                    );
                                  }}
                                  title="Move Sub-Menu Later"
                                  aria-label={`Move ${sub.name} later`}
                                  className={`p-0.5 rounded transition-colors ${
                                    isLastSub
                                      ? 'text-slate-300 dark:text-neutral-700 cursor-not-allowed'
                                      : 'text-slate-500 dark:text-neutral-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-neutral-700 cursor-pointer'
                                  }`}
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleSubcategoryActive(cat.id, sub.id);
                                    showMenuActionToast(
                                      `Sub-menu "${sub.name}" ${isSubActive ? 'deactivated' : 'activated'}.`
                                    );
                                  }}
                                  title={
                                    isSubActive ? 'Deactivate Sub-Menu' : 'Activate Sub-Menu'
                                  }
                                  className={`p-1 rounded transition-colors cursor-pointer ${
                                    isSubActive
                                      ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
                                      : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <Power className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditSubMenuModal(cat, sub)}
                                  title="Edit Sub-Menu"
                                  className="p-1 rounded text-blue-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                                >
                                  <Edit className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSubMenuKey(subKey)}
                                  title="Delete Sub-Menu"
                                  className="p-1 rounded text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-neutral-500 italic">
                          No sub-menus yet
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Separate Admin Section: Business Expenses & Product Purchase Prices */}
      {activeAdminTab === 'expenses' && (
        <ExpensesManager
          products={products}
          productCosts={productCostsMap}
          expenses={businessExpenses}
          financeError={financeDbError}
        />
      )}

      {/* 7. TAB 5: System Settings & Delivery Rates */}
      {activeAdminTab === 'settings' && (
        <div className="space-y-6">
          {/* Sub-Navigation Header Card */}
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">
                  Store Configuration &amp; System Settings
                </h2>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Manage website logo, footer logo, payment methods, social channels, and delivery rates.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Storefront Sync
                </span>
              </div>
            </div>

            {/* Sub-Tabs Switcher */}
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-neutral-800 pb-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSettingsSubTab('logos')}
                className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  settingsSubTab === 'logos'
                    ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 dark:hover:text-neutral-100'
                }`}
              >
                <Image className="w-3.5 h-3.5" />
                <span>Website &amp; Footer Logos</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSubTab('payments')}
                className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  settingsSubTab === 'payments'
                    ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 dark:hover:text-neutral-100'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payment Methods ({(adminSettings.paymentMethods || []).length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSubTab('socials')}
                className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  settingsSubTab === 'socials'
                    ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 dark:hover:text-neutral-100'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Social Media Options ({(adminSettings.socialMediaLinks || []).length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSubTab('app-links')}
                className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  settingsSubTab === 'app-links'
                    ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 dark:hover:text-neutral-100'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Get App &amp; Mobile Apps</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSubTab('delivery')}
                className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  settingsSubTab === 'delivery'
                    ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:bg-slate-200 dark:hover:bg-neutral-700 dark:hover:text-neutral-100'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Delivery Fees &amp; Contact Info</span>
              </button>
            </div>
          </div>

          {/* Action Feedback Banner */}
          {logoActionMsg && (
            <div
              className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-fadeIn border ${
                logoActionMsg.type === 'error'
                  ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              {logoActionMsg.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span>{logoActionMsg.text}</span>
            </div>
          )}

          {paymentActionMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{paymentActionMsg}</span>
            </div>
          )}

          {socialActionMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{socialActionMsg}</span>
            </div>
          )}

          {/* SUB-TAB 1: LOGOS (WEBSITE LOGO & FOOTER LOGO) */}
          {settingsSubTab === 'logos' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 1. Website Header Logo Card */}
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                      <Image className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                      Website Logo (Navbar Header)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                      Main logo displayed in top navigation bar across all pages.
                    </p>
                  </div>
                  {adminSettings.websiteLogo ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-100 text-blue-700 dark:text-neutral-950">
                      Image Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300">
                      Text Fallback
                    </span>
                  )}
                </div>

                {/* Live Preview Box */}
                <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950 p-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 block">
                    Header Live Preview:
                  </span>
                  <div className="p-4 bg-blue-600 dark:bg-neutral-900 rounded-xl border border-blue-500 dark:border-neutral-800 flex items-center justify-between shadow-xs">
                    {adminSettings.websiteLogo ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={adminSettings.websiteLogo}
                          alt="Website Logo Preview"
                          className="h-12 sm:h-14 w-auto max-w-[200px] object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <span className="text-[10px] text-white/80 dark:text-neutral-400 font-mono">
                          (Navbar Display)
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 dark:from-neutral-100 dark:to-neutral-200 text-white dark:text-neutral-950 flex items-center justify-center font-extrabold text-sm shadow-xs">
                          RS
                        </div>
                        <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-neutral-100">
                          {adminSettings.websiteLogoText || 'RaSa Shop'}
                        </span>
                        <span className="text-[10px] text-amber-600 dark:text-amber-300 font-semibold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
                          (Logo Deleted - Text Fallback)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Upload Controls */}
                <div className="space-y-3 text-xs">
                  <input
                    ref={websiteLogoFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={handleSelectWebsiteLogoFile}
                    className="hidden"
                  />

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-slate-800 dark:text-neutral-200">
                        Upload Website Logo Image
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveWebsiteLogo('/assets/aistudio/RaSa-Shop-Logo_1b3628b6.png')}
                        className="text-[11px] font-semibold text-blue-600 dark:text-neutral-300 hover:underline cursor-pointer"
                      >
                        Restore Default Logo
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isUploadingLogo === 'web'}
                      onClick={() => websiteLogoFileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragTargetLogo('web');
                      }}
                      onDragLeave={() => setDragTargetLogo((prev) => (prev === 'web' ? null : prev))}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setDragTargetLogo(null);
                        const droppedFile = e.dataTransfer.files?.[0];
                        if (droppedFile) {
                          await processWebsiteLogoFile(droppedFile);
                        }
                      }}
                      className={`w-full rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 disabled:opacity-60 ${
                        dragTargetLogo === 'web'
                          ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                          : 'border-slate-300 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/60 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-neutral-700 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                        {isUploadingLogo === 'web' ? (
                          <RefreshCw className="w-5 h-5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-neutral-100">
                          {isUploadingLogo === 'web'
                            ? 'Uploading Website Logo...'
                            : 'Click to upload or drag & drop website logo'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                          PNG, JPG, WEBP, GIF or SVG (up to 5MB)
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isUploadingLogo === 'web'}
                      onClick={() => websiteLogoFileInputRef.current?.click()}
                      className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingLogo === 'web' ? 'Uploading...' : 'Upload Website Logo'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteWebsiteLogo}
                      disabled={!adminSettings.websiteLogo}
                      className={`py-2.5 px-4 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        adminSettings.websiteLogo
                          ? 'bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900'
                          : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-600 cursor-not-allowed border border-slate-200 dark:border-neutral-700'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Logo</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Footer Logo Card */}
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                      <Image className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                      Footer Logo (Storefront Footer)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                      Logo rendered on the primary blue footer alongside store information.
                    </p>
                  </div>
                  {adminSettings.footerLogo ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-neutral-100 text-blue-700 dark:text-neutral-950">
                      Image Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300">
                      Text Fallback
                    </span>
                  )}
                </div>

                {/* Live Preview Box */}
                <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950 p-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-neutral-400 block">
                    Footer Live Preview:
                  </span>
                  <div className="p-4 bg-blue-600 dark:bg-neutral-900 rounded-xl border border-blue-500 dark:border-neutral-800 flex items-center justify-between shadow-xs">
                    {adminSettings.footerLogo ? (
                      <img
                        src={adminSettings.footerLogo}
                        alt="Footer Logo Preview"
                        className="h-14 sm:h-16 w-auto max-w-[220px] object-contain"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-white dark:text-neutral-100">
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-neutral-100 text-blue-600 dark:text-neutral-950 flex items-center justify-center font-extrabold text-sm shadow-xs">
                          RS
                        </div>
                        <span className="font-extrabold text-lg tracking-tight">
                          {adminSettings.footerLogoText || 'RaSa Shop'}
                        </span>
                        <span className="text-[10px] text-white/80 dark:text-neutral-300 font-semibold px-2 py-0.5 rounded bg-white/20 dark:bg-neutral-800">
                          (Logo Deleted - Text Fallback)
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Upload Controls */}
                <div className="space-y-3 text-xs">
                  <input
                    ref={footerLogoFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    onChange={handleSelectFooterLogoFile}
                    className="hidden"
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                      <label className="font-bold text-slate-800 dark:text-neutral-200">
                        Upload Footer Logo Image
                      </label>
                      <div className="flex items-center gap-3">
                        {adminSettings.websiteLogo && (
                          <button
                            type="button"
                            onClick={() => handleSaveFooterLogo(adminSettings.websiteLogo || '')}
                            className="text-[11px] text-blue-600 dark:text-neutral-200 font-bold hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Sync with Website Logo</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSaveFooterLogo('/assets/aistudio/RaSa-Shop-Logo_1b3628b6.png')}
                          className="text-[11px] font-semibold text-blue-600 dark:text-neutral-300 hover:underline cursor-pointer"
                        >
                          Restore Default Logo
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isUploadingLogo === 'footer'}
                      onClick={() => footerLogoFileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragTargetLogo('footer');
                      }}
                      onDragLeave={() => setDragTargetLogo((prev) => (prev === 'footer' ? null : prev))}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setDragTargetLogo(null);
                        const droppedFile = e.dataTransfer.files?.[0];
                        if (droppedFile) {
                          await processFooterLogoFile(droppedFile);
                        }
                      }}
                      className={`w-full rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 disabled:opacity-60 ${
                        dragTargetLogo === 'footer'
                          ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                          : 'border-slate-300 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/60 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-neutral-700 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                        {isUploadingLogo === 'footer' ? (
                          <RefreshCw className="w-5 h-5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-neutral-100">
                          {isUploadingLogo === 'footer'
                            ? 'Uploading Footer Logo...'
                            : 'Click to upload or drag & drop footer logo'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                          PNG, JPG, WEBP, GIF or SVG (up to 5MB)
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isUploadingLogo === 'footer'}
                      onClick={() => footerLogoFileInputRef.current?.click()}
                      className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingLogo === 'footer' ? 'Uploading...' : 'Upload Footer Logo'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteFooterLogo}
                      disabled={!adminSettings.footerLogo}
                      className={`py-2.5 px-4 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        adminSettings.footerLogo
                          ? 'bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900'
                          : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-600 cursor-not-allowed border border-slate-200 dark:border-neutral-700'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Logo</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: PAYMENT METHODS MANAGEMENT */}
          {settingsSubTab === 'payments' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                    Payment Gateways &amp; Methods Management
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    Add or delete payment methods. Changes reflect immediately on Checkout and Footer.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPaymentModal(true)}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Payment Method</span>
                  </button>
                </div>
              </div>

              {/* Payment Methods List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(adminSettings.paymentMethods || []).map((method) => (
                  <div
                    key={method.id}
                    className={`p-5 rounded-2xl border transition-all space-y-4 ${
                      method.isActive !== false
                        ? 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 shadow-xs'
                        : 'bg-slate-50 dark:bg-neutral-900/60 border-slate-200 dark:border-neutral-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {method.logoUrl ? (
                          <div className="w-12 h-10 rounded-xl bg-slate-50 dark:bg-white border border-slate-200 dark:border-neutral-700 p-1 flex items-center justify-center shrink-0">
                            <img
                              src={method.logoUrl}
                              alt={method.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-10 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 flex items-center justify-center font-extrabold text-[11px] shrink-0">
                            {method.badgeText || 'PAY'}
                          </div>
                        )}
                        <div>
                          <h4 className="font-extrabold text-xs text-slate-900 dark:text-neutral-100 leading-tight">
                            {method.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-neutral-400">{method.nameBn}</p>
                        </div>
                      </div>

                      {/* Actions: Edit & Delete */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditPaymentModal(method)}
                          className="p-1.5 rounded-lg text-blue-600 dark:text-neutral-300 hover:text-blue-800 dark:hover:text-white hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Edit Payment Method"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Delete Payment Method Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Are you sure you want to delete payment method "${method.name}"?`
                              )
                            ) {
                              deletePaymentMethod(method.id);
                              setPaymentActionMsg(`Payment method "${method.name}" was deleted.`);
                              setTimeout(() => setPaymentActionMsg(null), 3500);
                            }
                          }}
                          className="p-1.5 rounded-lg text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                          title="Delete Payment Method"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-neutral-300 bg-slate-50 dark:bg-neutral-800/70 p-3 rounded-xl border border-slate-100 dark:border-neutral-800">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700 dark:text-neutral-300">Type:</span>
                        <span className="font-semibold text-blue-700 dark:text-neutral-100 bg-blue-50 dark:bg-neutral-700 px-2 py-0.5 rounded">
                          {method.type.toUpperCase()}
                        </span>
                      </div>
                      {method.accountNumber && (
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-700 dark:text-neutral-300">Account / No:</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-neutral-100 bg-white dark:bg-neutral-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-neutral-700">
                            {method.accountNumber}
                          </span>
                        </div>
                      )}
                      {method.instructions && (
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 line-clamp-2 pt-1 border-t border-slate-200 dark:border-neutral-700">
                          {method.instructions}
                        </p>
                      )}
                    </div>

                    {/* Active Toggle */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                        Status on Store:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updatePaymentMethod(method.id, {
                            isActive: method.isActive === false ? true : false,
                          })
                        }
                        className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                          method.isActive !== false
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/70'
                            : 'bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 hover:bg-slate-300 dark:hover:bg-neutral-700'
                        }`}
                      >
                        {method.isActive !== false ? '● Active' : '○ Inactive'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: SOCIAL MEDIA OPTIONS */}
          {settingsSubTab === 'socials' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                    Footer Social Media Channels
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    Add or delete official social channels displayed in the footer.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddSocialModal(true)}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Social Channel</span>
                  </button>
                </div>
              </div>

              {/* Social Channels List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {(adminSettings.socialMediaLinks || []).map((link) => (
                  <div
                    key={link.id}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      link.isActive !== false
                        ? 'bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 shadow-xs'
                        : 'bg-slate-50 dark:bg-neutral-900/60 border-slate-200 dark:border-neutral-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center font-bold text-xs uppercase">
                          {link.platform.slice(0, 2)}
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-neutral-100">{link.label}</h4>
                          <span className="text-[10px] text-slate-400 dark:text-neutral-500 capitalize">
                            {link.platform}
                          </span>
                        </div>
                      </div>

                      {/* Actions: Edit & Delete */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditSocialModal(link)}
                          className="p-1.5 rounded-lg text-blue-600 dark:text-neutral-300 hover:text-blue-800 dark:hover:text-white hover:bg-blue-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Edit Social Channel"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* Delete Social Media Option Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Are you sure you want to delete ${link.label || link.platform}?`
                              )
                            ) {
                              deleteSocialMediaLink(link.id);
                              setSocialActionMsg(`Deleted ${link.label || link.platform} channel.`);
                              setTimeout(() => setSocialActionMsg(null), 3500);
                            }
                          }}
                          className="p-1.5 rounded-lg text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                          title="Delete Social Channel"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-neutral-800/70 p-2 rounded-lg border border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-mono text-slate-600 dark:text-neutral-300 truncate">{link.url}</p>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 dark:text-neutral-300 hover:text-blue-800 dark:hover:text-white shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-neutral-500">Footer Icon</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSocialMediaLink(link.id, {
                            isActive: link.isActive === false ? true : false,
                          })
                        }
                        className={`px-2.5 py-0.5 text-[10px] font-bold rounded-md transition-colors cursor-pointer ${
                          link.isActive !== false
                            ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400'
                        }`}
                      >
                        {link.isActive !== false ? 'Active' : 'Hidden'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Additional Social Media Profile URLs & Settings */}
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-neutral-800 pb-3">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-neutral-100">
                      General Social Profile URLs &amp; Settings
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-neutral-400">
                      Configure official brand social URLs across all marketing channels.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 w-fit">
                    Auto-saved
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {(
                    [
                      { key: 'facebook', label: 'Facebook URL' },
                      { key: 'youtube', label: 'YouTube URL' },
                      { key: 'linkedin', label: 'LinkedIn URL' },
                      { key: 'instagram', label: 'Instagram URL' },
                      { key: 'messenger', label: 'Messenger URL' },
                      { key: 'whatsapp', label: 'WhatsApp URL' },
                      { key: 'telegram', label: 'Telegram URL' },
                      { key: 'twitter', label: 'Twitter / X URL' },
                    ] as const
                  ).map((item) => (
                    <div key={item.key}>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                        {item.label}
                      </label>
                      <input
                        type="url"
                        value={adminSettings.socialLinks?.[item.key] || ''}
                        onChange={(e) => {
                          updateAdminSettings({
                            socialLinks: {
                              ...adminSettings.socialLinks,
                              [item.key]: e.target.value,
                            },
                          });
                          setSocialActionMsg(`Updated ${item.label} setting.`);
                          setTimeout(() => setSocialActionMsg(null), 3000);
                        }}
                        placeholder={`https://${item.key}.com/...`}
                        className="w-full py-2 px-3 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3.5: GET APP & FOOTER MOBILE APPS LINKS */}
          {settingsSubTab === 'app-links' && (
            <div className="space-y-6">
              {appLinksActionMsg && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                    appLinksActionMsg.type === 'error'
                      ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {appLinksActionMsg.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{appLinksActionMsg.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Card 1: Sidebar 'Get App' Section Link */}
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 flex items-center justify-center shrink-0">
                        <Download className="w-4 h-4 text-blue-600 dark:text-neutral-100" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                          Sidebar &lsquo;Get App&rsquo; Section Link
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-neutral-400">
                          Destination link when users click the <strong>Get App</strong> card at the bottom of the category menu.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                      Get App Link URL
                    </label>
                    <input
                      type="url"
                      value={getAppUrlDraft}
                      onChange={(e) => setGetAppUrlDraft(e.target.value)}
                      placeholder="https://play.google.com/store/apps/details?id=..."
                      className="w-full py-2 px-3.5 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-neutral-400">
                      {sanitizeAppUrl(adminSettings.getAppUrl)
                        ? `Active link: ${sanitizeAppUrl(adminSettings.getAppUrl)}`
                        : 'Currently blank — clicking Get App opens the built-in Get App QR modal.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSaveAppLinks('getApp')}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Get App Link</span>
                    </button>

                    {getAppUrlDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setGetAppUrlDraft('');
                          updateAdminSettings({ getAppUrl: '' });
                          setAppLinksActionMsg({
                            type: 'success',
                            text: "Cleared 'Get App' link — button now opens the built-in QR modal.",
                          });
                          setTimeout(() => setAppLinksActionMsg(null), 3500);
                        }}
                        className="px-3.5 py-2 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/60 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Link</span>
                      </button>
                    )}

                    {sanitizeAppUrl(adminSettings.getAppUrl) && (
                      <a
                        href={sanitizeAppUrl(adminSettings.getAppUrl) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto text-xs font-semibold text-blue-600 dark:text-neutral-300 hover:underline flex items-center gap-1"
                      >
                        <span>Test Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Card 2: Footer 'Mobile Apps' Section Link */}
                <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4 text-blue-600 dark:text-neutral-100" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                          Footer &lsquo;Mobile Apps&rsquo; Section Link
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-neutral-400">
                          Destination URL for the <strong>Google Play</strong> badge under <strong>MOBILE APPS</strong> in the footer.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                      Footer Mobile Apps URL (Google Play / App Store)
                    </label>
                    <input
                      type="url"
                      value={mobileAppUrlDraft}
                      onChange={(e) => setMobileAppUrlDraft(e.target.value)}
                      placeholder="https://play.google.com/store"
                      className="w-full py-2 px-3.5 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-neutral-400">
                      {sanitizeAppUrl(adminSettings.mobileAppUrl)
                        ? `Active link: ${sanitizeAppUrl(adminSettings.mobileAppUrl)}`
                        : 'Currently blank — clicking the Google Play badge opens the built-in Get App modal.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSaveAppLinks('mobileApp')}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Mobile Apps Link</span>
                    </button>

                    {mobileAppUrlDraft && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileAppUrlDraft('');
                          updateAdminSettings({ mobileAppUrl: '' });
                          setAppLinksActionMsg({
                            type: 'success',
                            text: "Cleared footer 'Mobile Apps' link — badge now opens the built-in Get App modal.",
                          });
                          setTimeout(() => setAppLinksActionMsg(null), 3500);
                        }}
                        className="px-3.5 py-2 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/60 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Link</span>
                      </button>
                    )}

                    {sanitizeAppUrl(adminSettings.mobileAppUrl) && (
                      <a
                        href={sanitizeAppUrl(adminSettings.mobileAppUrl) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto text-xs font-semibold text-blue-600 dark:text-neutral-300 hover:underline flex items-center gap-1"
                      >
                        <span>Test Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveAppLinks('both')}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Both App Links</span>
                </button>
              </div>
            </div>
          )}

          {/* SUB-TAB 4: DELIVERY RATES & CONTACT INFO */}
          {settingsSubTab === 'delivery' && (
            <form
              onSubmit={handleSaveDeliverySettings}
              className="max-w-3xl bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Delivery Charges &amp; System Settings
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Edit delivery fees, announcement text, or footer contact details and click Save Changes.
                  </p>
                </div>
                {hasDeliveryChanges && (
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    Unsaved changes
                  </span>
                )}
              </div>

              {deliveryActionMsg && (
                <div
                  className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                    deliveryActionMsg.type === 'error'
                      ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {deliveryActionMsg.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{deliveryActionMsg.text}</span>
                </div>
              )}

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                      Inside Dhaka Delivery Charge (BDT ৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryDraft.insideDhakaDelivery}
                      onChange={(e) =>
                        setDeliveryDraft((prev) => ({ ...prev, insideDhakaDelivery: e.target.value }))
                      }
                      className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                      Outside Dhaka (All Districts) Delivery Charge (BDT ৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={deliveryDraft.outsideDhakaDelivery}
                      onChange={(e) =>
                        setDeliveryDraft((prev) => ({ ...prev, outsideDhakaDelivery: e.target.value }))
                      }
                      className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Free Delivery Order Threshold (BDT ৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryDraft.freeShippingThreshold}
                    onChange={(e) =>
                      setDeliveryDraft((prev) => ({ ...prev, freeShippingThreshold: e.target.value }))
                    }
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Customer Support Hotline
                  </label>
                  <input
                    type="text"
                    value={deliveryDraft.hotline}
                    onChange={(e) =>
                      setDeliveryDraft((prev) => ({ ...prev, hotline: e.target.value }))
                    }
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                      Top Announcement Bar Text (English)
                    </label>
                    <input
                      type="text"
                      value={deliveryDraft.announcementEn}
                      onChange={(e) =>
                        setDeliveryDraft((prev) => ({ ...prev, announcementEn: e.target.value }))
                      }
                      className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                      Top Announcement Bar Text (বাংলা)
                    </label>
                    <input
                      type="text"
                      value={deliveryDraft.announcementBn}
                      onChange={(e) =>
                        setDeliveryDraft((prev) => ({ ...prev, announcementBn: e.target.value }))
                      }
                      className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                    />
                  </div>
                </div>

                {/* Footer Contact Details */}
                <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-neutral-100">
                    Footer Contact Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                        Footer Email
                      </label>
                      <input
                        type="email"
                        value={deliveryDraft.footerEmail}
                        onChange={(e) =>
                          setDeliveryDraft((prev) => ({ ...prev, footerEmail: e.target.value }))
                        }
                        placeholder="rasashop@gmail.com"
                        className="w-full py-1.5 px-3 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                        Footer Mobile Number
                      </label>
                      <input
                        type="text"
                        value={deliveryDraft.footerPhone}
                        onChange={(e) =>
                          setDeliveryDraft((prev) => ({ ...prev, footerPhone: e.target.value }))
                        }
                        placeholder="+8801400433260"
                        className="w-full py-1.5 px-3 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                        Footer Address (English)
                      </label>
                      <input
                        type="text"
                        value={deliveryDraft.footerAddressEn}
                        onChange={(e) =>
                          setDeliveryDraft((prev) => ({ ...prev, footerAddressEn: e.target.value }))
                        }
                        placeholder="Central Road, Dhanmondi, Dhaka-1205"
                        className="w-full py-1.5 px-3 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
                        Footer Address (বাংলা)
                      </label>
                      <input
                        type="text"
                        value={deliveryDraft.footerAddressBn}
                        onChange={(e) =>
                          setDeliveryDraft((prev) => ({ ...prev, footerAddressBn: e.target.value }))
                        }
                        placeholder="সেন্ট্রাল রোড, ধানমন্ডি, ঢাকা-১২০৫"
                        className="w-full py-1.5 px-3 text-xs border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Save Action Bar */}
                <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-end gap-2.5">
                  {hasDeliveryChanges && (
                    <button
                      type="button"
                      onClick={handleResetDeliveryDraft}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB: Customers Management */}
      {activeAdminTab === 'customers' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">
                Registered Customers ({customers.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                View verified customer profiles, delivery regions, and purchase activity from Firestore.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search name, email, phone..."
                  className="py-1.5 pl-9 pr-3 text-xs border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none dark:focus:border-neutral-400"
                />
              </div>
              <button
                type="button"
                disabled={isRefreshingCustomers}
                onClick={async () => {
                  setIsRefreshingCustomers(true);
                  await Promise.all([refreshCustomers(), refreshOrders()]);
                  setIsRefreshingCustomers(false);
                }}
                className="py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCustomers ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-neutral-800/80 border-b border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Email &amp; Verification</th>
                  <th className="py-3 px-4">Phone &amp; Location</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {customers
                  .filter((c) => {
                    const q = customerSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      c.name.toLowerCase().includes(q) ||
                      c.email.toLowerCase().includes(q) ||
                      (c.phone || '').toLowerCase().includes(q) ||
                      (c.district || '').toLowerCase().includes(q)
                    );
                  })
                  .map((cust) => {
                    const custOrders = orders.filter(
                      (o) =>
                        o.userId === cust.id ||
                        (cust.email &&
                          o.customer.email &&
                          o.customer.email.toLowerCase() === cust.email.toLowerCase())
                    );
                    const totalSpent = custOrders.reduce((s, o) => s + o.totalAmount, 0);

                    return (
                      <tr key={cust.id} className="hover:bg-slate-50/70 dark:hover:bg-neutral-800/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {cust.photo ? (
                              <img
                                src={cust.photo}
                                alt={cust.name}
                                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-neutral-700"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold flex items-center justify-center shrink-0">
                                {cust.name.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-slate-900 dark:text-neutral-100">{cust.name}</p>
                              <p className="text-[10px] font-mono text-slate-400 dark:text-neutral-500">
                                {cust.id.slice(0, 12)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-800 dark:text-neutral-200">{cust.email}</p>
                          {cust.emailVerified ? (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                              Unverified
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-neutral-300">
                          <p className="font-semibold">{cust.phone || '—'}</p>
                          <p className="text-[11px] text-slate-400 dark:text-neutral-500">
                            {[cust.thana, cust.district, cust.division].filter(Boolean).join(', ') || 'No address saved'}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-neutral-100 tabular-nums">
                          {custOrders.length}
                        </td>
                        <td className="py-3 px-4 text-right font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                          {formatBDT(totalSpent)}
                        </td>
                      </tr>
                    );
                  })}
                {customers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-neutral-400">
                      No registered customer accounts found in Firestore yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* TAB: Product Reviews Moderation */}
      {activeAdminTab === 'reviews' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-neutral-100">
                Customer Reviews Moderation ({reviews.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Inspect buyer reviews across all products and delete any review you do not approve of.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  placeholder="Search buyer, product, Product ID, comment..."
                  className="py-1.5 pl-9 pr-3 text-xs border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <select
                value={reviewFilter}
                onChange={(e) => setReviewFilter(e.target.value as typeof reviewFilter)}
                className="py-1.5 px-3 text-xs font-semibold bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none dark:focus:border-neutral-400 cursor-pointer"
              >
                <option value="all">All Reviews</option>
                <option value="verified">Verified Buyers</option>
                <option value="with-photos">With Photos</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>

              <button
                type="button"
                disabled={isRefreshingReviews}
                onClick={async () => {
                  setIsRefreshingReviews(true);
                  await refreshReviews();
                  setIsRefreshingReviews(false);
                }}
                className="py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingReviews ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {(() => {
            const q = reviewSearch.trim().toLowerCase();
            const filteredReviews = reviews.filter((rev) => {
              const matchedProd = products.find(
                (p) => p.id === rev.productId || p.slug === rev.productId
              );
              if (reviewFilter === 'verified' && !rev.verifiedBuyer) return false;
              if (reviewFilter === 'with-photos' && (!rev.photos || rev.photos.length === 0)) return false;
              if (['5', '4', '3', '2', '1'].includes(reviewFilter) && rev.rating !== Number(reviewFilter)) {
                return false;
              }
              if (!q) return true;
              return (
                rev.userName.toLowerCase().includes(q) ||
                rev.comment.toLowerCase().includes(q) ||
                (rev.city || '').toLowerCase().includes(q) ||
                (matchedProd?.name || '').toLowerCase().includes(q) ||
                (matchedProd?.sku || '').toLowerCase().includes(q) ||
                rev.productId.toLowerCase().includes(q)
              );
            });

            if (filteredReviews.length === 0) {
              return (
                <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 p-10 text-center text-xs text-slate-500 dark:text-neutral-400">
                  No customer reviews match your current filter.
                </div>
              );
            }

            return (
              <div className="space-y-3">
                {filteredReviews.map((rev) => {
                  const matchedProd = products.find(
                    (p) => p.id === rev.productId || p.slug === rev.productId
                  );
                  const prodThumb = matchedProd?.images?.[0]
                    ? normalizeProductImageUrl(matchedProd.images[0])
                    : '';
                  const isConfirming = confirmDeleteAdminReviewId === rev.id;
                  const isDeletingThis = deletingReviewId === rev.id;

                  return (
                    <div
                      key={rev.id}
                      className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 p-4 shadow-2xs flex flex-col md:flex-row md:items-start justify-between gap-4"
                    >
                      <div className="space-y-2.5 min-w-0 flex-1">
                        {/* Product Banner & Buyer Identity */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-neutral-800">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {prodThumb ? (
                              <img
                                src={prodThumb}
                                alt={matchedProd?.name || rev.productId}
                                onError={(e) => applyGoogleDriveImageFallback(e.currentTarget, prodThumb)}
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-neutral-800 text-slate-400 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 dark:text-neutral-100 truncate">
                                {matchedProd?.name || 'Product'}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-neutral-400">
                                <span className="font-mono font-bold">
                                  {matchedProd?.sku || rev.productId}
                                </span>
                                {matchedProd?.slug && (
                                  <button
                                    type="button"
                                    onClick={() => navigateToProduct(matchedProd.slug)}
                                    className="text-blue-600 dark:text-neutral-300 hover:underline font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <span>View Product</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3.5 h-3.5 ${
                                    s <= rev.rating
                                      ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'
                                      : 'text-slate-200 dark:text-neutral-700'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] text-slate-400 dark:text-neutral-500 tabular-nums">
                              {rev.date}
                            </span>
                          </div>
                        </div>

                        {/* Reviewer Meta */}
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-neutral-100">
                            {rev.userName}
                          </span>
                          <span className="text-slate-400 dark:text-neutral-500">
                            • {rev.city || 'Dhaka'}
                          </span>
                          {rev.verifiedBuyer && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                            </span>
                          )}
                        </div>

                        {/* Review Comment */}
                        <p className="text-xs text-slate-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                          {rev.comment}
                        </p>

                        {/* Photos */}
                        {rev.photos && rev.photos.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {rev.photos.map((photoUrl, pIdx) => {
                              const resolved = normalizeProductImageUrl(photoUrl);
                              return (
                                <button
                                  key={pIdx}
                                  type="button"
                                  onClick={() => setAdminReviewLightboxPhoto(resolved)}
                                  className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 hover:scale-105 transition-transform cursor-pointer"
                                  title="Inspect attached photo"
                                >
                                  <img
                                    src={resolved}
                                    alt={`Review photo ${pIdx + 1}`}
                                    onError={(e) => applyGoogleDriveImageFallback(e.currentTarget, resolved)}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Admin Delete Moderation Controls */}
                      <div className="flex md:flex-col items-center md:items-end justify-end gap-2 shrink-0">
                        {isConfirming ? (
                          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-700 space-y-2 text-right">
                            <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                              Delete this review permanently?
                            </p>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={async () => {
                                  setDeletingReviewId(rev.id);
                                  try {
                                    await deleteReview(rev.id);
                                    setConfirmDeleteAdminReviewId(null);
                                    setAdminNotice({
                                      type: 'success',
                                      text: `Deleted review by ${rev.userName}.`,
                                    });
                                  } catch (err) {
                                    setAdminNotice({
                                      type: 'error',
                                      text:
                                        err instanceof Error
                                          ? err.message
                                          : 'Failed to delete review.',
                                    });
                                  } finally {
                                    setDeletingReviewId(null);
                                  }
                                }}
                                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                {isDeletingThis ? 'Deleting...' : 'Confirm Delete'}
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={() => setConfirmDeleteAdminReviewId(null)}
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 text-slate-700 dark:text-neutral-200 text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAdminReviewId(rev.id)}
                            className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-neutral-700 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-neutral-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Review</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
          </div>
        </div>
      </div>

      {/* Modal: Add Payment Method */}
      {showAddPaymentModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-600 dark:text-neutral-200" />
                <span>Add New Payment Gateway</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPayLogoUploadError(null);
                  setShowAddPaymentModal(false);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePaymentMethod} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Gateway Name (English) <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPayName}
                    onChange={(e) => setNewPayName(e.target.value)}
                    placeholder="e.g. Upay, City Bank, Visa"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Gateway Name (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={newPayNameBn}
                    onChange={(e) => setNewPayNameBn(e.target.value)}
                    placeholder="e.g. উপায়, সিটি ব্যাংক"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Type
                  </label>
                  <select
                    value={newPayType}
                    onChange={(e) =>
                      setNewPayType(
                        e.target.value as PaymentMethodConfig['type']
                      )
                    }
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-semibold focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  >
                    <option value="mobile_banking">Mobile Banking (bKash/Nagad/Upay)</option>
                    <option value="cod">Cash on Delivery</option>
                    <option value="card">Debit / Credit Card</option>
                    <option value="bank">Direct Bank Transfer</option>
                    <option value="other">Other Payment Method</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Account / Merchant Number
                  </label>
                  <input
                    type="text"
                    value={newPayAccountNumber}
                    onChange={(e) => setNewPayAccountNumber(e.target.value)}
                    placeholder="e.g. 01800-112233"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Badge Text (Optional)
                </label>
                <input
                  type="text"
                  value={newPayBadge}
                  onChange={(e) => setNewPayBadge(e.target.value)}
                  placeholder="e.g. Instant, 1.5% Save, App"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                />
              </div>

              {/* Gateway Logo Upload & Presets Section */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/40 space-y-2.5">
                <input
                  ref={addPayLogoFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleSelectAddPayLogoFile}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 dark:text-neutral-200">
                    Gateway Logo
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Presets:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setNewPayLogoUrl('/assets/aistudio/Bkash-logo_93663d8e.jpg');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      bKash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setNewPayLogoUrl('/assets/aistudio/____0d121bbc.png');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      Nagad
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setNewPayLogoUrl('https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=100&q=80');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      Credit Card
                    </button>
                    {newPayLogoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayLogoUploadError(null);
                          setNewPayLogoUrl('');
                        }}
                        className="px-2 py-0.5 text-[11px] font-semibold bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-900 rounded-md text-red-600 dark:text-red-400 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="w-11 h-11 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                    {newPayLogoUrl ? (
                      <img
                        src={newPayLogoUrl}
                        alt="Gateway logo preview"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isUploadingPayLogo === 'add'}
                    onClick={() => addPayLogoFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isUploadingPayLogo === 'add' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingPayLogo === 'add' ? 'Uploading...' : 'Upload Logo'}</span>
                  </button>

                  <input
                    type="text"
                    value={newPayLogoUrl}
                    onChange={(e) => setNewPayLogoUrl(e.target.value)}
                    placeholder="Or paste logo URL / /assets/..."
                    className="flex-1 min-w-0 py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono text-[11px] focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                {payLogoUploadError && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {payLogoUploadError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Instructions (English)
                  </label>
                  <textarea
                    rows={2}
                    value={newPayInstructions}
                    onChange={(e) => setNewPayInstructions(e.target.value)}
                    placeholder="Instructions shown to customer during checkout..."
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Instructions (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    value={newPayInstructionsBn}
                    onChange={(e) => setNewPayInstructionsBn(e.target.value)}
                    placeholder="চেকআউট এর সময় ক্রেতাকে দেখানোর নির্দেশিকা..."
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setPayLogoUploadError(null);
                    setShowAddPaymentModal(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Payment Method</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Social Media Option */}
      {showAddSocialModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-blue-600 dark:text-neutral-200" />
                <span>Add Social Media Option</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSocialModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSocialLink} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Social Platform <span className="text-red-500 dark:text-red-400">*</span>
                </label>
                <select
                  value={newSocialPlatform}
                  onChange={(e) =>
                    setNewSocialPlatform(e.target.value as SocialPlatform)
                  }
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-semibold capitalize focus:outline-none dark:focus:border-neutral-400"
                >
                  <option value="facebook">Facebook</option>
                  <option value="youtube">YouTube</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="instagram">Instagram</option>
                  <option value="messenger">Messenger</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="telegram">Telegram</option>
                  <option value="twitter">Twitter / X</option>
                  <option value="tiktok">TikTok</option>
                  <option value="pinterest">Pinterest</option>
                  <option value="discord">Discord</option>
                  <option value="reddit">Reddit</option>
                  <option value="threads">Threads</option>
                  <option value="other">Other Website / Platform</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Display Label (Optional)
                </label>
                <input
                  type="text"
                  value={newSocialLabel}
                  onChange={(e) => setNewSocialLabel(e.target.value)}
                  placeholder="e.g. Official Facebook Page, WhatsApp Support"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  URL / Link <span className="text-red-500 dark:text-red-400">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={newSocialUrl}
                  onChange={(e) => setNewSocialUrl(e.target.value)}
                  placeholder="https://facebook.com/mybrand"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowAddSocialModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Social Channel</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Payment Method */}
      {editingPaymentMethod && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Edit Payment Gateway
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Update payment details, instructions, or status.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPayLogoUploadError(null);
                  setEditingPaymentMethod(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedPaymentMethod} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Gateway Name (English) <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editPayName}
                    onChange={(e) => setEditPayName(e.target.value)}
                    placeholder="e.g. bKash Mobile Payment"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Gateway Name (বাংলা)
                  </label>
                  <input
                    type="text"
                    value={editPayNameBn}
                    onChange={(e) => setEditPayNameBn(e.target.value)}
                    placeholder="e.g. বিকাশ পেমেন্ট"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Type
                  </label>
                  <select
                    value={editPayType}
                    onChange={(e) =>
                      setEditPayType(
                        e.target.value as PaymentMethodConfig['type']
                      )
                    }
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-semibold focus:outline-none dark:focus:border-neutral-400"
                  >
                    <option value="mobile_banking">Mobile Banking (bKash/Nagad/Upay)</option>
                    <option value="cod">Cash on Delivery</option>
                    <option value="card">Debit / Credit Card</option>
                    <option value="bank">Direct Bank Transfer</option>
                    <option value="other">Other Payment Method</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Account / Merchant Number
                  </label>
                  <input
                    type="text"
                    value={editPayAccountNumber}
                    onChange={(e) => setEditPayAccountNumber(e.target.value)}
                    placeholder="e.g. 01700-112233"
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Badge Text (Optional)
                </label>
                <input
                  type="text"
                  value={editPayBadge}
                  onChange={(e) => setEditPayBadge(e.target.value)}
                  placeholder="e.g. Instant, 1.5% Save, App"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                />
              </div>

              {/* Gateway Logo Upload & Presets Section */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/40 space-y-2.5">
                <input
                  ref={editPayLogoFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleSelectEditPayLogoFile}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 dark:text-neutral-200">
                    Gateway Logo
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Presets:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setEditPayLogoUrl('/assets/aistudio/Bkash-logo_93663d8e.jpg');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      bKash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setEditPayLogoUrl('/assets/aistudio/____0d121bbc.png');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      Nagad
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayLogoUploadError(null);
                        setEditPayLogoUrl('https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=100&q=80');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 rounded-md text-slate-700 dark:text-neutral-200 cursor-pointer"
                    >
                      Card
                    </button>
                    {editPayLogoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayLogoUploadError(null);
                          setEditPayLogoUrl('');
                        }}
                        className="px-2 py-0.5 text-[11px] font-semibold bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 border border-red-200 dark:border-red-900 rounded-md text-red-600 dark:text-red-400 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="w-11 h-11 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                    {editPayLogoUrl ? (
                      <img
                        src={editPayLogoUrl}
                        alt="Gateway logo preview"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isUploadingPayLogo === 'edit'}
                    onClick={() => editPayLogoFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isUploadingPayLogo === 'edit' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingPayLogo === 'edit' ? 'Uploading...' : 'Upload Logo'}</span>
                  </button>

                  <input
                    type="text"
                    value={editPayLogoUrl}
                    onChange={(e) => setEditPayLogoUrl(e.target.value)}
                    placeholder="Or paste logo URL / /assets/..."
                    className="flex-1 min-w-0 py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono text-[11px] focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                {payLogoUploadError && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {payLogoUploadError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Instructions (English)
                  </label>
                  <textarea
                    rows={2}
                    value={editPayInstructions}
                    onChange={(e) => setEditPayInstructions(e.target.value)}
                    placeholder="Instructions shown to customer during checkout..."
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                    Payment Instructions (বাংলা)
                  </label>
                  <textarea
                    rows={2}
                    value={editPayInstructionsBn}
                    onChange={(e) => setEditPayInstructionsBn(e.target.value)}
                    placeholder="চেকআউট এর সময় ক্রেতাকে দেখানোর নির্দেশিকা..."
                    className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              {/* Status on store */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-200 dark:border-neutral-800">
                <div>
                  <span className="font-bold text-slate-800 dark:text-neutral-100 block">Active Status</span>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Visible on Checkout and Footer
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditPayIsActive(!editPayIsActive)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    editPayIsActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/70'
                      : 'bg-slate-200 dark:bg-neutral-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-300 dark:hover:bg-neutral-600'
                  }`}
                >
                  {editPayIsActive ? '● Active on Store' : '○ Inactive / Hidden'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to delete payment method "${editingPaymentMethod.name}"?`
                      )
                    ) {
                      deletePaymentMethod(editingPaymentMethod.id);
                      setPaymentActionMsg(`Payment method "${editingPaymentMethod.name}" was deleted.`);
                      setEditingPaymentMethod(null);
                      setTimeout(() => setPaymentActionMsg(null), 3500);
                    }
                  }}
                  className="px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-xl cursor-pointer flex items-center gap-1.5 border border-red-200 dark:border-red-900"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Method</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPaymentMethod(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Social Media Option */}
      {editingSocialMedia && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Edit Social Channel
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Modify channel platform, label, or destination URL.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingSocialMedia(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedSocialMedia} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Social Platform <span className="text-red-500 dark:text-red-400">*</span>
                </label>
                <select
                  value={editSocialPlatform}
                  onChange={(e) =>
                    setEditSocialPlatform(e.target.value as SocialPlatform)
                  }
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-semibold capitalize focus:outline-none dark:focus:border-neutral-400"
                >
                  <option value="facebook">Facebook</option>
                  <option value="youtube">YouTube</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="instagram">Instagram</option>
                  <option value="messenger">Messenger</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="telegram">Telegram</option>
                  <option value="twitter">Twitter / X</option>
                  <option value="tiktok">TikTok</option>
                  <option value="pinterest">Pinterest</option>
                  <option value="discord">Discord</option>
                  <option value="reddit">Reddit</option>
                  <option value="threads">Threads</option>
                  <option value="other">Other Website / Platform</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  Display Label (Optional)
                </label>
                <input
                  type="text"
                  value={editSocialLabel}
                  onChange={(e) => setEditSocialLabel(e.target.value)}
                  placeholder="e.g. Official Facebook Page, WhatsApp Support"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  URL / Link <span className="text-red-500 dark:text-red-400">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={editSocialUrl}
                  onChange={(e) => setEditSocialUrl(e.target.value)}
                  placeholder="https://facebook.com/mybrand"
                  className="w-full py-2 px-3 border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl font-mono focus:outline-none focus:border-blue-600 dark:focus:border-neutral-400"
                />
              </div>

              {/* Status on store */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-200 dark:border-neutral-800">
                <div>
                  <span className="font-bold text-slate-800 dark:text-neutral-100 block">Visibility in Footer</span>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Show or hide icon on storefront footer
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditSocialIsActive(!editSocialIsActive)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    editSocialIsActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/70'
                      : 'bg-slate-200 dark:bg-neutral-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-300 dark:hover:bg-neutral-600'
                  }`}
                >
                  {editSocialIsActive ? '● Active' : '○ Hidden'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to delete ${editingSocialMedia.label || editingSocialMedia.platform}?`
                      )
                    ) {
                      deleteSocialMediaLink(editingSocialMedia.id);
                      setSocialActionMsg(`Deleted ${editingSocialMedia.label || editingSocialMedia.platform} channel.`);
                      setEditingSocialMedia(null);
                      setTimeout(() => setSocialActionMsg(null), 3500);
                    }
                  }}
                  className="px-3 py-2 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 rounded-xl cursor-pointer flex items-center gap-1.5 border border-red-200 dark:border-red-900"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Channel</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSocialMedia(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Product */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100 mb-4">Add New Catalog Product</h3>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Product Name"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    placeholder="RaSa Exclusive"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Category</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none dark:focus:border-neutral-400"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sub-category</label>
                  <input
                    type="text"
                    list="admin-subcategory-options"
                    value={prodSubcategory}
                    onChange={(e) => setProdSubcategory(e.target.value)}
                    placeholder="e.g. Smart Gadgets"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                  />
                  <datalist id="admin-subcategory-options">
                    {categories
                      .find((c) => c.slug === prodCategory)
                      ?.subcategories.map((sub) => (
                        <option key={sub.id} value={sub.name} />
                      ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product ID</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={prodSku}
                      onChange={(e) => setProdSku(e.target.value)}
                      placeholder="e.g. BBY-4821"
                      className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-slate-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none dark:focus:border-neutral-400"
                    />
                    <button
                      type="button"
                      onClick={() => generateUniqueSku(prodCategory)}
                      className="px-2.5 py-2 bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Regular Price (৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodRegularPrice === 0 ? '' : prodRegularPrice}
                    onChange={(e) => handleRegularPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-slate-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Discount (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={prodDiscountPercent === 0 ? '' : prodDiscountPercent}
                      onChange={(e) => handleDiscountPercentChange(Number(e.target.value))}
                      className="w-full py-2 px-3 pr-7 border border-emerald-300 dark:border-emerald-800 rounded-xl font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      placeholder="0"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-extrabold text-emerald-600 dark:text-emerald-400 text-xs pointer-events-none">
                      %
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sale Price (৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodDiscountPrice === 0 ? '' : prodDiscountPrice}
                    onChange={(e) => handleDiscountPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-blue-300 dark:border-neutral-600 rounded-xl font-bold text-blue-700 dark:text-neutral-100 bg-blue-50/50 dark:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodStock === 0 ? '' : prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value))}
                    placeholder="0"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-slate-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>Purchase Price (৳)</span>
                  </label>
                  <span className="text-[10px] text-amber-700 dark:text-amber-300/90">
                    Admin only · strictly hidden from customers
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={prodPurchasePrice === 0 ? '' : prodPurchasePrice}
                  onChange={(e) => setProdPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-36 py-2 px-3 border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-amber-950 dark:text-amber-100 focus:outline-none"
                />
              </div>

              {/* Live Price & Discount Summary Pill */}
              <div className="bg-blue-50/80 dark:bg-neutral-800/70 border border-blue-100 dark:border-neutral-700 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="text-slate-600 dark:text-neutral-300 font-medium">
                  Formula: Regular <span className="font-bold text-slate-900 dark:text-neutral-100">{formatBDT(prodRegularPrice)}</span> - Discount <span className="font-bold text-emerald-700 dark:text-emerald-300">{prodDiscountPercent}%</span> = Sale Price <span className="font-bold text-blue-700 dark:text-neutral-100">{formatBDT(prodDiscountPrice)}</span>
                </span>
                {prodDiscountPercent > 0 && prodRegularPrice > prodDiscountPrice && (
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full">
                    Discount: {prodDiscountPercent}% OFF (Save {formatBDT(prodRegularPrice - prodDiscountPrice)})
                  </span>
                )}
              </div>

              {/* Status Setting in Add Modal */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-neutral-800/70 rounded-xl border border-slate-200 dark:border-neutral-800">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-100 text-xs">Product Status</label>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {prodIsActive ? 'Active: Product will be visible on the store.' : 'Inactive: Product is hidden from the store.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProdIsActive(!prodIsActive)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                    prodIsActive
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-300 dark:bg-neutral-700 hover:bg-slate-400 dark:hover:bg-neutral-600 text-slate-800 dark:text-neutral-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${prodIsActive ? 'bg-white' : 'bg-slate-500 dark:bg-neutral-400'}`} />
                  <span>{prodIsActive ? 'Active' : 'Inactive'}</span>
                </button>
              </div>

              {/* Additional Publishing Options */}
              <div className="p-3 bg-indigo-50/60 dark:bg-neutral-800/60 rounded-xl border border-indigo-100 dark:border-neutral-800 space-y-2.5">
                <span className="block font-bold text-slate-800 dark:text-neutral-100 text-xs">
                  Also Feature in Other Sections
                </span>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodAlsoAddToTopCategory}
                    onChange={(e) => setProdAlsoAddToTopCategory(e.target.checked)}
                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-neutral-100 text-xs flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-neutral-300" />
                      Also create in "Top Category Products"
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Product will appear in the circular carousel strip on the home page with a ৳{prodDiscountPrice || prodRegularPrice} price pill.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer pt-1.5 border-t border-indigo-100 dark:border-neutral-700">
                  <input
                    type="checkbox"
                    checked={prodAlsoAddToSpecialOffer}
                    onChange={(e) => setProdAlsoAddToSpecialOffer(e.target.checked)}
                    className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-slate-800 dark:text-neutral-100 text-xs flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      Also feature in "Special Offer Products"
                    </span>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Product will appear in the special promotional offer deals collection with an offer badge.
                    </p>
                    {prodAlsoAddToSpecialOffer && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-neutral-300">Badge:</span>
                        <input
                          type="text"
                          value={prodSpecialOfferBadge}
                          onChange={(e) => setProdSpecialOfferBadge(e.target.value)}
                          placeholder="e.g. 30% OFF, SPECIAL OFFER"
                          className="py-1 px-2.5 text-xs border border-amber-300 dark:border-amber-700 rounded-lg font-bold text-amber-700 dark:text-amber-300 bg-white dark:bg-neutral-900"
                        />
                      </div>
                    )}
                  </div>
                </label>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Image URL / Path</label>
                <input
                  type="text"
                  required
                  value={prodImage}
                  onChange={(e) => setProdImage(e.target.value)}
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl text-slate-600 dark:text-neutral-200 font-mono focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                >
                  Save Product to Catalog
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 rounded-xl text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Product */}
      {showEditProductModal && editingProductId && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">Edit Catalog Product</h3>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">Update product information, pricing, stock, and store status</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditProductModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Title (English)</label>
                <input
                  type="text"
                  required
                  value={editProdName}
                  onChange={(e) => setEditProdName(e.target.value)}
                  placeholder="e.g. Autumn and Winter Half-Turtleneck Men's Sweater"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product Title (Bangla - Optional)</label>
                <input
                  type="text"
                  value={editProdNameBn}
                  onChange={(e) => setEditProdNameBn(e.target.value)}
                  placeholder="বাংলা নাম লিখুন..."
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={editProdBrand}
                    onChange={(e) => setEditProdBrand(e.target.value)}
                    placeholder="e.g. ExecutiveFit"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Category</label>
                  <select
                    value={editProdCategory}
                    onChange={(e) => setEditProdCategory(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sub-category</label>
                  <input
                    type="text"
                    list="edit-subcategory-options"
                    value={editProdSubcategory}
                    onChange={(e) => setEditProdSubcategory(e.target.value)}
                    placeholder="e.g. Smart Gadgets, T-Shirt"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                  <datalist id="edit-subcategory-options">
                    {categories
                      .find((c) => c.slug === editProdCategory)
                      ?.subcategories.map((sub) => (
                        <option key={sub.id} value={sub.name} />
                      ))}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product ID</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={editProdSku}
                      onChange={(e) => setEditProdSku(e.target.value)}
                      placeholder="e.g. BBY-4821"
                      className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-slate-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => setEditProdSku(generateUniqueSku(editProdCategory))}
                      className="px-2.5 py-2 bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              {/* Price Calculation Fields */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Regular Price (৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editProdRegularPrice}
                    onChange={(e) => handleEditRegularPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-slate-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Discount (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editProdDiscountPercent}
                      onChange={(e) => handleEditDiscountPercentChange(Number(e.target.value))}
                      className="w-full py-2 px-3 pr-7 border border-emerald-300 dark:border-emerald-800 rounded-xl font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-extrabold text-emerald-600 dark:text-emerald-400 text-xs pointer-events-none">
                      %
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Sale Price (৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editProdDiscountPrice}
                    onChange={(e) => handleEditDiscountPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-blue-300 dark:border-neutral-600 rounded-xl font-bold text-blue-700 dark:text-neutral-100 bg-blue-50/50 dark:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editProdStock}
                    onChange={(e) => setEditProdStock(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-slate-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>Purchase Price (৳)</span>
                  </label>
                  <span className="text-[10px] text-amber-700 dark:text-amber-300/90">
                    Admin only · strictly hidden from customers
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editProdPurchasePrice === 0 ? '' : editProdPurchasePrice}
                  onChange={(e) => setEditProdPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-36 py-2 px-3 border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-amber-950 dark:text-amber-100 focus:outline-none"
                />
              </div>

              {/* Live Price & Discount Summary Pill */}
              <div className="bg-blue-50/80 dark:bg-neutral-800/70 border border-blue-100 dark:border-neutral-700 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="text-slate-600 dark:text-neutral-300 font-medium">
                  Formula: Regular <span className="font-bold text-slate-900 dark:text-neutral-100">{formatBDT(editProdRegularPrice)}</span> - Discount <span className="font-bold text-emerald-700 dark:text-emerald-300">{editProdDiscountPercent}%</span> = Sale Price <span className="font-bold text-blue-700 dark:text-neutral-100">{formatBDT(editProdDiscountPrice)}</span>
                </span>
                {editProdDiscountPercent > 0 && editProdRegularPrice > editProdDiscountPrice && (
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full">
                    Discount: {editProdDiscountPercent}% OFF (Save {formatBDT(editProdRegularPrice - editProdDiscountPrice)})
                  </span>
                )}
              </div>

              {/* Status Setting in Edit Modal */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-neutral-800/70 rounded-xl border border-slate-200 dark:border-neutral-800">
                <div>
                  <label className="block font-bold text-slate-800 dark:text-neutral-100 text-xs">Product Status</label>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {editProdIsActive ? 'Active: Visible to customers on storefront.' : 'Inactive: Hidden from customers on storefront.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditProdIsActive(!editProdIsActive)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                    editProdIsActive
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-300 dark:bg-neutral-700 hover:bg-slate-400 dark:hover:bg-neutral-600 text-slate-800 dark:text-neutral-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${editProdIsActive ? 'bg-white' : 'bg-slate-500 dark:bg-neutral-400'}`} />
                  <span>{editProdIsActive ? 'Active' : 'Inactive'}</span>
                </button>
              </div>

              {/* PRODUCT IMAGES & GALLERY IN EDIT MODAL */}
              <div className="p-4 bg-slate-50 dark:bg-neutral-800/60 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-neutral-100 text-xs">
                    <Image className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                    <span>Product Images &amp; Gallery</span>
                  </div>
                  <span className="text-[10px] font-bold text-blue-700 dark:text-neutral-100 bg-blue-100/70 dark:bg-neutral-700 px-2 py-0.5 rounded-full">
                    {1 + editProdGalleryImages.length} Image{editProdGalleryImages.length > 0 ? 's' : ''}
                  </span>
                </div>

                {/* Primary Image */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1 text-[11px]">Primary / Cover Image URL *</label>
                  <div className="flex gap-2 items-center">
                    <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-neutral-700 overflow-hidden bg-white dark:bg-neutral-900 shrink-0 shadow-2xs">
                      <img
                        src={editProdImage}
                        alt="Primary Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).setAttribute('src', '/src/assets/images/category_electronics_gadgets_1793440491272.jpg');
                        }}
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={editProdImage}
                      onChange={(e) => setEditProdImage(e.target.value)}
                      placeholder="Primary image URL..."
                      className="flex-1 py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl text-slate-700 dark:text-neutral-200 font-mono text-[11px] bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                    />
                  </div>
                </div>

                {/* Gallery Images */}
                <div className="space-y-2 pt-1 border-t border-slate-200/60 dark:border-neutral-700">
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 text-[11px]">
                    Additional Gallery Images ({editProdGalleryImages.length})
                  </label>

                  {editProdGalleryImages.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {editProdGalleryImages.map((imgUrl, index) => (
                        <div
                          key={index}
                          className="group relative rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 overflow-hidden shadow-2xs aspect-square"
                        >
                          <img
                            src={imgUrl}
                            alt={`Gallery ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).setAttribute('src', '/src/assets/images/category_electronics_gadgets_1793440491272.jpg');
                            }}
                          />
                          <span className="absolute top-1 left-1 bg-slate-900/80 dark:bg-black/80 text-white text-[8px] font-bold px-1 rounded">
                            #{index + 2}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEditRemoveGalleryImage(index)}
                            className="absolute top-1 right-1 w-5 h-5 rounded bg-rose-600 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                            title="Remove"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editNewGalleryImageUrl}
                      onChange={(e) => setEditNewGalleryImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleEditAddGalleryImage();
                        }
                      }}
                      placeholder="Paste additional image URL..."
                      className="flex-1 py-1.5 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl text-xs font-mono bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => handleEditAddGalleryImage()}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* PRODUCT COLOR VARIANTS IN EDIT MODAL */}
              <div className="p-4 bg-slate-50 dark:bg-neutral-800/60 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-neutral-100 text-xs">
                    <Palette className="w-4 h-4 text-pink-600 dark:text-neutral-200" />
                    <span>Color Variants &amp; Variant Images</span>
                  </div>
                  <span className="text-[10px] font-bold text-pink-700 dark:text-neutral-100 bg-pink-100/70 dark:bg-neutral-700 px-2 py-0.5 rounded-full">
                    {editProdColors.length} Color{editProdColors.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* List of existing colors */}
                {editProdColors.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {editProdColors.map((color, idx) => (
                      <div
                        key={idx}
                        className="p-2 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-700 flex items-center justify-between gap-2 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-6 h-6 rounded-full border-2 border-white dark:border-neutral-900 shadow-xs shrink-0 ring-1 ring-slate-300 dark:ring-neutral-700"
                            style={{ backgroundColor: color.hex }}
                          />
                          {color.image ? (
                            <div className="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 shrink-0">
                              <img src={color.image} alt={color.name} className="w-full h-full object-cover" />
                            </div>
                          ) : null}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 dark:text-neutral-100 text-xs truncate">{color.name}</p>
                            <p className="text-[9px] text-slate-500 dark:text-neutral-400 font-mono truncate">{color.hex}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEditRemoveColorVariant(idx)}
                          className="w-5 h-5 text-slate-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 italic">No color variants added.</p>
                )}

                {/* Add new color form inside modal */}
                <div className="p-2.5 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-700 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={editNewColorName}
                      onChange={(e) => setEditNewColorName(e.target.value)}
                      placeholder="Color Name (Auto if blank)"
                      className="py-1.5 px-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={editNewColorNameBn}
                      onChange={(e) => setEditNewColorNameBn(e.target.value)}
                      placeholder="রঙের নাম (বাংলা)"
                      className="py-1.5 px-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-xs"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={editNewColorHex}
                        onChange={(e) => setEditNewColorHex(e.target.value)}
                        className="w-7 h-7 rounded border border-slate-200 dark:border-neutral-700 bg-transparent cursor-pointer p-0 shrink-0"
                      />
                      <input
                        type="text"
                        value={editNewColorHex}
                        onChange={(e) => setEditNewColorHex(e.target.value)}
                        placeholder="#hex"
                        className="w-full py-1.5 px-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-[11px] font-mono"
                      />
                    </div>
                    <input
                      type="text"
                      value={editNewColorImage}
                      onChange={(e) => setEditNewColorImage(e.target.value)}
                      placeholder="Variant photo URL"
                      className="py-1.5 px-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div className="flex justify-between items-center pt-1">
                    <div className="flex flex-wrap gap-1">
                      {[
                        { name: 'Black', nameBn: 'কালো', hex: '#111827' },
                        { name: 'White', nameBn: 'সাদা', hex: '#ffffff' },
                        { name: 'Navy', nameBn: 'নেভি ব্লু', hex: '#1e3a8a' },
                        { name: 'Red', nameBn: 'লাল', hex: '#dc2626' },
                      ].map((p) => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => {
                            setEditNewColorName(p.name);
                            setEditNewColorNameBn(p.nameBn);
                            setEditNewColorHex(p.hex);
                          }}
                          className="px-1.5 py-0.5 text-[9px] font-semibold bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 rounded cursor-pointer"
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEditAddColorVariant()}
                      className="px-3 py-1 font-bold text-xs rounded-lg flex items-center gap-1 transition-colors cursor-pointer bg-pink-600 hover:bg-pink-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950"
                    >
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                      <span>{editNewColorName.trim() ? 'Add Color' : 'Auto-Add Color'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* PRODUCT SIZES IN EDIT MODAL */}
              <div className="p-4 bg-slate-50 dark:bg-neutral-800/60 rounded-2xl border border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-neutral-100 text-xs">
                    <Layers className="w-4 h-4 text-indigo-600 dark:text-neutral-200" />
                    <span>Product Sizes</span>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-700 dark:text-neutral-100 bg-indigo-100/70 dark:bg-neutral-700 px-2 py-0.5 rounded-full">
                    {editProdSizes.length} Size{editProdSizes.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Active sizes badges */}
                {editProdSizes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-700">
                    {editProdSizes.map((size) => (
                      <span
                        key={size}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-neutral-100 font-bold text-xs rounded-lg flex items-center gap-1.5"
                      >
                        {size}
                        <button
                          type="button"
                          onClick={() => handleEditToggleSize(size)}
                          className="text-slate-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3 stroke-[2.5]" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 italic">No specific sizes selected (Universal / Free Size).</p>
                )}

                {/* Quick apparel toggles */}
                <div className="flex flex-wrap gap-1 items-center">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 mr-1">Apparel:</span>
                  {['S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleEditToggleSize(s)}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        editProdSizes.includes(s)
                          ? 'bg-indigo-600 dark:bg-neutral-100 text-white dark:text-neutral-950'
                          : 'bg-white dark:bg-neutral-900 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {/* Custom size input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editNewCustomSize}
                    onChange={(e) => setEditNewCustomSize(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleEditAddCustomSize();
                      }
                    }}
                    placeholder="Custom size (e.g. 42, 128GB)..."
                    className="flex-1 py-1.5 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl text-xs bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleEditAddCustomSize()}
                    disabled={!editNewCustomSize.trim()}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 stroke-[2.5]" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editProdDesc}
                  onChange={(e) => setEditProdDesc(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-neutral-400/20"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditProductModal(false)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-neutral-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Coupon */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">Create Promo Code</h3>
              <button
                type="button"
                onClick={() => setShowAddCouponModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Promo Code</label>
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="RaSa-xxx"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:normal-case dark:placeholder:text-neutral-500 rounded-xl font-mono uppercase font-bold focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Type</label>
                  <select
                    value={couponType}
                    onChange={(e) => setCouponType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none dark:focus:border-neutral-400"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Taka (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Value {couponType === 'percentage' ? '(%)' : '(৳)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={couponValue}
                    onChange={(e) => setCouponValue(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Max Discount (৳, Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={couponType !== 'percentage'}
                    value={couponType === 'percentage' ? couponMaxDiscount : ''}
                    onChange={(e) => setCouponMaxDiscount(e.target.value)}
                    placeholder={couponType === 'percentage' ? 'e.g. 1000' : 'N/A'}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Expiry Date</label>
                <input
                  type="date"
                  required
                  value={couponExpiryDate}
                  onChange={(e) => setCouponExpiryDate(e.target.value)}
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-semibold focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={couponDescription}
                  onChange={(e) => setCouponDescription(e.target.value)}
                  placeholder="Auto-generated if left blank"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={couponActive}
                  onChange={(e) => setCouponActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span className="font-bold text-slate-700 dark:text-neutral-200">
                  Activate promo code immediately
                </span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors"
                >
                  Create Coupon
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCouponModal(false)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Coupon */}
      {editingCouponOriginalCode && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                Edit Promo Code ({editingCouponOriginalCode})
              </h3>
              <button
                type="button"
                onClick={() => setEditingCouponOriginalCode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedCoupon} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Promo Code</label>
                <input
                  type="text"
                  required
                  value={editCouponCode}
                  onChange={(e) => setEditCouponCode(e.target.value)}
                  placeholder="RaSa-xxx"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:normal-case dark:placeholder:text-neutral-500 rounded-xl font-mono uppercase font-bold focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Type</label>
                  <select
                    value={editCouponType}
                    onChange={(e) => setEditCouponType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none dark:focus:border-neutral-400"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Taka (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Value {editCouponType === 'percentage' ? '(%)' : '(৳)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editCouponValue}
                    onChange={(e) => setEditCouponValue(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Minimum Order (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editCouponMinOrder}
                    onChange={(e) => setEditCouponMinOrder(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Max Discount (৳, Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={editCouponType !== 'percentage'}
                    value={editCouponType === 'percentage' ? editCouponMaxDiscount : ''}
                    onChange={(e) => setEditCouponMaxDiscount(e.target.value)}
                    placeholder={editCouponType === 'percentage' ? 'No cap' : 'N/A'}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold focus:outline-none dark:focus:border-neutral-400 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Expiry Date</label>
                <input
                  type="date"
                  required
                  value={editCouponExpiryDate}
                  onChange={(e) => setEditCouponExpiryDate(e.target.value)}
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-semibold focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Description</label>
                <input
                  type="text"
                  value={editCouponDescription}
                  onChange={(e) => setEditCouponDescription(e.target.value)}
                  placeholder="Promo description shown to admins & users"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editCouponActive}
                  onChange={(e) => setEditCouponActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span className="font-bold text-slate-700 dark:text-neutral-200">
                  Promo code is Active
                </span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCouponOriginalCode(null)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Top Category Product */}
      {showAddTopCatModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-neutral-800 text-indigo-600 dark:text-neutral-200 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Create Top Category Product
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Circular product with ৳ price pill featured on the home page strip
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTopCatModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTopCategoryProduct} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Product / Item Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={topCatName}
                    onChange={(e) => setTopCatName(e.target.value)}
                    placeholder="e.g. Stationery, T-Shirt, Audio"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Product Name (বাংলা - Optional)
                  </label>
                  <input
                    type="text"
                    value={topCatNameBn}
                    onChange={(e) => setTopCatNameBn(e.target.value)}
                    placeholder="যেমন: স্টেশনারি, টি-শার্ট"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-indigo-600 dark:text-neutral-200 mb-1">
                    Price Pill Value (BDT ৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={topCatPrice}
                    onChange={(e) => setTopCatPrice(Number(e.target.value))}
                    placeholder="550"
                    className="w-full py-2 px-3 border-2 border-indigo-400 dark:border-neutral-500 bg-indigo-50/30 dark:bg-neutral-800 rounded-xl font-black text-indigo-700 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:focus:ring-neutral-400/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Linked Store Category *
                  </label>
                  <select
                    value={topCatCategorySlug}
                    onChange={(e) => setTopCatCategorySlug(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-medium focus:outline-none dark:focus:border-neutral-400"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                    <option value="all">All Categories</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Badge Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={topCatBadge}
                    onChange={(e) => setTopCatBadge(e.target.value)}
                    placeholder="e.g. Popular, Hot Deal"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-indigo-600 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Product ID *
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={topCatSku}
                      onChange={(e) => setTopCatSku(e.target.value)}
                      placeholder="e.g. STN-4821"
                      className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-slate-800 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                    />
                    <button
                      type="button"
                      onClick={() => setTopCatSku(generateUniqueSku(topCatCategorySlug))}
                      className="px-2.5 py-2 bg-indigo-50 dark:bg-neutral-800 hover:bg-indigo-100 dark:hover:bg-neutral-700 text-indigo-700 dark:text-neutral-200 border border-indigo-200 dark:border-neutral-700 rounded-xl font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Circular Image URL / Path *
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-full p-0.5 border-2 border-indigo-400 dark:border-neutral-500 bg-white dark:bg-neutral-800 shrink-0 overflow-hidden shadow-2xs">
                    <img
                      src={topCatImageUrl || 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80'}
                      alt="Preview"
                      className="w-full h-full rounded-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).setAttribute('src', 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80');
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={topCatImageUrl}
                    onChange={(e) => setTopCatImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-[11px] text-slate-600 dark:text-neutral-200 dark:placeholder:text-neutral-500"
                  />
                </div>

                {/* Quick Presets */}
                <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 mr-1">Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTopCatImageUrl('https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80');
                      setTopCatName('Stationery');
                      setTopCatNameBn('স্টেশনারি');
                      setTopCatPrice(550);
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    📚 Stationery (৳550)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopCatImageUrl('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=300&q=80');
                      setTopCatName('T-Shirt');
                      setTopCatNameBn('টি-শার্ট');
                      setTopCatPrice(550);
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    👕 T-Shirt (৳550)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopCatImageUrl('https://images.unsplash.com/photo-1586105251261-72a756497a11?w=300&q=80');
                      setTopCatName('Phone Accessories');
                      setTopCatNameBn('ফোন সামগ্রী');
                      setTopCatPrice(550);
                    }}
                    className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    📱 Phone Acc (৳550)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTopCatImageUrl('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=80');
                      setTopCatName('Electronics');
                      setTopCatNameBn('ইলেকট্রনিক্স');
                      setTopCatPrice(450);
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-indigo-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    🎧 Electronics (৳450)
                  </button>
                </div>
              </div>

              {/* Live Preview Pill */}
              <div className="bg-indigo-50/70 dark:bg-neutral-800/80 border border-indigo-100 dark:border-neutral-700 rounded-xl p-2.5 flex items-center justify-between">
                <span className="text-[11px] text-indigo-900 dark:text-neutral-200 font-semibold">
                  Preview in Home Strip: <strong>{topCatName || 'Product Name'}</strong>
                </span>
                <span className="px-3 py-0.5 rounded-full bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-extrabold text-[11px] shadow-2xs">
                  ৳ {topCatPrice || 550}
                </span>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Layers className="w-4 h-4" />
                  <span>Save Top Category Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddTopCatModal(false)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 rounded-xl text-xs hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Special Offer Product */}
      {showAddOfferModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-500/10 dark:bg-neutral-800 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Flame className="w-5 h-5 fill-amber-500 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Create Special Offer Product
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Product with promotional percentage discount and special offer badge
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddOfferModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSpecialOfferProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Product Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={offerProdName}
                  onChange={(e) => setOfferProdName(e.target.value)}
                  placeholder="e.g. Winter Premium Cashmere Knitwear Sweater"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:focus:ring-neutral-400/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Product Name (বাংলা - Optional)
                </label>
                <input
                  type="text"
                  value={offerProdNameBn}
                  onChange={(e) => setOfferProdNameBn(e.target.value)}
                  placeholder="যেমন: উইন্টার প্রিমিয়াম ক্যাশমিয়ার নিটওয়্যার সোয়েটার"
                  className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:focus:ring-neutral-400/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Category *</label>
                  <select
                    value={offerProdCategory}
                    onChange={(e) => setOfferProdCategory(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 focus:outline-none dark:focus:border-neutral-400"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={offerProdSubcategory}
                    onChange={(e) => setOfferProdSubcategory(e.target.value)}
                    placeholder="e.g. Knitwear, Jacket, Shoes"
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Product ID *</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={offerProdSku}
                      onChange={(e) => setOfferProdSku(e.target.value)}
                      placeholder="e.g. MEN-4821"
                      className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-slate-800 dark:text-neutral-100 dark:placeholder:text-neutral-500"
                    />
                    <button
                      type="button"
                      onClick={() => setOfferProdSku(generateUniqueSku(offerProdCategory))}
                      className="px-2 py-2 bg-amber-50 dark:bg-neutral-800 hover:bg-amber-100 dark:hover:bg-neutral-700 text-amber-700 dark:text-neutral-200 border border-amber-200 dark:border-neutral-700 rounded-xl font-bold text-[10px] shrink-0 cursor-pointer"
                    >
                      Gen
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Regular Price (৳)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={offerProdRegularPrice}
                    onChange={(e) => handleOfferRegularPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold"
                    placeholder="2400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Discount (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={offerProdDiscountPercent}
                      onChange={(e) => handleOfferDiscountPercentChange(Number(e.target.value))}
                      className="w-full py-2 px-3 pr-6 border border-emerald-300 dark:border-emerald-800 rounded-xl font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/40"
                      placeholder="50"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 font-extrabold text-emerald-600 dark:text-emerald-400 text-xs pointer-events-none">
                      %
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Offer Price (৳)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={offerProdDiscountPrice}
                    onChange={(e) => handleOfferDiscountPriceChange(Number(e.target.value))}
                    className="w-full py-2 px-3 border-2 border-rose-400 dark:border-rose-700 bg-rose-50/30 dark:bg-rose-950/40 rounded-xl font-black text-rose-600 dark:text-rose-300"
                    placeholder="1200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">Stock</label>
                  <input
                    type="number"
                    min="1"
                    value={offerProdStock}
                    onChange={(e) => setOfferProdStock(Number(e.target.value))}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 rounded-xl font-bold"
                  />
                </div>
              </div>

              {/* Formula summary */}
              <div className="bg-amber-50/80 dark:bg-neutral-800/80 border border-amber-200/70 dark:border-neutral-700 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="text-slate-600 dark:text-neutral-300 font-medium">
                  Regular <span className="font-bold text-slate-900 dark:text-neutral-100">{formatBDT(offerProdRegularPrice)}</span> - Discount <span className="font-bold text-emerald-700 dark:text-emerald-300">{offerProdDiscountPercent}%</span> = Offer Price <span className="font-bold text-rose-600 dark:text-rose-300">{formatBDT(offerProdDiscountPrice)}</span>
                </span>
                <span className="font-extrabold text-rose-700 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/70 px-2 py-0.5 rounded-full">
                  Badge: {offerProdBadge || `${offerProdDiscountPercent}% OFF`}
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Special Offer Badge Label
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={offerProdBadge}
                    onChange={(e) => setOfferProdBadge(e.target.value)}
                    placeholder="e.g. 50% OFF, SPECIAL OFFER, FLASH DEAL"
                    className="flex-1 py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-bold text-rose-600 dark:text-rose-300 dark:placeholder:text-neutral-500"
                  />
                  <span className="px-3 py-1.5 rounded-xl bg-rose-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-extrabold text-xs flex items-center shrink-0">
                    {offerProdBadge || 'SPECIAL OFFER'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Product Image URL / Path *
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-neutral-700 overflow-hidden shrink-0 bg-slate-50 dark:bg-neutral-800">
                    <img
                      src={offerProdImage}
                      alt="Offer preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).setAttribute('src', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80');
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={offerProdImage}
                    onChange={(e) => setOfferProdImage(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl font-mono text-[11px] text-slate-600 dark:text-neutral-200"
                  />
                </div>

                {/* Quick Presets */}
                <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 mr-1">Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOfferProdImage('https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80');
                      setOfferProdName("Autumn and Winter Half-Turtleneck Knitwear");
                      setOfferProdNameBn("উইন্টার হাফ-টার্টলনেক নিটওয়্যার সোয়েটার");
                      setOfferProdRegularPrice(3000);
                      setOfferProdDiscountPercent(35);
                      setOfferProdDiscountPrice(1950);
                      setOfferProdBadge("35% OFF");
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-amber-700 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    🧥 Knitwear (35% OFF)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOfferProdImage('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80');
                      setOfferProdName("AuraSound Apex 9 Wireless ANC Headphones");
                      setOfferProdNameBn("অরাসাউন্ড অ্যাপেক্স ৯ ওয়্যারলেস হেডফোন");
                      setOfferProdRegularPrice(7500);
                      setOfferProdDiscountPercent(35);
                      setOfferProdDiscountPrice(4875);
                      setOfferProdBadge("35% OFF");
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-amber-700 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    🎧 ANC Headphones (35% OFF)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOfferProdImage('https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80');
                      setOfferProdName("Egyptian Luxury Cotton Executive Shirt");
                      setOfferProdNameBn("এক্সক্লুসিভ ইজিপশিয়ান কটন শার্ট");
                      setOfferProdRegularPrice(2200);
                      setOfferProdDiscountPercent(50);
                      setOfferProdDiscountPrice(1100);
                      setOfferProdBadge("50% OFF");
                    }}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 hover:bg-amber-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-amber-700 dark:hover:text-white border border-slate-200 dark:border-neutral-700 cursor-pointer"
                  >
                    👔 Executive Shirt (50% OFF)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Offer Description &amp; Highlights
                </label>
                <textarea
                  rows={2}
                  value={offerProdDesc}
                  onChange={(e) => setOfferProdDesc(e.target.value)}
                  placeholder="Provide promotional details, e.g. Factory direct markdown..."
                  className="w-full p-2 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none dark:focus:border-neutral-400"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-4 h-4 fill-current" />
                  <span>Save Special Offer Product</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddOfferModal(false)}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 rounded-xl text-xs hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Main Menu */}
      {editingMenu && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Edit Main Menu
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Update menu title, icon, or storefront visibility
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingMenu(null);
                  setMenuIconError(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedMenu} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Menu Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={editMenuName}
                  onChange={(e) => setEditMenuName(e.target.value)}
                  placeholder="e.g. Home Appliances"
                  className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Menu Name (Bangla - Optional)
                </label>
                <input
                  type="text"
                  value={editMenuNameBn}
                  onChange={(e) => setEditMenuNameBn(e.target.value)}
                  placeholder="e.g. হোম অ্যাপ্লায়েন্স"
                  className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Menu Icon (Optional)
                </label>
                <input
                  ref={editMenuIconFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleSelectEditMenuIconFile}
                  className="hidden"
                />
                <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/50">
                  <div className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                    {editMenuIconUrl ? (
                      <img
                        src={editMenuIconUrl}
                        alt="Menu icon preview"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingMenuIcon === 'edit-menu'}
                        onClick={() => editMenuIconFileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-blue-700 dark:text-neutral-100 font-bold text-[11px] border border-blue-200 dark:border-neutral-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isUploadingMenuIcon === 'edit-menu' ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isUploadingMenuIcon === 'edit-menu' ? 'Uploading...' : 'Upload Icon'}
                        </span>
                      </button>
                      {editMenuIconUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditMenuIconUrl('');
                            setMenuIconError(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-semibold text-[11px] border border-red-200 dark:border-red-900 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">
                      PNG, JPG, WEBP, SVG or GIF (auto-optimized)
                    </p>
                  </div>
                </div>
                {menuIconError?.target === 'edit-menu' && (
                  <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                    {menuIconError.text}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-200 dark:border-neutral-700">
                <div>
                  <p className="font-bold text-slate-800 dark:text-neutral-200">Storefront Status</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {editMenuIsActive
                      ? 'Visible in storefront navigation sidebar'
                      : 'Hidden from storefront navigation sidebar'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditMenuIsActive((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    editMenuIsActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{editMenuIsActive ? 'Active' : 'Inactive'}</span>
                </button>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Menu Changes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMenu(null);
                    setMenuIconError(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 rounded-xl text-xs hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Sub-Menu */}
      {editingSubMenu && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Edit Sub-Menu
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Parent Menu: <span className="font-bold text-slate-700 dark:text-neutral-200">{editingSubMenu.categoryName}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSubMenu(null);
                  setMenuIconError(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditedSubMenu} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Sub-Menu Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={editSubMenuName}
                  onChange={(e) => setEditSubMenuName(e.target.value)}
                  placeholder="e.g. Air Conditioners"
                  className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  Sub-Menu Name (Bangla - Optional)
                </label>
                <input
                  type="text"
                  value={editSubMenuNameBn}
                  onChange={(e) => setEditSubMenuNameBn(e.target.value)}
                  placeholder="e.g. এয়ার কন্ডিশনার"
                  className="w-full py-2 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 dark:text-neutral-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Sub-Menu Icon (Optional)
                </label>
                <input
                  ref={editSubMenuIconFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleSelectEditSubMenuIconFile}
                  className="hidden"
                />
                <div className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/50">
                  <div className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-center overflow-hidden">
                    {editSubMenuIconUrl ? (
                      <img
                        src={editSubMenuIconUrl}
                        alt="Sub-menu icon preview"
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <Image className="w-4 h-4 text-slate-400 dark:text-neutral-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingMenuIcon === 'edit-submenu'}
                        onClick={() => editSubMenuIconFileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-slate-200/80 hover:bg-slate-200 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-slate-800 dark:text-neutral-100 font-bold text-[11px] border border-slate-300 dark:border-neutral-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isUploadingMenuIcon === 'edit-submenu' ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isUploadingMenuIcon === 'edit-submenu' ? 'Uploading...' : 'Upload Icon'}
                        </span>
                      </button>
                      {editSubMenuIconUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditSubMenuIconUrl('');
                            setMenuIconError(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-semibold text-[11px] border border-red-200 dark:border-red-900 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-neutral-500 mt-1">
                      PNG, JPG, WEBP, SVG or GIF (auto-optimized)
                    </p>
                  </div>
                </div>
                {menuIconError?.target === 'edit-submenu' && (
                  <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                    {menuIconError.text}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-200 dark:border-neutral-700">
                <div>
                  <p className="font-bold text-slate-800 dark:text-neutral-200">Storefront Status</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {editSubMenuIsActive
                      ? 'Visible under parent menu in sidebar'
                      : 'Hidden from storefront sidebar'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditSubMenuIsActive((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    editSubMenuIsActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{editSubMenuIsActive ? 'Active' : 'Inactive'}</span>
                </button>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-xs flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Sub-Menu Changes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubMenu(null);
                    setMenuIconError(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 rounded-xl text-xs hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Banner Slide */}
      {showCreateBannerModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-neutral-800 my-8 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center">
                  <Image className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    Create Banner Slide
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Add Slide #{bannerSlidesList.length + 1} to your home page hero carousel ({bannerSlidesList.length}/{MAX_BANNER_SLIDES} used)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateBannerModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer text-sm font-bold transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBannerSlide} className="space-y-4 text-xs">
              <input
                ref={newBannerSlideFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                onChange={(e) => void handleSelectNewBannerSlideFile(e)}
                className="hidden"
              />
              <input
                ref={newBannerSlideVideoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.ogv,.m4v,.mkv"
                onChange={(e) => void handleSelectNewBannerSlideVideoFile(e)}
                className="hidden"
              />

              {/* Media Type Toggle + Dropzone / Preview */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-bold text-slate-700 dark:text-neutral-300">
                    Banner Media *
                  </label>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700">
                    <button
                      type="button"
                      onClick={() => {
                        setNewSlideMediaType('image');
                        setNewSlideUploadError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                        newSlideMediaType === 'image'
                          ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                          : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      <Image className="w-3 h-3" />
                      <span>Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewSlideMediaType('video');
                        setNewSlideUploadError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                        newSlideMediaType === 'video'
                          ? 'bg-blue-600 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-2xs'
                          : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      <Video className="w-3 h-3" />
                      <span>Video</span>
                    </button>
                  </div>
                </div>

                {newSlideMediaType === 'image' ? (
                  <>
                    {newSlideImageUrl && isValidImageUrl(newSlideImageUrl) ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-900 h-36 group">
                        <img
                          src={newSlideImageUrl}
                          alt="New banner slide preview"
                          className="w-full h-full object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => newBannerSlideFileInputRef.current?.click()}
                            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 font-bold text-[11px] cursor-pointer shadow-xs"
                          >
                            Replace Image
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewSlideImageUrl('')}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold text-[11px] cursor-pointer shadow-xs"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isUploadingNewBannerSlide}
                        onClick={() => newBannerSlideFileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingNewBannerSlide(true);
                        }}
                        onDragLeave={() => setIsDraggingNewBannerSlide(false)}
                        onDrop={async (e) => {
                          e.preventDefault();
                          setIsDraggingNewBannerSlide(false);
                          const droppedFile = e.dataTransfer.files?.[0];
                          if (droppedFile) {
                            await processNewBannerSlideFile(droppedFile);
                          }
                        }}
                        className={`w-full h-36 rounded-2xl border-2 border-dashed p-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 disabled:opacity-60 ${
                          isDraggingNewBannerSlide
                            ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                            : 'border-slate-300 dark:border-neutral-700 bg-slate-50/80 dark:bg-neutral-950/60 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                          {isUploadingNewBannerSlide ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                        </div>
                        <p className="font-extrabold text-slate-800 dark:text-neutral-100">
                          {isUploadingNewBannerSlide
                            ? 'Optimizing & Uploading Image...'
                            : 'Click to upload or drag & drop banner photo'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          Recommended: 1600 × 400 px (PNG, JPG, WEBP, GIF, SVG)
                        </p>
                      </button>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">
                        Or paste an Image URL
                      </label>
                      <input
                        type="url"
                        value={newSlideImageUrl.startsWith('data:') ? '' : newSlideImageUrl}
                        onChange={(e) => {
                          setNewSlideUploadError(null);
                          setNewSlideImageUrl(e.target.value);
                        }}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {newSlideVideoUrl && isValidVideoUrl(newSlideVideoUrl) ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-700 bg-slate-900 h-40">
                        {getAdminBannerEmbedPlaybackUrl(newSlideVideoUrl) ? (
                          <iframe
                            src={getAdminBannerEmbedPlaybackUrl(newSlideVideoUrl) || ''}
                            title="New banner video preview"
                            className="w-full h-full border-0"
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={newSlideVideoUrl}
                            autoPlay
                            muted
                            loop
                            playsInline
                            controls
                            className="w-full h-full object-cover object-center"
                          />
                        )}
                        <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                          <button
                            type="button"
                            onClick={() => newBannerSlideVideoInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-lg bg-white/95 text-slate-900 font-bold text-[10px] cursor-pointer shadow-xs"
                          >
                            Replace Video
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNewSlideVideoUrl('');
                              setNewSlideVideoNotice(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] cursor-pointer shadow-xs"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isUploadingNewBannerSlide}
                        onClick={() => newBannerSlideVideoInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingNewBannerVideo(true);
                        }}
                        onDragLeave={() => setIsDraggingNewBannerVideo(false)}
                        onDrop={async (e) => {
                          e.preventDefault();
                          setIsDraggingNewBannerVideo(false);
                          const droppedFile = e.dataTransfer.files?.[0];
                          if (droppedFile) {
                            await processNewBannerSlideVideoFile(droppedFile);
                          }
                        }}
                        className={`w-full h-36 rounded-2xl border-2 border-dashed p-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 disabled:opacity-60 ${
                          isDraggingNewBannerVideo
                            ? 'border-blue-600 bg-blue-50/90 dark:border-neutral-300 dark:bg-neutral-800'
                            : 'border-slate-300 dark:border-neutral-700 bg-slate-50/80 dark:bg-neutral-950/60 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:border-neutral-500'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center">
                          {isUploadingNewBannerSlide ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Video className="w-4 h-4" />
                          )}
                        </div>
                        <p className="font-extrabold text-slate-800 dark:text-neutral-100">
                          {isUploadingNewBannerSlide
                            ? 'Processing Banner Video...'
                            : 'Click to upload or drag & drop banner video'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          MP4, WebM, MOV, OGG (up to 50MB; clips ≤450KB save to cloud)
                        </p>
                      </button>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">
                        Or paste a Video URL (MP4, WebM, YouTube, Vimeo, or Google Drive)
                      </label>
                      <input
                        type="url"
                        value={
                          newSlideVideoUrl.startsWith('data:') || newSlideVideoUrl.startsWith('blob:')
                            ? ''
                            : newSlideVideoUrl
                        }
                        onChange={(e) => {
                          setNewSlideUploadError(null);
                          setNewSlideVideoNotice(null);
                          const val = e.target.value;
                          if (isGoogleDriveUrl(val)) {
                            setNewSlideVideoUrl(getGoogleDriveVideoEmbedUrl(val) || val);
                          } else {
                            setNewSlideVideoUrl(val);
                          }
                        }}
                        placeholder="https://example.com/promo-banner.mp4 or YouTube/Vimeo link"
                        className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>

                    {newSlideVideoNotice && (
                      <p className="text-[11px] font-semibold text-blue-700 dark:text-neutral-300 bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 px-3 py-1.5 rounded-xl">
                        {newSlideVideoNotice}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Slide Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={newSlideTitle}
                    onChange={(e) => setNewSlideTitle(e.target.value)}
                    placeholder={`Featured Banner Slide #${bannerSlidesList.length + 1}`}
                    maxLength={120}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Tag Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={newSlideTag}
                    onChange={(e) => setNewSlideTag(e.target.value)}
                    placeholder="SPECIAL OFFER"
                    maxLength={40}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Subtitle (Optional)
                  </label>
                  <input
                    type="text"
                    value={newSlideSubtitle}
                    onChange={(e) => setNewSlideSubtitle(e.target.value)}
                    placeholder="Limited time flash offer"
                    maxLength={200}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    Featured Product (Optional)
                  </label>
                  <select
                    value={newSlideProductId}
                    onChange={(e) => setNewSlideProductId(e.target.value)}
                    className="w-full py-2 px-3 border border-slate-200 dark:border-neutral-700 rounded-xl bg-white dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 font-medium focus:outline-none"
                  >
                    {products.slice(0, 50).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {newSlideUploadError && (
                <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                  {newSlideUploadError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowCreateBannerModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 font-bold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingNewBannerSlide}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Banner Slide</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice modal */}
      {invoiceToPrint && (
        <PrintableInvoice
          order={invoiceToPrint}
          onClose={() => setInvoiceToPrint(null)}
        />
      )}

      {/* Review Photo Lightbox Modal */}
      {adminReviewLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAdminReviewLightboxPhoto(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white dark:bg-neutral-900 rounded-2xl p-2 shadow-2xl border border-slate-200 dark:border-neutral-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setAdminReviewLightboxPhoto(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
              aria-label="Close photo preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={adminReviewLightboxPhoto}
              alt="Customer review attachment preview"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
