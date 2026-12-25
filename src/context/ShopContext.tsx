import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Product,
  Category,
  Subcategory,
  CartItem,
  Order,
  Coupon,
  Language,
  UserProfile,
  Address,
  OrderStatus,
  ProductColor,
  OrderNotification,
  Review,
  TopCategoryProduct,
  PaymentMethodConfig,
  SocialMediaLink,
  ChatMessage,
  CustomerChatConversation,
  ProductClickLocation,
  ProductNavigationOrigin,
  PriceDropAlertSubscription,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
} from '../data/mockData';
import { DELIVERY_RATES } from '../data/bangladeshData';
import { auth, extractFriendlyFirestoreError, sanitizeDocId } from '../lib/firebase';
import { hasMultipleColors, resolveProductColors } from '../utils/colorGenerator';
import {
  getEffectiveProductStock,
  getMaxQuantityForLine,
  isSameColorVariant,
  computeProductStockAdjustment,
  StockAdjustmentItem,
} from '../utils/stockUtils';
import { isValidImageUrl } from '../utils/fileUpload';
import { formatRaSaOrderCode } from '../utils';
import {
  checkIsVerifiedAdmin,
  hydrateOrCreateUserProfile,
  isAuthSessionAbortedError,
  loginCustomerWithEmail,
  registerCustomerWithEmail,
  reloadCustomerVerificationStatus,
  resendCustomerVerificationEmail,
  sendCustomerPasswordReset,
  signInWithGooglePopup,
  signOutFirebaseCustomer,
  updateCustomerProfileInFirestore,
} from '../lib/firebaseAuth';
import {
  ADMIN_IDLE_TIMEOUT_MS,
  ADMIN_MAX_SESSION_AGE_MS,
  AUTH_LOGOUT_BROADCAST_KEY,
  broadcastLogoutEvent,
  clearAuthSessionMeta,
  CUSTOMER_IDLE_TIMEOUT_MS,
  LoginScope,
  readAuthSessionMeta,
  touchAuthSessionActivity,
} from '../lib/security';
import {
  createNotificationInFirestore,
  createReviewInFirestore,
  deleteCategoryFromFirestore,
  deleteCouponFromFirestore,
  deleteNotificationsForUserInFirestore,
  deleteProductFromFirestore,
  deleteReviewFromFirestore,
  deleteTopCategoryProductFromFirestore,
  fetchAllCustomersForAdmin,
  fetchAllOrdersForAdmin,
  fetchCategoriesFromFirestore,
  fetchCouponsFromFirestore,
  fetchOrdersForUser,
  fetchProductsFromFirestore,
  fetchReviewsFromFirestore,
  fetchTopCategoryProductsFromFirestore,
  fetchUserCart,
  fetchUserWishlist,
  fetchWebsiteSettingsFromFirestore,
  incrementReviewHelpfulInFirestore,
  markNotificationReadInFirestore,
  placeVerifiedOrderInFirestore,
  saveUserCart,
  saveUserWishlist,
  saveWebsiteSettingsInFirestore,
  seedInitialCatalogIfEmpty,
  sortOrdersNewestFirst,
  subscribeAllOrdersForAdmin,
  subscribeChatsFromFirestore,
  subscribeOrdersForUser,
  subscribeReviewsFromFirestore,
  subscribeUserNotifications,
  subscribeWebsiteSettings,
  cancelOrderByCustomerInFirestore,
  updateOrderInFirestore,
  updateReviewInFirestore,
  upsertCategoryInFirestore,
  upsertChatConversationInFirestore,
  upsertCouponInFirestore,
  upsertProductInFirestore,
  upsertTopCategoryProductInFirestore,
  WebsiteSettingsDoc,
} from '../lib/firestoreStore';
import { getOrderCancellationRemainingMs } from '../utils';

export interface BannerSlide {
  id: string;
  imageUrl: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  title: string;
  titleBn?: string;
  subtitle?: string;
  subtitleBn?: string;
  tag?: string;
  productId?: string;
}

export interface AdminSettings {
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
  bannerSlides: BannerSlide[];
  specialOfferProductIds: string[];
  socialLinks: {
    facebook: string;
    youtube: string;
    linkedin: string;
    instagram: string;
    messenger: string;
    whatsapp: string;
    telegram: string;
    twitter: string;
  };
  footerEmail: string;
  footerPhone: string;
  footerAddressEn: string;
  footerAddressBn: string;
  getAppUrl: string;
  mobileAppUrl: string;
}

export type ThemeMode = 'light' | 'dark';

interface ShopContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  // Theme (Light / Deep Monochromatic Dark)
  theme: ThemeMode;
  isDarkMode: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  
  // Navigation & Page State
  activePage: string;
  setActivePage: (page: string) => void;
  homeResetKey: number;
  selectedProductSlug: string | null;
  navigateToProduct: (
    slug: string,
    sourceLocation?: string,
    sourceLocationBn?: string,
    sectionId?: string,
    navigationMeta?: {
      fromMenu?: boolean;
      menuCategorySlug?: string;
      menuSubcategorySlug?: string;
      categorySlug?: string;
      subcategorySlug?: string;
      fromTopCategory?: boolean;
      fromTopCategoryPanel?: boolean;
      fromSpecialOfferPanel?: boolean;
      topCategoryId?: string;
      elementId?: string;
      productId?: string;
    }
  ) => void;
  navigateBackFromProduct: () => void;
  lastProductNavigationOrigin: ProductNavigationOrigin | null;
  selectedCategorySlug: string | null;
  setSelectedCategorySlug: (slug: string | null) => void;
  selectedSubcategorySlug: string | null;
  setSelectedSubcategorySlug: (slug: string | null) => void;
  navigateToCategory: (slug: string | null) => void;
  navigateToSubcategory: (categorySlug: string, subcategorySlug: string) => void;
  navigateToHome: () => void;
  
  // Product Click Origin & Bag Location Tracking
  lastProductClickLocation: ProductClickLocation | null;
  recordProductClickLocation: (
    product: Product | { id: string; name: string; nameBn?: string; slug: string },
    location: string,
    locationBn: string,
    sectionId?: string
  ) => void;
  scrollToProductSection: (sectionId?: string) => void;
  
  // Catalog State (Admin editable & persistent)
  products: Product[];
  categories: Category[];
  addSubcategory: (categorySlug: string, name: string, nameBn: string, iconUrl?: string) => void;
  updateSubcategory: (categoryId: string, subId: string, updates: Partial<Subcategory>) => void;
  deleteSubcategory: (categoryId: string, subId: string) => void;
  toggleSubcategoryActive: (categoryId: string, subId: string) => void;
  moveSubcategory: (categoryId: string, subId: string, direction: 'prev' | 'next') => void;
  addProduct: (product: Omit<Product, 'id'>) => string | undefined;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addCategory: (cat: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  toggleCategoryActive: (id: string) => void;
  moveCategory: (id: string, direction: 'prev' | 'next') => void;
  
  // Cart
  cart: CartItem[];
  addToCart: (
    product: Product,
    quantity?: number,
    size?: string,
    color?: ProductColor,
    sourceLocation?: string,
    sourceLocationBn?: string,
    sectionId?: string
  ) => {
    added: boolean;
    addedQuantity: number;
    reason?: 'out-of-stock' | 'stock-limit' | 'color-required' | 'size-required';
  };
  updateCartQuantity: (
    productId: string,
    quantity: number,
    size?: string,
    colorHex?: string,
    colorName?: string
  ) => void;
  updateCartItemColor: (
    productId: string,
    size: string | undefined,
    oldColorHex: string | undefined,
    newColor: ProductColor,
    oldColorName?: string
  ) => void;
  removeFromCart: (
    productId: string,
    size?: string,
    colorHex?: string,
    colorName?: string
  ) => void;
  clearCart: () => void;
  buyNowItems: CartItem[];
  buyNowCoupon: Coupon | null;
  startBuyNowCheckout: (items: CartItem[], initialCoupon?: Coupon | null) => void;
  clearBuyNowItems: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  
  // Calculations
  cartSubtotal: number;
  cartDiscount: number;
  cartDeliveryCharge: number;
  cartTotal: number;
  selectedDistrict: string;
  setSelectedDistrict: (district: string) => void;
  
  // Coupons
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  validateCouponCode: (
    code: string,
    subtotal: number,
    options?: { allowUnselectedQuantity?: boolean }
  ) => { success: boolean; message: string; coupon?: Coupon };
  applyCoupon: (code: string, previewSubtotal?: number) => { success: boolean; message: string };
  applyBuyNowCoupon: (code: string, subtotal: number) => { success: boolean; message: string };
  removeCoupon: () => void;
  removeBuyNowCoupon: () => void;
  addCoupon: (coupon: Coupon) => void;
  updateCoupon: (originalCode: string, coupon: Coupon) => void;
  deleteCoupon: (code: string) => void;
  toggleCouponStatus: (code: string) => void;
  
  // Wishlist (Persistent User Profile List)
  wishlist: string[];
  toggleWishlist: (productId: string) => { added: boolean; message: string };
  addToWishlist: (productId: string) => { success: boolean; message: string };
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
  isInWishlist: (productId: string) => boolean;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  wishlistToast: { message: string; productName?: string; isAdded: boolean } | null;
  dismissWishlistToast: () => void;
  activeAccountTab: 'orders' | 'notifications' | 'cart' | 'wishlist' | 'profile';
  setActiveAccountTab: (tab: 'orders' | 'notifications' | 'cart' | 'wishlist' | 'profile') => void;
  
  // Compare
  compareList: Product[];
  addToCompare: (product: Product) => boolean;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isCompareOpen: boolean;
  setIsCompareOpen: (open: boolean) => void;
  
  // Quick View
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  executeSearch: (query: string) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  
  // Orders
  orders: Order[];
  createOrder: (orderData: Omit<Order, 'id' | 'orderNumber' | 'date'>) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus, trackingCode?: string) => void;
  cancelOrderByCustomer: (orderId: string) => Promise<{ success: boolean; message: string }>;
  lastConfirmedOrder: Order | null;
  setLastConfirmedOrder: (order: Order | null) => void;
  findOrderForTracking: (orderNumber: string, phone: string) => Order | undefined;
  refreshOrders: () => Promise<void>;
  
  // Real-Time Order & Price-Drop Notifications
  notifications: OrderNotification[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  activeRealtimeAlert: OrderNotification | null;
  dismissActiveAlert: () => void;
  simulateStatusChange: (orderId?: string, targetStatus?: OrderStatus) => void;
  priceAlerts: PriceDropAlertSubscription[];
  subscribePriceAlert: (data: {
    product: Product;
    targetPrice?: number;
    contact?: string;
  }) => PriceDropAlertSubscription;
  unsubscribePriceAlert: (productId: string) => void;
  hasPriceAlert: (productId: string) => boolean;
  getPriceAlert: (productId: string) => PriceDropAlertSubscription | undefined;
  triggerPriceDropAlert: (data: {
    product: Product;
    oldPrice: number;
    newPrice: number;
    title?: string;
    message?: string;
  }) => void;
  
  // User Authentication & Firebase Session
  firebaseUser: User | null;
  authLoading: boolean;
  isAdminVerified: boolean;
  firestoreSyncError: string | null;
  clearFirestoreSyncError: () => void;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  customers: UserProfile[];
  refreshCustomers: () => Promise<void>;
  currentUser: UserProfile | null;
  loginUser: (emailOrPhone: string, role?: 'customer' | 'admin') => boolean;
  loginWithEmail: (email: string, password: string, scope?: LoginScope) => Promise<void>;
  registerWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<{ verificationSent: boolean }>;
  loginWithGoogle: (scope?: LoginScope) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadVerificationStatus: () => Promise<boolean>;
  logoutUser: (reason?: string | unknown) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  updateAddress: (id: string, updates: Partial<Omit<Address, 'id'>>) => void;
  deleteAddress: (id: string) => void;
  updateUserProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        'name' | 'phone' | 'email' | 'division' | 'district' | 'thana' | 'address' | 'photo'
      >
    >
  ) => void;
  
  // Admin System Settings
  adminSettings: AdminSettings;
  updateAdminSettings: (settings: Partial<AdminSettings>) => void;
  addPaymentMethod: (method: Omit<PaymentMethodConfig, 'id'>) => void;
  updatePaymentMethod: (id: string, updates: Partial<PaymentMethodConfig>) => void;
  deletePaymentMethod: (id: string) => void;
  addSocialMediaLink: (link: Omit<SocialMediaLink, 'id'>) => void;
  updateSocialMediaLink: (id: string, updates: Partial<SocialMediaLink>) => void;
  deleteSocialMediaLink: (id: string) => void;
  updateWebsiteLogo: (url: string) => void;
  deleteWebsiteLogo: () => void;
  updateFooterLogo: (url: string) => void;
  deleteFooterLogo: () => void;

  // Reviews System
  reviews: Review[];
  addReview: (reviewData: {
    productId: string;
    userName: string;
    city?: string;
    rating: number;
    comment: string;
    photos?: string[];
    verifiedBuyer?: boolean;
  }) => Review;
  updateReview: (
    reviewId: string,
    updates: {
      userName?: string;
      city?: string;
      rating?: number;
      comment?: string;
      photos?: string[];
      verifiedBuyer?: boolean;
    }
  ) => void;
  deleteReview: (reviewId: string) => Promise<void>;
  refreshReviews: () => Promise<void>;
  toggleReviewHelpful: (reviewId: string) => void;
  getProductReviews: (productId: string) => Review[];

  // Special Offer Collections Panel State & Methods
  isSpecialOfferPanelOpen: boolean;
  setIsSpecialOfferPanelOpen: (open: boolean) => void;
  openSpecialOfferPanel: () => void;
  closeSpecialOfferPanel: () => void;
  specialOfferProducts: Product[];
  toggleProductSpecialOffer: (productId: string) => void;
  updateBannerSlides: (slides: BannerSlide[]) => void;

  // Top Category Products Panel State & Methods
  topCategoryProducts: TopCategoryProduct[];
  addTopCategoryProduct: (item: Omit<TopCategoryProduct, 'id'>) => void;
  updateTopCategoryProduct: (id: string, updates: Partial<TopCategoryProduct>) => void;
  deleteTopCategoryProduct: (id: string) => void;
  isTopCategoryPanelOpen: boolean;
  setIsTopCategoryPanelOpen: (open: boolean) => void;
  openTopCategoryPanel: () => void;
  closeTopCategoryPanel: () => void;
  openTopCategoryProductOrder: (
    item: TopCategoryProduct,
    sourceLocation?: string,
    sourceLocationBn?: string,
    elementId?: string
  ) => void;

  // Global Get App & Live Chat Modals
  isGetAppOpen: boolean;
  setIsGetAppOpen: (open: boolean) => void;
  openGetApp: () => void;
  closeGetApp: () => void;
  isLiveChatOpen: boolean;
  setIsLiveChatOpen: (open: boolean) => void;
  openLiveChat: () => void;
  closeLiveChat: () => void;

  // Customer & Admin Live Messages (WhatsApp Style)
  chatConversations: CustomerChatConversation[];
  activeCustomerChatId: string;
  setActiveCustomerChatId: (id: string) => void;
  sendCustomerMessage: (text: string, imageUrl?: string) => void;
  sendAdminMessage: (conversationId: string, text: string, imageUrl?: string) => void;
  markConversationReadByAdmin: (conversationId: string) => void;
  totalUnreadChatCount: number;
}

