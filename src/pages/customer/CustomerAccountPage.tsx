import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  ShoppingBag,
  MapPin,
  Heart,
  LogOut,
  Truck,
  CheckCircle,
  Shield,
  AlertCircle,
  Package,
  Clock,
  Phone,
  Bell,
  Star,
  Camera,
  Pencil,
  Mail,
  X,
  XCircle,
  Upload,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Zap,
  Tag,
  Check,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import {
  formatBDT,
  BANGLADESH_DIVISIONS,
  BANGLADESH_DISTRICTS,
} from '../../data/bangladeshData';
import { ProductCard } from '../../components/product/ProductCard';
import { Order } from '../../types';
import { t } from '../../data/translations';
import {
  formatRaSaOrderCode,
  replaceLegacyOrderCodes,
  getOrderCancellationRemainingMs,
  formatCountdownHMS,
  formatOrderDateTime,
} from '../../utils';
import { hasMultipleColors, resolveProductColors } from '../../utils/colorGenerator';
import { getEffectiveProductStock, getMaxQuantityForLine } from '../../utils/stockUtils';
import { sortOrdersNewestFirst } from '../../lib/firestoreStore';

export const CustomerAccountPage: React.FC = () => {
  const {
    language,
    currentUser,
    logoutUser,
    resendVerificationEmail,
    reloadVerificationStatus,
    orders,
    products,
    wishlist,
    setActivePage,
    updateUserProfile,
    setIsAuthModalOpen,
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
    activeAccountTab,
    setActiveAccountTab,
    clearWishlist,
    cart,
    cartSubtotal,
    cartDiscount,
    cartDeliveryCharge,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    adminSettings,
    scrollToProductSection,
    addToCart,
    updateCartQuantity,
    updateCartItemColor,
    removeFromCart,
    clearCart,
    clearBuyNowItems,
    openQuickView,
    navigateToProduct,
    cancelOrderByCustomer,
  } = useShop();

  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ success?: boolean; message?: string }>({});

  const tr = t[language];
  const activeTab = activeAccountTab;
  const setActiveTab = setActiveAccountTab;

  const freeShippingThreshold = adminSettings.freeShippingThreshold;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);
  const freeShippingProgress =
    freeShippingThreshold > 0 ? Math.min(100, (cartSubtotal / freeShippingThreshold) * 100) : 100;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const res = applyCoupon(couponCode.trim());
    setCouponMsg(res);
    if (res.success) setCouponCode('');
  };

  const getOrderSkuCodes = (order: Order): string[] => {
    return Array.from(
      new Set(
        order.items
          .map((item) => {
            const matchedProduct = products.find(
              (p) =>
                p.id === item.productId ||
                p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
            );
            return (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
          })
          .filter(Boolean)
      )
    );
  };

  const [viewedOrder, setViewedOrder] = useState<Order | null>(null);
  const [orderPendingCancel, setOrderPendingCancel] = useState<Order | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const hasActiveCancellableOrder = orders.some(
    (ord) => getOrderCancellationRemainingMs(ord, nowMs) > 0
  );

  useEffect(() => {
    if (!hasActiveCancellableOrder) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveCancellableOrder]);

  const handleConfirmCancelOrder = async () => {
    if (!orderPendingCancel || isCancellingOrder) return;
    setIsCancellingOrder(true);
    setCancelFeedback(null);
    const res = await cancelOrderByCustomer(orderPendingCancel.id);
    setIsCancellingOrder(false);
    setCancelFeedback({
      type: res.success ? 'success' : 'error',
      message: res.message,
    });
    if (res.success) {
      if (viewedOrder && viewedOrder.id === orderPendingCancel.id) {
        setViewedOrder({ ...viewedOrder, status: 'Cancelled' });
      }
      setOrderPendingCancel(null);
      window.setTimeout(() => {
        setCancelFeedback((prev) => (prev?.type === 'success' ? null : prev));
      }, 5000);
    } else {
      setOrderPendingCancel(null);
    }
  };

  // Customer Profile Add/Edit state
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [isEditingProfileInline, setIsEditingProfileInline] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(currentUser?.photo || '');
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileEmail, setProfileEmail] = useState(currentUser?.email || '');
  const [profileDivision, setProfileDivision] = useState(currentUser?.division || '');
  const [profileDistrict, setProfileDistrict] = useState(currentUser?.district || '');
  const [profileThana, setProfileThana] = useState(currentUser?.thana || '');
  const [profileAddress, setProfileAddress] = useState(currentUser?.address || '');
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);
  const [profileError, setProfileError] = useState('');
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);
  const modalPhotoInputRef = useRef<HTMLInputElement | null>(null);

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-neutral-900 border border-transparent dark:border-neutral-800 flex items-center justify-center mx-auto text-slate-400 dark:text-neutral-400">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-neutral-100">Sign in to your account</h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400">
          Access your order history, track shipments, and manage saved delivery addresses.
        </p>
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer"
        >
          {tr.login} / {tr.register}
        </button>
      </div>
    );
  }

  // Filter user orders strictly to the signed-in account's own orders (latest order first)
  const myOrders = sortOrdersNewestFirst(
    orders.filter((ord) => {
      if (ord.userId) {
        return ord.userId === currentUser.id;
      }
      return Boolean(
        currentUser.email &&
          ord.customer?.email &&
          ord.customer.email.toLowerCase() === currentUser.email.toLowerCase()
      );
    })
  );
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const defaultSavedAddress =
    currentUser.savedAddresses.find((a) => a.isDefault) || currentUser.savedAddresses[0];
  const resolvedProfileDivision =
    currentUser.division?.trim() || defaultSavedAddress?.division || '';
  const resolvedProfileDistrict =
    currentUser.district?.trim() || defaultSavedAddress?.district || '';
  const resolvedProfileThana =
    currentUser.thana?.trim() || defaultSavedAddress?.thana || '';
  const resolvedProfileAddress =
    currentUser.address?.trim() ||
    (defaultSavedAddress ? defaultSavedAddress.streetAddress : '');
  const resolvedLocationSummary = [
    resolvedProfileAddress,
    resolvedProfileThana,
    resolvedProfileDistrict,
    resolvedProfileDivision,
  ]
    .filter(Boolean)
    .join(', ');

  // Cascading lists for Bangladesh Profile & Address forms
  const profileAvailableDistricts = profileDivision
    ? BANGLADESH_DISTRICTS.filter(
        (d) => d.division.toLowerCase() === profileDivision.toLowerCase()
      )
    : [];
  const profileSelectedDistrictObj = profileDistrict
    ? BANGLADESH_DISTRICTS.find((d) => d.name === profileDistrict) || null
    : null;
  const profileAvailableThanas = profileSelectedDistrictObj?.thanas || [];

  const detectBangladeshAreaFromText = (
    text: string
  ): { division: string; district: string; thana: string } | null => {
    const q = text.toLowerCase().trim();
    if (!q) return null;

    // 1. Check if text mentions an explicit district (prioritize matching a thana inside that district)
    const matchedDistrict = BANGLADESH_DISTRICTS.find(
      (dist) => q.includes(dist.name.toLowerCase()) || q.includes(dist.nameBn)
    );
    if (matchedDistrict) {
      const matchedThanaInDist = matchedDistrict.thanas.find((th) => {
        const normalized = th.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
        return normalized.length >= 3 && q.includes(normalized);
      });
      return {
        division: matchedDistrict.division,
        district: matchedDistrict.name,
        thana: matchedThanaInDist || matchedDistrict.thanas[0] || '',
      };
    }

    // 2. Check if text mentions an explicit division (e.g. "sylhet" -> auto Sylhet)
    const matchedDivision = BANGLADESH_DIVISIONS.find(
      (div) => q.includes(div.name.toLowerCase()) || q.includes(div.nameBn)
    );
    if (matchedDivision) {
      const divDistricts = BANGLADESH_DISTRICTS.filter(
        (d) => d.division.toLowerCase() === matchedDivision.name.toLowerCase()
      );
      for (const dist of divDistricts) {
        const matchedThanaInDiv = dist.thanas.find((th) => {
          const normalized = th.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
          return normalized.length >= 3 && q.includes(normalized);
        });
        if (matchedThanaInDiv) {
          return {
            division: dist.division,
            district: dist.name,
            thana: matchedThanaInDiv,
          };
        }
      }
      const firstDist = divDistricts[0];
      return {
        division: matchedDivision.name,
        district: firstDist?.name || matchedDivision.name,
        thana: firstDist?.thanas[0] || '',
      };
    }

    // 3. Match any specific thana/area across all 64 districts
    for (const dist of BANGLADESH_DISTRICTS) {
      for (const th of dist.thanas) {
        const normalizedThana = th.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
        if (normalizedThana.length >= 4 && q.includes(normalizedThana)) {
          return {
            division: dist.division,
            district: dist.name,
            thana: th,
          };
        }
      }
    }

    return null;
  };

  const handleProfileDivisionChange = (newDiv: string) => {
    setProfileDivision(newDiv);
    setProfileDistrict('');
    setProfileThana('');
  };

  const handleProfileDistrictChange = (newDist: string) => {
    setProfileDistrict(newDist);
    setProfileThana('');
    if (!newDist) return;
    const distObj = BANGLADESH_DISTRICTS.find((d) => d.name === newDist);
    if (distObj) {
      setProfileDivision(distObj.division);
    }
  };

  const handleProfileAddressChange = (val: string) => {
    setProfileAddress(val);
    const detected = detectBangladeshAreaFromText(val);
    if (detected) {
      setProfileDivision(detected.division);
      setProfileDistrict(detected.district);
      if (detected.thana) setProfileThana(detected.thana);
    }
  };

  const openProfileEditorModal = () => {
    setProfilePhoto(currentUser.photo || '');
    setProfileName(currentUser.name || '');
    setProfilePhone(currentUser.phone || '');
    setProfileEmail(currentUser.email || '');
    setProfileDivision(resolvedProfileDivision);
    setProfileDistrict(resolvedProfileDistrict);
    setProfileThana(resolvedProfileThana);
    setProfileAddress(currentUser.address || resolvedProfileAddress || '');
    setProfileError('');
    setShowEditProfileModal(true);
  };

  const startInlineProfileEdit = () => {
    setProfilePhoto(currentUser.photo || '');
    setProfileName(currentUser.name || '');
    setProfilePhone(currentUser.phone || '');
    setProfileEmail(currentUser.email || '');
    setProfileDivision(resolvedProfileDivision);
    setProfileDistrict(resolvedProfileDistrict);
    setProfileThana(resolvedProfileThana);
    setProfileAddress(currentUser.address || resolvedProfileAddress || '');
    setProfileError('');
    setIsEditingProfileInline(true);
  };

  const handlePhotoFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    applyImmediately = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxSize = 360;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setProfilePhoto(compressed);
          if (applyImmediately) {
            updateUserProfile({ photo: compressed });
            setProfileSavedNotice(true);
            setTimeout(() => setProfileSavedNotice(false), 3000);
          }
        } else {
          setProfilePhoto(result);
          if (applyImmediately) {
            updateUserProfile({ photo: result });
          }
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfileDetails = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (!profileName.trim()) {
      setProfileError(language === 'bn' ? 'গ্রাহকের নাম লিখুন।' : 'Please enter customer name.');
      return;
    }
    if (!profilePhone.trim()) {
      setProfileError(
        language === 'bn' ? 'মোবাইল নম্বর লিখুন।' : 'Please enter a valid mobile number.'
      );
      return;
    }

    updateUserProfile({
      photo: profilePhoto.trim() || undefined,
      name: profileName.trim(),
      phone: profilePhone.trim(),
      email: profileEmail.trim(),
      division: profileDivision.trim(),
      district: profileDistrict.trim(),
      thana: profileThana.trim(),
      address: profileAddress.trim() || undefined,
    });
    setShowEditProfileModal(false);
    setIsEditingProfileInline(false);
    setProfileSavedNotice(true);
    setTimeout(() => setProfileSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-5">
      {/* Hidden quick photo input for avatar upload */}
      <input
        ref={photoFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handlePhotoFileChange(e, true)}
      />

      {/* 1. Profile Banner Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-blue-600 dark:bg-neutral-900 text-white dark:text-neutral-100 border border-blue-700 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg dark:shadow-none">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            {currentUser.photo ? (
              <img
                src={currentUser.photo}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border-2 border-white/70 dark:border-neutral-700 shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-blue-700 dark:bg-neutral-800 border border-white/30 dark:border-neutral-700 flex items-center justify-center text-white dark:text-neutral-100 text-xl font-extrabold shadow-md">
                {currentUser.name.charAt(0)}
              </div>
            )}
            <button
              type="button"
              onClick={() => photoFileInputRef.current?.click()}
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-blue-700 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 flex items-center justify-center border-2 border-white dark:border-neutral-900 shadow-md transition-colors cursor-pointer"
              title={currentUser.photo ? 'Change Customer Photo' : 'Add Customer Photo'}
            >
              <Camera className="w-3.5 h-3.5 text-white dark:text-neutral-950" />
            </button>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white dark:text-neutral-100">
                {currentUser.name}
              </h1>
              {currentUser.role === 'admin' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-800 dark:bg-neutral-800 text-white dark:text-neutral-100 flex items-center gap-1 border border-white/30 dark:border-neutral-700">
                  <Shield className="w-3 h-3 text-white dark:text-neutral-100" /> Admin
                </span>
              )}
            </div>
            <p className="text-xs text-white dark:text-neutral-300 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{currentUser.phone || 'No phone added'}</span>
              <span>·</span>
              <span>{currentUser.email || 'No email added'}</span>
              {currentUser.email && (
                currentUser.emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-100 border border-emerald-300/40 dark:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-700">
                    <CheckCircle className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/25 text-amber-100 border border-amber-300/40 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700">
                      <AlertCircle className="w-3 h-3" /> Unverified
                    </span>
                    <button
                      type="button"
                      disabled={verificationBusy}
                      onClick={async () => {
                        setVerificationBusy(true);
                        try {
                          await resendVerificationEmail();
                          setVerificationMsg('Verification email sent! Check your inbox.');
                        } catch {
                          setVerificationMsg('Please wait a moment before requesting another email.');
                        } finally {
                          setVerificationBusy(false);
                        }
                      }}
                      className="text-[10px] font-bold underline text-white/95 hover:text-white cursor-pointer"
                    >
                      Resend
                    </button>
                    <button
                      type="button"
                      disabled={verificationBusy}
                      onClick={async () => {
                        setVerificationBusy(true);
                        const ok = await reloadVerificationStatus();
                        setVerificationMsg(ok ? 'Email verified successfully!' : 'Still pending verification.');
                        setVerificationBusy(false);
                      }}
                      className="text-[10px] font-bold underline text-white/95 hover:text-white cursor-pointer"
                    >
                      Check
                    </button>
                  </span>
                )
              )}
            </p>
            {verificationMsg && (
              <p className="text-[11px] text-white/90 dark:text-neutral-300 mt-1">{verificationMsg}</p>
            )}
            <p className="text-xs text-white dark:text-neutral-300 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-white dark:text-neutral-400 shrink-0" />
              <span className="truncate max-w-lg text-white dark:text-neutral-300">
                {resolvedLocationSummary ||
                  (language === 'bn'
                    ? 'ঠিকানা যোগ করা হয়নি — প্রোফাইলে যোগ করুন'
                    : 'No address added yet')}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Edit / Add Customer Profile Info */}
          <button
            type="button"
            onClick={openProfileEditorModal}
            className="py-2.5 px-4 bg-blue-700 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 border border-blue-500 dark:border-neutral-200 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-white dark:text-neutral-950" />
            <span>
              {!currentUser.photo || !resolvedProfileAddress
                ? language === 'bn'
                  ? 'প্রোফাইল যোগ / এডিট'
                  : 'Add / Edit Profile'
                : language === 'bn'
                ? 'প্রোফাইল এডিট'
                : 'Edit Profile'}
            </span>
          </button>

          {/* Notification Quick Bell */}
          <button
            onClick={() => setActiveTab('notifications')}
            className="relative p-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white dark:text-neutral-100 border border-blue-500 dark:border-neutral-700 transition-colors cursor-pointer"
            title="Real-Time Notifications"
          >
            <Bell className="w-4 h-4 text-white dark:text-neutral-100" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 border border-white/60 dark:border-neutral-900 font-bold text-[10px] flex items-center justify-center tabular-nums animate-pulse">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {currentUser.role === 'admin' && (
            <button
              onClick={() => setActivePage('admin')}
              className="py-2.5 px-4 bg-blue-700 hover:bg-blue-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white dark:text-neutral-100 border border-blue-500 dark:border-neutral-700 font-bold text-xs rounded-xl transition-colors shadow-sm cursor-pointer"
            >
              Go to Admin Panel →
            </button>
          )}

          <button
            onClick={() => {
              logoutUser();
              setActivePage('home');
            }}
            className="py-2.5 px-4 bg-blue-700 hover:bg-blue-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white dark:text-neutral-200 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 border border-blue-500 dark:border-neutral-700 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-white dark:text-neutral-200" />
            <span>{tr.logout}</span>
          </button>
        </div>
      </div>

      {profileSavedNotice && (
        <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 text-black dark:text-neutral-100 text-xs font-bold flex items-center gap-2 shadow-2xs">
          <CheckCircle className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
          <span>
            {language === 'bn'
              ? 'কাস্টমার প্রোফাইল সফলভাবে আপডেট করা হয়েছে!'
              : 'Customer profile details saved successfully!'}
          </span>
        </div>
      )}

      {/* 2. Navigation Tabs */}
      <div className="flex border-b border-blue-200 dark:border-neutral-800 overflow-x-auto no-scrollbar gap-2">
        <button
          onClick={() => setActiveTab('orders')}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'orders'
              ? 'border-blue-700 dark:border-neutral-100 text-black dark:text-neutral-100 bg-blue-50/70 dark:bg-neutral-900 rounded-t-lg'
              : 'border-transparent text-black dark:text-neutral-400 hover:text-black dark:hover:text-neutral-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
          <span>{tr.myOrders} ({myOrders.length})</span>
        </button>

        {/* Real-Time Notifications Tab */}
        <button
          onClick={() => setActiveTab('notifications')}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'notifications'
              ? 'border-blue-700 dark:border-neutral-100 text-black dark:text-neutral-100 bg-blue-50/70 dark:bg-neutral-900 rounded-t-lg'
              : 'border-transparent text-black dark:text-neutral-400 hover:text-black dark:hover:text-neutral-100'
          }`}
        >
          <div className="relative">
            <Bell className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 dark:bg-neutral-100 rounded-full animate-ping" />
            )}
          </div>
          <span>{language === 'bn' ? 'রিয়েল-টাইম নোটিফিকেশন' : 'Live Notifications'}</span>
          {unreadNotificationCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 tabular-nums">
              {unreadNotificationCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('cart')}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'cart'
              ? 'border-blue-700 dark:border-neutral-100 text-black dark:text-neutral-100 bg-blue-50/70 dark:bg-neutral-900 rounded-t-lg'
              : 'border-transparent text-black dark:text-neutral-400 hover:text-black dark:hover:text-neutral-100'
          }`}
        >
          <ShoppingCart className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
          <span>
            {language === 'bn' ? 'অ্যাড টু কার্ট' : 'Add to Cart'} ({cartItemCount})
          </span>
        </button>

        <button
          onClick={() => setActiveTab('wishlist')}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'wishlist'
              ? 'border-blue-700 dark:border-neutral-100 text-black dark:text-neutral-100 bg-blue-50/70 dark:bg-neutral-900 rounded-t-lg'
              : 'border-transparent text-black dark:text-neutral-400 hover:text-black dark:hover:text-neutral-100'
          }`}
        >
          <Heart className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
          <span>{tr.wishlist} ({wishlist.length})</span>
        </button>

        <button
          onClick={() => {
            setIsEditingProfileInline(false);
            setActiveTab('profile');
          }}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'profile'
              ? 'border-blue-700 dark:border-neutral-100 text-black dark:text-neutral-100 bg-blue-50/70 dark:bg-neutral-900 rounded-t-lg'
              : 'border-transparent text-black dark:text-neutral-400 hover:text-black dark:hover:text-neutral-100'
          }`}
        >
          <User className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
          <span>{language === 'bn' ? 'প্রোফাইল তথ্য' : 'Profile Info'}</span>
        </button>
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: My Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {cancelFeedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
                cancelFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {cancelFeedback.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{cancelFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setCancelFeedback(null)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {myOrders.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800">
              <ShoppingBag className="w-10 h-10 text-blue-600 dark:text-neutral-300 mx-auto mb-2" />
              <h3 className="text-base font-bold text-black dark:text-neutral-100">No orders yet</h3>
              <p className="text-xs text-black dark:text-neutral-400 mt-1">
                Your past orders and live tracking updates will appear here.
              </p>
            </div>
          ) : (
            myOrders.map((ord) => {
              const displayOrderNo = formatRaSaOrderCode(ord.orderNumber);
              const skuCodes = getOrderSkuCodes(ord);
              const cancelRemainingMs = getOrderCancellationRemainingMs(ord, nowMs);
              const canCancelNow = cancelRemainingMs > 0;
              return (
              <div
                key={ord.id}
                className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-100 dark:border-neutral-800">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-extrabold text-sm text-black dark:text-neutral-100 font-mono tabular-nums">
                      Order ID: {displayOrderNo}
                    </span>
                    {skuCodes.length > 0 && (
                      <span className="text-xs font-mono text-slate-500 dark:text-neutral-400 tabular-nums">
                        · {skuCodes.join(' · ')}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        ord.status === 'Cancelled'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-blue-700 dark:text-neutral-200'
                      }`}
                    >
                      {ord.status === 'Delivered' ? (
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : ord.status === 'Shipped' || ord.status === 'Out for Delivery' ? (
                        <Truck className="w-3.5 h-3.5 shrink-0" />
                      ) : ord.status === 'Cancelled' ? (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{ord.status}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-black dark:text-neutral-400 font-medium tabular-nums">
                      {formatOrderDateTime(ord, 'short').fullText}
                    </span>
                    <span className="font-extrabold text-blue-600 dark:text-neutral-100 text-sm tabular-nums">
                      {formatBDT(ord.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Items + 3-Hour Cancellation Control */}
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div
                    className={`flex-1 min-w-0 grid grid-cols-1 gap-3 ${
                      ord.items.length > 1 || !canCancelNow ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                  {ord.items.map((item, i) => {
                    const matchedProduct = products.find(
                      (p) =>
                        p.id === item.productId ||
                        p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                    );
                    const targetSlug = matchedProduct?.slug || item.productId;
                    const resolvedSku = (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
                    return (
                      <div key={i} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-blue-50/40 dark:bg-neutral-800/70 border border-blue-100 dark:border-neutral-800">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            onClick={() => navigateToProduct(targetSlug, 'My Orders', 'আমার অর্ডার')}
                            className="w-12 h-12 rounded-lg object-cover bg-white dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 shrink-0 cursor-pointer"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigateToProduct(targetSlug, 'My Orders', 'আমার অর্ডার')}
                              className="text-xs font-bold text-black dark:text-neutral-100 hover:underline truncate block max-w-full text-left transition-colors cursor-pointer"
                            >
                              {item.name}
                            </button>
                            {resolvedSku && (
                              <p className="text-[11px] font-mono tabular-nums text-black dark:text-neutral-400 truncate">
                                {tr.sku}: {resolvedSku}
                              </p>
                            )}
                            <p className="text-[11px] text-black dark:text-neutral-400 tabular-nums">
                              Qty: {item.quantity} · {formatBDT(item.price)}
                            </p>
                          </div>
                        </div>
                        {ord.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                sessionStorage.setItem('probaho_open_review_for', targetSlug);
                              } catch (e) {
                                console.error(e);
                              }
                              navigateToProduct(targetSlug, 'My Orders', 'আমার অর্ডার');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-neutral-900 dark:hover:bg-neutral-700 text-black dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
                            title="Rate & review this purchased item"
                          >
                            <Star className="w-3 h-3 fill-blue-600 text-blue-600 dark:fill-neutral-100 dark:text-neutral-100" />
                            <span>{language === 'bn' ? 'রিভিউ' : 'Review'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                  </div>

                  {canCancelNow && (
                    <div className="shrink-0 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-900/60 lg:min-w-[210px]">
                      <div className="flex items-center gap-2 text-xs">
                        <Clock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span className="text-slate-600 dark:text-neutral-300 font-medium whitespace-nowrap">
                          {language === 'bn' ? 'বাতিলের সময় বাকি' : 'Cancel within'}
                        </span>
                        <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatCountdownHMS(cancelRemainingMs)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOrderPendingCancel(ord)}
                        disabled={isCancellingOrder && orderPendingCancel?.id === ord.id}
                        className="py-1.5 px-4 bg-white hover:bg-rose-600 dark:bg-neutral-900 dark:hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 dark:hover:text-white border border-rose-300 hover:border-rose-600 dark:border-rose-800/80 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{language === 'bn' ? 'বাতিল করুন' : 'Cancel'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Payment Footer */}
                <div className="pt-3 border-t border-blue-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-black dark:text-neutral-300">
                    Payment: <strong className="text-black dark:text-neutral-100">{ord.paymentMethod}</strong> (
                    {ord.paymentStatus})
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewedOrder(ord)}
                    className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-colors shadow-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>View Order</span>
                  </button>
                </div>
              </div>
              );
            })
          )}
        </div>
      )}

      {/* Real-Time Order Notifications */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          {/* Header & Controls */}
          <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                </div>
                <h2 className="text-base font-extrabold text-black dark:text-neutral-100">
                  {language === 'bn' ? 'অর্ডার স্ট্যাটাস নোটিফিকেশন' : 'Live Order Status Alerts'}
                </h2>
                {unreadNotificationCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950">
                    {unreadNotificationCount} New
                  </span>
                )}
              </div>
              <p className="text-xs text-black dark:text-neutral-400 mt-1">
                Real-time updates whenever your consignments move between warehouse, courier, and doorstep.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadNotificationCount > 0 && (
                <button
                  onClick={markAllNotificationsAsRead}
                  className="py-1.5 px-3 bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-black dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Mark All as Read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearNotifications}
                  className="py-1.5 px-3 text-black dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Clear History
                </button>
              )}
            </div>
          </div>

          {/* Notifications Feed */}
          {notifications.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800">
              <Bell className="w-10 h-10 text-blue-600 dark:text-neutral-300 mx-auto mb-2" />
              <h3 className="text-base font-bold text-black dark:text-neutral-100">No status alerts yet</h3>
              <p className="text-xs text-black dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                When your order is verified, packed, or dispatched by Pathao / Steadfast Courier, real-time alerts will appear right here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notif) => {
                const targetOrder = myOrders.find(
                  (o) =>
                    o.id === notif.orderId ||
                    o.orderNumber === notif.orderNumber ||
                    formatRaSaOrderCode(o.orderNumber) === formatRaSaOrderCode(notif.orderNumber)
                );
                const matchedNotifProduct =
                  notif.productId || notif.productSlug
                    ? products.find(
                        (p) =>
                          (notif.productId && p.id === notif.productId) ||
                          (notif.productSlug && p.slug === notif.productSlug)
                      )
                    : undefined;
                const notifSku = matchedNotifProduct?.sku?.replace(/^PBD-/i, '');
                const targetSkus = targetOrder ? getOrderSkuCodes(targetOrder) : [];
                const displaySkuLabel = targetSkus.length > 0 ? targetSkus.join(' · ') : notifSku;
                const isPriceDrop = notif.type === 'price-drop';
                const displayOrderCode = formatRaSaOrderCode(
                  targetOrder?.orderNumber || notif.orderNumber
                );

                return (
                  <div
                    key={notif.id}
                    onClick={() => markNotificationAsRead(notif.id)}
                    className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer ${
                      notif.read
                        ? 'bg-white dark:bg-neutral-900 border-blue-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-700'
                        : 'bg-blue-50/60 dark:bg-neutral-800/80 border-blue-300 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-neutral-600 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Icon */}
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-600 dark:text-neutral-200 flex items-center justify-center shrink-0 mt-0.5">
                        {notif.newStatus === 'Delivered' ? (
                          <CheckCircle className="w-5 h-5 text-blue-600 dark:text-neutral-200" />
                        ) : notif.newStatus === 'Shipped' || notif.newStatus === 'Out for Delivery' ? (
                          <Truck className="w-5 h-5 text-blue-600 dark:text-neutral-200" />
                        ) : (
                          <Package className="w-5 h-5 text-blue-600 dark:text-neutral-200" />
                        )}
                      </div>

                      <div className="space-y-1">
                        {(displaySkuLabel || notif.oldStatus || (!isPriceDrop && notif.newStatus)) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-neutral-400">
                            {displaySkuLabel && (
                              <span className="font-mono font-semibold text-slate-700 dark:text-neutral-200 tabular-nums">
                                {displaySkuLabel}
                              </span>
                            )}
                            {displaySkuLabel && (!isPriceDrop && notif.newStatus) && (
                              <span aria-hidden="true">·</span>
                            )}
                            {notif.oldStatus ? (
                              <span className="font-mono flex items-center gap-1">
                                <span>{notif.oldStatus}</span>
                                <span aria-hidden="true">→</span>
                                <strong className="text-black dark:text-neutral-100 font-bold">
                                  {notif.newStatus}
                                </strong>
                              </span>
                            ) : (
                              !isPriceDrop &&
                              notif.newStatus && (
                                <span className="font-semibold text-blue-700 dark:text-neutral-200">
                                  {notif.newStatus}
                                </span>
                              )
                            )}
                          </div>
                        )}

                        <h4 className="text-sm font-extrabold text-black dark:text-neutral-100 font-mono tabular-nums">
                          {isPriceDrop ? notif.title : `Order ID: ${displayOrderCode}`}
                        </h4>
                        <p className="text-xs text-black dark:text-neutral-300 leading-relaxed">
                          {isPriceDrop
                            ? notif.message
                            : replaceLegacyOrderCodes(notif.message, displayOrderCode)}
                        </p>

                        <span className="text-[11px] text-slate-500 dark:text-neutral-400 block pt-0.5 tabular-nums">
                          {new Date(notif.timestamp).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      {targetOrder && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markNotificationAsRead(notif.id);
                            setViewedOrder(targetOrder);
                          }}
                          className="py-2 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-colors shadow-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>View Order</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add to Cart Tab */}
      {activeTab === 'cart' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-blue-200 dark:border-neutral-800 shadow-2xs">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-black dark:text-neutral-100">
                  {language === 'bn' ? 'অ্যাড টু কার্ট আইটেম' : 'Add to Cart Items'}
                </h3>
                <span className="text-xs bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold px-2 py-0.5 rounded-full shadow-2xs tabular-nums">
                  {cartItemCount}
                </span>
              </div>
              <p className="text-xs text-black dark:text-neutral-400 mt-0.5">
                {language === 'bn'
                  ? `${currentUser.name} প্রোফাইলে সংরক্ষিত কার্ট আইটেমসমূহ`
                  : `Shopping cart items saved to ${currentUser.name}'s account profile`}
              </p>
            </div>

            {cart.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearCart}
                  className="py-2 px-3 border border-blue-200 dark:border-neutral-700 hover:bg-blue-50 dark:hover:bg-neutral-800 text-black dark:text-neutral-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  {language === 'bn' ? 'খালি করুন' : 'Clear Cart'}
                </button>
              </div>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-blue-600 dark:text-neutral-200 flex items-center justify-center mx-auto shadow-2xs">
                <ShoppingCart className="w-8 h-8 stroke-[1.8]" />
              </div>
              <h3 className="text-base font-bold text-black dark:text-neutral-100">
                {tr.yourCartIsEmpty}
              </h3>
              <p className="text-xs text-black dark:text-neutral-400 max-w-sm mx-auto">
                {language === 'bn'
                  ? 'স্টোর থেকে পছন্দের পণ্য এবং রঙ নির্বাচন করে কার্টে যোগ করুন।'
                  : 'Add products and your preferred colors from the store to view and checkout here.'}
              </p>
              <button
                type="button"
                onClick={() => setActivePage('products')}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs shadow-xs transition-all cursor-pointer"
              >
                {language === 'bn' ? 'পণ্য ব্রাউজ করুন' : 'Browse Store'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Free Delivery Meter */}
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-blue-900 dark:text-neutral-200">
                  <Truck className="w-4 h-4 text-blue-600 dark:text-neutral-300 shrink-0" />
                  <span>
                    {amountToFreeShipping === 0
                      ? tr.freeShippingQualified
                      : tr.freeShippingNotice.replace('{amount}', formatBDT(amountToFreeShipping))}
                  </span>
                </div>
                <div className="w-full sm:w-48 h-2 bg-blue-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-neutral-200 rounded-full transition-all duration-500"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Cart Items List */}
                <div className="lg:col-span-8 bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800 shadow-xs overflow-hidden divide-y divide-blue-100 dark:divide-neutral-800">
                {cart.map((item) => {
                  const liveProduct = products.find((p) => p.id === item.product.id) || item.product;
                  const totalProductStock = getEffectiveProductStock(liveProduct);
                  const maxAllowedForLine = getMaxQuantityForLine(
                    liveProduct,
                    cart,
                    item.selectedSize,
                    item.selectedColor?.hex,
                    item.selectedColor?.name
                  );
                  const atMaxStock = item.quantity >= maxAllowedForLine || totalProductStock <= 0;
                  const needsColorChoice = hasMultipleColors(liveProduct) && !item.selectedColor?.name;
                  const availableColors = resolveProductColors(liveProduct);

                  return (
                    <div
                      key={`${item.product.id}-${item.selectedSize}-${item.selectedColor?.hex}-${item.selectedColor?.name || ''}`}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={item.selectedColor?.image || item.product.images[0]}
                          alt={item.product.name}
                          onClick={() => navigateToProduct(item.product.slug, 'Add to Cart', 'অ্যাড টু কার্ট')}
                          className="w-16 h-16 rounded-2xl object-cover bg-slate-100 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 shrink-0 cursor-pointer"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-neutral-400">
                            <span className="font-bold uppercase tracking-wider">{item.product.brand}</span>
                            {item.product.sku && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {tr.sku}: {item.product.sku}
                                </span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateToProduct(item.product.slug, 'Add to Cart', 'অ্যাড টু কার্ট')}
                            className="text-sm font-bold text-black dark:text-neutral-100 hover:text-blue-600 dark:hover:text-white line-clamp-1 text-left cursor-pointer"
                          >
                            {language === 'bn' ? item.product.nameBn : item.product.name}
                          </button>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-neutral-400 mt-1">
                            {item.selectedSize && (
                              <span>
                                Size: <strong className="text-black dark:text-neutral-200">{item.selectedSize}</strong>
                              </span>
                            )}
                            {item.selectedColor && (
                              <span className="inline-flex items-center gap-1">
                                Color:
                                <span
                                  className="w-3 h-3 rounded-full border border-slate-300 dark:border-neutral-600 inline-block"
                                  style={{ backgroundColor: item.selectedColor.hex }}
                                />
                                <strong className="text-black dark:text-neutral-200">
                                  {language === 'bn'
                                    ? item.selectedColor.nameBn || item.selectedColor.name
                                    : item.selectedColor.name}
                                </strong>
                              </span>
                            )}
                          </div>

                          {needsColorChoice && (
                            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-rose-600 dark:text-amber-300">
                                {language === 'bn' ? 'রং নির্বাচন করুন:' : 'Select color:'}
                              </span>
                              {availableColors.map((col) => (
                                <button
                                  key={`${col.name}-${col.hex}`}
                                  type="button"
                                  onClick={() =>
                                    updateCartItemColor(
                                      item.product.id,
                                      item.selectedSize,
                                      item.selectedColor?.hex,
                                      col,
                                      item.selectedColor?.name
                                    )
                                  }
                                  className="w-4 h-4 rounded-full border border-slate-300 dark:border-neutral-600 hover:scale-110 transition-transform cursor-pointer"
                                  style={{ backgroundColor: col.hex }}
                                  title={col.name}
                                />
                              ))}
                            </div>
                          )}

                          {/* Clicked Origin Location Pill */}
                          <div className="mt-2 flex items-center gap-2 flex-wrap">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-xs text-blue-900 dark:text-neutral-200">
                              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300 shrink-0" />
                              <span className="font-semibold text-slate-500 dark:text-neutral-400">
                                {language === 'bn' ? 'লোকেশন:' : 'Location:'}
                              </span>
                              <span className="font-bold text-blue-700 dark:text-neutral-100">
                                {language === 'bn'
                                  ? item.sourceLocationBn || item.sourceLocation || 'হোম পেজ · ক্যাটালগ'
                                  : item.sourceLocation || 'Home Page · Catalog'}
                              </span>
                            </div>

                            {item.sourceSectionId && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  scrollToProductSection(item.sourceSectionId);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-neutral-300 hover:text-blue-800 dark:hover:text-white hover:underline cursor-pointer"
                                title="Scroll to this product's shelf"
                              >
                                <span>{language === 'bn' ? 'সেলফ দেখুন ↗' : 'View on Shelf ↗'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="flex flex-col items-center gap-0.5">
                          <div className="flex items-center border border-slate-300 dark:border-neutral-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-neutral-800">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.product.id,
                                  item.quantity - 1,
                                  item.selectedSize,
                                  item.selectedColor?.hex,
                                  item.selectedColor?.name
                                )
                              }
                              className="px-2.5 py-1 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 cursor-pointer"
                              title="Decrease"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 py-1 text-xs font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={atMaxStock}
                              onClick={() =>
                                updateCartQuantity(
                                  item.product.id,
                                  item.quantity + 1,
                                  item.selectedSize,
                                  item.selectedColor?.hex,
                                  item.selectedColor?.name
                                )
                              }
                              className={`px-2.5 py-1 ${
                                atMaxStock
                                  ? 'text-slate-300 dark:text-neutral-600 cursor-not-allowed'
                                  : 'text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 cursor-pointer'
                              }`}
                              title={atMaxStock ? `Max stock: ${totalProductStock}` : 'Increase'}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {atMaxStock && (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                              Max {totalProductStock}
                            </span>
                          )}
                        </div>

                        <div className="text-right min-w-[84px]">
                          <span className="text-sm font-extrabold text-blue-950 dark:text-neutral-100 tabular-nums block">
                            {formatBDT(item.product.discountPrice * item.quantity)}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-neutral-500 tabular-nums">
                            {formatBDT(item.product.discountPrice)} / unit
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(
                              item.product.id,
                              item.selectedSize,
                              item.selectedColor?.hex,
                              item.selectedColor?.name
                            )
                          }
                          className="p-2 text-slate-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-neutral-100 rounded-lg hover:bg-red-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cart Summary Card */}
              <div className="lg:col-span-4 bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800 shadow-xs p-5 space-y-4">
                <h4 className="text-sm font-extrabold text-black dark:text-neutral-100 border-b border-blue-100 dark:border-neutral-800 pb-2.5">
                  {tr.orderSummary}
                </h4>

                {/* Coupon */}
                <div>
                  {appliedCoupon ? (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 text-xs text-emerald-800 dark:text-neutral-200 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-neutral-200 shrink-0" />
                        <span>
                          Coupon <strong>{appliedCoupon.code}</strong> applied
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-xs text-red-600 dark:text-neutral-300 hover:underline font-bold cursor-pointer"
                      >
                        {tr.removeCoupon}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="space-y-2">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            placeholder={language === 'bn' ? 'কুপন কোড' : 'Coupon Code'}
                            aria-label="Coupon Code"
                            className="w-full py-2 pl-9 pr-2 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 placeholder:normal-case border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 uppercase font-semibold"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                        >
                          {tr.apply}
                        </button>
                      </div>
                      {couponMsg.message && (
                        <p
                          className={`text-[11px] ${
                            couponMsg.success
                              ? 'text-emerald-600 dark:text-neutral-200'
                              : 'text-red-600 dark:text-neutral-400'
                          }`}
                        >
                          {couponMsg.message}
                        </p>
                      )}
                    </form>
                  )}
                </div>

                <div className="space-y-2 text-xs text-slate-600 dark:text-neutral-400 pt-3 border-t border-blue-100 dark:border-neutral-800">
                  <div className="flex justify-between">
                    <span>{tr.subtotal}</span>
                    <span className="font-bold text-black dark:text-neutral-100 tabular-nums">
                      {formatBDT(cartSubtotal)}
                    </span>
                  </div>
                  {cartDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>{tr.discount}</span>
                      <span className="tabular-nums">-{formatBDT(cartDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>{tr.deliveryFee}</span>
                    <span className="font-bold text-black dark:text-neutral-100 tabular-nums">
                      {cartDeliveryCharge === 0 ? (
                        <span className="text-emerald-600 dark:text-neutral-100 font-bold">
                          FREE DELIVERY
                        </span>
                      ) : (
                        formatBDT(cartDeliveryCharge)
                      )}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-blue-100 dark:border-neutral-800 flex justify-between text-sm font-extrabold text-black dark:text-neutral-100">
                    <span>{tr.total}</span>
                    <span className="text-blue-600 dark:text-white tabular-nums">
                      {formatBDT(cartTotal)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      clearBuyNowItems();
                      setActivePage('checkout');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-white dark:fill-neutral-950 shrink-0" />
                    <span>{tr.buyNow}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePage('products');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-1.5 text-center text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200 font-semibold transition-colors cursor-pointer"
                  >
                    ← {tr.continueShopping}
                  </button>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Wishlist */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-blue-200 dark:border-neutral-800 shadow-2xs">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-black dark:text-neutral-100">
                  {language === 'bn' ? 'সংরক্ষিত উইশলিস্ট' : 'Saved Wishlist Items'}
                </h3>
                <span className="text-xs bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold px-2 py-0.5 rounded-full shadow-2xs">
                  {wishlistedProducts.length}
                </span>
              </div>
              <p className="text-xs text-black dark:text-neutral-400 mt-0.5">
                {language === 'bn'
                  ? `${currentUser.name} প্রোফাইলে স্থায়ীভাবে সংরক্ষিত পণ্যসমূহ`
                  : `Persistent product list saved to ${currentUser.name}'s account profile`}
              </p>
            </div>

            {wishlistedProducts.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const needsSelection = (p: (typeof wishlistedProducts)[number]) =>
                      hasMultipleColors(p) || (Array.isArray(p.sizes) && p.sizes.length > 1);
                    const firstRequiringSelection = wishlistedProducts.find(needsSelection);
                    wishlistedProducts
                      .filter((p) => !needsSelection(p))
                      .forEach((p) => addToCart(p, 1));
                    if (firstRequiringSelection) {
                      openQuickView(firstRequiringSelection);
                    }
                  }}
                  className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white active:scale-95 text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'সবগুলো কার্টে যোগ করুন' : 'Add All to Cart'}</span>
                </button>

                <button
                  type="button"
                  onClick={clearWishlist}
                  className="py-2 px-3 border border-blue-200 dark:border-neutral-700 hover:bg-blue-50 dark:hover:bg-neutral-800 text-black dark:text-neutral-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  {language === 'bn' ? 'খালি করুন' : 'Clear All'}
                </button>
              </div>
            )}
          </div>

          {wishlistedProducts.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-neutral-900 rounded-3xl border border-blue-200 dark:border-neutral-800 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-blue-600 dark:text-neutral-200 flex items-center justify-center mx-auto shadow-2xs">
                <Heart className="w-8 h-8 stroke-[1.8]" />
              </div>
              <h3 className="text-base font-bold text-black dark:text-neutral-100">
                {language === 'bn' ? 'আপনার উইশলিস্ট খালি' : 'Your wishlist is empty'}
              </h3>
              <p className="text-xs text-black dark:text-neutral-400 max-w-sm mx-auto">
                {language === 'bn'
                  ? 'পণ্য ব্রাউজ করার সময় উইশলিস্ট আইকনে ক্লিক করে পছন্দের পণ্য প্রোফাইলে সেভ রাখুন।'
                  : 'Save your favorite products while browsing to easily buy them later.'}
              </p>
              <button
                type="button"
                onClick={() => setActivePage('products')}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs shadow-xs transition-all cursor-pointer"
              >
                {language === 'bn' ? 'পণ্য ব্রাউজ করুন' : 'Browse Store'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {wishlistedProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: Customer Profile Details (Add & Edit Photo, Name, Phone, Email, Address) */}
      {activeTab === 'profile' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-blue-200 dark:border-neutral-800 shadow-xs p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-100 dark:border-neutral-800">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-black dark:text-neutral-100">
                {language === 'bn' ? 'কাস্টমার প্রোফাইল তথ্য' : 'Customer Profile Information'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-neutral-400 mt-0.5">
                {language === 'bn'
                  ? 'আপনার ছবি, নাম, মোবাইল নম্বর, ইমেইল এবং ঠিকানা যোগ করুন বা পরিবর্তন করুন।'
                  : 'Manage your photo, contact details, and delivery area.'}
              </p>
            </div>

            {!isEditingProfileInline && (
              <button
                type="button"
                onClick={startInlineProfileEdit}
                className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>
                  {!currentUser.photo || !resolvedProfileAddress
                    ? language === 'bn'
                      ? 'প্রোফাইল যোগ / এডিট করুন'
                      : 'Add / Edit Details'
                    : language === 'bn'
                    ? 'প্রোফাইল এডিট করুন'
                    : 'Edit Profile Details'}
                </span>
              </button>
            )}
          </div>

          {!isEditingProfileInline ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              {/* Customer Photo Preview Card */}
              <div className="md:col-span-3 p-4 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 flex flex-col items-center justify-center text-center space-y-2.5">
                {currentUser.photo ? (
                  <img
                    src={currentUser.photo}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-white dark:border-neutral-700 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-600 dark:bg-neutral-700 flex items-center justify-center text-white dark:text-neutral-100 text-2xl font-extrabold shadow-sm">
                    {currentUser.name.charAt(0)}
                  </div>
                )}
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-black dark:text-neutral-100">Customer Photo</p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {currentUser.photo ? 'Profile photo active' : 'No photo uploaded'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => photoFileInputRef.current?.click()}
                    className="py-1.5 px-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-[11px] rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{currentUser.photo ? 'Change' : 'Add Photo'}</span>
                  </button>
                  {currentUser.photo && (
                    <button
                      type="button"
                      onClick={() => updateUserProfile({ photo: undefined })}
                      className="py-1.5 px-2.5 bg-white dark:bg-neutral-900 hover:bg-blue-50 dark:hover:bg-neutral-800 text-black dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Profile Fields Display */}
              <div className="md:col-span-9 flex flex-col gap-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3 h-3 text-blue-600 dark:text-neutral-300" />
                      <span>Customer Name</span>
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-black dark:text-neutral-100 truncate">
                      {currentUser.name}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-blue-600 dark:text-neutral-300" />
                      <span>Mobile Number</span>
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-black dark:text-neutral-100 font-mono tabular-nums truncate">
                      {currentUser.phone || 'Not added'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-blue-600 dark:text-neutral-300" />
                      <span>Email Address</span>
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-black dark:text-neutral-100 break-all">
                      {currentUser.email || 'Not added'}
                    </p>
                  </div>
                </div>

                <div className="flex-1 p-3.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-blue-600 dark:text-neutral-300" />
                    <span>Bangladesh Area & Address (Division · District · Thana)</span>
                  </span>
                  {resolvedProfileDivision || resolvedProfileDistrict || resolvedProfileThana ? (
                    <p className="text-xs font-semibold text-blue-800 dark:text-neutral-300">
                      {[
                        resolvedProfileDivision ? `${resolvedProfileDivision} Division` : '',
                        resolvedProfileDistrict,
                        resolvedProfileThana,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-slate-500 dark:text-neutral-400">
                      {language === 'bn'
                        ? 'বিভাগ / জেলা / থানা নির্বাচন করা হয়নি'
                        : 'Division / District / Thana not selected yet'}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm font-bold text-black dark:text-neutral-100 leading-relaxed">
                    {resolvedProfileAddress || 'Street address not added yet'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfileDetails} className="space-y-3.5">
              {profileError && (
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-neutral-800 border border-blue-300 dark:border-neutral-700 text-black dark:text-neutral-200 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              {/* Compact Photo Picker */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/60 border border-slate-200 dark:border-neutral-800 flex items-center gap-3.5">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt="Profile preview"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 flex items-center justify-center font-extrabold text-xl shrink-0">
                    {(profileName || currentUser.name).charAt(0)}
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => photoFileInputRef.current?.click()}
                      className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{profilePhoto ? 'Change Photo' : 'Add Photo'}</span>
                    </button>
                    {profilePhoto && (
                      <button
                        type="button"
                        onClick={() => setProfilePhoto('')}
                        className="py-1.5 px-2.5 bg-white dark:bg-neutral-900 hover:bg-blue-50 dark:hover:bg-neutral-800 text-black dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 font-semibold rounded-lg cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    value={profilePhoto.startsWith('data:') ? '' : profilePhoto}
                    onChange={(e) => setProfilePhoto(e.target.value)}
                    placeholder="Or paste photo URL (https://...)"
                    className="w-full py-1.5 px-2.5 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-blue-200 dark:border-neutral-700 rounded-lg text-[11px] focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">
                    Customer Name <span className="text-black dark:text-neutral-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="e.g. Tanvir Hossain"
                    className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-blue-50/40 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">
                    Mobile Number <span className="text-black dark:text-neutral-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="e.g. 01712345678"
                    className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-blue-50/40 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="e.g. customer@email.com"
                    className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-blue-50/40 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                  />
                </div>
              </div>

              {/* Bangladesh Area: Division, District, Thana / Area */}
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200 dark:border-neutral-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-black dark:text-neutral-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                    <span>Bangladesh Area</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">Division</label>
                    <select
                      value={profileDivision}
                      onChange={(e) => handleProfileDivisionChange(e.target.value)}
                      className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium"
                    >
                      <option value="">
                        {language === 'bn' ? 'ডিফল্ট (বিভাগ নির্বাচন)' : 'Default'}
                      </option>
                      {BANGLADESH_DIVISIONS.map((div) => (
                        <option key={div.id} value={div.name}>
                          {div.name} ({div.nameBn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">District</label>
                    <select
                      value={profileDistrict}
                      disabled={!profileDivision}
                      onChange={(e) => handleProfileDistrictChange(e.target.value)}
                      className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium disabled:opacity-60"
                    >
                      <option value="">
                        {language === 'bn' ? 'ডিফল্ট (জেলা নির্বাচন)' : 'Default'}
                      </option>
                      {profileAvailableDistricts.map((dist) => (
                        <option key={dist.name} value={dist.name}>
                          {dist.name} ({dist.nameBn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">
                      Thana / Area
                    </label>
                    <select
                      value={profileThana}
                      disabled={!profileDistrict}
                      onChange={(e) => setProfileThana(e.target.value)}
                      className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium disabled:opacity-60"
                    >
                      <option value="">
                        {language === 'bn' ? 'ডিফল্ট (থানা নির্বাচন)' : 'Default'}
                      </option>
                      {profileAvailableThanas.map((th) => (
                        <option key={th} value={th}>
                          {th}
                        </option>
                      ))}
                      {profileThana && !profileAvailableThanas.includes(profileThana) && (
                        <option value={profileThana}>{profileThana}</option>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-black dark:text-neutral-200 mb-1">
                    Street / House Address
                  </label>
                  <input
                    type="text"
                    value={profileAddress}
                    onChange={(e) => handleProfileAddressChange(e.target.value)}
                    placeholder="House, Road, Area (e.g. Zindabazar, Sylhet)..."
                    className="w-full py-2.5 px-3 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfileInline(false)}
                  className="py-2 px-4 border border-blue-200 dark:border-neutral-700 text-black dark:text-neutral-200 rounded-xl text-xs font-semibold hover:bg-blue-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Modal: Add / Edit Customer Profile (Photo, Name, Mobile, Email, Address) */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-xl bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-blue-200 dark:border-neutral-800 flex flex-col max-h-[calc(100dvh-1.5rem)] overflow-hidden">
            {/* Compact Pinned Header */}
            <div className="shrink-0 px-5 py-3.5 border-b border-blue-100 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-black dark:text-neutral-100 leading-tight">
                  {language === 'bn'
                    ? 'কাস্টমার প্রোফাইল যোগ / এডিট'
                    : 'Add / Edit Customer Profile'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                  Photo, contact details, and primary delivery area
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-blue-50 dark:hover:bg-neutral-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfileDetails} className="flex flex-col min-h-0 flex-1">
              {/* Compact Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3.5 space-y-3">
                {profileError && (
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-neutral-800 border border-blue-300 dark:border-neutral-700 text-black dark:text-neutral-200 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                {/* Compact Photo Strip */}
                <div className="p-2.5 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200/80 dark:border-neutral-800 flex items-center gap-3">
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt="Customer preview"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-blue-200 dark:border-neutral-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-100 flex items-center justify-center font-extrabold text-lg shrink-0">
                      {(profileName || currentUser.name).charAt(0)}
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={modalPhotoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoFileChange(e, false)}
                      />
                      <button
                        type="button"
                        onClick={() => modalPhotoInputRef.current?.click()}
                        className="py-1 px-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-[11px] rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3 h-3" />
                        <span>{profilePhoto ? 'Change Photo' : 'Add Photo'}</span>
                      </button>
                      {profilePhoto && (
                        <button
                          type="button"
                          onClick={() => setProfilePhoto('')}
                          className="py-1 px-2 bg-white dark:bg-neutral-900 hover:bg-blue-50 dark:hover:bg-neutral-800 text-black dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 font-semibold text-[11px] rounded-lg cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={profilePhoto.startsWith('data:') ? '' : profilePhoto}
                      onChange={(e) => setProfilePhoto(e.target.value)}
                      placeholder="Or paste photo URL (https://...)"
                      className="w-full py-1 px-2.5 bg-white dark:bg-neutral-900 text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-blue-200 dark:border-neutral-700 rounded-lg text-[11px] focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                    />
                  </div>
                </div>

                {/* 3-Column Contact Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-black dark:text-neutral-200 mb-1">
                      Customer Name <span className="text-blue-600 dark:text-neutral-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full py-1.5 px-2.5 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black dark:text-neutral-200 mb-1">
                      Mobile Number <span className="text-blue-600 dark:text-neutral-400">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="e.g. 01712345678"
                      className="w-full py-1.5 px-2.5 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black dark:text-neutral-200 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      placeholder="e.g. name@example.com"
                      className="w-full py-1.5 px-2.5 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                    />
                  </div>
                </div>

                {/* Compact Bangladesh Area & Street Address */}
                <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-neutral-800/60 border border-blue-200/80 dark:border-neutral-800 space-y-2.5">
                  <span className="text-[11px] font-bold text-black dark:text-neutral-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                    <span>Bangladesh Area</span>
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-neutral-400 mb-1 uppercase tracking-wide">
                        Division
                      </label>
                      <select
                        value={profileDivision}
                        onChange={(e) => handleProfileDivisionChange(e.target.value)}
                        className="w-full py-1.5 px-2 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium"
                      >
                        <option value="">
                          {language === 'bn' ? 'ডিফল্ট (বিভাগ নির্বাচন)' : 'Default'}
                        </option>
                        {BANGLADESH_DIVISIONS.map((div) => (
                          <option key={div.id} value={div.name}>
                            {div.name} ({div.nameBn})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-neutral-400 mb-1 uppercase tracking-wide">
                        District
                      </label>
                      <select
                        value={profileDistrict}
                        disabled={!profileDivision}
                        onChange={(e) => handleProfileDistrictChange(e.target.value)}
                        className="w-full py-1.5 px-2 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium disabled:opacity-60"
                      >
                        <option value="">
                          {language === 'bn' ? 'ডিফল্ট (জেলা নির্বাচন)' : 'Default'}
                        </option>
                        {profileAvailableDistricts.map((dist) => (
                          <option key={dist.name} value={dist.name}>
                            {dist.name} ({dist.nameBn})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 dark:text-neutral-400 mb-1 uppercase tracking-wide">
                        Thana / Area
                      </label>
                      <select
                        value={profileThana}
                        disabled={!profileDistrict}
                        onChange={(e) => setProfileThana(e.target.value)}
                        className="w-full py-1.5 px-2 text-xs text-black dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 font-medium disabled:opacity-60"
                      >
                        <option value="">
                          {language === 'bn' ? 'ডিফল্ট (থানা নির্বাচন)' : 'Default'}
                        </option>
                        {profileAvailableThanas.map((th) => (
                          <option key={th} value={th}>
                            {th}
                          </option>
                        ))}
                        {profileThana && !profileAvailableThanas.includes(profileThana) && (
                          <option value={profileThana}>{profileThana}</option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black dark:text-neutral-200 mb-1">
                      Street / House Address
                    </label>
                    <input
                      type="text"
                      value={profileAddress}
                      onChange={(e) => handleProfileAddressChange(e.target.value)}
                      placeholder="House, Road, Area (e.g. Zindabazar, Sylhet)..."
                      className="w-full py-1.5 px-2.5 text-xs text-black dark:text-neutral-100 dark:placeholder:text-neutral-500 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                    />
                  </div>
                </div>
              </div>

              {/* Compact Pinned Footer */}
              <div className="shrink-0 px-5 py-3 bg-slate-50/90 dark:bg-neutral-950/60 border-t border-blue-100 dark:border-neutral-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="px-4 py-2 border border-blue-200 dark:border-neutral-700 rounded-xl text-xs font-semibold text-black dark:text-neutral-200 hover:bg-blue-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Order Details Modal */}
      {viewedOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewedOrder(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="shrink-0 px-6 py-4 bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-neutral-100 font-mono tabular-nums truncate">
                  Order ID: {formatRaSaOrderCode(viewedOrder.orderNumber)}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-neutral-400 mt-0.5 tabular-nums">
                  <span>
                    {formatOrderDateTime(viewedOrder, 'short').fullText}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-blue-700 dark:text-neutral-200">
                    {viewedOrder.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewedOrder(null)}
                className="p-2 rounded-xl text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100 hover:bg-slate-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                aria-label="Close order details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Items Ordered */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-500 dark:text-neutral-400 tracking-wide">
                  Items Ordered ({viewedOrder.items.length})
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-neutral-800 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                  {viewedOrder.items.map((item, idx) => {
                    const matchedProduct = products.find(
                      (p) =>
                        p.id === item.productId ||
                        p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                    );
                    const targetSlug = matchedProduct?.slug || item.productId;
                    const resolvedSku = (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
                    return (
                      <div
                        key={idx}
                        className="p-3.5 bg-white dark:bg-neutral-900 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            onClick={() => {
                              setViewedOrder(null);
                              navigateToProduct(targetSlug, 'Order Details', 'অর্ডার বিবরণ');
                            }}
                            className="w-14 h-14 rounded-lg object-cover bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0 cursor-pointer"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setViewedOrder(null);
                                navigateToProduct(targetSlug, 'Order Details', 'অর্ডার বিবরণ');
                              }}
                              className="text-xs font-bold text-slate-900 dark:text-neutral-100 hover:underline text-left truncate block max-w-full cursor-pointer"
                            >
                              {item.name}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums">
                              {resolvedSku && <span className="font-mono">Product ID: {resolvedSku}</span>}
                              {resolvedSku && (item.color || item.size) && <span aria-hidden="true">·</span>}
                              {item.color && <span>Color: {item.color}</span>}
                              {item.color && item.size && <span aria-hidden="true">·</span>}
                              {item.size && <span>Size: {item.size}</span>}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-neutral-300 tabular-nums">
                              Qty: {item.quantity} × {formatBDT(item.price)}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums shrink-0">
                          {formatBDT(item.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Delivery & Payment Split */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-neutral-800">
                <div className="space-y-2 text-xs">
                  <h4 className="font-bold text-slate-500 dark:text-neutral-400">Delivery Details</h4>
                  <div className="space-y-1 text-slate-700 dark:text-neutral-300">
                    <p className="font-bold text-slate-900 dark:text-neutral-100">
                      {viewedOrder.customer.name}
                    </p>
                    <p className="tabular-nums">{viewedOrder.customer.phone}</p>
                    <p className="leading-relaxed">
                      {[
                        viewedOrder.customer.streetAddress,
                        viewedOrder.customer.thana,
                        viewedOrder.customer.district,
                        viewedOrder.customer.division,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    {viewedOrder.customer.orderNotes && (
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 pt-1">
                        Note: {viewedOrder.customer.orderNotes}
                      </p>
                    )}
                    {viewedOrder.courierDetails && (
                      <div className="pt-2 mt-2 border-t border-slate-100 dark:border-neutral-800 space-y-0.5">
                        <p className="font-semibold text-slate-900 dark:text-neutral-100">
                          Courier: {viewedOrder.courierDetails.provider}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums">
                          Tracking: {viewedOrder.courierDetails.trackingCode}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          Est. Delivery: {viewedOrder.courierDetails.estimatedDelivery}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <h4 className="font-bold text-slate-500 dark:text-neutral-400">Payment Summary</h4>
                  <div className="space-y-1.5 text-slate-700 dark:text-neutral-300">
                    <div className="flex justify-between gap-2">
                      <span>Payment Method</span>
                      <span className="font-semibold text-slate-900 dark:text-neutral-100">
                        {viewedOrder.paymentMethod}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Payment Status</span>
                      <span className="font-semibold text-slate-900 dark:text-neutral-100">
                        {viewedOrder.paymentStatus}
                      </span>
                    </div>
                    {viewedOrder.transactionId && (
                      <div className="flex justify-between gap-2">
                        <span>Transaction ID</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-neutral-100">
                          {viewedOrder.transactionId}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 mt-2 border-t border-slate-100 dark:border-neutral-800 space-y-1 tabular-nums">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="font-semibold text-slate-900 dark:text-neutral-100">
                          {formatBDT(viewedOrder.subtotal)}
                        </span>
                      </div>
                      {viewedOrder.discount > 0 && (
                        <div className="flex justify-between gap-2 text-emerald-700 dark:text-emerald-400">
                          <span>
                            Discount
                            {viewedOrder.couponCode && (
                              <>
                                : <strong className="font-mono font-bold">{viewedOrder.couponCode}</strong>
                              </>
                            )}
                          </span>
                          <span className="font-semibold shrink-0">-{formatBDT(viewedOrder.discount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Delivery Charge</span>
                        <span className="font-semibold text-slate-900 dark:text-neutral-100">
                          {viewedOrder.deliveryCharge === 0
                            ? 'Free'
                            : formatBDT(viewedOrder.deliveryCharge)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-neutral-800 text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                        <span>Total</span>
                        <span className="text-blue-600 dark:text-neutral-100">
                          {formatBDT(viewedOrder.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            {(() => {
              const viewedCancelRemainingMs = getOrderCancellationRemainingMs(viewedOrder, nowMs);
              return (
                <div
                  className={`shrink-0 px-6 py-3.5 bg-slate-50 dark:bg-neutral-950 border-t border-slate-200 dark:border-neutral-800 flex flex-wrap items-center gap-3 ${
                    viewedCancelRemainingMs > 0 ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {viewedCancelRemainingMs > 0 && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-neutral-300">
                        <Clock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>{language === 'bn' ? 'বাতিলের সময় বাকি' : 'Cancel within'}</span>
                        <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatCountdownHMS(viewedCancelRemainingMs)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOrderPendingCancel(viewedOrder)}
                        disabled={isCancellingOrder && orderPendingCancel?.id === viewedOrder.id}
                        className="py-1.5 px-3.5 bg-white hover:bg-rose-600 dark:bg-neutral-900 dark:hover:bg-rose-600 text-rose-600 hover:text-white dark:text-rose-400 dark:hover:text-white border border-rose-300 hover:border-rose-600 dark:border-rose-800/80 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{language === 'bn' ? 'বাতিল করুন' : 'Cancel'}</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setViewedOrder(null);
                        setActiveTab('orders');
                      }}
                      className="py-2 px-4 border border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      My Orders
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewedOrder(null)}
                      className="py-2 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Confirm Order Cancellation Modal */}
      {orderPendingCancel && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!isCancellingOrder) setOrderPendingCancel(null);
          }}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-neutral-100">
                    {language === 'bn' ? 'অর্ডার বাতিল নিশ্চিত করুন' : 'Cancel this order?'}
                  </h3>
                  <p className="text-[11px] font-mono font-semibold text-slate-500 dark:text-neutral-400 tabular-nums">
                    Order ID: {formatRaSaOrderCode(orderPendingCancel.orderNumber)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={() => setOrderPendingCancel(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-neutral-100 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3 text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
              <p>
                {language === 'bn'
                  ? 'আপনি কি নিশ্চিতভাবে এই অর্ডারটি বাতিল করতে চান? বাতিল করার পর এটি আর পরিবর্তন করা যাবে না।'
                  : 'Are you sure you want to cancel this order? Once cancelled, processing will stop and this action cannot be undone.'}
              </p>
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60">
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'বাতিলের সময় বাকি' : 'Time remaining'}</span>
                </span>
                <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatCountdownHMS(getOrderCancellationRemainingMs(orderPendingCancel, nowMs))}
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-neutral-950 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={() => setOrderPendingCancel(null)}
                className="py-2 px-4 border border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {language === 'bn' ? 'অর্ডার রাখুন' : 'Keep Order'}
              </button>
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={handleConfirmCancelOrder}
                className="py-2 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>
                  {isCancellingOrder
                    ? language === 'bn'
                      ? 'বাতিল হচ্ছে...'
                      : 'Cancelling...'
                    : language === 'bn'
                    ? 'হ্যাঁ, বাতিল করুন'
                    : 'Yes, Cancel Order'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
