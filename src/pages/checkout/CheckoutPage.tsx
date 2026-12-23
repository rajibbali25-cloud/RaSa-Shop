import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  CreditCard,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertCircle,
  Smartphone,
  MapPin,
  UserCheck,
  Tag,
  Check,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import {
  BANGLADESH_DIVISIONS,
  BANGLADESH_DISTRICTS,
  validateBDPhoneNumber,
  formatBDT,
} from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { extractFriendlyFirestoreError } from '../../lib/firebase';
import { PaymentMethod, CustomerInfo, CartItem } from '../../types';
import { hasMultipleColors } from '../../utils/colorGenerator';
import { getEffectiveProductStock } from '../../utils/stockUtils';

export const CheckoutPage: React.FC = () => {
  const {
    language,
    cart,
    buyNowItems,
    buyNowCoupon,
    products,
    cartSubtotal,
    cartDiscount,
    appliedCoupon,
    applyCoupon,
    applyBuyNowCoupon,
    removeCoupon,
    removeBuyNowCoupon,
    createOrder,
    setActivePage,
    currentUser,
    firebaseUser,
    resendVerificationEmail,
    reloadVerificationStatus,
    setIsAuthModalOpen,
    adminSettings,
  } = useShop();

  const isDirectBuyNow = buyNowItems.length > 0;
  const checkoutItems = isDirectBuyNow ? buyNowItems : cart;
  const activeCoupon = isDirectBuyNow ? buyNowCoupon : appliedCoupon;
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const getCheckoutItemUnitPrice = (item: CartItem): number => {
    if (item.selectedSize && Array.isArray(item.product.sizeVariants)) {
      const matched = item.product.sizeVariants.find((sv) => sv.size === item.selectedSize);
      if (matched && typeof matched.price === 'number') {
        return matched.price;
      }
    }
    return Number(item.product.discountPrice) || Number(item.product.regularPrice) || 0;
  };

  const checkoutSubtotal = isDirectBuyNow
    ? Math.round(
        checkoutItems.reduce(
          (sum, item) => sum + getCheckoutItemUnitPrice(item) * item.quantity,
          0
        ) * 100
      ) / 100
    : cartSubtotal;

  let checkoutDiscount = 0;
  if (isDirectBuyNow) {
    if (
      activeCoupon &&
      checkoutSubtotal > 0 &&
      checkoutSubtotal >= (Number(activeCoupon.minOrder) || 0)
    ) {
      if (activeCoupon.discountType === 'percentage') {
        const rawDisc = Math.round((checkoutSubtotal * activeCoupon.value) / 100);
        checkoutDiscount = activeCoupon.maxDiscount
          ? Math.min(rawDisc, activeCoupon.maxDiscount)
          : rawDisc;
      } else {
        checkoutDiscount = activeCoupon.value;
      }
      checkoutDiscount = Math.max(0, Math.min(checkoutSubtotal, checkoutDiscount));
    }
  } else {
    checkoutDiscount = cartDiscount;
  }

  const handleApplyCheckoutCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = isDirectBuyNow
      ? applyBuyNowCoupon(couponInput.trim(), checkoutSubtotal)
      : applyCoupon(couponInput.trim());
    setCouponFeedback(res);
    if (res.success) {
      setCouponInput('');
    }
  };

  const handleRemoveCheckoutCoupon = () => {
    if (isDirectBuyNow) {
      removeBuyNowCoupon();
    } else {
      removeCoupon();
    }
    setCouponFeedback(null);
  };

  const tr = t[language];

  // Address & Customer form state (auto-populated if customer profile exists; Default otherwise)
  const defaultAddr = currentUser?.savedAddresses.find((a) => a.isDefault);
  const [name, setName] = useState(defaultAddr?.name || currentUser?.name || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [division, setDivision] = useState(
    defaultAddr?.division?.trim() || currentUser?.division?.trim() || ''
  );
  const [district, setDistrict] = useState(
    defaultAddr?.district?.trim() || currentUser?.district?.trim() || ''
  );
  const [thana, setThana] = useState(
    defaultAddr?.thana?.trim() || currentUser?.thana?.trim() || ''
  );
  const [streetAddress, setStreetAddress] = useState(
    defaultAddr?.streetAddress || currentUser?.address || ''
  );
  const [orderNotes, setOrderNotes] = useState('');

  // Keep form synced with customer profile login/hydration/logout
  const lastSyncedProfileKeyRef = useRef<string>(
    currentUser
      ? [
          currentUser.id,
          defaultAddr?.name?.trim() || currentUser.name?.trim() || '',
          defaultAddr?.phone?.trim() || currentUser.phone?.trim() || '',
          currentUser.email?.trim() || '',
          defaultAddr?.division?.trim() || currentUser.division?.trim() || '',
          defaultAddr?.district?.trim() || currentUser.district?.trim() || '',
          defaultAddr?.thana?.trim() || currentUser.thana?.trim() || '',
          defaultAddr?.streetAddress?.trim() || currentUser.address?.trim() || '',
        ].join('|')
      : ''
  );

  useEffect(() => {
    if (!currentUser) {
      if (lastSyncedProfileKeyRef.current !== '') {
        lastSyncedProfileKeyRef.current = '';
        setName('');
        setPhone('');
        setEmail('');
        setDivision('');
        setDistrict('');
        setThana('');
        setStreetAddress('');
      }
      return;
    }

    const resolvedName = defaultAddr?.name?.trim() || currentUser.name?.trim() || '';
    const resolvedPhone = defaultAddr?.phone?.trim() || currentUser.phone?.trim() || '';
    const resolvedEmail = currentUser.email?.trim() || '';
    const resolvedDiv = defaultAddr?.division?.trim() || currentUser.division?.trim() || '';
    const resolvedDist = defaultAddr?.district?.trim() || currentUser.district?.trim() || '';
    const resolvedThana = defaultAddr?.thana?.trim() || currentUser.thana?.trim() || '';
    const resolvedStreet = defaultAddr?.streetAddress?.trim() || currentUser.address?.trim() || '';

    const nextKey = [
      currentUser.id,
      resolvedName,
      resolvedPhone,
      resolvedEmail,
      resolvedDiv,
      resolvedDist,
      resolvedThana,
      resolvedStreet,
    ].join('|');

    if (nextKey !== lastSyncedProfileKeyRef.current) {
      lastSyncedProfileKeyRef.current = nextKey;
      setName(resolvedName);
      setPhone(resolvedPhone);
      setEmail(resolvedEmail);
      setDivision(resolvedDiv);
      setDistrict(resolvedDist);
      setThana(resolvedThana);
      setStreetAddress(resolvedStreet);
    }
  }, [currentUser, defaultAddr]);

  // Payment method
  const availablePaymentMethods = (adminSettings.paymentMethods && adminSettings.paymentMethods.length > 0
    ? adminSettings.paymentMethods
    : [
        { id: 'COD', name: 'Cash on Delivery', nameBn: 'ক্যাশ অন ডেলিভারি', type: 'cod' as const, badgeText: '৳ Cash', instructions: 'Pay ৳ in cash to courier after parcel verification.', isActive: true },
        { id: 'bKash', name: 'bKash Mobile Payment', nameBn: 'বিকাশ পেমেন্ট', type: 'mobile_banking' as const, accountNumber: '01700-112233', instructions: 'Open bKash App or dial *247# -> Send Money / Payment to 01700-112233', isActive: true },
        { id: 'Nagad', name: 'Nagad Payment', nameBn: 'নগদ পেমেন্ট', type: 'mobile_banking' as const, accountNumber: '01700-112233', instructions: 'Open Nagad App or dial *167# -> Send Money / Merchant Pay to 01700-112233', isActive: true },
        { id: 'Rocket', name: 'Rocket (DBBL)', nameBn: 'রকেট পেমেন্ট', type: 'mobile_banking' as const, accountNumber: '01700-112233', instructions: 'Open Rocket App or dial *322# -> Payment to 01700-112233', isActive: true },
      ]
  ).filter((p) => p.isActive !== false);

  const [paymentMethod, setPaymentMethod] = useState<string>(
    availablePaymentMethods[0]?.id || 'COD'
  );
  const [transactionId, setTransactionId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Filter districts by chosen division
  const availableDistricts = division
    ? BANGLADESH_DISTRICTS.filter(
        (d) => d.division.toLowerCase() === division.toLowerCase()
      )
    : [];

  // Selected district object (null when District is Default / unselected)
  const currentDistrictObj = district
    ? BANGLADESH_DISTRICTS.find((d) => d.name === district) || null
    : null;

  const isDhakaArea = currentDistrictObj
    ? currentDistrictObj.deliveryZone === 'inside_dhaka'
    : false;
  const deliveryFee =
    checkoutSubtotal >= adminSettings.freeShippingThreshold ||
    checkoutSubtotal === 0 ||
    !currentDistrictObj
      ? 0
      : isDhakaArea
      ? adminSettings.insideDhakaDelivery
      : adminSettings.outsideDhakaDelivery;

  const totalPayable = Math.max(0, checkoutSubtotal - checkoutDiscount + deliveryFee);
  const isPhoneValid = validateBDPhoneNumber(phone);

  const handleDivisionChange = (newDiv: string) => {
    setDivision(newDiv);
    setDistrict('');
    setThana('');
  };

  const handleDistrictChange = (newDist: string) => {
    setDistrict(newDist);
    setThana('');
    if (!newDist) return;
    const distObj = BANGLADESH_DISTRICTS.find((d) => d.name === newDist);
    if (distObj) {
      setDivision(distObj.division);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!currentUser || !firebaseUser) {
      setFormError(
        language === 'bn'
          ? 'অর্ডার কনফার্ম করতে অনুগ্রহ করে আগে আপনার অ্যাকাউন্টে সাইন ইন বা রেজিস্টার করুন।'
          : 'Please sign in or register an account to place your order securely.'
      );
      setIsAuthModalOpen(true);
      return;
    }

    if (!firebaseUser.emailVerified) {
      setFormError(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে আপনার ইমেইল ভেরিফাই করুন।'
          : 'Please verify your email address before placing an order. Check your inbox or use the buttons below.'
      );
      return;
    }

    if (!name.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isPhoneValid) {
      setFormError('Please provide a valid Bangladeshi mobile number (e.g. 01712345678).');
      return;
    }
    if (!division.trim()) {
      setFormError(language === 'bn' ? 'অনুগ্রহ করে আপনার বিভাগ নির্বাচন করুন।' : 'Please select your Division.');
      return;
    }
    if (!district.trim()) {
      setFormError(language === 'bn' ? 'অনুগ্রহ করে আপনার জেলা নির্বাচন করুন।' : 'Please select your District.');
      return;
    }
    if (!thana.trim()) {
      setFormError(language === 'bn' ? 'অনুগ্রহ করে আপনার থানা / এলাকা নির্বাচন করুন।' : 'Please select your Thana / Area.');
      return;
    }
    if (!streetAddress.trim()) {
      setFormError('Please enter your specific delivery address (House/Road/Area).');
      return;
    }

    const activeMethodObj = availablePaymentMethods.find((p) => p.id === paymentMethod);
    const requiresTrxId =
      activeMethodObj?.type === 'mobile_banking' ||
      activeMethodObj?.type === 'bank' ||
      (activeMethodObj?.accountNumber && activeMethodObj.accountNumber.trim().length > 0);

    if (requiresTrxId && !transactionId.trim()) {
      setFormError(
        `Please enter your ${activeMethodObj?.name || paymentMethod} Transaction ID (TrxID).`
      );
      return;
    }

    // Validate multi-color selection and live stock limits across cart items
    const cumulativeByProduct: Record<string, number> = {};
    const cumulativeByProductSize: Record<string, number> = {};

    for (const item of checkoutItems) {
      const liveProduct = products.find((p) => p.id === item.product.id) || item.product;
      const maxProductStock = getEffectiveProductStock(liveProduct);

      if (hasMultipleColors(liveProduct) && !item.selectedColor?.name?.trim()) {
        setFormError(
          language === 'bn'
            ? `অর্ডার করার আগে আপনার কার্ট থেকে "${liveProduct.nameBn || liveProduct.name}" পণ্যের পছন্দের রঙ নির্বাচন করুন।`
            : `Please select a preferred color for "${liveProduct.name}" in your cart before placing your order.`
        );
        return;
      }

      const matchedColor =
        Array.isArray(liveProduct.colors) && item.selectedColor
          ? liveProduct.colors.find(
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
          : liveProduct.sizes || [];
      if (availableVariantSizes.length > 1 && !item.selectedSize?.trim()) {
        setFormError(
          language === 'bn'
            ? `অর্ডার করার আগে "${liveProduct.nameBn || liveProduct.name}" এর নির্দিষ্ট সাইজ নির্বাচন করুন।`
            : `Please select a specific size for "${liveProduct.name}" before placing your order.`
        );
        return;
      }

      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const nextProdTotal = (cumulativeByProduct[liveProduct.id] || 0) + qty;
      if (maxProductStock <= 0 || nextProdTotal > maxProductStock) {
        setFormError(
          language === 'bn'
            ? `"${liveProduct.nameBn || liveProduct.name}" এর স্টকে সর্বোচ্চ ${maxProductStock}টি পণ্য রয়েছে। অনুগ্রহ করে কার্টের পরিমাণ সমন্বয় করুন।`
            : `Only ${maxProductStock} unit(s) available in stock for "${liveProduct.name}". Please adjust your cart quantity.`
        );
        return;
      }
      cumulativeByProduct[liveProduct.id] = nextProdTotal;

      if (matchedColor && typeof matchedColor.stock === 'number') {
        const colorMaxStock = Math.min(
          maxProductStock,
          Math.max(0, Math.floor(matchedColor.stock))
        );
        const colorKey = `${liveProduct.id}::color::${matchedColor.hex || matchedColor.name}`;
        const nextColorTotal = (cumulativeByProductSize[colorKey] || 0) + qty;
        if (nextColorTotal > colorMaxStock) {
          setFormError(
            language === 'bn'
              ? `"${liveProduct.nameBn || liveProduct.name}" (${matchedColor.name}) এর স্টকে সর্বোচ্চ ${colorMaxStock}টি রয়েছে।`
              : `Only ${colorMaxStock} unit(s) available for "${liveProduct.name}" (${matchedColor.name}).`
          );
          return;
        }
        cumulativeByProductSize[colorKey] = nextColorTotal;
      }

      if (
        item.selectedSize &&
        Array.isArray(liveProduct.sizeVariants) &&
        liveProduct.sizeVariants.length > 0
      ) {
        const matchedVariant = liveProduct.sizeVariants.find(
          (v) => v.size === item.selectedSize
        );
        if (matchedVariant && typeof matchedVariant.stock === 'number') {
          const maxVariantStock = Math.min(
            maxProductStock,
            Math.max(0, Math.floor(matchedVariant.stock))
          );
          const sizeKey = `${liveProduct.id}::${item.selectedSize}`;
          const nextSizeTotal = (cumulativeByProductSize[sizeKey] || 0) + qty;
          if (nextSizeTotal > maxVariantStock) {
            setFormError(
              language === 'bn'
                ? `"${liveProduct.nameBn || liveProduct.name}" (সাইজ: ${item.selectedSize}) এর স্টকে সর্বোচ্চ ${maxVariantStock}টি রয়েছে।`
                : `Only ${maxVariantStock} unit(s) available for "${liveProduct.name}" (Size: ${item.selectedSize}).`
            );
            return;
          }
          cumulativeByProductSize[sizeKey] = nextSizeTotal;
        }
      }
    }

    setIsSubmitting(true);

    const customer: CustomerInfo = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || currentUser.email || 'customer@rasashop.com',
      division,
      district,
      thana,
      streetAddress: streetAddress.trim(),
      orderNotes: orderNotes.trim() || undefined,
    };

    const orderItems = checkoutItems.map((item) => ({
      productId: item.product.id,
      sku: item.product.sku?.replace(/^PBD-/i, '') || undefined,
      name: item.product.name,
      nameBn: item.product.nameBn,
      price: getCheckoutItemUnitPrice(item),
      regularPrice: item.product.regularPrice,
      quantity: item.quantity,
      size: item.selectedSize,
      color: item.selectedColor?.name,
      image: item.selectedColor?.image || item.product.images[0],
    }));

    try {
      await createOrder({
        status: 'Pending',
        customer,
        items: orderItems,
        subtotal: checkoutSubtotal,
        discount: checkoutDiscount,
        couponCode: activeCoupon?.code,
        deliveryCharge: deliveryFee,
        totalAmount: totalPayable,
        paymentMethod,
        paymentStatus:
          paymentMethod === 'COD'
            ? 'Due on Delivery'
            : 'Pending Verification',
        transactionId: transactionId.trim() || undefined,
      });

      setActivePage('order-confirmed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        extractFriendlyFirestoreError(err, 'Failed to submit order. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (checkoutItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900 dark:text-neutral-100">{tr.yourCartIsEmpty}</h2>
        <button
          onClick={() => setActivePage('products')}
          className="mt-4 px-6 py-2.5 bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-xl text-xs font-semibold"
        >
          {tr.continueShopping}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tracking-tight">
          {tr.checkout} · Secure Direct Order
        </h1>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
          Fast home delivery across 64 districts in Bangladesh with Cash on Delivery or Mobile Banking
        </p>
      </div>

      {formError && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-neutral-900 border border-red-200 dark:border-neutral-700 text-red-700 dark:text-neutral-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
          {firebaseUser && !firebaseUser.emailVerified && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerificationEmail();
                    setFormError('Verification email resent! Please click the link in your inbox, then click Refresh Status.');
                  } catch {
                    setFormError('Please wait a moment before requesting another verification email.');
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-red-200 dark:border-neutral-700 text-[11px] font-bold cursor-pointer"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await reloadVerificationStatus();
                  setFormError(ok ? '' : 'Email is still not verified. Please check your inbox.');
                }}
                className="px-2.5 py-1 rounded-lg bg-red-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[11px] font-bold cursor-pointer"
              >
                Refresh Status
              </button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form: Delivery Address & Details (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Customer & Shipping Details */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-neutral-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                <Truck className="w-5 h-5 text-orange-600 dark:text-neutral-200" />
                <span>{tr.billingDetails}</span>
              </h3>
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => setActivePage('account')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-neutral-800 text-emerald-700 dark:text-neutral-200 border border-emerald-200 dark:border-neutral-700 text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'প্রোফাইল থেকে পূরণকৃত' : 'Auto-filled from Profile'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  <span>{language === 'bn' ? 'অটো-ফিল করতে সাইন ইন করুন' : 'Sign in to auto-fill'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  {tr.fullName} <span className="text-red-500 dark:text-neutral-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name"
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-800 dark:text-neutral-200">
                    {tr.phoneNumber} <span className="text-red-500 dark:text-neutral-400">*</span>
                  </label>
                  {isPhoneValid && (
                    <span className="text-[10px] text-emerald-600 dark:text-neutral-200 font-bold flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className={`w-full py-2 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border rounded-xl focus:outline-none font-mono ${
                    phone && !isPhoneValid
                      ? 'border-red-400 dark:border-neutral-500 focus:border-red-500 dark:focus:border-neutral-300'
                      : 'border-slate-300 dark:border-neutral-700 focus:border-blue-900 dark:focus:border-neutral-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-neutral-200 mb-1">
                  {tr.email}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                />
              </div>
            </div>

            {/* Grouped Delivery Area & Street Address */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-neutral-800/50 border border-slate-200 dark:border-neutral-800 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-neutral-200">
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                <span>{language === 'bn' ? 'ডেলিভারি এলাকা ও ঠিকানা' : 'Delivery Area & Address'}</span>
              </div>

              {/* Division, District, Thana Cascading Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    {tr.division} <span className="text-red-500 dark:text-neutral-400">*</span>
                  </label>
                  <select
                    required
                    value={division}
                    onChange={(e) => handleDivisionChange(e.target.value)}
                    className="w-full py-2 px-2.5 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-neutral-100 focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                  >
                    <option value="">
                      {language === 'bn' ? 'ডিফল্ট' : 'Default'}
                    </option>
                    {BANGLADESH_DIVISIONS.map((div) => (
                      <option key={div.id} value={div.name}>
                        {language === 'bn' ? div.nameBn : div.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    {tr.district} <span className="text-red-500 dark:text-neutral-400">*</span>
                  </label>
                  <select
                    required
                    value={district}
                    disabled={!division}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="w-full py-2 px-2.5 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-neutral-100 focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 disabled:opacity-60"
                  >
                    <option value="">
                      {language === 'bn' ? 'ডিফল্ট' : 'Default'}
                    </option>
                    {availableDistricts.map((d) => (
                      <option key={d.name} value={d.name}>
                        {language === 'bn' ? d.nameBn : d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-300 mb-1">
                    {tr.thana} <span className="text-red-500 dark:text-neutral-400">*</span>
                  </label>
                  <select
                    required
                    value={thana}
                    disabled={!district}
                    onChange={(e) => setThana(e.target.value)}
                    className="w-full py-2 px-2.5 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-neutral-100 focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 disabled:opacity-60"
                  >
                    <option value="">
                      {language === 'bn' ? 'ডিফল্ট' : 'Default'}
                    </option>
                    {(currentDistrictObj?.thanas || []).map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                    {thana && currentDistrictObj && !currentDistrictObj.thanas.includes(thana) && (
                      <option value={thana}>{thana}</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-neutral-300 mb-1">
                  {tr.streetAddress} <span className="text-red-500 dark:text-neutral-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="House / Flat / Road / Sector / Landmark details..."
                  className="w-full py-2 px-3 text-xs bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
                />
              </div>
            </div>

            {/* Order Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-neutral-200 mb-1">
                {tr.orderNotes}
              </label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="e.g. Please deliver after 3:00 PM, ring front bell"
                className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
              />
            </div>
          </div>

          {/* 2. Payment Method Selector */}
          <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-900 dark:text-neutral-200" />
              <span>{tr.paymentMethod}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {availablePaymentMethods.map((method) => {
                const isSelected = paymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-blue-900 dark:border-neutral-100 bg-blue-50/50 dark:bg-neutral-800 shadow-xs'
                        : 'border-slate-200 dark:border-neutral-800 hover:border-slate-300 dark:hover:border-neutral-700 bg-white dark:bg-neutral-900'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={isSelected}
                      onChange={() => setPaymentMethod(method.id)}
                      className="mt-0.5 text-blue-900 dark:accent-neutral-100"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 justify-between">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-neutral-100 truncate">
                          {language === 'bn' ? method.nameBn || method.name : method.name}
                        </h4>
                        {method.badgeText && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-neutral-700 text-blue-800 dark:text-neutral-100 shrink-0">
                            {method.badgeText}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                        {language === 'bn'
                          ? method.instructionsBn || method.instructions || 'নিরাপদ পেমেন্ট'
                          : method.instructions || 'Secure payment gateway'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Dynamic Payment Instructions Box */}
            {(() => {
              const selectedObj = availablePaymentMethods.find((p) => p.id === paymentMethod);
              const showInstructionBox =
                selectedObj?.type === 'mobile_banking' ||
                selectedObj?.type === 'bank' ||
                (selectedObj?.accountNumber && selectedObj.accountNumber.trim().length > 0);

              if (!showInstructionBox) return null;

              return (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-200 dark:border-neutral-700 space-y-3 text-xs">
                  <div className="font-bold text-slate-800 dark:text-neutral-100 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-orange-600 dark:text-neutral-200" />
                    <span>
                      {selectedObj?.name} {language === 'bn' ? 'পেমেন্ট নির্দেশিকা:' : 'Payment Instructions:'}
                    </span>
                  </div>
                  <div className="space-y-1 text-slate-600 dark:text-neutral-300 text-[11px] leading-relaxed">
                    {selectedObj?.accountNumber && (
                      <p>
                        Official Account / Number:{' '}
                        <strong className="text-slate-900 dark:text-neutral-100 bg-white dark:bg-neutral-900 px-2 py-0.5 rounded border border-slate-300 dark:border-neutral-700 tabular-nums">
                          {selectedObj.accountNumber}
                        </strong>
                      </p>
                    )}
                    <p>
                      Amount to Pay:{' '}
                      <strong className="text-orange-600 dark:text-white tabular-nums font-bold">
                        {formatBDT(totalPayable)}
                      </strong>
                    </p>
                    {selectedObj?.instructions && (
                      <p className="text-slate-700 dark:text-neutral-300 font-medium">
                        {language === 'bn' && selectedObj.instructionsBn
                          ? selectedObj.instructionsBn
                          : selectedObj.instructions}
                      </p>
                    )}
                    <p>After payment, enter your Transaction ID (TrxID) below for verification:</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-neutral-200 mb-1">
                      Enter {selectedObj?.name} TrxID:
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g. BK892019XY or TrxID"
                      className="w-full py-2 px-3 text-xs bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 uppercase font-mono font-bold"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Right Summary: Items & Total (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
              {tr.orderSummary} ({checkoutItems.reduce((s, i) => s + i.quantity, 0)} items)
            </h3>

            {/* Compact Item Review */}
            <div className="divide-y divide-slate-100 dark:divide-neutral-800 max-h-60 overflow-y-auto pr-1">
              {checkoutItems.map((item) => (
                <div
                  key={`${item.product.id}-${item.selectedSize}-${item.selectedColor?.hex}-${item.selectedColor?.name || ''}`}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={item.selectedColor?.image || item.product.images[0]}
                      alt=""
                      className="w-10 h-10 rounded-lg object-cover bg-slate-100 dark:bg-neutral-800 shrink-0 border border-slate-200 dark:border-neutral-700"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-neutral-100 line-clamp-1 max-w-[170px]">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums">
                        Qty: {item.quantity}
                        {item.selectedSize && ` · Size: ${item.selectedSize}`}
                        {item.selectedColor?.name && ` · Color: ${item.selectedColor.name}`}
                        {item.product.sku && ` · ${tr.sku}: ${item.product.sku}`}
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                    {formatBDT(getCheckoutItemUnitPrice(item) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Code */}
            <div className="pt-3 border-t border-slate-100 dark:border-neutral-800">
              {activeCoupon ? (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-xs text-emerald-800 dark:text-neutral-200">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {language === 'bn' ? 'কুপন:' : 'Coupon:'}{' '}
                      <strong className="font-extrabold">{activeCoupon.code}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCheckoutCoupon}
                    className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer"
                  >
                    {tr.removeCoupon}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCheckoutCoupon} className="space-y-1.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Tag className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          if (couponFeedback) setCouponFeedback(null);
                        }}
                        placeholder={language === 'bn' ? 'কুপন কোড' : 'Coupon Code'}
                        aria-label="Coupon Code"
                        className="w-full py-2 pl-8 pr-2 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 placeholder:normal-case border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 uppercase font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
                    >
                      {tr.apply}
                    </button>
                  </div>
                  {couponFeedback?.message && (
                    <p
                      className={`text-[11px] font-semibold ${
                        couponFeedback.success
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {couponFeedback.message}
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Price Calculations */}
            <div className="space-y-2 text-xs text-slate-600 dark:text-neutral-400 pt-3 border-t border-slate-100 dark:border-neutral-800">
              <div className="flex justify-between">
                <span>{tr.subtotal}:</span>
                <span className="font-bold text-slate-800 dark:text-neutral-200 tabular-nums">
                  {formatBDT(checkoutSubtotal)}
                </span>
              </div>

              {checkoutDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-neutral-200 font-bold">
                  <span>Discount ({activeCoupon?.code}):</span>
                  <span className="tabular-nums">-{formatBDT(checkoutDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>
                  Delivery Charge
                  {currentDistrictObj
                    ? ` (${isDhakaArea ? 'Inside Dhaka' : 'Outside Dhaka'})`
                    : ''}
                  :
                </span>
                <span className="font-bold text-slate-800 dark:text-neutral-200 tabular-nums">
                  {checkoutSubtotal >= adminSettings.freeShippingThreshold ? (
                    <span className="text-emerald-600 dark:text-neutral-100 font-bold">FREE DELIVERY</span>
                  ) : !currentDistrictObj ? (
                    <span className="text-slate-400 dark:text-neutral-500 font-semibold">
                      {language === 'bn' ? 'এলাকা নির্বাচন করুন' : 'Select area'}
                    </span>
                  ) : deliveryFee === 0 ? (
                    <span className="text-emerald-600 dark:text-neutral-100 font-bold">FREE DELIVERY</span>
                  ) : (
                    formatBDT(deliveryFee)
                  )}
                </span>
              </div>

              <div className="pt-3 border-t-2 border-slate-200 dark:border-neutral-800 flex justify-between text-base font-extrabold text-blue-950 dark:text-neutral-100">
                <span>Total Payable:</span>
                <span className="text-blue-600 dark:text-white text-lg tabular-nums">
                  {formatBDT(totalPayable)}
                </span>
              </div>
            </div>

            {/* Confirm Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{isSubmitting ? 'Placing Order...' : tr.confirmOrder}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Security Guarantee Note */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-transparent dark:border-neutral-800 text-[11px] text-slate-500 dark:text-neutral-400 space-y-1">
              <p className="flex items-center gap-1 font-semibold text-slate-700 dark:text-neutral-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-neutral-200" />
                <span>100% Purchase Protection Guarantee</span>
              </p>
              <p>
                By placing this order, you agree to our 7-day easy return policy and courier inspection terms.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