export const DEFAULT_CHAT_CONVERSATIONS: CustomerChatConversation[] = [
  {
    id: 'chat-tanvir',
    customerId: 'usr-1',
    customerName: 'Tanvir Hossain',
    customerPhone: '01712-345678',
    customerEmail: 'tanvir.dhaka@gmail.com',
    customerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    lastMessage: 'Thank you so much! Great service!',
    lastMessageTime: '10:42 AM',
    unreadAdminCount: 1,
    unreadCustomerCount: 0,
    online: true,
    ordersCount: 3,
    totalSpent: 8450,
    messages: [
      {
        id: 'msg-1',
        sender: 'bot',
        senderName: 'RaSa Assistant',
        text: 'Hello! Welcome to RaSa Shop customer support. How can we help you today with orders, tracking, or products?',
        time: '10:30 AM',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: 'msg-2',
        sender: 'customer',
        senderName: 'Tanvir Hossain',
        text: 'Hi, can you tell me if my order #PBD-DH-9281 has been shipped?',
        time: '10:35 AM',
        timestamp: new Date(Date.now() - 2500000).toISOString(),
      },
      {
        id: 'msg-3',
        sender: 'admin',
        senderName: 'RaSa Support (Admin)',
        text: 'Hello Tanvir! Yes, your parcel has been handed over to Pathao courier and will arrive tomorrow.',
        time: '10:38 AM',
        timestamp: new Date(Date.now() - 1500000).toISOString(),
      },
      {
        id: 'msg-4',
        sender: 'customer',
        senderName: 'Tanvir Hossain',
        text: 'Thank you so much! Great service!',
        time: '10:42 AM',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        readByAdmin: false,
      },
    ],
  },
  {
    id: 'chat-nadia',
    customerId: 'usr-2',
    customerName: 'Nadia Sultana',
    customerPhone: '01819-876543',
    customerEmail: 'nadia.ctg@gmail.com',
    customerAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    lastMessage: 'Can I pay using bKash on delivery or cash?',
    lastMessageTime: '09:15 AM',
    unreadAdminCount: 1,
    unreadCustomerCount: 0,
    online: false,
    ordersCount: 1,
    totalSpent: 2850,
    messages: [
      {
        id: 'msg-201',
        sender: 'customer',
        senderName: 'Nadia Sultana',
        text: 'Do you have the Winter Half-Turtleneck sweater in size M?',
        time: '09:10 AM',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        id: 'msg-202',
        sender: 'admin',
        senderName: 'RaSa Support (Admin)',
        text: 'Hello Nadia! Yes, size M is currently in stock in Navy Blue and Black.',
        time: '09:12 AM',
        timestamp: new Date(Date.now() - 6500000).toISOString(),
      },
      {
        id: 'msg-203',
        sender: 'customer',
        senderName: 'Nadia Sultana',
        text: 'Can I pay using bKash on delivery or cash?',
        time: '09:15 AM',
        timestamp: new Date(Date.now() - 6000000).toISOString(),
        readByAdmin: false,
      },
    ],
  },
  {
    id: 'chat-farhan',
    customerId: 'usr-3',
    customerName: 'Farhan Kabir',
    customerPhone: '01923-456789',
    customerEmail: 'farhan.sylhet@yahoo.com',
    customerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    lastMessage: 'Awesome, placing my order now!',
    lastMessageTime: 'Yesterday',
    unreadAdminCount: 0,
    unreadCustomerCount: 0,
    online: false,
    ordersCount: 2,
    totalSpent: 5120,
    messages: [
      {
        id: 'msg-301',
        sender: 'customer',
        senderName: 'Farhan Kabir',
        text: 'Is there any discount coupon for first time order?',
        time: 'Yesterday',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'msg-302',
        sender: 'admin',
        senderName: 'RaSa Support (Admin)',
        text: 'Hi Farhan! Use coupon code FIRST10 for 10% off your purchase above ৳1000!',
        time: 'Yesterday',
        timestamp: new Date(Date.now() - 85000000).toISOString(),
      },
      {
        id: 'msg-303',
        sender: 'customer',
        senderName: 'Farhan Kabir',
        text: 'Awesome, placing my order now!',
        time: 'Yesterday',
        timestamp: new Date(Date.now() - 84000000).toISOString(),
      },
    ],
  },
  {
    id: 'chat-mim',
    customerId: 'usr-4',
    customerName: 'Nusrat Jahan Mim',
    customerPhone: '01633-987654',
    customerEmail: 'mim.fashion@gmail.com',
    customerAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80',
    lastMessage: 'Yes Nusrat, our express courier covers Sylhet Sadar within 48 hours!',
    lastMessageTime: 'Nov 7',
    unreadAdminCount: 0,
    unreadCustomerCount: 0,
    online: false,
    ordersCount: 4,
    totalSpent: 11200,
    messages: [
      {
        id: 'msg-401',
        sender: 'customer',
        senderName: 'Nusrat Jahan Mim',
        text: 'Are you delivering to Sylhet Sadar within 48 hours?',
        time: 'Nov 7',
        timestamp: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        id: 'msg-402',
        sender: 'admin',
        senderName: 'Admin (RaSa Operations)',
        text: 'Yes Nusrat, our express courier covers Sylhet Sadar within 48 hours!',
        time: 'Nov 7',
        timestamp: new Date(Date.now() - 172000000).toISOString(),
      },
    ],
  },
];


const getInitialPage = (): string => {
  if (typeof window === 'undefined') return 'home';

  // 1. Hash-based routing (#mumin, #products, #product-detail, #product/..., etc.)
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  const hash = rawHash.toLowerCase();
  if (hash === 'mumin') return 'admin';
  if (hash === 'products' || hash === 'shop') return 'products';
  if (
    hash === 'product-detail' ||
    hash === 'customer-reviews' ||
    hash.startsWith('product') ||
    hash.startsWith('order') ||
    hash === 'item'
  ) {
    return 'product-detail';
  }
  if (hash === 'cart') return 'cart';
  if (hash === 'checkout') return 'checkout';
  if (hash === 'account' || hash === 'profile') return 'account';
  if (hash === 'order-tracking' || hash === 'track') return 'order-tracking';
  if (hash === 'order-confirmed') return 'order-confirmed';
  if (hash === 'home') return 'home';

  // 2. Query param routing (?page=mumin, ?page=product-detail, etc.)
  const params = new URLSearchParams(window.location.search);
  const pageParam = params.get('page')?.toLowerCase().trim();
  if (pageParam === 'mumin' || params.has('mumin')) return 'admin';
  if (pageParam === 'product-detail' || pageParam === 'product' || pageParam === 'order') {
    return 'product-detail';
  }
  if (
    pageParam &&
    [
      'products',
      'cart',
      'checkout',
      'account',
      'order-tracking',
      'home',
      'product-detail',
    ].includes(pageParam)
  ) {
    return pageParam;
  }

  // 3. Pathname routing (/mumin, /product/...)
  const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase().trim();
  const segments = cleanPath.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1] || '';
  if (lastSegment === 'mumin') return 'admin';
  if (lastSegment === 'product-detail' || segments.includes('product')) return 'product-detail';

  return 'home';
};

export const DEFAULT_BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'slide-1',
    imageUrl: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1600&q=80',
    title: "Autumn & Winter Men's Half-Turtleneck Knitwear",
    titleBn: "অটাম অ্যান্ড উইন্টার প্রিমিয়াম নিটওয়্যার সোয়েটার",
    subtitle: "Solid Color Casual Slim-Fit · Pure Thermal Combed Knit",
    subtitleBn: "সলিড কালার স্লিম-ফিট · ১০০% থার্মাল কম্বড কটন",
    tag: "SPECIAL OFFER",
    productId: "prod-turtleneck-sweater",
  },
  {
    id: 'slide-2',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80',
    title: "AuraSound Apex 9 Wireless ANC Headphones",
    titleBn: "অরাসাউন্ড এপেক্স ৯ নয়েজ ক্যানসেলিং হেডফোন",
    subtitle: "Active Noise Cancellation up to 45dB · 65H Playback",
    subtitleBn: "হাইব্রিড অ্যাক্টিভ নয়েজ ক্যানসেলেশন ও প্রিমিয়াম অডিও",
    tag: "SPECIAL OFFER",
    productId: "prod-001",
  },
  {
    id: 'slide-3',
    imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1600&q=80',
    title: "Aurora Smart 4K UHD Theater Projector",
    titleBn: "অরোরা স্মার্ট ফোরকে আল্ট্রা সিনেমা প্রজেক্টর",
    subtitle: "3200 ANSI Lumens · Android TV 12 · 200\" Max Screen",
    subtitleBn: "৩২০০ এএনএসআই লুমেনস · অ্যান্ড্রয়েড টিভি ১২ ও সিনেম্যাটিক ভিউ",
    tag: "SPECIAL OFFER",
    productId: "prod-004",
  },
  {
    id: 'slide-4',
    imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1600&q=80',
    title: "Imperial Egyptian Cotton Executive Shirt",
    titleBn: "ইম্পেরিয়াল মিশরীয় কটন এক্সিকিউটিভ শার্ট",
    subtitle: "Handcrafted 120s 2-Ply Giza Cotton · Wrinkle-Resistant",
    subtitleBn: "১২০ এস টু-প্লাই গিজা কটন · রিংকেল ফ্রি ও প্রিমিয়াম লুক",
    tag: "SPECIAL OFFER",
    productId: "prod-003",
  },
];

export const DEFAULT_TOP_CATEGORY_PRODUCTS: TopCategoryProduct[] = [
  {
    id: 'top-cat-1',
    name: 'Stationery',
    nameBn: 'স্টেশনারি',
    price: 550,
    sku: 'STN-1001',
    categorySlug: 'stationery',
    imageUrl: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=300&q=80',
    badge: 'Popular',
  },
  {
    id: 'top-cat-2',
    name: 'T-Shirt',
    nameBn: 'টি-শার্ট',
    price: 550,
    sku: 'MEN-1002',
    categorySlug: 'mens-wear',
    imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=300&q=80',
    badge: 'Trending',
  },
  {
    id: 'top-cat-3',
    name: 'Phone Accessories',
    nameBn: 'ফোন সামগ্রী',
    price: 550,
    sku: 'ELEC-1003',
    categorySlug: 'electronics',
    imageUrl: 'https://images.unsplash.com/photo-1586105251261-72a756497a11?w=300&q=80',
    badge: 'Best Seller',
  },
  {
    id: 'top-cat-4',
    name: 'Sports & Fitness',
    nameBn: 'স্পোর্টস আইটেম',
    price: 50,
    sku: 'SPRT-1004',
    categorySlug: 'home-kitchen',
    imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=300&q=80',
    badge: 'Hot Deal',
  },
  {
    id: 'top-cat-5',
    name: 'Entertainment',
    nameBn: 'গেমিং সামগ্রী',
    price: 60,
    sku: 'ENT-1005',
    categorySlug: 'electronics',
    imageUrl: 'https://images.unsplash.com/photo-1612287232230-05e839e5b225?w=300&q=80',
    badge: 'Special',
  },
  {
    id: 'top-cat-6',
    name: 'Watches & Jewelry',
    nameBn: 'ঘড়ি ও জুয়েলারি',
    price: 550,
    sku: 'WCH-1006',
    categorySlug: 'watches',
    imageUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=300&q=80',
    badge: 'Luxury',
  },
  {
    id: 'top-cat-7',
    name: 'Automotive',
    nameBn: 'অটোমোবাইল পার্টস',
    price: 550,
    sku: 'AUTO-1007',
    categorySlug: 'electronics',
    imageUrl: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=300&q=80',
    badge: 'Imported',
  },
  {
    id: 'top-cat-8',
    name: 'Groceries',
    nameBn: 'গ্রোসারি সামগ্রী',
    price: 550,
    sku: 'GROC-1008',
    categorySlug: 'home-kitchen',
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300&q=80',
    badge: 'Fresh',
  },
  {
    id: 'top-cat-9',
    name: 'Outdoor Gear',
    nameBn: 'আউটডোর ট্রাভেল',
    price: 350,
    sku: 'BAG-1009',
    categorySlug: 'bags',
    imageUrl: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=300&q=80',
    badge: 'Durable',
  },
  {
    id: 'top-cat-10',
    name: 'Electronics',
    nameBn: 'ইলেকট্রনিক্স',
    price: 450,
    sku: 'ELEC-1010',
    categorySlug: 'electronics',
    imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&q=80',
    badge: 'Top Tech',
  },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'COD',
    name: 'Cash on Delivery',
    nameBn: 'ক্যাশ অন ডেলিভারি',
    type: 'cod',
    badgeText: 'CASH ON DELIVERY',
    instructions: 'Pay with cash upon home delivery to the courier agent after verifying your package.',
    instructionsBn: 'প্যাকেজ হাতে পেয়ে দেখে কুরিয়ার প্রতিনিধির কাছে ক্যাশ টাকা পরিশোধ করুন।',
    isActive: true,
  },
  {
    id: 'bKash',
    name: 'bKash Mobile Payment',
    nameBn: 'বিকাশ পেমেন্ট',
    type: 'mobile_banking',
    logoUrl: '/assets/aistudio/Bkash-logo_93663d8e.jpg',
    accountNumber: '01700-112233',
    instructions: '1. Dial *247# or open bKash App\n2. Send Money or Payment to 01700-112233\n3. Enter the TrxID below for verification.',
    instructionsBn: '১. বিকাশ অ্যাপ অথবা *২৪৭# ডায়াল করুন\n২. মার্চেন্ট নম্বর ০১৭০০-১১২২৩৩ এ পেমেন্ট করুন\n৩. ট্রানজেকশন আইডি (TrxID) নিচে দিন।',
    isActive: true,
  },
  {
    id: 'Nagad',
    name: 'Nagad Payment',
    nameBn: 'নগদ পেমেন্ট',
    type: 'mobile_banking',
    logoUrl: '/assets/aistudio/____0d121bbc.png',
    accountNumber: '01700-112233',
    instructions: '1. Dial *167# or open Nagad App\n2. Send Money or Payment to 01700-112233\n3. Enter the TrxID below for verification.',
    instructionsBn: '১. নগদ অ্যাপ অথবা *১৬৭# ডায়াল করুন\n২. মার্চেন্ট নম্বর ০১৭০০-১১২২৩৩ এ পেমেন্ট করুন\n৩. ট্রানজেকশন আইডি (TrxID) নিচে দিন।',
    isActive: true,
  },
  {
    id: 'Rocket',
    name: 'Rocket (DBBL)',
    nameBn: 'রকেট পেমেন্ট',
    type: 'mobile_banking',
    logoUrl: '',
    accountNumber: '01700-112233-0',
    instructions: '1. Dial *322# or open Rocket App\n2. Merchant Payment to DBBL Biller: 01700-112233-0\n3. Enter the TrxID below for verification.',
    instructionsBn: '১. রকেট অ্যাপ অথবা *৩২২# ডায়াল করুন\n২. বিলার নম্বর ০১৭০০-১১২২৩৩-০ এ পেমেন্ট করুন\n৩. ট্রানজেকশন আইডি (TrxID) নিচে দিন।',
    isActive: true,
  },
];

export const DEFAULT_SOCIAL_MEDIA_LINKS: SocialMediaLink[] = [
  {
    id: 'soc-fb',
    platform: 'facebook',
    label: 'Facebook',
    url: 'https://facebook.com',
    isActive: true,
  },
  {
    id: 'soc-yt',
    platform: 'youtube',
    label: 'YouTube',
    url: 'https://youtube.com',
    isActive: true,
  },
  {
    id: 'soc-li',
    platform: 'linkedin',
    label: 'LinkedIn',
    url: 'https://linkedin.com',
    isActive: true,
  },
  {
    id: 'soc-ig',
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://instagram.com',
    isActive: true,
  },
  {
    id: 'soc-msg',
    platform: 'messenger',
    label: 'Messenger',
    url: 'https://m.me',
    isActive: true,
  },
  {
    id: 'soc-wa',
    platform: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/8801400433260',
    isActive: true,
  },
  {
    id: 'soc-tg',
    platform: 'telegram',
    label: 'Telegram',
    url: 'https://t.me',
    isActive: true,
  },
  {
    id: 'soc-tw',
    platform: 'twitter',
    label: 'Twitter',
    url: 'https://twitter.com',
    isActive: true,
  },
];

const NEW_RASA_LOGO_PATH = '/assets/aistudio/RaSa-Shop-Logo_1b3628b6.png';
const LEGACY_RASA_LOGO_PATH = '/assets/aistudio/RaSa-Shop-Logo_2cdc4615.png';
const CACHED_WEBSITE_LOGO_KEY = 'rasa_cached_website_logo';
const CACHED_FOOTER_LOGO_KEY = 'rasa_cached_footer_logo';

const isDisallowedBundledLogo = (value?: string | null): boolean => {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    trimmed === LEGACY_RASA_LOGO_PATH ||
    trimmed === NEW_RASA_LOGO_PATH ||
    trimmed.endsWith('/assets/aistudio/RaSa-Shop-Logo_2cdc4615.png') ||
    trimmed.endsWith('/assets/aistudio/RaSa-Shop-Logo_1b3628b6.png')
  );
};

const readCachedLogo = (key: string): string => {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(key) || '';
    return isDisallowedBundledLogo(raw) ? '' : raw;
  } catch {
    return '';
  }
};

const writeCachedLogo = (key: string, value?: string | null): void => {
  if (typeof window === 'undefined') return;
  try {
    if (!value || isDisallowedBundledLogo(value)) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
};

const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  websiteLogo: '',
  websiteLogoText: 'RaSa Shop',
  footerLogo: '',
  footerLogoText: 'RaSa Shop',
  paymentMethods: DEFAULT_PAYMENT_METHODS,
  socialMediaLinks: DEFAULT_SOCIAL_MEDIA_LINKS,
  insideDhakaDelivery: DELIVERY_RATES.insideDhaka,
  outsideDhakaDelivery: DELIVERY_RATES.outsideDhaka,
  freeShippingThreshold: DELIVERY_RATES.freeShippingThreshold,
  announcementEn: 'Direct Factory Import · Doorstep Delivery Across Bangladesh · 3-Day Easy Return',
  announcementBn: 'সরাসরি ফ্যাক্টরি ইমপোর্ট · সমগ্র বাংলাদেশে দ্রুত হোম ডেলিভারি · ৩ দিনের সহজ রিটার্ন',
  hotline: '+880 1700-112233',
  heroBannerImage: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1600&q=80',
  heroBannerButtonText: 'Offer Collections',
  heroBannerButtonTextBn: 'অফার কালেকশনস',
  heroBannerButtonUrl: 'special-offers',
  bannerSlides: DEFAULT_BANNER_SLIDES,
  specialOfferProductIds: ['prod-turtleneck-sweater', 'prod-001', 'prod-004', 'prod-003', 'prod-002', 'prod-005'],
  socialLinks: {
    facebook: 'https://facebook.com',
    youtube: 'https://youtube.com',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    messenger: 'https://m.me',
    whatsapp: 'https://wa.me/8801400433260',
    telegram: 'https://t.me',
    twitter: 'https://twitter.com',
  },
  footerEmail: 'rasashop@gmail.com',
  footerPhone: '+8801400433260',
  footerAddressEn: 'Central Road, Dhanmondi, Dhaka-1205',
  footerAddressBn: 'সেন্ট্রাল রোড, ধানমন্ডি, ঢাকা-১২০৫',
  getAppUrl: '',
  mobileAppUrl: 'https://play.google.com/store',
};

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Language
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('probaho_lang') as Language) || 'en';
  });

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const next = prev === 'en' ? 'bn' : 'en';
      localStorage.setItem('probaho_lang', next);
      return next;
    });
  };

  // 1b. Theme Mode (Light / Deep Monochromatic Dark)
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('rasa_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem('rasa_theme', mode);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('rasa_theme', next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  // 2. Navigation with URL Hash & Query Synchronization
  const [activePage, setActivePageState] = useState<string>(getInitialPage);
  const [homeResetKey, setHomeResetKey] = useState<number>(0);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (rawHash.startsWith('product/')) {
        return rawHash.replace(/^product\/?/, '').trim();
      }
    }
    return 'autumn-winter-half-turtleneck-mens-sweater-knitwear';
  });
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedSubcategorySlug, setSelectedSubcategorySlug] = useState<string | null>(null);

  const setActivePage = (page: string) => {
    if (page !== 'checkout') {
      setBuyNowItems([]);
      setBuyNowCoupon(null);
    }
    setActivePageState(page);
    try {
      if (page === 'home') {
        const currentPath = window.location.pathname.replace(/\/+$/, '');
        const strippedPath = currentPath.toLowerCase().endsWith('/mumin')
          ? `${currentPath.slice(0, -'/mumin'.length) || '/'}`
          : window.location.pathname;
        if (window.location.hash || strippedPath !== window.location.pathname) {
          history.pushState(null, '', strippedPath + window.location.search);
        }
      } else if (page === 'product-detail') {
        window.location.hash = selectedProductSlug ? `#product/${selectedProductSlug}` : '#product-detail';
      } else if (page === 'admin') {
        window.location.hash = '#mumin';
      } else {
        window.location.hash = `#${page}`;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Listen to browser URL changes (hashchange, back/forward)
  useEffect(() => {
    const handleUrlChange = () => {
      const pageFromUrl = getInitialPage();
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
      if (rawHash.toLowerCase() === 'customer-reviews') {
        return;
      }
      if (rawHash.startsWith('product/')) {
        const slug = rawHash.replace(/^product\/?/, '').trim();
        if (slug) {
          setSelectedProductSlug(slug);
        }
      }
      if (pageFromUrl !== 'checkout') {
        setBuyNowItems([]);
        setBuyNowCoupon(null);
      }
      setActivePageState((current) => {
        if (current !== pageFromUrl) {
          return pageFromUrl;
        }
        return current;
      });
    };

    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);
    return () => {
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, []);

  // 2b. Product Click Location Tracking (Connecting where clicked -> Shopping Bag option)
  const [lastProductClickLocation, setLastProductClickLocation] = useState<ProductClickLocation | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('probaho_last_product_location');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return null;
  });

  const [productLocationMap, setProductLocationMap] = useState<
    Record<string, { location: string; locationBn: string; sectionId?: string }>
  >(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('probaho_product_location_map');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return {};
  });

  const recordProductClickLocation = (
    product: Product | { id: string; name: string; nameBn?: string; slug: string },
    location: string,
    locationBn: string,
    sectionId?: string
  ) => {
    const clickData: ProductClickLocation = {
      productId: product.id,
      productName: product.name,
      productNameBn: product.nameBn || product.name,
      slug: product.slug,
      location,
      locationBn,
      sectionId,
      timestamp: Date.now(),
    };
    setLastProductClickLocation(clickData);
    setProductLocationMap((prev) => {
      const updated = {
        ...prev,
        [product.id]: { location, locationBn, sectionId },
        [product.slug]: { location, locationBn, sectionId },
      };
      try {
        localStorage.setItem('probaho_product_location_map', JSON.stringify(updated));
        localStorage.setItem('probaho_last_product_location', JSON.stringify(clickData));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const scrollToProductSection = (sectionId?: string) => {
    setIsCartOpen(false);
    setActivePageState('home');
    if (typeof window !== 'undefined') {
      if (window.location.hash) {
        try {
          history.pushState(null, '', window.location.pathname + window.location.search);
        } catch (e) {
          console.error(e);
        }
      }
      if (sectionId) {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('ring-4', 'ring-blue-500', 'ring-offset-2', 'transition-all', 'duration-500');
            setTimeout(() => {
              el.classList.remove('ring-4', 'ring-blue-500', 'ring-offset-2');
            }, 3000);
          }
        }, 150);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // 2c. Global Drawers / Modals accessible across navigation
  const [isSpecialOfferPanelOpen, setIsSpecialOfferPanelOpen] = useState(false);
  const openSpecialOfferPanel = () => setIsSpecialOfferPanelOpen(true);
  const closeSpecialOfferPanel = () => setIsSpecialOfferPanelOpen(false);

  const [isTopCategoryPanelOpen, setIsTopCategoryPanelOpen] = useState(false);
  const openTopCategoryPanel = () => setIsTopCategoryPanelOpen(true);
  const closeTopCategoryPanel = () => setIsTopCategoryPanelOpen(false);

  // 2d. Navigation origin tracking for back button (preserves exact place, menu state, and scroll position)
  const [lastProductNavigationOrigin, setLastProductNavigationOrigin] = useState<ProductNavigationOrigin | null>(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#product/')) {
      const saved = localStorage.getItem('probaho_last_nav_origin');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }
    return null;
  });

  const navigateToProduct = (
    slug: string,
    sourceLocation?: string,
    sourceLocationBn?: string,
    sectionId?: string,
    navigationMeta?: {
      fromMenu?: boolean;
      menuCategorySlug?: string;
      menuSubcategorySlug?: string;
      categorySlug?: string;
      subcategorySlug?: string;
      fromTopCategory?: boolean;
      fromTopCategoryPanel?: boolean;
      fromSpecialOfferPanel?: boolean;
      topCategoryId?: string;
      elementId?: string;
      productId?: string;
    }
  ) => {
    const prod = products.find((p) => p.slug === slug || p.id === slug);
    const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const isFromMenu = Boolean(navigationMeta?.fromMenu);
    const isFromTopCategory = Boolean(navigationMeta?.fromTopCategory);
    const isFromTopCategoryPanel = Boolean(navigationMeta?.fromTopCategoryPanel);
    const isFromSpecialOfferPanel = Boolean(navigationMeta?.fromSpecialOfferPanel);

    const activeCat =
      navigationMeta?.categorySlug ||
      navigationMeta?.menuCategorySlug ||
      selectedCategorySlug ||
      (sectionId === 'section-category-view' || sectionId?.includes('baby-items')
        ? (prod?.category || 'baby-items')
        : null);

    const activeSub =
      navigationMeta?.subcategorySlug ||
      navigationMeta?.menuSubcategorySlug ||
      selectedSubcategorySlug;

    const calculatedElementId =
      navigationMeta?.elementId ||
      (prod ? `product-card-${prod.id}` : undefined) ||
      (navigationMeta?.topCategoryId ? `top-cat-home-item-${navigationMeta.topCategoryId}` : undefined);

    const calculatedSectionId =
      sectionId ||
      (isFromTopCategory ? 'section-top-category-products' : undefined) ||
      (isFromSpecialOfferPanel ? 'section-banner-offer-button' : undefined) ||
      (prod ? `product-card-${prod.id}` : undefined);

    const origin: ProductNavigationOrigin = {
      page: activePage === 'product-detail' ? (lastProductNavigationOrigin?.page || 'home') : activePage,
      categorySlug: activeCat || null,
      subcategorySlug: activeSub || null,
      scrollY: currentScrollY,
      fromMenu: isFromMenu,
      menuItemKey: navigationMeta?.menuSubcategorySlug
        ? `menu-sub-${navigationMeta?.menuCategorySlug || activeCat}-${navigationMeta.menuSubcategorySlug}`
        : (navigationMeta?.menuCategorySlug || activeCat)
        ? `menu-cat-${navigationMeta?.menuCategorySlug || activeCat}`
        : undefined,
      fromTopCategory: isFromTopCategory,
      fromTopCategoryPanel: isFromTopCategoryPanel,
      fromSpecialOfferPanel: isFromSpecialOfferPanel,
      topCategoryId: navigationMeta?.topCategoryId,
      elementId: calculatedElementId,
      sectionId: calculatedSectionId,
      productCardId: prod ? `product-card-${prod.id}` : undefined,
      productSlug: slug,
      productId: prod?.id,
    };

    setLastProductNavigationOrigin(origin);
    try {
      localStorage.setItem('probaho_last_nav_origin', JSON.stringify(origin));
    } catch (e) {
      console.error(e);
    }

    if (prod && sourceLocation) {
      recordProductClickLocation(
        prod,
        sourceLocation,
        sourceLocationBn || sourceLocation,
        calculatedSectionId
      );
    } else if (prod && !sourceLocation) {
      const loc = isFromMenu
        ? `Menu · ${navigationMeta?.menuCategorySlug || prod.category || 'Categories'}`
        : isFromTopCategory
        ? 'Home Page · Top Category Product'
        : isFromSpecialOfferPanel
        ? 'Offer Collections'
        : `Home Page · ${prod.category || 'Catalog'}`;
      const locBn = isFromMenu
        ? `মেনু · ${navigationMeta?.menuCategorySlug || prod.categoryBn || 'ক্যাটাগরি'}`
        : isFromTopCategory
        ? 'হোম পেজ · টপ ক্যাটাগরি প্রোডাক্ট'
        : isFromSpecialOfferPanel
        ? 'অফার কালেকশনস'
        : `হোম পেজ · ${prod.categoryBn || 'ক্যাটালগ'}`;
      recordProductClickLocation(prod, loc, locBn, calculatedSectionId);
    }

    setSelectedProductSlug(slug);
    setActivePageState('product-detail');
    try {
      window.location.hash = `#product/${slug}`;
    } catch (e) {
      console.error(e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBackFromProduct = () => {
    let origin = lastProductNavigationOrigin;
    if (!origin && typeof window !== 'undefined') {
      const saved = localStorage.getItem('probaho_last_nav_origin');
      if (saved) {
        try {
          origin = JSON.parse(saved);
        } catch (e) {
          console.error(e);
        }
      }
    }

    if (!origin) {
      navigateToHome();
      return;
    }

    const targetPage = origin.page || 'home';
    const targetCategory = origin.categorySlug;
    const targetSubcategory = origin.subcategorySlug;
    const targetScrollY = origin.scrollY || 0;
    const targetCardId = origin.productCardId;
    const targetSectionId = origin.sectionId;
    const isFromMenu = origin.fromMenu;
    const targetMenuItemKey = origin.menuItemKey;
    const targetProductSlug = origin.productSlug;
    const isFromSpecialOffer = origin.fromSpecialOfferPanel;
    const isFromTopCategoryPanel = origin.fromTopCategoryPanel;
    const isFromTopCategory = origin.fromTopCategory;
    const targetElementId = origin.elementId;
    const targetTopCategoryId = origin.topCategoryId;

    // 1. Re-open modal panel if user originally clicked from inside Top Category or Offer Collections panel
    if (isFromSpecialOffer) {
      setIsSpecialOfferPanelOpen(true);
    } else if (isFromTopCategoryPanel) {
      setIsTopCategoryPanelOpen(true);
    }

    // 2. Restore previous page and active category & subcategory state
    setSelectedCategorySlug(targetCategory || null);
    setSelectedSubcategorySlug(targetSubcategory || null);

    if (targetPage === 'products') {
      setActivePageState('products');
      try {
        window.location.hash = targetCategory ? `#products/${targetCategory}` : '#products';
      } catch (e) {}
    } else {
      setActivePageState(targetPage);
      try {
        if (window.location.hash) {
          history.pushState(null, '', window.location.pathname + window.location.search);
        }
      } catch (e) {}
    }

    // 3. Retry loop: poll DOM every 60ms (up to 30 times = 1.8 seconds) to scroll to exact element as soon as it mounts
    let attempts = 0;
    const maxAttempts = 30;
    const retryInterval = setInterval(() => {
      attempts++;
      let targetEl: HTMLElement | null = null;

      // Special offer and top category panels: check panel items first
      if (isFromSpecialOffer || isFromTopCategoryPanel) {
        if (targetElementId) targetEl = document.getElementById(targetElementId);
        if (!targetEl && targetTopCategoryId) {
          targetEl = document.getElementById(`top-cat-modal-item-${targetTopCategoryId}`);
        }
        if (!targetEl && targetCardId) targetEl = document.getElementById(targetCardId);
      } else {
        // Standard shelf or category grid (e.g. Baby Items): find product card first
        if (targetCardId) targetEl = document.getElementById(targetCardId);
        if (!targetEl && targetElementId) targetEl = document.getElementById(targetElementId);
        if (!targetEl && targetProductSlug) {
          targetEl = document.querySelector(`[data-product-slug="${targetProductSlug}"]`) as HTMLElement;
        }
        if (!targetEl && isFromMenu && targetMenuItemKey) {
          targetEl = document.getElementById(targetMenuItemKey);
        }
        if (!targetEl && targetSectionId) {
          targetEl = document.getElementById(targetSectionId);
        }
      }

      if (targetEl) {
        clearInterval(retryInterval);
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add(
          'ring-4',
          'ring-blue-500',
          'ring-offset-4',
          'shadow-2xl',
          'scale-[1.02]',
          'transition-all',
          'duration-500'
        );
        setTimeout(() => {
          targetEl?.classList.remove(
            'ring-4',
            'ring-blue-500',
            'ring-offset-4',
            'shadow-2xl',
            'scale-[1.02]'
          );
        }, 3500);

        // If from menu, also highlight the menu item
        if (isFromMenu && targetMenuItemKey) {
          const menuEl = document.getElementById(targetMenuItemKey);
          if (menuEl) {
            menuEl.classList.add('bg-blue-100', 'text-blue-700', 'font-bold');
            setTimeout(() => {
              menuEl?.classList.remove('bg-blue-100');
            }, 3000);
          }
        }
      } else if (attempts >= maxAttempts) {
        clearInterval(retryInterval);
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
    }, 60);
  };

  const navigateToCategory = (slug: string | null) => {
    setSelectedCategorySlug(slug);
    setSelectedSubcategorySlug(null);
    setActivePage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSubcategory = (categorySlug: string, subcategorySlug: string) => {
    setSelectedCategorySlug(categorySlug);
    setSelectedSubcategorySlug(subcategorySlug);
    setActivePage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToHome = () => {
    setSelectedCategorySlug(null);
    setSelectedSubcategorySlug(null);
    setSelectedProductSlug(null);
    setSearchQuery('');
    setLastProductNavigationOrigin(null);
    setIsSpecialOfferPanelOpen(false);
    setIsTopCategoryPanelOpen(false);
    try {
      localStorage.removeItem('probaho_last_nav_origin');
    } catch (e) {
      console.error(e);
    }
    setHomeResetKey((prev) => prev + 1);
    setActivePageState('home');
    try {
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname + window.location.search);
      }
    } catch (e) {
      console.error(e);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isAdminVerified, setIsAdminVerified] = useState<boolean>(false);
  const [authRefreshTick, setAuthRefreshTick] = useState<number>(0);
  const [firestoreSyncError, setFirestoreSyncError] = useState<string | null>(null);
  const clearFirestoreSyncError = () => setFirestoreSyncError(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const clearSessionNotice = () => setSessionNotice(null);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const cartHydratedFromFirestoreRef = useRef(false);
  const wishlistHydratedFromFirestoreRef = useRef(false);

  const reportSyncError = (err: unknown, fallback: string) => {
    const msg = extractFriendlyFirestoreError(err, fallback);
    setFirestoreSyncError(msg);
  };

  // 3. Products & Categories (Firestore backed with initial storefront fallback)
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);

  const addSubcategory = (categorySlug: string, name: string, nameBn: string, iconUrl?: string) => {
    if (!isAdminVerified) return;
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!slug) return;
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.slug !== categorySlug) return cat;
        if (cat.subcategories.some((s) => s.slug === slug)) return cat;
        const updatedCat: Category = {
          ...cat,
          subcategories: [
            ...cat.subcategories,
            {
              id: `sub-${Date.now()}`,
              name: name.trim(),
              nameBn: nameBn.trim() || name.trim(),
              slug,
              ...(iconUrl ? { iconUrl } : {}),
              isActive: true,
              sortOrder: cat.subcategories.length,
              productCount: 0,
            },
          ],
        };
        if (isAdminVerified) {
          void upsertCategoryInFirestore(updatedCat).catch((e) =>
            reportSyncError(e, 'Failed to save subcategory.')
          );
        }
        return updatedCat;
      })
    );
  };

  const updateSubcategory = (
    categoryId: string,
    subId: string,
    updates: Partial<Subcategory>
  ) => {
    if (!isAdminVerified) return;
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const nextSubs = (cat.subcategories || []).map((sub) => {
          if (sub.id !== subId) return sub;
          const nextSub: Subcategory = {
            ...sub,
            ...updates,
          };
          if ('iconUrl' in updates && !updates.iconUrl) {
            delete nextSub.iconUrl;
          }
          return nextSub;
        });
        const updatedCat: Category = {
          ...cat,
          subcategories: nextSubs,
        };
        void upsertCategoryInFirestore(updatedCat).catch((e) =>
          reportSyncError(e, 'Failed to update sub-menu in Firestore.')
        );
        return updatedCat;
      })
    );
  };

  const deleteSubcategory = (categoryId: string, subId: string) => {
    if (!isAdminVerified) return;
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const updatedCat: Category = {
          ...cat,
          subcategories: (cat.subcategories || []).filter((sub) => sub.id !== subId),
        };
        void upsertCategoryInFirestore(updatedCat).catch((e) =>
          reportSyncError(e, 'Failed to delete sub-menu from Firestore.')
        );
        return updatedCat;
      })
    );
  };

  const toggleSubcategoryActive = (categoryId: string, subId: string) => {
    if (!isAdminVerified) return;
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const updatedCat: Category = {
          ...cat,
          subcategories: (cat.subcategories || []).map((sub) =>
            sub.id === subId
              ? { ...sub, isActive: sub.isActive === false ? true : false }
              : sub
          ),
        };
        void upsertCategoryInFirestore(updatedCat).catch((e) =>
          reportSyncError(e, 'Failed to update sub-menu status in Firestore.')
        );
        return updatedCat;
      })
    );
  };

  const moveSubcategory = (
    categoryId: string,
    subId: string,
    direction: 'prev' | 'next'
  ) => {
    if (!isAdminVerified) return;
    const parentCat = categories.find((c) => c.id === categoryId);
    if (!parentCat || !Array.isArray(parentCat.subcategories)) return;
    const currentIndex = parentCat.subcategories.findIndex((s) => s.id === subId);
    if (currentIndex === -1) return;
    const targetIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= parentCat.subcategories.length) return;

    const reorderedSubs = [...parentCat.subcategories];
    const [moved] = reorderedSubs.splice(currentIndex, 1);
    reorderedSubs.splice(targetIndex, 0, moved);
    const indexedSubs = reorderedSubs.map((sub, idx) => ({
      ...sub,
      sortOrder: idx,
    }));

    const updatedCat: Category = {
      ...parentCat,
      subcategories: indexedSubs,
    };

    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? updatedCat : c))
    );

    void upsertCategoryInFirestore(updatedCat).catch((e) =>
      reportSyncError(e, 'Failed to save sub-menu order to Firestore.')
    );
  };

  const addProduct = (prodData: Omit<Product, 'id'>): string | undefined => {
    if (!isAdminVerified) return undefined;
    const newProduct: Product = {
      ...prodData,
      id: `prod-${Date.now()}`,
    };
    setProducts((prev) => [newProduct, ...prev]);
    void upsertProductInFirestore(newProduct, true).catch((e) =>
      reportSyncError(e, 'Failed to save product to Firestore.')
    );
    return newProduct.id;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    const existingProduct = products.find((p) => p.id === id);
    const mergeProduct = (base: Product): Product => {
      const merged = { ...base, ...updates } as Record<string, unknown>;
      for (const key of Object.keys(updates)) {
        if (updates[key as keyof Product] === undefined) {
          delete merged[key];
        }
      }
      return merged as unknown as Product;
    };
    const nextProd = existingProduct ? mergeProduct(existingProduct) : null;
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? mergeProduct(p) : p))
    );
    if (isAdminVerified && nextProd) {
      void upsertProductInFirestore(nextProd, false).catch((e) =>
        reportSyncError(e, 'Failed to update product in Firestore.')
      );
    }

    if (
      existingProduct &&
      updates.discountPrice !== undefined &&
      updates.discountPrice < existingProduct.discountPrice
    ) {
      const sub = priceAlerts.find((a) => a.productId === id);
      const meetsTarget =
        sub && (!sub.targetPrice || updates.discountPrice <= sub.targetPrice);
      if (meetsTarget) {
        const dropAmount = existingProduct.discountPrice - updates.discountPrice;
        const priceDropNotif: OrderNotification = {
          id: `notif-price-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          userId: firebaseUser?.uid,
          type: 'price-drop',
          orderId: `price-${existingProduct.id}`,
          orderNumber: 'PRICE-DROP',
          productId: existingProduct.id,
          productSlug: existingProduct.slug,
          newStatus: 'Confirmed',
          oldPrice: existingProduct.discountPrice,
          newPrice: updates.discountPrice,
          title: `Price Dropped on ${existingProduct.name}!`,
          message: `Good news! Price dropped by ৳${dropAmount.toFixed(0)} — now ৳${updates.discountPrice.toFixed(0)} (down from ৳${existingProduct.discountPrice.toFixed(0)}).`,
          timestamp: new Date().toISOString(),
          read: false,
        };
        setNotifications((prev) => [priceDropNotif, ...prev]);
        setActiveRealtimeAlert(priceDropNotif);
        if (firebaseUser) {
          void createNotificationInFirestore(priceDropNotif, firebaseUser.uid).catch(() => undefined);
        }
      }
    }
  };

  const deleteProduct = (id: string) => {
    if (!isAdminVerified) return;
    const safeId = sanitizeDocId(id, 'prod');
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setReviews((prev) => {
      const removed = prev.filter((r) => r.productId === id || r.productId === safeId);
      removed.forEach((r) => deletedReviewIdsRef.current.add(r.id));
      return prev.filter((r) => r.productId !== id && r.productId !== safeId);
    });
    setAdminSettings((prev) => {
      const currentOffers = prev.specialOfferProductIds || [];
      if (!currentOffers.includes(id) && !currentOffers.includes(safeId)) {
        return prev;
      }
      return {
        ...prev,
        specialOfferProductIds: currentOffers.filter((pid) => pid !== id && pid !== safeId),
      };
    });
    void deleteProductFromFirestore(id).catch((e) =>
      reportSyncError(e, 'Failed to delete product from Firestore.')
    );
  };

  const addCategory = (catData: Omit<Category, 'id'>) => {
    if (!isAdminVerified) return;
    const maxSortOrder = categories.reduce(
      (max, c, idx) =>
        Math.max(
          max,
          typeof c.sortOrder === 'number' && Number.isFinite(c.sortOrder)
            ? c.sortOrder
            : idx
        ),
      -1
    );
    const newCat: Category = {
      ...catData,
      isActive: catData.isActive !== false,
      sortOrder: maxSortOrder + 1,
      id: sanitizeDocId(catData.slug || `cat-${Date.now()}`, 'cat'),
    };
    setCategories((prev) => [...prev, newCat]);
    void upsertCategoryInFirestore(newCat).catch((e) =>
      reportSyncError(e, 'Failed to save category to Firestore.')
    );
  };

  const updateCategory = (id: string, updates: Partial<Category>) => {
    if (!isAdminVerified) return;
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextCat: Category = { ...c, ...updates };
        if ('iconUrl' in updates && !updates.iconUrl) {
          delete nextCat.iconUrl;
        }
        void upsertCategoryInFirestore(nextCat).catch((e) =>
          reportSyncError(e, 'Failed to update category in Firestore.')
        );
        return nextCat;
      })
    );
  };

  const deleteCategory = (id: string) => {
    if (!isAdminVerified) return;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    void deleteCategoryFromFirestore(id).catch((e) =>
      reportSyncError(e, 'Failed to delete category from Firestore.')
    );
  };

  const toggleCategoryActive = (id: string) => {
    if (!isAdminVerified) return;
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextCat: Category = {
          ...c,
          isActive: c.isActive === false ? true : false,
        };
        void upsertCategoryInFirestore(nextCat).catch((e) =>
          reportSyncError(e, 'Failed to update menu status in Firestore.')
        );
        return nextCat;
      })
    );
  };

  const moveCategory = (id: string, direction: 'prev' | 'next') => {
    if (!isAdminVerified) return;
    const currentIndex = categories.findIndex((c) => c.id === id);
    if (currentIndex === -1) return;
    const targetIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const prevSortOrders = new Map(
      categories.map((c) => [c.id, c.sortOrder])
    );
    const reordered = [...categories];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const indexed = reordered.map((cat, idx) => ({
      ...cat,
      sortOrder: idx,
    }));

    setCategories(indexed);

    const changedCats = indexed.filter(
      (cat) => prevSortOrders.get(cat.id) !== cat.sortOrder
    );
    for (const changedCat of changedCats) {
      void upsertCategoryInFirestore(changedCat).catch((e) =>
        reportSyncError(e, 'Failed to save menu order to Firestore.')
      );
    }
  };

  // 4. Cart & Calculations
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('probaho_cart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const [buyNowItems, setBuyNowItems] = useState<CartItem[]>([]);
  const [buyNowCoupon, setBuyNowCoupon] = useState<Coupon | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Dhaka Metro');

  const startBuyNowCheckout = (items: CartItem[], initialCoupon?: Coupon | null) => {
    if (!items || items.length === 0) return;
    setBuyNowItems(items);
    setBuyNowCoupon(initialCoupon || null);
    setIsCartOpen(false);
    setActivePageState('checkout');
    try {
      window.location.hash = '#checkout';
    } catch (e) {
      console.error(e);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const clearBuyNowItems = () => {
    setBuyNowItems([]);
    setBuyNowCoupon(null);
  };

  useEffect(() => {
    try {
      localStorage.setItem('probaho_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
    if (
      firebaseUser &&
      cartHydratedFromFirestoreRef.current &&
      auth.currentUser?.uid === firebaseUser.uid
    ) {
      void saveUserCart(firebaseUser.uid, cart).catch((e) =>
        reportSyncError(e, 'Could not sync shopping cart to Firestore.')
      );
    }
  }, [cart, firebaseUser]);

  const addToCart = (
    product: Product,
    quantity = 1,
    size?: string,
    color?: ProductColor,
    sourceLocation?: string,
    sourceLocationBn?: string,
    sectionId?: string
  ): {
    added: boolean;
    addedQuantity: number;
    reason?: 'out-of-stock' | 'stock-limit' | 'color-required' | 'size-required';
  } => {
    const liveProduct = products.find((p) => p.id === product.id) || product;
    const resolvedColors = resolveProductColors(liveProduct);

    if (hasMultipleColors(liveProduct) && (!color || !color.name?.trim())) {
      openQuickView(liveProduct);
      return { added: false, addedQuantity: 0, reason: 'color-required' };
    }

    const effectiveColor =
      color || (resolvedColors.length === 1 ? resolvedColors[0] : undefined);
    const availableVariantSizes =
      effectiveColor?.sizes && effectiveColor.sizes.length > 0
        ? effectiveColor.sizes
        : liveProduct.sizes || [];
    if (availableVariantSizes.length > 1 && !size?.trim()) {
      openQuickView(liveProduct);
      return { added: false, addedQuantity: 0, reason: 'size-required' };
    }
    const totalStock = getEffectiveProductStock(liveProduct);
    if (totalStock <= 0) {
      return { added: false, addedQuantity: 0, reason: 'out-of-stock' };
    }

    const requestedQty = Math.max(1, Math.floor(Number(quantity) || 1));
    const maxLineAllowedNow = getMaxQuantityForLine(
      liveProduct,
      cart,
      size,
      effectiveColor?.hex,
      effectiveColor?.name
    );
    const existingNow =
      cart.find(
        (item) =>
          item.product.id === liveProduct.id &&
          item.selectedSize === size &&
          isSameColorVariant(item.selectedColor, effectiveColor?.hex, effectiveColor?.name)
      )?.quantity || 0;
    const remainingAddableNow = Math.max(0, maxLineAllowedNow - existingNow);
    const addedQuantity = Math.min(requestedQty, remainingAddableNow);

    if (addedQuantity <= 0) {
      return { added: false, addedQuantity: 0, reason: 'stock-limit' };
    }

    const recorded = productLocationMap[liveProduct.id] || productLocationMap[liveProduct.slug];
    const loc = sourceLocation || recorded?.location || `Home Page · ${liveProduct.category || 'Catalog'}`;
    const locBn = sourceLocationBn || recorded?.locationBn || `হোম পেজ · ${liveProduct.categoryBn || 'ক্যাটালগ'}`;
    const secId = sectionId || recorded?.sectionId;

    recordProductClickLocation(liveProduct, loc, locBn, secId);

    setCart((prev) => {
      const maxLineAllowed = getMaxQuantityForLine(
        liveProduct,
        prev,
        size,
        effectiveColor?.hex,
        effectiveColor?.name
      );
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === liveProduct.id &&
          item.selectedSize === size &&
          isSameColorVariant(item.selectedColor, effectiveColor?.hex, effectiveColor?.name)
      );

      if (existingIndex > -1) {
        const next = [...prev];
        const currentQty = next[existingIndex].quantity;
        const nextQty = Math.min(maxLineAllowed, currentQty + requestedQty);
        if (nextQty <= currentQty) return prev;
        next[existingIndex] = {
          ...next[existingIndex],
          product: liveProduct,
          quantity: nextQty,
          sourceLocation: next[existingIndex].sourceLocation || loc,
          sourceLocationBn: next[existingIndex].sourceLocationBn || locBn,
          sourceSectionId: next[existingIndex].sourceSectionId || secId,
        };
        return next;
      }

      const clampedNewQty = Math.min(maxLineAllowed, requestedQty);
      if (clampedNewQty <= 0) return prev;
      return [
        ...prev,
        {
          product: liveProduct,
          quantity: clampedNewQty,
          selectedSize: size,
          selectedColor: effectiveColor,
          sourceLocation: loc,
          sourceLocationBn: locBn,
          sourceSectionId: secId,
        },
      ];
    });
    return { added: true, addedQuantity };
  };

  const updateCartQuantity = (
    productId: string,
    quantity: number,
    size?: string,
    colorHex?: string,
    colorName?: string
  ) => {
    if (quantity <= 0) {
      removeFromCart(productId, size, colorHex, colorName);
      return;
    }
    setCart((prev) => {
      const liveProduct = products.find((p) => p.id === productId);
      return prev
        .map((item) => {
          if (
            item.product.id === productId &&
            item.selectedSize === size &&
            isSameColorVariant(item.selectedColor, colorHex, colorName)
          ) {
            const refProduct = liveProduct || item.product;
            const maxAllowed = getMaxQuantityForLine(
              refProduct,
              prev,
              size,
              colorHex,
              colorName || item.selectedColor?.name
            );
            const clampedQty = Math.min(Math.floor(Number(quantity) || 1), maxAllowed);
            return { ...item, product: refProduct, quantity: clampedQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const updateCartItemColor = (
    productId: string,
    size: string | undefined,
    oldColorHex: string | undefined,
    newColor: ProductColor,
    oldColorName?: string
  ) => {
    setCart((prev) => {
      const sourceIdx = prev.findIndex(
        (item) =>
          item.product.id === productId &&
          item.selectedSize === size &&
          isSameColorVariant(item.selectedColor, oldColorHex, oldColorName)
      );
      if (sourceIdx === -1) return prev;
      const sourceItem = prev[sourceIdx];
      const mergeIdx = prev.findIndex(
        (item, idx) =>
          idx !== sourceIdx &&
          item.product.id === productId &&
          item.selectedSize === size &&
          isSameColorVariant(item.selectedColor, newColor.hex, newColor.name)
      );
      if (mergeIdx > -1) {
        const liveProduct = products.find((p) => p.id === productId) || sourceItem.product;
        const maxAllowed = getMaxQuantityForLine(
          liveProduct,
          prev.filter((_, idx) => idx !== sourceIdx),
          size,
          newColor.hex,
          newColor.name
        );
        const mergedQty = Math.min(
          maxAllowed,
          prev[mergeIdx].quantity + sourceItem.quantity
        );
        return prev
          .map((item, idx) =>
            idx === mergeIdx ? { ...item, product: liveProduct, quantity: mergedQty } : item
          )
          .filter((_, idx) => idx !== sourceIdx);
      }
      return prev.map((item, idx) =>
        idx === sourceIdx ? { ...item, selectedColor: newColor } : item
      );
    });
  };

  const removeFromCart = (
    productId: string,
    size?: string,
    colorHex?: string,
    colorName?: string
  ) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.product.id === productId &&
            item.selectedSize === size &&
            isSameColorVariant(item.selectedColor, colorHex, colorName)
          )
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
  };

  // 5. Admin Settings
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() => ({
    ...DEFAULT_ADMIN_SETTINGS,
    websiteLogo: readCachedLogo(CACHED_WEBSITE_LOGO_KEY),
    footerLogo: readCachedLogo(CACHED_FOOTER_LOGO_KEY),
  }));

  const updateAdminSettings = (updates: Partial<AdminSettings>) => {
    if (!isAdminVerified) return;
    if ('websiteLogo' in updates) {
      writeCachedLogo(CACHED_WEBSITE_LOGO_KEY, updates.websiteLogo);
    }
    if ('footerLogo' in updates) {
      writeCachedLogo(CACHED_FOOTER_LOGO_KEY, updates.footerLogo);
    }
    setAdminSettings((prev) => {
      const next = { ...prev, ...updates };
      void saveWebsiteSettingsInFirestore(next as unknown as WebsiteSettingsDoc).catch((e) =>
        reportSyncError(e, 'Failed to save website settings to Firestore.')
      );
      return next;
    });
  };

  const addPaymentMethod = (method: Omit<PaymentMethodConfig, 'id'>) => {
    const newId = `pay-${Date.now()}`;
    const newMethod: PaymentMethodConfig = {
      ...method,
      id: newId,
      isCustom: true,
    };
    const current = adminSettings.paymentMethods || DEFAULT_PAYMENT_METHODS;
    updateAdminSettings({ paymentMethods: [...current, newMethod] });
  };

  const updatePaymentMethod = (id: string, updates: Partial<PaymentMethodConfig>) => {
    const current = adminSettings.paymentMethods || DEFAULT_PAYMENT_METHODS;
    const updated = current.map((m) => (m.id === id ? { ...m, ...updates } : m));
    updateAdminSettings({ paymentMethods: updated });
  };

  const deletePaymentMethod = (id: string) => {
    const current = adminSettings.paymentMethods || DEFAULT_PAYMENT_METHODS;
    const updated = current.filter((m) => m.id !== id);
    updateAdminSettings({ paymentMethods: updated });
  };

  const addSocialMediaLink = (link: Omit<SocialMediaLink, 'id'>) => {
    const newId = `soc-${Date.now()}`;
    const newLink: SocialMediaLink = {
      ...link,
      id: newId,
    };
    const current = adminSettings.socialMediaLinks || DEFAULT_SOCIAL_MEDIA_LINKS;
    updateAdminSettings({ socialMediaLinks: [...current, newLink] });
  };

  const updateSocialMediaLink = (id: string, updates: Partial<SocialMediaLink>) => {
    const current = adminSettings.socialMediaLinks || DEFAULT_SOCIAL_MEDIA_LINKS;
    const updated = current.map((s) => (s.id === id ? { ...s, ...updates } : s));
    updateAdminSettings({ socialMediaLinks: updated });
  };

  const deleteSocialMediaLink = (id: string) => {
    const current = adminSettings.socialMediaLinks || DEFAULT_SOCIAL_MEDIA_LINKS;
    const updated = current.filter((s) => s.id !== id);
    updateAdminSettings({ socialMediaLinks: updated });
  };

  const updateWebsiteLogo = (url: string) => {
    updateAdminSettings({ websiteLogo: url });
  };

  const deleteWebsiteLogo = () => {
    updateAdminSettings({ websiteLogo: '' });
  };

  const updateFooterLogo = (url: string) => {
    updateAdminSettings({ footerLogo: url });
  };

  const deleteFooterLogo = () => {
    updateAdminSettings({ footerLogo: '' });
  };

  // 6. Coupons
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const validateCouponCode = (
    code: string,
    subtotal: number,
    options?: { allowUnselectedQuantity?: boolean }
  ): { success: boolean; message: string; coupon?: Coupon } => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      return { success: false, message: 'Please enter a coupon code.' };
    }
    const found = coupons.find((c) => c.code.toUpperCase() === clean && c.active);
    if (!found) {
      return { success: false, message: 'Invalid or expired promo code.' };
    }
    if (found.expiryDate && new Date(found.expiryDate).getTime() < Date.now() - 86_400_000) {
      return { success: false, message: 'This promo code has expired.' };
    }
    if (options?.allowUnselectedQuantity && subtotal <= 0) {
      return {
        success: true,
        message:
          found.minOrder > 0
            ? `Coupon ${found.code} applied! Select quantity (min ৳${found.minOrder}) for discount.`
            : `Promo code ${found.code} applied successfully!`,
        coupon: found,
      };
    }
    if (subtotal < found.minOrder) {
      return {
        success: false,
        message: `Order subtotal must be at least ৳${found.minOrder} to apply this code.`,
      };
    }
    return {
      success: true,
      message: `Promo code ${found.code} applied successfully!`,
      coupon: found,
    };
  };

  const applyCoupon = (code: string, previewSubtotal?: number) => {
    const effectiveSubtotal =
      previewSubtotal !== undefined ? Math.max(cartSubtotal, previewSubtotal) : cartSubtotal;
    const res = validateCouponCode(code, effectiveSubtotal);
    if (res.success && res.coupon) {
      setAppliedCoupon(res.coupon);
    }
    return { success: res.success, message: res.message };
  };

  const applyBuyNowCoupon = (code: string, subtotal: number) => {
    const res = validateCouponCode(code, subtotal);
    if (res.success && res.coupon) {
      setBuyNowCoupon(res.coupon);
    }
    return { success: res.success, message: res.message };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  const removeBuyNowCoupon = () => {
    setBuyNowCoupon(null);
  };

  const addCoupon = (coupon: Coupon) => {
    if (!isAdminVerified) return;
    const cleanCode = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) return;
    const cleanCoupon: Coupon = { ...coupon, code: cleanCode };
    setCoupons((prev) => [...prev.filter((c) => c.code !== cleanCoupon.code), cleanCoupon]);
    void upsertCouponInFirestore(cleanCoupon).catch((e) =>
      reportSyncError(e, 'Failed to save coupon to Firestore.')
    );
  };

  const updateCoupon = (originalCode: string, updatedCoupon: Coupon) => {
    if (!isAdminVerified) return;
    const prevCode = originalCode.trim().toUpperCase();
    const nextCode = updatedCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!prevCode || !nextCode) return;

    const cleanCoupon: Coupon = { ...updatedCoupon, code: nextCode };
    setCoupons((prev) => {
      const hasPrev = prev.some((c) => c.code.toUpperCase() === prevCode);
      if (!hasPrev) return [...prev.filter((c) => c.code.toUpperCase() !== nextCode), cleanCoupon];
      if (prevCode === nextCode) {
        return prev.map((c) => (c.code.toUpperCase() === prevCode ? cleanCoupon : c));
      }
      // Code renamed: replace original entry and remove any collision
      const nextList: Coupon[] = [];
      let inserted = false;
      for (const c of prev) {
        const upper = c.code.toUpperCase();
        if (upper === prevCode) {
          if (!inserted) {
            nextList.push(cleanCoupon);
            inserted = true;
          }
          continue;
        }
        if (upper === nextCode) continue;
        nextList.push(c);
      }
      if (!inserted) nextList.push(cleanCoupon);
      return nextList;
    });

    if (appliedCoupon?.code.toUpperCase() === prevCode) {
      setAppliedCoupon(cleanCoupon.active ? cleanCoupon : null);
    }
    if (buyNowCoupon?.code.toUpperCase() === prevCode) {
      setBuyNowCoupon(cleanCoupon.active ? cleanCoupon : null);
    }

    if (prevCode === nextCode) {
      void upsertCouponInFirestore(cleanCoupon).catch((e) =>
        reportSyncError(e, 'Failed to update coupon in Firestore.')
      );
    } else {
      void (async () => {
        try {
          await upsertCouponInFirestore(cleanCoupon);
          await deleteCouponFromFirestore(prevCode);
        } catch (e) {
          reportSyncError(e, 'Failed to rename/update coupon in Firestore.');
        }
      })();
    }
  };

  const deleteCoupon = (code: string) => {
    if (!isAdminVerified) return;
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;
    setCoupons((prev) => prev.filter((c) => c.code.toUpperCase() !== cleanCode));
    if (appliedCoupon?.code.toUpperCase() === cleanCode) {
      setAppliedCoupon(null);
    }
    if (buyNowCoupon?.code.toUpperCase() === cleanCode) {
      setBuyNowCoupon(null);
    }
    void deleteCouponFromFirestore(cleanCode).catch((e) =>
      reportSyncError(e, 'Failed to delete coupon from Firestore.')
    );
  };

  const toggleCouponStatus = (code: string) => {
    if (!isAdminVerified) return;
    setCoupons((prev) =>
      prev.map((c) => {
        if (c.code !== code) return c;
        const nextCoupon = { ...c, active: !c.active };
        if (appliedCoupon?.code === code && !nextCoupon.active) {
          setAppliedCoupon(null);
        }
        if (buyNowCoupon?.code === code && !nextCoupon.active) {
          setBuyNowCoupon(null);
        }
        void upsertCouponInFirestore(nextCoupon).catch((e) =>
          reportSyncError(e, 'Failed to update coupon status in Firestore.')
        );
        return nextCoupon;
      })
    );
  };

  // Computed totals
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.discountPrice * item.quantity,
    0
  );

  let cartDiscount = 0;
  if (appliedCoupon && cartSubtotal > 0 && cartSubtotal >= (Number(appliedCoupon.minOrder) || 0)) {
    if (appliedCoupon.discountType === 'percentage') {
      const calculated = Math.round((cartSubtotal * appliedCoupon.value) / 100);
      cartDiscount = appliedCoupon.maxDiscount
        ? Math.min(calculated, appliedCoupon.maxDiscount)
        : calculated;
    } else {
      cartDiscount = Math.min(cartSubtotal, appliedCoupon.value);
    }
  }

  const isDhakaArea =
    selectedDistrict.toLowerCase().includes('dhaka') ||
    selectedDistrict.toLowerCase().includes('gazipur') ||
    selectedDistrict.toLowerCase().includes('narayanganj') ||
    selectedDistrict.toLowerCase().includes('savar') ||
    selectedDistrict.toLowerCase().includes('keraniganj');

  const baseDelivery = isDhakaArea
    ? adminSettings.insideDhakaDelivery
    : adminSettings.outsideDhakaDelivery;

  const cartDeliveryCharge =
    cartSubtotal >= adminSettings.freeShippingThreshold || cartSubtotal === 0 ? 0 : baseDelivery;

  const cartTotal = Math.max(0, cartSubtotal - cartDiscount + cartDeliveryCharge);

  // 7. Wishlist (Persistent User Profile List)
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [activeAccountTab, setActiveAccountTab] = useState<'orders' | 'notifications' | 'cart' | 'wishlist' | 'profile'>('orders');
  const [wishlistToast, setWishlistToast] = useState<{ message: string; productName?: string; isAdded: boolean } | null>(null);

  const dismissWishlistToast = () => setWishlistToast(null);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('probaho_wishlist');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Ignore parse error
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('probaho_wishlist', JSON.stringify(wishlist));
    } catch {
      // Ignore storage error
    }
    if (
      firebaseUser &&
      wishlistHydratedFromFirestoreRef.current &&
      auth.currentUser?.uid === firebaseUser.uid
    ) {
      void saveUserWishlist(firebaseUser.uid, wishlist, {}).catch((e) =>
        reportSyncError(e, 'Could not sync wishlist to Firestore.')
      );
    }
  }, [wishlist, firebaseUser]);

  const toggleWishlist = (productId: string): { added: boolean; message: string } => {
    const isCurrentlyIn = wishlist.includes(productId);
    const prod = products.find((p) => p.id === productId);
    const prodName = prod ? (language === 'bn' ? prod.nameBn : prod.name) : 'Product';

    if (isCurrentlyIn) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      setWishlistToast({
        message: language === 'bn' ? 'উইশলিস্ট থেকে সরানো হয়েছে' : 'Removed from your profile wishlist',
        productName: prodName,
        isAdded: false,
      });
      setTimeout(() => {
        setWishlistToast((curr) => (curr?.productName === prodName ? null : curr));
      }, 4000);
      return {
        added: false,
        message: language === 'bn' ? 'উইশলিস্ট থেকে সরানো হয়েছে' : 'Removed from wishlist',
      };
    } else {
      setWishlist((prev) => [productId, ...prev.filter((id) => id !== productId)]);
      setWishlistToast({
        message: language === 'bn' ? 'প্রোফাইল উইশলিস্টে সেভ করা হয়েছে' : 'Saved to your profile wishlist!',
        productName: prodName,
        isAdded: true,
      });
      setTimeout(() => {
        setWishlistToast((curr) => (curr?.productName === prodName ? null : curr));
      }, 4000);
      return {
        added: true,
        message: language === 'bn' ? 'প্রোফাইল উইশলিস্টে সেভ করা হয়েছে' : 'Saved to wishlist!',
      };
    }
  };

  const addToWishlist = (productId: string): { success: boolean; message: string } => {
    const prod = products.find((p) => p.id === productId);
    const prodName = prod ? (language === 'bn' ? prod.nameBn : prod.name) : 'Product';

    if (wishlist.includes(productId)) {
      setWishlistToast({
        message: language === 'bn' ? 'পণ্যটি ইতিমধ্যে আপনার উইশলিস্টে রয়েছে' : 'Already in your profile wishlist',
        productName: prodName,
        isAdded: true,
      });
      return {
        success: false,
        message: language === 'bn' ? 'ইতিমধ্যে উইশলিস্টে রয়েছে' : 'Already in wishlist',
      };
    }

    setWishlist((prev) => [productId, ...prev]);
    setWishlistToast({
      message: language === 'bn' ? 'প্রোফাইল উইশলিস্টে সেভ করা হয়েছে' : 'Saved to your profile wishlist!',
      productName: prodName,
      isAdded: true,
    });
    setTimeout(() => {
      setWishlistToast((curr) => (curr?.productName === prodName ? null : curr));
    }, 4000);
    return {
      success: true,
      message: language === 'bn' ? 'প্রোফাইল উইশলিস্টে সেভ করা হয়েছে' : 'Saved to profile wishlist!',
    };
  };

  const removeFromWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((id) => id !== productId));
  };

  const clearWishlist = () => {
    setWishlist([]);
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // 8. Compare
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const addToCompare = (product: Product): boolean => {
    if (compareList.some((p) => p.id === product.id)) return true;
    if (compareList.length >= 4) {
      return false; // max 4 items
    }
    setCompareList((prev) => [...prev, product]);
    setIsCompareOpen(true);
    return true;
  };

  const removeFromCompare = (productId: string) => {
    setCompareList((prev) => prev.filter((p) => p.id !== productId));
  };

  const clearCompare = () => {
    setCompareList([]);
  };

  // 9. Quick View
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const openQuickView = (product: Product) => {
    setQuickViewProduct(product);
  };

  const closeQuickView = () => {
    setQuickViewProduct(null);
  };

  // 10. Search & Recent Search History
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('probaho_recent_searches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((q): q is string => typeof q === 'string' && q.trim().length > 0);
        }
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('probaho_recent_searches', JSON.stringify(recentSearches));
    } catch (e) {
      console.error(e);
    }
  }, [recentSearches]);

  const addRecentSearch = (query: string) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      return [cleaned, ...filtered].slice(0, 8);
    });
  };

  const removeRecentSearch = (query: string) => {
    setRecentSearches((prev) =>
      prev.filter((item) => item.toLowerCase() !== query.trim().toLowerCase())
    );
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
  };

  const executeSearch = (query: string) => {
    const trimmed = query.trim();
    setSearchQuery(query);
    if (trimmed) {
      addRecentSearch(trimmed);
    }
    setActivePage('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 11. Orders (Authoritative Firestore Orders + Server-Verified Checkout)
  const [orders, setOrders] = useState<Order[]>([]);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<Order | null>(null);

  const refreshOrders = async () => {
    if (!firebaseUser) {
      setOrders([]);
      return;
    }
    try {
      const [fetched, freshProducts] = await Promise.all([
        isAdminVerified
          ? fetchAllOrdersForAdmin()
          : fetchOrdersForUser(firebaseUser.uid),
        fetchProductsFromFirestore(200).catch(() => []),
      ]);
      setOrders(fetched);
      if (freshProducts.length > 0) {
        setProducts(freshProducts);
      }
    } catch (err) {
      reportSyncError(err, 'Could not refresh orders from Firestore.');
    }
  };

  const refreshCustomers = async () => {
    if (!firebaseUser || !isAdminVerified) return;
    try {
      const fetched = await fetchAllCustomersForAdmin();
      setCustomers(fetched);
    } catch (err) {
      reportSyncError(err, 'Could not load customers from Firestore.');
    }
  };

  const createOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'date'>
  ): Promise<Order> => {
    if (!firebaseUser) {
      setIsAuthModalOpen(true);
      throw new Error('Please sign in or register before confirming your order.');
    }

    const isDirectBuyNowOrder = buyNowItems.length > 0;
    const orderedCartSnapshot = isDirectBuyNowOrder ? [...buyNowItems] : [...cart];

    const newOrder = await placeVerifiedOrderInFirestore({
      customer: orderData.customer,
      cartItems: orderedCartSnapshot,
      paymentMethod: orderData.paymentMethod,
      transactionId: orderData.transactionId,
      couponCode: orderData.couponCode,
      insideDhakaFallback: adminSettings.insideDhakaDelivery,
      outsideDhakaFallback: adminSettings.outsideDhakaDelivery,
      freeShippingFallback: adminSettings.freeShippingThreshold,
    });

    // Immediately decrease product & variant stock levels in local storefront state
    const adjustmentsByProdId: Record<string, StockAdjustmentItem[]> = {};
    for (const cItem of orderedCartSnapshot) {
      const pid = cItem.product.id;
      if (!adjustmentsByProdId[pid]) adjustmentsByProdId[pid] = [];
      adjustmentsByProdId[pid].push({
        productId: pid,
        quantity: cItem.quantity,
        size: cItem.selectedSize,
        colorName: cItem.selectedColor?.name,
        colorHex: cItem.selectedColor?.hex,
      });
    }
    setProducts((prev) =>
      prev.map((prod) => {
        const adjItems = adjustmentsByProdId[prod.id];
        if (!adjItems || adjItems.length === 0) return prod;
        const adjusted = computeProductStockAdjustment(prod, adjItems, 'decrement');
        return {
          ...prod,
          stock: adjusted.stock,
          inStock: adjusted.inStock,
          soldCount: adjusted.soldCount,
          ...(adjusted.sizeVariants ? { sizeVariants: adjusted.sizeVariants } : {}),
          ...(adjusted.colors ? { colors: adjusted.colors } : {}),
        };
      })
    );

    setOrders((prev) => sortOrdersNewestFirst([newOrder, ...prev.filter((o) => o.id !== newOrder.id)]));
    setLastConfirmedOrder(newOrder);
    if (isDirectBuyNowOrder) {
      setBuyNowItems([]);
      setBuyNowCoupon(null);
    } else {
      clearCart();
    }
    // Always clear any applied coupons after placing an order so future orders never auto-apply them
    setAppliedCoupon(null);
    setBuyNowCoupon(null);
    return newOrder;
  };

  // 12. Real-Time Order Notifications System (Firestore-backed per authenticated user)
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  const [activeRealtimeAlert, setActiveRealtimeAlert] = useState<OrderNotification | null>(null);

  useEffect(() => {
    if (activeRealtimeAlert) {
      const timer = setTimeout(() => {
        setActiveRealtimeAlert(null);
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [activeRealtimeAlert]);

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (firebaseUser) {
      void markNotificationReadInFirestore(id).catch(() => undefined);
    }
  };

  const markAllNotificationsAsRead = () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (firebaseUser) {
      unreadIds.forEach((id) => {
        void markNotificationReadInFirestore(id).catch(() => undefined);
      });
    }
  };

  const clearNotifications = () => {
    const idsToDelete = notifications.map((n) => n.id);
    setNotifications([]);
    if (firebaseUser && idsToDelete.length > 0) {
      void deleteNotificationsForUserInFirestore(idsToDelete).catch(() => undefined);
    }
  };

  const dismissActiveAlert = () => {
    setActiveRealtimeAlert(null);
  };

  // 12b. Price Drop Alert Subscriptions
  const [priceAlerts, setPriceAlerts] = useState<PriceDropAlertSubscription[]>(() => {
    try {
      const saved = localStorage.getItem('probaho_price_alerts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('probaho_price_alerts', JSON.stringify(priceAlerts));
    } catch (e) {
      console.error(e);
    }
  }, [priceAlerts]);

  const subscribePriceAlert = (data: {
    product: Product;
    targetPrice?: number;
    contact?: string;
  }): PriceDropAlertSubscription => {
    const newSub: PriceDropAlertSubscription = {
      id: `pa-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      productId: data.product.id,
      productSlug: data.product.slug,
      productName: data.product.name,
      productNameBn: data.product.nameBn,
      productImage: data.product.images[0] || '',
      subscribedPrice: data.product.discountPrice,
      targetPrice: data.targetPrice,
      contact: data.contact?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    setPriceAlerts((prev) => [
      newSub,
      ...prev.filter((item) => item.productId !== data.product.id),
    ]);

    const confirmNotif: OrderNotification = {
      id: `notif-alert-sub-${Date.now()}`,
      type: 'price-drop',
      orderId: `alert-${data.product.id}`,
      orderNumber: 'PRICE-ALERT',
      productId: data.product.id,
      productSlug: data.product.slug,
      newStatus: 'Confirmed',
      title: `Price Alert Active: ${data.product.name}`,
      message: data.targetPrice
        ? `We'll notify you right here via NotificationToast when the price drops to ৳${data.targetPrice.toFixed(0)} or lower.`
        : `We'll notify you right here via NotificationToast as soon as the price drops below ৳${data.product.discountPrice.toFixed(0)}.`,
      timestamp: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [confirmNotif, ...prev]);
    setActiveRealtimeAlert(confirmNotif);

    return newSub;
  };

  const unsubscribePriceAlert = (productId: string) => {
    setPriceAlerts((prev) => prev.filter((item) => item.productId !== productId));
  };

  const hasPriceAlert = (productId: string) => {
    return priceAlerts.some((item) => item.productId === productId);
  };

  const getPriceAlert = (productId: string) => {
    return priceAlerts.find((item) => item.productId === productId);
  };

  const triggerPriceDropAlert = (data: {
    product: Product;
    oldPrice: number;
    newPrice: number;
    title?: string;
    message?: string;
  }) => {
    const dropDiff = Math.max(0, data.oldPrice - data.newPrice);
    const notif: OrderNotification = {
      id: `notif-price-drop-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      type: 'price-drop',
      orderId: `price-${data.product.id}`,
      orderNumber: 'PRICE-DROP',
      productId: data.product.id,
      productSlug: data.product.slug,
      newStatus: 'Confirmed',
      oldPrice: data.oldPrice,
      newPrice: data.newPrice,
      title: data.title || `Price Drop Alert: ${data.product.name}`,
      message:
        data.message ||
        `Price dropped by ৳${dropDiff.toFixed(0)}! Now available at ৳${data.newPrice.toFixed(0)} (was ৳${data.oldPrice.toFixed(0)}).`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    setActiveRealtimeAlert(notif);
    if (firebaseUser) {
      void createNotificationInFirestore(notif, firebaseUser.uid).catch(() => undefined);
    }
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, trackingCode?: string) => {
    if (!isAdminVerified) return;
    const targetOrder = orders.find((ord) => ord.id === orderId);

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          return {
            ...ord,
            status,
            courierDetails: trackingCode
              ? {
                  provider: ord.courierDetails?.provider || 'Pathao Courier BD',
                  estimatedDelivery: ord.courierDetails?.estimatedDelivery || 'In 24-48 Hours',
                  trackingCode,
                }
              : ord.courierDetails,
          };
        }
        return ord;
      })
    );

    if (targetOrder) {
      const wasInactive =
        targetOrder.status === 'Cancelled' || targetOrder.status === 'Returned';
      const willBeInactive = status === 'Cancelled' || status === 'Returned';
      const stockMode: 'restore' | 'decrement' | null =
        !wasInactive && willBeInactive
          ? 'restore'
          : wasInactive && !willBeInactive
            ? 'decrement'
            : null;

      if (stockMode && targetOrder.items.length > 0) {
        const adjByProd: Record<string, StockAdjustmentItem[]> = {};
        for (const item of targetOrder.items) {
          if (!adjByProd[item.productId]) adjByProd[item.productId] = [];
          adjByProd[item.productId].push({
            productId: item.productId,
            quantity: item.quantity,
            size: item.size,
            colorName: item.color,
          });
        }
        setProducts((prev) =>
          prev.map((prod) => {
            const adjItems = adjByProd[prod.id];
            if (!adjItems || adjItems.length === 0) return prod;
            const adjusted = computeProductStockAdjustment(prod, adjItems, stockMode);
            return {
              ...prod,
              stock: adjusted.stock,
              inStock: adjusted.inStock,
              soldCount: adjusted.soldCount,
              ...(adjusted.sizeVariants ? { sizeVariants: adjusted.sizeVariants } : {}),
              ...(adjusted.colors ? { colors: adjusted.colors } : {}),
            };
          })
        );
      }
    }

    if (isAdminVerified && targetOrder) {
      const nextCourier = trackingCode
        ? {
            provider: targetOrder.courierDetails?.provider || 'Pathao Courier BD',
            estimatedDelivery: targetOrder.courierDetails?.estimatedDelivery || 'In 24-48 Hours',
            trackingCode,
          }
        : targetOrder.courierDetails;

      void updateOrderInFirestore(
        orderId,
        {
          status,
          paymentStatus: status === 'Delivered' ? 'Paid' : targetOrder.paymentStatus,
          courierDetails: nextCourier,
        },
        {
          userId: targetOrder.userId,
          orderNumber: targetOrder.orderNumber,
          oldStatus: targetOrder.status,
          items: targetOrder.items,
        }
      ).catch((e) => reportSyncError(e, 'Failed to update order status in Firestore.'));
    }

    if (targetOrder && targetOrder.status !== status) {
      const changedOrderNumber = targetOrder.orderNumber;
      const displayOrderCode = formatRaSaOrderCode(changedOrderNumber);
      const oldStatusVal = targetOrder.status;
      const courierName = targetOrder.courierDetails?.provider || 'Pathao Courier BD';

      let title = `Order ID: ${displayOrderCode} · Status Updated`;
      let message = `Order ${displayOrderCode} status changed from ${oldStatusVal} to ${status}.`;

      if (status === 'Confirmed') {
        title = `Order ID: ${displayOrderCode} · Confirmed`;
        message = `Your order ${displayOrderCode} has been verified by the merchant and scheduled for fulfillment.`;
      } else if (status === 'Processing') {
        title = `Order ID: ${displayOrderCode} · Processing & QC`;
        message = `Items for ${displayOrderCode} passed quality inspection and are packed in tamper-proof security packaging.`;
      } else if (status === 'Shipped') {
        title = `Order ID: ${displayOrderCode} · Dispatched`;
        message = `Order ${displayOrderCode} handed over to ${courierName}${trackingCode ? ` (Consignment #${trackingCode})` : ''}. In transit.`;
      } else if (status === 'Out for Delivery') {
        title = `Order ID: ${displayOrderCode} · Out for Delivery`;
        message = `Rider is on the way with order ${displayOrderCode}. Please keep your phone reachable.`;
      } else if (status === 'Delivered') {
        title = `Order ID: ${displayOrderCode} · Delivered`;
        message = `Order ${displayOrderCode} delivered and completed. Thank you for choosing RaSa Shop!`;
      } else if (status === 'Cancelled') {
        title = `Order ID: ${displayOrderCode} · Cancelled`;
        message = `Your order ${displayOrderCode} was cancelled. Please contact customer care for assistance.`;
      }

      const newNotif: OrderNotification = {
        id: `notif-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        userId: targetOrder.userId,
        orderId,
        orderNumber: changedOrderNumber,
        oldStatus: oldStatusVal,
        newStatus: status,
        title,
        message,
        timestamp: new Date().toISOString(),
        read: false,
      };

      setNotifications((prev) => [newNotif, ...prev]);
      setActiveRealtimeAlert(newNotif);
    }
  };

  const cancelOrderByCustomer = async (
    orderId: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) {
      return { success: false, message: 'Please sign in to cancel your order.' };
    }
    const targetOrder = orders.find((ord) => ord.id === orderId);
    if (!targetOrder) {
      return { success: false, message: 'Order not found.' };
    }
    const ownsOrder = targetOrder.userId
      ? targetOrder.userId === currentUser.id
      : Boolean(
          currentUser.email &&
            targetOrder.customer?.email &&
            targetOrder.customer.email.toLowerCase() === currentUser.email.toLowerCase()
        );
    if (!ownsOrder) {
      return { success: false, message: 'You can only cancel your own orders.' };
    }
    if (targetOrder.status === 'Cancelled') {
      return { success: false, message: 'This order is already cancelled.' };
    }
    if (!['Pending', 'Confirmed', 'Processing'].includes(targetOrder.status)) {
      return {
        success: false,
        message: 'This order has already been dispatched and cannot be cancelled.',
      };
    }
    if (getOrderCancellationRemainingMs(targetOrder) <= 0) {
      return {
        success: false,
        message: 'The 3-hour cancellation period for this order has expired.',
      };
    }

    if (firebaseUser && targetOrder.userId) {
      try {
        await cancelOrderByCustomerInFirestore(orderId, {
          orderNumber: targetOrder.orderNumber,
          oldStatus: targetOrder.status,
        });
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to cancel this order right now. Please try again.';
        return { success: false, message: msg };
      }
    }

    const displayOrderCode = formatRaSaOrderCode(targetOrder.orderNumber);
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, status: 'Cancelled', updatedAt: new Date().toISOString() }
          : ord
      )
    );

    const cancelNotif: OrderNotification = {
      id: `notif-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      userId: targetOrder.userId || currentUser.id,
      orderId,
      orderNumber: targetOrder.orderNumber,
      oldStatus: targetOrder.status,
      newStatus: 'Cancelled',
      title: `Order ID: ${displayOrderCode} · Cancelled`,
      message: `Your order ${displayOrderCode} has been cancelled.`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [cancelNotif, ...prev]);
    setActiveRealtimeAlert(cancelNotif);

    return {
      success: true,
      message: `Order ${displayOrderCode} has been cancelled.`,
    };
  };

  const simulateStatusChange = (orderId?: string, targetStatus?: OrderStatus) => {
    const targetOrder = orderId
      ? orders.find((o) => o.id === orderId || o.orderNumber === orderId)
      : orders[0];

    if (!targetOrder) return;

    const stages: OrderStatus[] = [
      'Pending',
      'Confirmed',
      'Processing',
      'Shipped',
      'Out for Delivery',
      'Delivered',
    ];

    let nextStatus: OrderStatus;
    if (targetStatus) {
      nextStatus = targetStatus;
    } else {
      const currentIdx = stages.indexOf(targetOrder.status);
      nextStatus =
        currentIdx >= 0 && currentIdx < stages.length - 1
          ? stages[currentIdx + 1]
          : 'Processing';
    }

    const randomTracking = `PTH-BD-${Math.floor(100000 + Math.random() * 900000)}`;
    updateOrderStatus(
      targetOrder.id,
      nextStatus,
      nextStatus === 'Shipped' || nextStatus === 'Out for Delivery' ? randomTracking : undefined
    );
  };

  const findOrderForTracking = (orderNumber: string, phone: string) => {
    const cleanNum = orderNumber.trim().toUpperCase();
    const cleanNumNoHash = cleanNum.replace(/^#/, '');
    const cleanPhone = phone.replace(/[\s-+]/g, '');

    return orders.find((o) => {
      const oNum = o.orderNumber.toUpperCase();
      const formattedCode = formatRaSaOrderCode(o.orderNumber).toUpperCase();
      const formattedCodeNoHash = formattedCode.replace(/^#/, '');
      const oPhone = o.customer.phone.replace(/[\s-+]/g, '');
      const orderSkus = o.items
        .map((item) => {
          const matched = products.find(
            (p) =>
              p.id === item.productId ||
              p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
          );
          return (item.sku || matched?.sku || '').replace(/^PBD-/i, '').toUpperCase();
        })
        .filter(Boolean);
      const joinedSkusDot = orderSkus.join(' · ');
      const joinedSkusComma = orderSkus.join(', ');
      const matchSku =
        orderSkus.some((sku) => sku === cleanNum) ||
        (joinedSkusDot !== '' && joinedSkusDot === cleanNum) ||
        (joinedSkusComma !== '' && joinedSkusComma === cleanNum);

      const matchNum =
        oNum === cleanNum ||
        oNum === cleanNumNoHash ||
        formattedCode === cleanNum ||
        formattedCodeNoHash === cleanNumNoHash ||
        o.id.toUpperCase() === cleanNum ||
        matchSku;

      if (cleanNum && cleanPhone) {
        // Both supplied: order number or item SKU must match and phone must correspond
        const matchPhone = oPhone.includes(cleanPhone) || cleanPhone.includes(oPhone);
        return matchNum && matchPhone;
      } else if (cleanNum) {
        return matchNum;
      } else if (cleanPhone && cleanPhone.length >= 7) {
        return oPhone.includes(cleanPhone) || cleanPhone.includes(oPhone);
      }
      return false;
    });
  };

  // 12. User Authentication (Firebase Auth + Firestore Profile)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  // 14. Reviews System (initialized before effects)
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const hasSeenFirestoreReviewsRef = useRef(false);
  const deletedReviewIdsRef = useRef<Set<string>>(new Set());

  const refreshReviews = async () => {
    try {
      const fetched = await fetchReviewsFromFirestore(200);
      if (fetched.length > 0) {
        hasSeenFirestoreReviewsRef.current = true;
      }
      if (fetched.length > 0 || hasSeenFirestoreReviewsRef.current) {
        setReviews(fetched.filter((r) => !deletedReviewIdsRef.current.has(r.id)));
      }
    } catch (err) {
      reportSyncError(err, 'Could not refresh reviews from Firestore.');
    }
  };

  // 16. Top Category Products State (initialized before effects)
  const [topCategoryProducts, setTopCategoryProducts] = useState<TopCategoryProduct[]>(
    DEFAULT_TOP_CATEGORY_PRODUCTS
  );

  // 18. Customer & Admin Live Messages (Firestore-backed)
  const [chatConversations, setChatConversations] = useState<CustomerChatConversation[]>([]);
  const [activeCustomerChatId, setActiveCustomerChatId] = useState<string>('');

  // Load Public Storefront Catalog & Settings from Firestore on mount + real-time settings & reviews sync
  useEffect(() => {
    let active = true;
    const applyRemoteSettings = (remoteSettings: Partial<WebsiteSettingsDoc> | null) => {
      if (!remoteSettings || !active) return;
      const normalizedRemote: Partial<WebsiteSettingsDoc> = {
        ...remoteSettings,
        ...(isDisallowedBundledLogo(remoteSettings.websiteLogo) && 'websiteLogo' in remoteSettings
          ? { websiteLogo: '' }
          : {}),
        ...(isDisallowedBundledLogo(remoteSettings.footerLogo) && 'footerLogo' in remoteSettings
          ? { footerLogo: '' }
          : {}),
      };
      if ('websiteLogo' in normalizedRemote) {
        writeCachedLogo(CACHED_WEBSITE_LOGO_KEY, normalizedRemote.websiteLogo);
      }
      if ('footerLogo' in normalizedRemote) {
        writeCachedLogo(CACHED_FOOTER_LOGO_KEY, normalizedRemote.footerLogo);
      }
      setAdminSettings((prev) => {
        const mergedBannerSlides = Array.isArray(normalizedRemote.bannerSlides)
          ? (normalizedRemote.bannerSlides as unknown as BannerSlide[]).map((remoteSlide) => {
              const prevSlide = prev.bannerSlides.find((s) => s.id === remoteSlide.id);
              if (
                prevSlide?.videoUrl?.startsWith('blob:') &&
                !remoteSlide.videoUrl
              ) {
                return {
                  ...remoteSlide,
                  videoUrl: prevSlide.videoUrl,
                  mediaType: prevSlide.mediaType || 'video',
                };
              }
              return remoteSlide;
            })
          : prev.bannerSlides;

        return {
          ...prev,
          ...normalizedRemote,
          bannerSlides: mergedBannerSlides,
          socialLinks: {
            ...prev.socialLinks,
            ...((normalizedRemote.socialLinks as AdminSettings['socialLinks']) || {}),
          },
        };
      });
    };

    const loadPublicCatalog = async () => {
      try {
        const [cats, prods, topCats, cpns, revs, remoteSettings] = await Promise.all([
          fetchCategoriesFromFirestore().catch(() => []),
          fetchProductsFromFirestore(200).catch(() => []),
          fetchTopCategoryProductsFromFirestore().catch(() => []),
          fetchCouponsFromFirestore().catch(() => []),
          fetchReviewsFromFirestore(200).catch(() => []),
          fetchWebsiteSettingsFromFirestore().catch(() => null),
        ]);
        if (!active) return;

        if (cats.length > 0) setCategories(cats);
        if (prods.length > 0) setProducts(prods);
        if (topCats.length > 0) setTopCategoryProducts(topCats);
        if (cpns.length > 0) setCoupons(cpns);
        if (revs.length > 0) {
          hasSeenFirestoreReviewsRef.current = true;
          setReviews(revs.filter((r) => !deletedReviewIdsRef.current.has(r.id)));
        }
        applyRemoteSettings(remoteSettings);
      } catch (err) {
        console.warn('Initial catalog load fallback used:', err);
      }
    };
    void loadPublicCatalog();

    const unsubSettings = subscribeWebsiteSettings(
      (remoteSettings) => applyRemoteSettings(remoteSettings),
      (err) => console.warn('Settings listener note:', err)
    );

    const unsubReviews = subscribeReviewsFromFirestore(
      (liveReviews) => {
        if (!active) return;
        if (liveReviews.length > 0) {
          hasSeenFirestoreReviewsRef.current = true;
        }
        if (liveReviews.length > 0 || hasSeenFirestoreReviewsRef.current) {
          setReviews(liveReviews.filter((r) => !deletedReviewIdsRef.current.has(r.id)));
        }
      },
      (err) => console.warn('Reviews listener note:', err)
    );

    return () => {
      active = false;
      unsubSettings();
      unsubReviews();
    };
  }, []);

  // Listen to Firebase Auth state and hydrate user profile, cart, wishlist, orders & real-time listeners
  useEffect(() => {
    let unsubNotifs: (() => void) | null = null;
    let unsubChats: (() => void) | null = null;
    let unsubOrders: (() => void) | null = null;
    let cancelled = false;
    let authSeq = 0;

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      const seq = ++authSeq;
      unsubNotifs?.();
      unsubChats?.();
      unsubOrders?.();
      unsubNotifs = null;
      unsubChats = null;
      unsubOrders = null;
      cartHydratedFromFirestoreRef.current = false;
      wishlistHydratedFromFirestoreRef.current = false;

      if (!fbUser) {
        if (!cancelled && authSeq === seq) {
          setFirebaseUser(null);
          setIsAdminVerified(false);
          setCurrentUser(null);
          setOrders([]);
          setCustomers([]);
          setNotifications([]);
          setChatConversations([]);
          setActiveCustomerChatId('');
          setAuthLoading(false);
        }
        return;
      }

      const isStale = () =>
        cancelled || authSeq !== seq || !auth.currentUser || auth.currentUser.uid !== fbUser.uid;

      if (!cancelled && authSeq === seq) {
        setFirebaseUser(fbUser);
      }

      try {
        if (!fbUser.emailVerified) {
          await fbUser.reload().catch(() => undefined);
        }
        const activeUser =
          auth.currentUser && auth.currentUser.uid === fbUser.uid ? auth.currentUser : fbUser;
        if (activeUser.emailVerified) {
          await activeUser.getIdToken(true).catch(() => undefined);
        }
        if (isStale()) return;

        const isAdmin = await checkIsVerifiedAdmin(activeUser);
        if (isStale()) return;

        const profile = await hydrateOrCreateUserProfile(activeUser, isAdmin);
        if (isStale()) return;

        setIsAdminVerified(isAdmin);
        setCurrentUser(profile);

        // Seed initial storefront catalog into Firestore on first verified admin sign-in if empty
        if (isAdmin) {
          const seeded = await seedInitialCatalogIfEmpty({
            categories: INITIAL_CATEGORIES,
            products: INITIAL_PRODUCTS,
            topCategoryProducts: DEFAULT_TOP_CATEGORY_PRODUCTS,
            coupons: INITIAL_COUPONS,
            settings: DEFAULT_ADMIN_SETTINGS as unknown as WebsiteSettingsDoc,
          });
          if (seeded && !isStale()) {
            const [cats, prods, topCats, cpns, revs] = await Promise.all([
              fetchCategoriesFromFirestore().catch(() => INITIAL_CATEGORIES),
              fetchProductsFromFirestore(200).catch(() => INITIAL_PRODUCTS),
              fetchTopCategoryProductsFromFirestore().catch(() => DEFAULT_TOP_CATEGORY_PRODUCTS),
              fetchCouponsFromFirestore().catch(() => INITIAL_COUPONS),
              fetchReviewsFromFirestore(200).catch(() => INITIAL_REVIEWS),
            ]);
            if (!isStale()) {
              if (cats.length > 0) setCategories(cats);
              if (prods.length > 0) setProducts(prods);
              if (topCats.length > 0) setTopCategoryProducts(topCats);
              if (cpns.length > 0) setCoupons(cpns);
              if (revs.length > 0) setReviews(revs);
            }
          }
        }

        // Hydrate cart (merge guest cart items once if remote is empty or merge non-duplicates)
        const remoteCart = await fetchUserCart(fbUser.uid).catch(() => []);
        if (!isStale()) {
          setCart((localCart) => {
            if (remoteCart.length === 0) return localCart;
            if (localCart.length === 0) return remoteCart;
            const merged = [...remoteCart];
            for (const gItem of localCart) {
              const exists = merged.find(
                (m) =>
                  m.product.id === gItem.product.id &&
                  m.selectedSize === gItem.selectedSize &&
                  isSameColorVariant(m.selectedColor, gItem.selectedColor?.hex, gItem.selectedColor?.name)
              );
              if (!exists) merged.push(gItem);
            }
            return merged;
          });
          cartHydratedFromFirestoreRef.current = true;
        }

        // Hydrate wishlist
        const remoteWish = await fetchUserWishlist(fbUser.uid).catch(() => ({
          productIds: [],
          wishlistAddedAt: {},
        }));
        if (!isStale()) {
          setWishlist((localWish) => {
            const combined = Array.from(new Set([...remoteWish.productIds, ...localWish]));
            return combined;
          });
          wishlistHydratedFromFirestoreRef.current = true;
        }

        // Hydrate & subscribe to orders (admin sees all orders + customers; customer sees only their own)
        if (isAdmin) {
          const [allOrders, allCustomers] = await Promise.all([
            fetchAllOrdersForAdmin().catch(() => []),
            fetchAllCustomersForAdmin().catch(() => []),
          ]);
          if (!isStale()) {
            setOrders(allOrders);
            setCustomers(allCustomers);
          }
        } else {
          const userOrders = await fetchOrdersForUser(fbUser.uid).catch(() => []);
          if (!isStale()) {
            setOrders(userOrders);
            setCustomers([]);
          }
        }

        // Attach scoped real-time listeners only after authentication is ready
        if (!isStale()) {
          let initialAdminOrdersSnapshot = true;
          unsubOrders = isAdmin
            ? subscribeAllOrdersForAdmin(
                (liveOrders) => {
                  setOrders(liveOrders);
                  if (initialAdminOrdersSnapshot) {
                    initialAdminOrdersSnapshot = false;
                  } else {
                    void fetchProductsFromFirestore(200)
                      .then((prods) => {
                        if (!isStale() && prods.length > 0) {
                          setProducts(prods);
                        }
                      })
                      .catch(() => undefined);
                  }
                },
                (err) => console.warn('Admin orders listener note:', err)
              )
            : subscribeOrdersForUser(
                fbUser.uid,
                (liveOrders) => setOrders(liveOrders),
                (err) => console.warn('User orders listener note:', err)
              );

          unsubNotifs = subscribeUserNotifications(
            fbUser.uid,
            (items) => setNotifications(items),
            (err) => console.warn('Notifications listener note:', err)
          );
          unsubChats = subscribeChatsFromFirestore(
            fbUser.uid,
            isAdmin,
            (chats) => {
              setChatConversations(chats);
              setActiveCustomerChatId((prev) =>
                prev && chats.some((c) => c.id === prev)
                  ? prev
                  : chats[0]?.id || `chat-${sanitizeDocId(fbUser.uid, 'usr')}`
              );
            },
            (err) => console.warn('Chats listener note:', err)
          );
        }
      } catch (err) {
        if (!isStale() && !isAuthSessionAbortedError(err)) {
          reportSyncError(err, 'Could not complete Firebase user hydration.');
        }
      } finally {
        if (!cancelled && authSeq === seq) {
          setAuthLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      unsubNotifs?.();
      unsubChats?.();
      unsubOrders?.();
    };
  }, [authRefreshTick]);

  const loginUser = (_emailOrPhone: string, _role: 'customer' | 'admin' = 'customer'): boolean => {
    setIsAuthModalOpen(true);
    return false;
  };

  const loginWithEmail = async (
    email: string,
    password: string,
    scope: LoginScope = 'customer'
  ): Promise<void> => {
    setSessionNotice(null);
    await loginCustomerWithEmail(email, password, scope);
    if (auth.currentUser) {
      const adminFlag = await checkIsVerifiedAdmin(auth.currentUser);
      touchAuthSessionActivity(auth.currentUser.uid, adminFlag, true);
    }
    setIsAuthModalOpen(false);
  };

  const registerWithEmail = async (params: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<{ verificationSent: boolean }> => {
    setSessionNotice(null);
    const res = await registerCustomerWithEmail(params);
    touchAuthSessionActivity(res.user.uid, false, true);
    setCurrentUser(res.profile);
    return { verificationSent: res.verificationSent };
  };

  const loginWithGoogle = async (scope: LoginScope = 'customer'): Promise<boolean> => {
    setSessionNotice(null);
    const res = await signInWithGooglePopup(scope);
    touchAuthSessionActivity(res.user.uid, res.isAdmin, true);
    const profile = await hydrateOrCreateUserProfile(res.user, res.isAdmin);
    setFirebaseUser(res.user);
    setIsAdminVerified(res.isAdmin);
    setCurrentUser(profile);
    setIsAuthModalOpen(false);
    return res.isAdmin;
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    await sendCustomerPasswordReset(email);
  };

  const resendVerificationEmail = async (): Promise<void> => {
    await resendCustomerVerificationEmail();
  };

  const reloadVerificationStatus = async (): Promise<boolean> => {
    const verified = await reloadCustomerVerificationStatus();
    if (verified && auth.currentUser) {
      const adminFlag = await checkIsVerifiedAdmin(auth.currentUser, true);
      setIsAdminVerified(adminFlag);
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              emailVerified: true,
              role: adminFlag ? 'admin' : 'customer',
            }
          : prev
      );
      setAuthRefreshTick((tick) => tick + 1);
    }
    return verified;
  };

  const logoutUser = (reason?: string | unknown) => {
    const cleanReason = typeof reason === 'string' && reason.trim() ? reason.trim() : null;
    cartHydratedFromFirestoreRef.current = false;
    wishlistHydratedFromFirestoreRef.current = false;
    clearAuthSessionMeta();
    broadcastLogoutEvent(cleanReason || 'manual_logout');
    void signOutFirebaseCustomer().catch((e) =>
      reportSyncError(e, 'Could not sign out cleanly.')
    );
    setSessionNotice(cleanReason);
    setFirebaseUser(null);
    setCurrentUser(null);
    setIsAdminVerified(false);
    setOrders([]);
    setCustomers([]);
    setNotifications([]);
  };

  // Automatic Inactivity Timeout, Admin Session Max-Age & Cross-Tab Logout Enforcement
  useEffect(() => {
    if (!firebaseUser) return;

    const uid = firebaseUser.uid;
    const checkSessionValidity = (): boolean => {
      const meta = readAuthSessionMeta();
      const now = Date.now();
      if (!meta || meta.uid !== uid) {
        touchAuthSessionActivity(uid, isAdminVerified);
        return true;
      }

      const idleLimit = isAdminVerified ? ADMIN_IDLE_TIMEOUT_MS : CUSTOMER_IDLE_TIMEOUT_MS;
      const idleElapsed = now - meta.lastActivityAt;
      if (idleElapsed >= idleLimit) {
        const mins = Math.round(idleLimit / 60000);
        logoutUser(
          isAdminVerified
            ? `Admin session automatically locked after ${mins} minutes of inactivity.`
            : `Signed out automatically after ${mins} minutes of inactivity.`
        );
        return false;
      }

      if (isAdminVerified && now - meta.startedAt >= ADMIN_MAX_SESSION_AGE_MS) {
        logoutUser('Admin session reached the 8-hour security limit. Please sign in again.');
        return false;
      }

      return true;
    };

    if (!checkSessionValidity()) return;

    let lastActivityWrite = 0;
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastActivityWrite >= 15_000) {
        lastActivityWrite = now;
        touchAuthSessionActivity(uid, isAdminVerified);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      if (!checkSessionValidity()) return;
      if (auth.currentUser) {
        void auth.currentUser.reload().catch((err) => {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (
            code === 'auth/user-token-expired' ||
            code === 'auth/user-disabled' ||
            code === 'auth/user-not-found' ||
            code === 'auth/invalid-user-token'
          ) {
            logoutUser('Your authentication session is no longer valid. Please sign in again.');
          }
        });
      }
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === AUTH_LOGOUT_BROADCAST_KEY && e.newValue) {
        cartHydratedFromFirestoreRef.current = false;
        wishlistHydratedFromFirestoreRef.current = false;
        clearAuthSessionMeta();
        void signOutFirebaseCustomer().catch(() => undefined);
        setFirebaseUser(null);
        setCurrentUser(null);
        setIsAdminVerified(false);
        setOrders([]);
        setCustomers([]);
        setNotifications([]);
      }
    };

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorageSync);

    const intervalId = window.setInterval(() => {
      checkSessionValidity();
    }, 30_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorageSync);
      window.clearInterval(intervalId);
    };
  }, [firebaseUser?.uid, isAdminVerified]);

  const addAddress = (addrData: Omit<Address, 'id'>) => {
    if (!currentUser) return;
    const newAddress: Address = {
      ...addrData,
      id: `addr-${Date.now()}`,
    };
    const updatedAddresses = addrData.isDefault
      ? [
          ...currentUser.savedAddresses.map((a) => ({ ...a, isDefault: false })),
          newAddress,
        ]
      : [...currentUser.savedAddresses, newAddress];

    setCurrentUser({
      ...currentUser,
      savedAddresses: updatedAddresses,
    });
    if (firebaseUser) {
      void updateCustomerProfileInFirestore(firebaseUser.uid, {
        savedAddresses: updatedAddresses,
      }).catch((e) => reportSyncError(e, 'Failed to save address to Firestore.'));
    }
  };

  const updateAddress = (id: string, updates: Partial<Omit<Address, 'id'>>) => {
    if (!currentUser) return;
    const shouldBeDefault = updates.isDefault === true;
    const updatedAddresses = currentUser.savedAddresses.map((a) => {
      if (a.id === id) {
        return { ...a, ...updates };
      }
      return shouldBeDefault ? { ...a, isDefault: false } : a;
    });
    setCurrentUser({
      ...currentUser,
      savedAddresses: updatedAddresses,
    });
    if (firebaseUser) {
      void updateCustomerProfileInFirestore(firebaseUser.uid, {
        savedAddresses: updatedAddresses,
      }).catch((e) => reportSyncError(e, 'Failed to update address in Firestore.'));
    }
  };

  const deleteAddress = (id: string) => {
    if (!currentUser) return;
    const remaining = currentUser.savedAddresses.filter((a) => a.id !== id);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    setCurrentUser({
      ...currentUser,
      savedAddresses: remaining,
    });
    if (firebaseUser) {
      void updateCustomerProfileInFirestore(firebaseUser.uid, {
        savedAddresses: remaining,
      }).catch((e) => reportSyncError(e, 'Failed to remove address from Firestore.'));
    }
  };

  const updateUserProfile = (
    updates: Partial<
      Pick<
        UserProfile,
        'name' | 'phone' | 'email' | 'division' | 'district' | 'thana' | 'address' | 'photo'
      >
    >
  ) => {
    if (!currentUser) return;
    setCurrentUser({
      ...currentUser,
      ...updates,
    });
    if (firebaseUser) {
      void updateCustomerProfileInFirestore(firebaseUser.uid, updates).catch((e) =>
        reportSyncError(e, 'Failed to update profile in Firestore.')
      );
    }
  };

  const addReview = (reviewData: {
    productId: string;
    userName: string;
    city?: string;
    rating: number;
    comment: string;
    photos?: string[];
    verifiedBuyer?: boolean;
  }): Review => {
    const newReview: Review = {
      id: `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: reviewData.productId,
      userId: firebaseUser?.uid,
      userName: reviewData.userName.trim() || currentUser?.name || 'Verified Customer',
      city: reviewData.city?.trim() || currentUser?.district || 'Dhaka',
      rating: Math.max(1, Math.min(5, reviewData.rating)),
      date: new Date().toISOString().split('T')[0],
      comment: reviewData.comment.trim(),
      verifiedBuyer: reviewData.verifiedBuyer !== undefined ? reviewData.verifiedBuyer : Boolean(firebaseUser),
      photos: reviewData.photos && reviewData.photos.length > 0 ? reviewData.photos : undefined,
      helpfulCount: 0,
    };

    if (firebaseUser) {
      void createReviewInFirestore(newReview)
        .then((saved) => {
          setReviews((prev) => [saved, ...prev.filter((r) => r.id !== newReview.id)]);
        })
        .catch((e) => reportSyncError(e, 'Failed to publish review to Firestore.'));
    }

    setReviews((prev) => [newReview, ...prev]);

    setProducts((prev) =>
      prev.map((prod) => {
        if (prod.id === reviewData.productId) {
          const currentCount = prod.reviewsCount || 0;
          const currentRating = prod.rating || 5;
          const newCount = currentCount + 1;
          const newRating = Number(
            ((currentRating * currentCount + reviewData.rating) / newCount).toFixed(1)
          );
          return {
            ...prod,
            rating: newRating,
            reviewsCount: newCount,
          };
        }
        return prod;
      })
    );

    return newReview;
  };

  const updateReview = (
    reviewId: string,
    updates: {
      userName?: string;
      city?: string;
      rating?: number;
      comment?: string;
      photos?: string[];
      verifiedBuyer?: boolean;
    }
  ) => {
    const existingReview = reviews.find((r) => r.id === reviewId);
    if (!existingReview) return;

    const nextRating =
      updates.rating !== undefined ? Math.max(1, Math.min(5, updates.rating)) : existingReview.rating;
    const nextComment =
      updates.comment !== undefined ? updates.comment.trim() || existingReview.comment : existingReview.comment;
    const nextUserName =
      updates.userName !== undefined ? updates.userName.trim() || existingReview.userName : existingReview.userName;
    const nextCity =
      updates.city !== undefined ? updates.city.trim() || existingReview.city : existingReview.city;
    const nextPhotos =
      updates.photos !== undefined
        ? updates.photos.length > 0
          ? updates.photos.slice(0, 4)
          : undefined
        : existingReview.photos;
    const nextVerifiedBuyer =
      updates.verifiedBuyer !== undefined ? Boolean(updates.verifiedBuyer) : existingReview.verifiedBuyer;

    const updatedReviews = reviews.map((rev) =>
      rev.id === reviewId
        ? {
            ...rev,
            userName: nextUserName,
            city: nextCity,
            rating: nextRating,
            comment: nextComment,
            photos: nextPhotos,
            verifiedBuyer: nextVerifiedBuyer,
          }
        : rev
    );
    setReviews(updatedReviews);

    if (nextRating !== existingReview.rating) {
      const productReviews = updatedReviews.filter((r) => r.productId === existingReview.productId);
      setProducts((prev) =>
        prev.map((prod) => {
          if (prod.id !== existingReview.productId) return prod;
          const currentCount = prod.reviewsCount || productReviews.length;
          if (currentCount <= 0) return prod;
          if (productReviews.length >= currentCount && productReviews.length > 0) {
            const avg =
              productReviews.reduce((sum, item) => sum + item.rating, 0) / productReviews.length;
            return { ...prod, rating: Number(avg.toFixed(1)) };
          }
          const currentRating = prod.rating || 5;
          const adjusted =
            (currentRating * currentCount - existingReview.rating + nextRating) / currentCount;
          return {
            ...prod,
            rating: Number(Math.max(1, Math.min(5, adjusted)).toFixed(1)),
          };
        })
      );
    }

    if (firebaseUser) {
      void updateReviewInFirestore(reviewId, {
        userName: nextUserName,
        city: nextCity,
        rating: nextRating,
        comment: nextComment,
        photos: updates.photos !== undefined ? updates.photos.slice(0, 4) : undefined,
        verifiedBuyer: isAdminVerified ? updates.verifiedBuyer : undefined,
      }).catch((e) => reportSyncError(e, 'Failed to update review in Firestore.'));
    }
  };

  const deleteReview = async (reviewId: string): Promise<void> => {
    const existingReview = reviews.find((r) => r.id === reviewId);
    if (!existingReview) return;

    const previousReviews = reviews;
    const previousProducts = products;
    const remainingReviews = reviews.filter((r) => r.id !== reviewId);
    deletedReviewIdsRef.current.add(reviewId);
    setReviews(remainingReviews);

    const remainingProductReviews = remainingReviews.filter(
      (r) => r.productId === existingReview.productId
    );
    let updatedProductForSync: Product | null = null;
    const nextProducts = products.map((prod) => {
      if (prod.id !== existingReview.productId) return prod;
      const currentCount = prod.reviewsCount || 0;
      const newCount = Math.max(0, currentCount - 1);
      if (newCount === 0) {
        updatedProductForSync = { ...prod, rating: 0, reviewsCount: 0 };
        return updatedProductForSync;
      }
      if (remainingProductReviews.length >= newCount && remainingProductReviews.length > 0) {
        const avg =
          remainingProductReviews.reduce((sum, item) => sum + item.rating, 0) /
          remainingProductReviews.length;
        updatedProductForSync = {
          ...prod,
          rating: Number(avg.toFixed(1)),
          reviewsCount: newCount,
        };
        return updatedProductForSync;
      }
      const currentRating = prod.rating || 5;
      const adjusted = (currentRating * currentCount - existingReview.rating) / newCount;
      updatedProductForSync = {
        ...prod,
        rating: Number(Math.max(1, Math.min(5, adjusted)).toFixed(1)),
        reviewsCount: newCount,
      };
      return updatedProductForSync;
    });
    setProducts(nextProducts);

    if (firebaseUser) {
      try {
        await deleteReviewFromFirestore(reviewId);
        if (isAdminVerified && updatedProductForSync) {
          void upsertProductInFirestore(updatedProductForSync, false).catch(() => undefined);
        }
      } catch (e) {
        deletedReviewIdsRef.current.delete(reviewId);
        setReviews(previousReviews);
        setProducts(previousProducts);
        reportSyncError(e, 'Failed to delete review from Firestore.');
        throw e;
      }
    }
  };

  const toggleReviewHelpful = (reviewId: string) => {
    setReviews((prev) =>
      prev.map((rev) => {
        if (rev.id === reviewId) {
          const current = rev.helpfulCount || 0;
          return { ...rev, helpfulCount: current + 1 };
        }
        return rev;
      })
    );
    if (firebaseUser) {
      void incrementReviewHelpfulInFirestore(reviewId).catch(() => undefined);
    }
  };

  const getProductReviews = (productId: string) => {
    return reviews.filter((r) => r.productId === productId);
  };

  // 15. Special Offer Collections Panel Methods & Products
  const specialOfferProducts = useMemo(() => {
    const offerIds = adminSettings.specialOfferProductIds || [];
    return products.filter((p) => offerIds.includes(p.id) || p.isSpecialOffer);
  }, [products, adminSettings.specialOfferProductIds]);

  const toggleProductSpecialOffer = (productId: string) => {
    const currentIds = adminSettings.specialOfferProductIds || [];
    const exists = currentIds.includes(productId);
    const updatedIds = exists
      ? currentIds.filter((id) => id !== productId)
      : [...currentIds, productId];

    updateAdminSettings({ specialOfferProductIds: updatedIds });
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, isSpecialOffer: !exists } : p))
    );
  };

  const updateBannerSlides = (slides: BannerSlide[]) => {
    const firstImgSlide = slides.find(
      (s) =>
        s.imageUrl &&
        !s.imageUrl.startsWith('data:video/') &&
        !s.imageUrl.startsWith('blob:')
    );
    updateAdminSettings({
      bannerSlides: slides,
      heroBannerImage: firstImgSlide?.imageUrl || '',
    });
  };

  // 17. Global Get App & Live Chat Modals
  const [isGetAppOpen, setIsGetAppOpen] = useState(false);
  const openGetApp = () => setIsGetAppOpen(true);
  const closeGetApp = () => setIsGetAppOpen(false);

  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const openLiveChat = () => setIsLiveChatOpen(true);
  const closeLiveChat = () => setIsLiveChatOpen(false);

  const addTopCategoryProduct = (itemData: Omit<TopCategoryProduct, 'id'>) => {
    if (!isAdminVerified) return;
    const newItem: TopCategoryProduct = {
      ...itemData,
      id: `top-cat-${Date.now()}`,
    };
    setTopCategoryProducts((prev) => [...prev, newItem]);
    void upsertTopCategoryProductInFirestore(newItem).catch((e) =>
      reportSyncError(e, 'Failed to save top category item to Firestore.')
    );
  };

  const updateTopCategoryProduct = (id: string, updates: Partial<TopCategoryProduct>) => {
    if (!isAdminVerified) return;
    setTopCategoryProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextItem = { ...item, ...updates };
        void upsertTopCategoryProductInFirestore(nextItem).catch((e) =>
          reportSyncError(e, 'Failed to update top category item in Firestore.')
        );
        return nextItem;
      })
    );
  };

  const deleteTopCategoryProduct = (id: string) => {
    if (!isAdminVerified) return;
    setTopCategoryProducts((prev) => prev.filter((item) => item.id !== id));
    void deleteTopCategoryProductFromFirestore(id).catch((e) =>
      reportSyncError(e, 'Failed to delete top category item from Firestore.')
    );
  };

  const openTopCategoryProductOrder = (
    item: TopCategoryProduct,
    sourceLocation?: string,
    sourceLocationBn?: string,
    elementId?: string
  ) => {
    // 1. Look for an existing product with this ID, slug or matching name
    let prod = products.find(
      (p) =>
        p.id === item.id ||
        p.slug === `top-cat-${item.id}` ||
        p.name.toLowerCase() === item.name.toLowerCase()
    );

    // 2. If not found, dynamically generate and register the product so its order panel is completely functional
    if (!prod) {
      const regular = item.price > 50 ? Math.round(item.price * 1.25) : item.price + 50;
      const pct = Math.max(5, Math.round(((regular - item.price) / regular) * 100));
      const newProduct: Product = {
        id: item.id,
        name: item.name,
        nameBn: item.nameBn || item.name,
        slug: `top-cat-${item.id}`,
        description: `Premium quality authentic ${item.name}. Carefully tested, factory sealed, with fast home delivery all over Bangladesh.`,
        descriptionBn: `উচ্চমানের জেনুইন ${item.nameBn || item.name}। বিশ্বস্ত কোয়ালিটি এবং সমগ্র বাংলাদেশে দ্রুত ক্যাশ অন ডেলিভারি।`,
        regularPrice: regular,
        discountPrice: item.price,
        discountPercentage: pct,
        rating: 5.0,
        reviewsCount: 36,
        stock: 50,
        sku: item.sku || `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || '550'}`,
        brand: 'Probaho Exclusive',
        category: item.categorySlug || 'mens-wear',
        categoryBn: item.categorySlug || 'টপ ক্যাটাগরি',
        subcategory: item.name,
        subcategoryBn: item.nameBn || item.name,
        images: [
          item.imageUrl,
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
        ],
        colors: [
          { name: 'Standard', nameBn: 'স্ট্যান্ডার্ড', hex: '#2563eb', image: item.imageUrl },
        ],
        sizes: ['Baby', 'Free Size', 'S', 'M', 'L', 'XL'],
        sizeVariants: [
          { size: 'M', price: item.price, regularPrice: regular, stock: 15 },
          { size: 'L', price: item.price, regularPrice: regular, stock: 15 },
          { size: 'XL', price: item.price, regularPrice: regular, stock: 15 },
        ],
        specifications: [
          { label: 'Quality', labelBn: 'মান', value: '100% Quality Checked', valueBn: '১০০% কোয়ালিটি টেস্টেড' },
          { label: 'Warranty', labelBn: 'ওয়ারেন্টি', value: '7 Days Replacement', valueBn: '৭ দিনের রিপ্লেসমেন্ট' },
        ],
        inStock: true,
        isActive: item.isActive !== false,
        isNewArrival: true,
        isSpecialOffer: false,
      };

      setProducts((prev) => [newProduct, ...prev]);
      if (isAdminVerified) {
        void upsertProductInFirestore(newProduct, true).catch(() => undefined);
      }
      prod = newProduct;
    } else if (item.price > 0 && prod.discountPrice !== item.price) {
      // Keep price synchronized with the Top Category price badge (e.g. ৳ 550 or ৳ 50)
      updateProduct(prod.id, {
        discountPrice: item.price,
        regularPrice: prod.regularPrice > item.price ? prod.regularPrice : item.price + 100,
      });
    }

    if (isTopCategoryPanelOpen) {
      closeTopCategoryPanel();
    }

    const calculatedElementId = elementId || `top-cat-home-item-${item.id}`;
    const loc = sourceLocation || 'Home Page · Top Category Product';
    const locBn = sourceLocationBn || 'হোম পেজ · টপ ক্যাটাগরি প্রোডাক্ট';

    navigateToProduct(
      prod.slug,
      loc,
      locBn,
      calculatedElementId,
      {
        fromTopCategory: !isTopCategoryPanelOpen,
        fromTopCategoryPanel: isTopCategoryPanelOpen,
        topCategoryId: item.id,
        elementId: calculatedElementId,
      }
    );
  };

  const sendCustomerMessage = (text: string, imageUrl?: string) => {
    const userMsg = text.trim();
    const cleanImage = imageUrl && isValidImageUrl(imageUrl) ? imageUrl.trim() : undefined;
    if (!userMsg && !cleanImage) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const lastMessagePreview = userMsg || (cleanImage ? 'Sent an image' : '');

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'customer',
      senderName: currentUser?.name || 'Customer',
      text: userMsg,
      ...(cleanImage ? { imageUrl: cleanImage } : {}),
      time: timeStr,
      timestamp: now.toISOString(),
      readByAdmin: false,
      readByCustomer: true,
    };

    setChatConversations((prev) => {
      const targetId = firebaseUser ? `chat-${sanitizeDocId(firebaseUser.uid, 'usr')}` : (activeCustomerChatId || 'chat-tanvir');
      const existingIndex = prev.findIndex(
        (c) => c.id === targetId || (currentUser && c.customerId === currentUser.id)
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        const conv = updated[existingIndex];
        const nextConv: CustomerChatConversation = {
          ...conv,
          lastMessage: lastMessagePreview,
          lastMessageTime: timeStr,
          unreadAdminCount: (conv.unreadAdminCount || 0) + 1,
          messages: [...conv.messages, newMsg],
        };
        updated[existingIndex] = nextConv;
        if (firebaseUser) {
          void upsertChatConversationInFirestore(nextConv).catch(() => undefined);
        }
        return updated;
      } else {
        const newConv: CustomerChatConversation = {
          id: targetId,
          customerId: currentUser?.id || `usr-${Date.now()}`,
          customerName: currentUser?.name || 'Valued Customer',
          customerPhone: currentUser?.phone || '',
          customerEmail: currentUser?.email || '',
          customerAvatar:
            currentUser?.photo ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          lastMessage: lastMessagePreview,
          lastMessageTime: timeStr,
          unreadAdminCount: 1,
          unreadCustomerCount: 0,
          online: true,
          ordersCount: orders.length,
          totalSpent: orders.reduce((s, o) => s + o.totalAmount, 0),
          messages: [newMsg],
        };
        if (firebaseUser) {
          void upsertChatConversationInFirestore(newConv).catch(() => undefined);
        }
        return [newConv, ...prev];
      }
    });
  };

  const sendAdminMessage = (conversationId: string, text: string, imageUrl?: string) => {
    const adminMsg = text.trim();
    const cleanImage = imageUrl && isValidImageUrl(imageUrl) ? imageUrl.trim() : undefined;
    if (!isAdminVerified || (!adminMsg && !cleanImage)) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const lastMessagePreview = adminMsg || (cleanImage ? 'Sent an image' : '');

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'admin',
      senderName: 'RaSa Support (Admin)',
      text: adminMsg,
      ...(cleanImage ? { imageUrl: cleanImage } : {}),
      time: timeStr,
      timestamp: now.toISOString(),
      readByAdmin: true,
      readByCustomer: false,
    };

    setChatConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          const nextConv: CustomerChatConversation = {
            ...c,
            lastMessage: lastMessagePreview,
            lastMessageTime: timeStr,
            unreadAdminCount: 0,
            unreadCustomerCount: (c.unreadCustomerCount || 0) + 1,
            messages: [...c.messages, newMsg],
          };
          if (firebaseUser && isAdminVerified) {
            void upsertChatConversationInFirestore(nextConv).catch(() => undefined);
          }
          return nextConv;
        }
        return c;
      })
    );
  };

  const markConversationReadByAdmin = (conversationId: string) => {
    if (!isAdminVerified) return;
    setChatConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        const nextConv = { ...c, unreadAdminCount: 0 };
        if (firebaseUser && isAdminVerified) {
          void upsertChatConversationInFirestore(nextConv).catch(() => undefined);
        }
        return nextConv;
      })
    );
  };

  const totalUnreadChatCount = useMemo(() => {
    return chatConversations.reduce((sum, c) => sum + (c.unreadAdminCount || 0), 0);
  }, [chatConversations]);

  return (
    <ShopContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        theme,
        isDarkMode: theme === 'dark',
        setTheme,
        toggleTheme,
        activePage,
        setActivePage,
        homeResetKey,
        selectedProductSlug,
        navigateToProduct,
        navigateBackFromProduct,
        lastProductNavigationOrigin,
        selectedCategorySlug,
        setSelectedCategorySlug,
        selectedSubcategorySlug,
        setSelectedSubcategorySlug,
        navigateToCategory,
        navigateToSubcategory,
        navigateToHome,
        lastProductClickLocation,
        recordProductClickLocation,
        scrollToProductSection,
        products,
        categories,
        addSubcategory,
        updateSubcategory,
        deleteSubcategory,
        toggleSubcategoryActive,
        moveSubcategory,
        addProduct,
        updateProduct,
        deleteProduct,
        addCategory,
        updateCategory,
        deleteCategory,
        toggleCategoryActive,
        moveCategory,
        cart,
        addToCart,
        updateCartQuantity,
        updateCartItemColor,
        removeFromCart,
        clearCart,
        buyNowItems,
        buyNowCoupon,
        startBuyNowCheckout,
        clearBuyNowItems,
        isCartOpen,
        setIsCartOpen,
        cartSubtotal,
        cartDiscount,
        cartDeliveryCharge,
        cartTotal,
        selectedDistrict,
        setSelectedDistrict,
        coupons,
        appliedCoupon,
        validateCouponCode,
        applyCoupon,
        applyBuyNowCoupon,
        removeCoupon,
        removeBuyNowCoupon,
        addCoupon,
        updateCoupon,
        deleteCoupon,
        toggleCouponStatus,
        wishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
        isInWishlist,
        isWishlistOpen,
        setIsWishlistOpen,
        wishlistToast,
        dismissWishlistToast,
        activeAccountTab,
        setActiveAccountTab,
        compareList,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isCompareOpen,
        setIsCompareOpen,
        quickViewProduct,
        openQuickView,
        closeQuickView,
        searchQuery,
        setSearchQuery,
        executeSearch,
        recentSearches,
        addRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        orders,
        createOrder,
        updateOrderStatus,
        cancelOrderByCustomer,
        lastConfirmedOrder,
        setLastConfirmedOrder,
        findOrderForTracking,
        refreshOrders,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
        activeRealtimeAlert,
        dismissActiveAlert,
        simulateStatusChange,
        priceAlerts,
        subscribePriceAlert,
        unsubscribePriceAlert,
        hasPriceAlert,
        getPriceAlert,
        triggerPriceDropAlert,
        firebaseUser,
        authLoading,
        isAdminVerified,
        firestoreSyncError,
        clearFirestoreSyncError,
        sessionNotice,
        clearSessionNotice,
        customers,
        refreshCustomers,
        currentUser,
        loginUser,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        sendPasswordReset,
        resendVerificationEmail,
        reloadVerificationStatus,
        logoutUser,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        addAddress,
        updateAddress,
        deleteAddress,
        updateUserProfile,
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
        reviews,
        addReview,
        updateReview,
        deleteReview,
        refreshReviews,
        toggleReviewHelpful,
        getProductReviews,
        isSpecialOfferPanelOpen,
        setIsSpecialOfferPanelOpen,
        openSpecialOfferPanel,
        closeSpecialOfferPanel,
        specialOfferProducts,
        toggleProductSpecialOffer,
        updateBannerSlides,
        topCategoryProducts,
        addTopCategoryProduct,
        updateTopCategoryProduct,
        deleteTopCategoryProduct,
        isTopCategoryPanelOpen,
        setIsTopCategoryPanelOpen,
        openTopCategoryPanel,
        closeTopCategoryPanel,
        openTopCategoryProductOrder,
        isGetAppOpen,
        setIsGetAppOpen,
        openGetApp,
        closeGetApp,
        isLiveChatOpen,
        setIsLiveChatOpen,
        openLiveChat,
        closeLiveChat,
        chatConversations,
        activeCustomerChatId,
        setActiveCustomerChatId,
        sendCustomerMessage,
        sendAdminMessage,
        markConversationReadByAdmin,
        totalUnreadChatCount,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};
