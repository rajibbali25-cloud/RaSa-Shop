import React, { useState, useEffect, useId } from 'react';
import {
  Star,
  Heart,
  Share2,
  Copy,
  ChevronLeft,
  ChevronsLeft,
  ShoppingCart,
  Zap,
  Download,
  Headphones,
  Check,
  ThumbsUp,
  MoreVertical,
  Minus,
  Plus,
  MessageCircle,
  AlertCircle,
  Camera,
  Image as ImageIcon,
  CheckCircle,
  MessageSquarePlus,
  X,
  Filter,
  CheckCheck,
  Sparkles,
  ArrowRight,
  Layers,
  SlidersHorizontal,
  ChevronRight,
  ArrowUpRight,
  ShieldCheck,
  Upload,
  PackageCheck,
  Award,
  ZoomIn,
  Maximize2,
  Video,
  Edit3,
  Trash2,
  Tag,
} from 'lucide-react';
import {
  getVideoEmbedUrl,
  isVideoSource,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
  readFileAsDataUrl,
  isValidImageUrl,
} from '../../utils';
import { useShop } from '../../context/ShopContext';
import { CategorySidebar } from '../../components/layout/CategorySidebar';
import { GetAppModal } from '../../components/modals/GetAppModal';
import { LiveChatWidget } from '../../components/common/LiveChatWidget';
import { ProductCard } from '../../components/product/ProductCard';
import { formatBDT, BANGLADESH_DISTRICTS } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { Coupon, ProductColor, Review } from '../../types';
import { hasMultipleColors, resolveProductColors } from '../../utils/colorGenerator';
import {
  getCartQuantityForProduct,
  getEffectiveProductStock,
  isSameColorVariant,
} from '../../utils/stockUtils';

export const ProductDetailPage: React.FC = () => {
  const {
    language,
    products,
    cart,
    selectedProductSlug,
    addToCart,
    startBuyNowCheckout,
    setIsCartOpen,
    validateCouponCode,
    toggleWishlist,
    isInWishlist,
    setActivePage,
    navigateToHome,
    navigateBackFromProduct,
    navigateToCategory,
    navigateToSubcategory,
    navigateToProduct,
    adminSettings,
    reviews,
    addReview,
    updateReview,
    deleteReview,
    toggleReviewHelpful,
    currentUser,
    firebaseUser,
    isAdminVerified,
    orders,
    lastProductClickLocation,
    lastProductNavigationOrigin,
    scrollToProductSection,
  } = useShop();

  const tr = t[language];

  // Selected product or fallback to first
  const product =
    products.find((p) => p.slug === selectedProductSlug || p.id === selectedProductSlug) ||
    products.find((p) => p.slug === 'autumn-winter-half-turtleneck-mens-sweater-knitwear') ||
    products[0];

  const isWishlisted = isInWishlist(product.id);

  // Modals state
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);
  const [isGetAppOpen, setIsGetAppOpen] = useState(false);
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const showProductToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastType(type);
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Available colors (multi-color products require explicit customer selection)
  const defaultColors: ProductColor[] = resolveProductColors(product);
  const requiresColorChoice = hasMultipleColors(product);

  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(() =>
    requiresColorChoice ? null : defaultColors[0] || null
  );
  const [colorSelectionError, setColorSelectionError] = useState(false);
  const [sizeSelectionError, setSizeSelectionError] = useState(false);

  // Primary product hover-zoom & media switcher state
  const [isHoverZoomActive, setIsHoverZoomActive] = useState(false);
  const [zoomCoords, setZoomCoords] = useState({ x: 50, y: 50 });
  const [zoomScale, setZoomScale] = useState<number>(2.5);

  useEffect(() => {
    const resolved = resolveProductColors(product);
    setSelectedColor(hasMultipleColors(product) ? null : resolved[0] || null);
    setColorSelectionError(false);
    setSizeSelectionError(false);
    setIsHoverZoomActive(false);
    setZoomCoords({ x: 50, y: 50 });
    setVariantQuantities({});
    setAppliedPanelCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
  }, [product.id]);

  // When navigated to order panel from Top Category or Menu, smoothly scroll directly to the order panel
  useEffect(() => {
    const isFromTopCat =
      lastProductNavigationOrigin?.fromTopCategory ||
      lastProductNavigationOrigin?.fromTopCategoryPanel;

    if (isFromTopCat) {
      const timer = setTimeout(() => {
        const orderPanel = document.getElementById('product-order-panel');
        if (orderPanel) {
          orderPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [product.id, lastProductNavigationOrigin]);

  // Active main media (images + videos)
  const validImages = (product.images || []).filter(Boolean);
  const activeMainImage =
    (selectedColor?.image && !isVideoSource(selectedColor.image) ? selectedColor.image : '') ||
    validImages.find((src) => !isVideoSource(src)) ||
    '';
  const galleryMediaItems: Array<{ type: 'image' | 'video'; src: string }> = [
    ...Array.from(new Set(validImages.filter((src) => !isVideoSource(src)))).map((src) => ({
      type: 'image' as const,
      src,
    })),
    ...Array.from(
      new Set([
        ...validImages.filter((src) => isVideoSource(src)),
        ...(product.videos || []).filter(Boolean),
      ])
    ).map((src) => ({
      type: 'video' as const,
      src,
    })),
  ];
  const displayedMedia: { type: 'image' | 'video'; src: string } = activeMainImage
    ? { type: 'image', src: activeMainImage }
    : galleryMediaItems[0] || { type: 'image', src: '' };
  const displayedVideoEmbedUrl =
    displayedMedia.type === 'video' ? getVideoEmbedUrl(displayedMedia.src) : null;

  const handleGalleryMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomCoords({ x, y });
    if (!isHoverZoomActive) {
      setIsHoverZoomActive(true);
    }
  };

  const handleGalleryMouseLeave = () => {
    setIsHoverZoomActive(false);
    setZoomCoords({ x: 50, y: 50 });
  };

  const getColorKey = (col: ProductColor): string =>
    `${(col.hex || '#111827').trim().toLowerCase()}::${(col.name || '').trim().toLowerCase()}`;

  const makeVariantKey = (col: ProductColor, size: string): string =>
    `${getColorKey(col)}:::${size}`;

  // Composite quantities per (color, size) so customers can order multiple colors together
  const [variantQuantities, setVariantQuantities] = useState<
    Record<string, { color: ProductColor; size: string; quantity: number }>
  >({});

  const selectedVariantsList = Object.values(variantQuantities).filter((v) => v.quantity > 0);
  const totalQuantity = selectedVariantsList.reduce((sum, v) => sum + v.quantity, 0);
  const distinctSelectedColorKeys = Array.from(
    new Set(selectedVariantsList.map((v) => getColorKey(v.color)))
  );

  // Authoritative product stock & remaining allowance accounting for items already in cart
  const productMaxStock = getEffectiveProductStock(product);
  const inCartForThisProduct = getCartQuantityForProduct(cart, product.id);
  const remainingProductStock = Math.max(0, productMaxStock - inCartForThisProduct);

  const getColorMaxStock = (col: ProductColor): number =>
    typeof col.stock === 'number'
      ? Math.min(productMaxStock, Math.max(0, Math.floor(col.stock)))
      : productMaxStock;

  const getInCartForColor = (col: ProductColor): number =>
    cart.reduce(
      (sum, item) =>
        item.product.id === product.id &&
        isSameColorVariant(item.selectedColor, col.hex, col.name)
          ? sum + Math.max(0, Math.floor(Number(item.quantity) || 0))
          : sum,
      0
    );

  const getSelectedQtyForColor = (col: ProductColor): number => {
    const ck = getColorKey(col);
    return selectedVariantsList
      .filter((v) => getColorKey(v.color) === ck)
      .reduce((sum, v) => sum + v.quantity, 0);
  };

  const getUnitPriceForSize = (size: string): number => {
    const matched = product.sizeVariants?.find((sv) => sv.size === size);
    return matched?.price ?? product.discountPrice ?? 0;
  };

  const getAllowedMaxForVariant = (col: ProductColor, size: string): number => {
    if (productMaxStock <= 0) return 0;
    const vKey = makeVariantKey(col, size);
    const currentQty = variantQuantities[vKey]?.quantity || 0;
    const otherTotalOnPage = totalQuantity - currentQty;
    const globalCap = Math.max(0, remainingProductStock - otherTotalOnPage);

    const colorCap = getColorMaxStock(col);
    const inCartColor = getInCartForColor(col);
    const ck = getColorKey(col);
    const otherSizesSameColorOnPage = selectedVariantsList
      .filter((v) => getColorKey(v.color) === ck && v.size !== size)
      .reduce((sum, v) => sum + v.quantity, 0);
    const colorCapRemaining = Math.max(0, colorCap - inCartColor - otherSizesSameColorOnPage);

    let sizeCapRemaining = productMaxStock;
    if (Array.isArray(product.sizeVariants) && product.sizeVariants.length > 0) {
      const matchedSizeVar = product.sizeVariants.find((sv) => sv.size === size);
      if (matchedSizeVar && typeof matchedSizeVar.stock === 'number') {
        const sizeCap = Math.max(0, Math.floor(matchedSizeVar.stock));
        const inCartOtherColorsSameSize = cart.reduce(
          (sum, item) =>
            item.product.id === product.id &&
            item.selectedSize === size &&
            !isSameColorVariant(item.selectedColor, col.hex, col.name)
              ? sum + Math.max(0, Math.floor(Number(item.quantity) || 0))
              : sum,
          0
        );
        const otherColorsSameSizeOnPage = selectedVariantsList
          .filter((v) => v.size === size && getColorKey(v.color) !== ck)
          .reduce((sum, v) => sum + v.quantity, 0);
        sizeCapRemaining = Math.max(
          0,
          sizeCap - inCartOtherColorsSameSize - otherColorsSameSizeOnPage
        );
      }
    }

    return Math.min(globalCap, colorCapRemaining, sizeCapRemaining);
  };

  const selectedColorMaxStock = selectedColor ? getColorMaxStock(selectedColor) : productMaxStock;
  const inCartForSelectedColor = selectedColor ? getInCartForColor(selectedColor) : 0;
  const remainingForSelectedColor = selectedColor
    ? Math.min(remainingProductStock, Math.max(0, selectedColorMaxStock - inCartForSelectedColor))
    : remainingProductStock;

  // Available size matrix rows derived strictly from selected color variant or product stock & configured sizes
  const activeSizeStrings =
    selectedColor?.sizes && selectedColor.sizes.length > 0
      ? selectedColor.sizes
      : product.sizes && product.sizes.length > 0
      ? product.sizes
      : [];

  const availableSizes =
    selectedColor?.sizes && selectedColor.sizes.length > 0
      ? activeSizeStrings.map((s) => {
          const matchedVariant = product.sizeVariants?.find((sv) => sv.size === s);
          return {
            size: s,
            price: matchedVariant?.price ?? product.discountPrice,
            regularPrice: matchedVariant?.regularPrice ?? product.regularPrice,
            stock: selectedColorMaxStock,
          };
        })
      : product.sizeVariants && product.sizeVariants.length > 0
      ? product.sizeVariants.map((sv) => ({
          ...sv,
          regularPrice: sv.regularPrice ?? product.regularPrice,
          stock: Math.min(
            selectedColorMaxStock,
            Math.max(0, Math.floor(Number(sv.stock ?? selectedColorMaxStock)))
          ),
        }))
      : activeSizeStrings.length > 0
      ? activeSizeStrings.map((s) => ({
          size: s,
          price: product.discountPrice,
          regularPrice: product.regularPrice,
          stock: selectedColorMaxStock,
        }))
      : [
          {
            size: 'Standard',
            price: product.discountPrice,
            regularPrice: product.regularPrice,
            stock: selectedColorMaxStock,
          },
        ];

  const handleAddSize = (size: string, rowStock: number) => {
    const targetColor = selectedColor || (!requiresColorChoice ? defaultColors[0] : null);
    if (!targetColor) {
      setColorSelectionError(true);
      showProductToast(
        language === 'bn'
          ? 'প্রথমে অনুগ্রহ করে আপনার পছন্দের রঙ নির্বাচন করুন।'
          : 'Please select a color first before adding quantity.',
        'error'
      );
      document.getElementById('product-color-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (productMaxStock <= 0 || rowStock <= 0) {
      showProductToast(
        language === 'bn' ? 'এই পণ্যটি বর্তমানে স্টকে নেই।' : 'This item is currently out of stock.',
        'error'
      );
      return;
    }

    const allowedMax = getAllowedMaxForVariant(targetColor, size);
    if (allowedMax < 1) {
      const capToShow = Math.min(productMaxStock, getColorMaxStock(targetColor));
      showProductToast(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${capToShow} টি) পূর্ণ হয়েছে।`
          : `Maximum available stock limit (${capToShow}) reached.`,
        'error'
      );
      return;
    }

    setSizeSelectionError(false);
    setColorSelectionError(false);
    const vKey = makeVariantKey(targetColor, size);
    setVariantQuantities((prev) => ({
      ...prev,
      [vKey]: { color: targetColor, size, quantity: 1 },
    }));
  };

  const handleSetVariantQty = (col: ProductColor, size: string, desiredQty: number) => {
    const vKey = makeVariantKey(col, size);
    const clean = Math.floor(Number(desiredQty) || 0);
    if (clean <= 0) {
      setVariantQuantities((prev) => {
        const next = { ...prev };
        delete next[vKey];
        return next;
      });
      return;
    }
    const allowedMax = getAllowedMaxForVariant(col, size);
    const clamped = Math.min(clean, allowedMax);
    if (clamped <= 0) {
      const capToShow = Math.min(productMaxStock, getColorMaxStock(col));
      showProductToast(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${capToShow} টি) পূর্ণ হয়েছে।`
          : `Maximum available stock limit (${capToShow}) reached.`,
        'error'
      );
      return;
    }
    setSizeSelectionError(false);
    setColorSelectionError(false);
    setVariantQuantities((prev) => ({
      ...prev,
      [vKey]: { color: col, size, quantity: clamped },
    }));
  };

  const handleSelectAllVariantsStock = () => {
    if (remainingProductStock <= 0) {
      showProductToast(
        language === 'bn'
          ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
          : 'Sorry, this product has no remaining stock.',
        'error'
      );
      return;
    }
    const nextMap: Record<string, { color: ProductColor; size: string; quantity: number }> = {};
    let remainingGlobal = remainingProductStock;
    const sizeRemainingMap: Record<string, number> = {};
    if (Array.isArray(product.sizeVariants)) {
      product.sizeVariants.forEach((sv) => {
        if (typeof sv.stock === 'number') {
          const inCartSize = cart.reduce(
            (sum, item) =>
              item.product.id === product.id && item.selectedSize === sv.size
                ? sum + Math.max(0, Math.floor(Number(item.quantity) || 0))
                : sum,
            0
          );
          sizeRemainingMap[sv.size] = Math.max(0, Math.floor(sv.stock) - inCartSize);
        }
      });
    }

    defaultColors.forEach((col) => {
      if (remainingGlobal <= 0) return;
      const colSizes =
        col.sizes && col.sizes.length > 0
          ? col.sizes
          : product.sizes && product.sizes.length > 0
          ? product.sizes
          : product.sizeVariants && product.sizeVariants.length > 0
          ? product.sizeVariants.map((sv) => sv.size)
          : ['Standard'];
      const targetSize = colSizes[0] || 'Standard';
      const colorCap = getColorMaxStock(col);
      const colorAvail = Math.max(0, colorCap - getInCartForColor(col));
      const sizeAvail =
        targetSize in sizeRemainingMap ? sizeRemainingMap[targetSize] : remainingGlobal;
      const assignQty = Math.min(colorAvail, remainingGlobal, sizeAvail);
      if (assignQty > 0) {
        const vKey = makeVariantKey(col, targetSize);
        nextMap[vKey] = { color: col, size: targetSize, quantity: assignQty };
        remainingGlobal -= assignQty;
        if (targetSize in sizeRemainingMap) {
          sizeRemainingMap[targetSize] -= assignQty;
        }
      }
    });

    if (Object.keys(nextMap).length === 0) {
      showProductToast(
        language === 'bn'
          ? 'কোনো ভ্যারিয়েন্ট স্টকে নেই।'
          : 'No variants currently have remaining stock.',
        'error'
      );
      return;
    }

    setColorSelectionError(false);
    setSizeSelectionError(false);
    setVariantQuantities(nextMap);
    const totalUnits = Object.values(nextMap).reduce((sum, entry) => sum + entry.quantity, 0);
    showProductToast(
      language === 'bn'
        ? `সব ভ্যারিয়েন্টের মোট ${totalUnits}টি পণ্য একসাথে নির্বাচন করা হয়েছে।`
        : `Selected ${totalUnits} unit(s) across ${Object.keys(nextMap).length} variant(s).`
    );
  };

  const handleIncrementVariant = (col: ProductColor, size: string) => {
    const vKey = makeVariantKey(col, size);
    const current = variantQuantities[vKey]?.quantity || 0;
    const allowedMax = getAllowedMaxForVariant(col, size);

    if (current >= allowedMax) {
      const colorMax = getColorMaxStock(col);
      const effectiveLimit = totalQuantity >= remainingProductStock ? productMaxStock : colorMax;
      showProductToast(
        language === 'bn'
          ? `আপনি সর্বোচ্চ ${effectiveLimit} টি স্টকের বেশি অর্ডার করতে পারবেন না।`
          : `Cannot order more than available stock (${effectiveLimit}).`,
        'error'
      );
      return;
    }

    setSizeSelectionError(false);
    setVariantQuantities((prev) => ({
      ...prev,
      [vKey]: {
        color: col,
        size,
        quantity: (prev[vKey]?.quantity || 0) + 1,
      },
    }));
  };

  const handleDecrementVariant = (col: ProductColor, size: string) => {
    const vKey = makeVariantKey(col, size);
    setVariantQuantities((prev) => {
      const current = prev[vKey]?.quantity || 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[vKey];
        return next;
      }
      return {
        ...prev,
        [vKey]: { color: col, size, quantity: current - 1 },
      };
    });
  };

  const handleRemoveVariant = (col: ProductColor, size: string) => {
    const vKey = makeVariantKey(col, size);
    setVariantQuantities((prev) => {
      const next = { ...prev };
      delete next[vKey];
      return next;
    });
  };

  const [appliedPanelCoupon, setAppliedPanelCoupon] = useState<Coupon | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const totalProductPrice =
    totalQuantity > 0
      ? selectedVariantsList.reduce(
          (sum, entry) => sum + getUnitPriceForSize(entry.size) * entry.quantity,
          0
        )
      : 0;
  const deliveryCharge = totalQuantity > 0 ? (adminSettings.insideDhakaDelivery || 100) : 0;

  let summaryDiscount = 0;
  if (
    appliedPanelCoupon &&
    totalProductPrice > 0 &&
    totalProductPrice >= (Number(appliedPanelCoupon.minOrder) || 0)
  ) {
    if (appliedPanelCoupon.discountType === 'percentage') {
      const rawDiscount = Math.round((totalProductPrice * appliedPanelCoupon.value) / 100);
      summaryDiscount = appliedPanelCoupon.maxDiscount
        ? Math.min(rawDiscount, appliedPanelCoupon.maxDiscount)
        : rawDiscount;
    } else {
      summaryDiscount = appliedPanelCoupon.value;
    }
    summaryDiscount = Math.max(0, Math.min(totalProductPrice, summaryDiscount));
  }

  const totalPay = Math.max(0, totalProductPrice - summaryDiscount) + deliveryCharge;

  const handleApplyOrderPanelCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateCouponCode(couponInput.trim(), totalProductPrice, {
      allowUnselectedQuantity: true,
    });
    setCouponFeedback({ success: res.success, message: res.message });
    if (res.success && res.coupon) {
      setAppliedPanelCoupon(res.coupon);
      setCouponInput('');
    }
  };

  const handleRemoveOrderPanelCoupon = () => {
    setAppliedPanelCoupon(null);
    setCouponFeedback(null);
  };

  // Product Reviews from ShopContext (match by id or slug)
  const productReviews = reviews.filter(
    (r) =>
      r.productId === product.id ||
      r.productId === product.slug ||
      (product.slug === 'autumn-winter-half-turtleneck-mens-sweater-knitwear' &&
        r.productId === 'prod-turtleneck-sweater')
  );

  // Detect purchased orders containing this product
  const purchasedOrdersForProduct = orders.filter(
    (o) =>
      o.status !== 'Cancelled' &&
      o.items?.some(
        (item) =>
          item.productId === product.id ||
          item.name.toLowerCase().trim() === product.name.toLowerCase().trim()
      )
  );
  const hasPurchasedItem = purchasedOrdersForProduct.length > 0;

  // Related Products from the same category using existing shop state
  const sameCategoryProducts = products.filter(
    (p) =>
      p.id !== product.id &&
      p.slug !== product.slug &&
      p.category &&
      product.category &&
      (p.category.toLowerCase().trim() === product.category.toLowerCase().trim() ||
        p.category.toLowerCase().includes(product.category.toLowerCase().trim()) ||
        product.category.toLowerCase().includes(p.category.toLowerCase().trim()) ||
        (p.subcategory && product.subcategory && p.subcategory === product.subcategory))
  );

  // Fallback to popular products if the category has fewer items to ensure complete rows of 4
  const otherProducts = products.filter(
    (p) =>
      p.id !== product.id &&
      p.slug !== product.slug &&
      !sameCategoryProducts.some((scp) => scp.id === p.id)
  );

  const relatedProducts = [...sameCategoryProducts, ...otherProducts].slice(0, 8);

  // Review Form & Rating State
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [headerHoverRating, setHeaderHoverRating] = useState<number>(0);
  const [summaryHoverRating, setSummaryHoverRating] = useState<number>(0);
  const [reviewerName, setReviewerName] = useState(
    () =>
      (
        currentUser?.name ||
        firebaseUser?.displayName ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        purchasedOrdersForProduct[0]?.customer?.name ||
        (!firebaseUser ? orders[0]?.customer?.name : '') ||
        ''
      ).trim()
  );
  const resolveCustomerDistrict = (): string =>
    (
      currentUser?.district ||
      currentUser?.savedAddresses?.find((a) => a.isDefault)?.district ||
      currentUser?.savedAddresses?.[0]?.district ||
      purchasedOrdersForProduct[0]?.customer?.district ||
      (!firebaseUser ? orders[0]?.customer?.district : '') ||
      ''
    ).trim();

  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reviewerCity, setReviewerCity] = useState(() => resolveCustomerDistrict() || 'Dhaka');
  const [hasManuallyEditedCity, setHasManuallyEditedCity] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [isPhotoInputOpen, setIsPhotoInputOpen] = useState(false);
  const [isVerifiedBuyer, setIsVerifiedBuyer] = useState(
    () => purchasedOrdersForProduct.length > 0
  );
  const [hasManuallyToggledVerifiedBuyer, setHasManuallyToggledVerifiedBuyer] = useState(false);
  const [verifiedOrderMatch, setVerifiedOrderMatch] = useState<string | null>(
    purchasedOrdersForProduct[0]?.orderNumber || null
  );
  const [newlySubmittedReviewId, setNewlySubmittedReviewId] = useState<string | null>(null);
  const [reviewFormError, setReviewFormError] = useState<string | null>(null);
  const [reviewSuccessMessage, setReviewSuccessMessage] = useState<string | null>(null);

  // Review Options Menu & Inline Edit State
  const [openReviewMenuId, setOpenReviewMenuId] = useState<string | null>(null);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editReviewRating, setEditReviewRating] = useState<number>(5);
  const [editReviewHoverRating, setEditReviewHoverRating] = useState<number>(0);
  const [editReviewerName, setEditReviewerName] = useState<string>('');
  const [editReviewerCity, setEditReviewerCity] = useState<string>('Dhaka');
  const [editReviewComment, setEditReviewComment] = useState<string>('');
  const [editReviewPhotos, setEditReviewPhotos] = useState<string[]>([]);
  const [editPhotoUrlInput, setEditPhotoUrlInput] = useState<string>('');
  const [isEditPhotoInputOpen, setIsEditPhotoInputOpen] = useState<boolean>(false);
  const [editVerifiedBuyer, setEditVerifiedBuyer] = useState<boolean>(false);
  const [editReviewError, setEditReviewError] = useState<string | null>(null);
  const [recentlyEditedReviewId, setRecentlyEditedReviewId] = useState<string | null>(null);

  // Filter, Sort, Pagination & Lightbox
  const [selectedRatingFilter, setSelectedRatingFilter] = useState<'all' | 'with-photos' | number>('all');
  const [selectedSort, setSelectedSort] = useState<'recent' | 'highest' | 'helpful'>('recent');
  const [activeReviewPage, setActiveReviewPage] = useState<number>(1);
  const [showAllReviews, setShowAllReviews] = useState<boolean>(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [lightboxCaption, setLightboxCaption] = useState<string | null>(null);

  // Close review options dropdown on outside click or Escape key
  useEffect(() => {
    if (!openReviewMenuId) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-review-menu-root]')) return;
      setOpenReviewMenuId(null);
      setConfirmDeleteReviewId(null);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenReviewMenuId(null);
        setConfirmDeleteReviewId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openReviewMenuId]);

  // Reset per-product transient review UI state on product switch
  useEffect(() => {
    setReviewFormError(null);
    setReviewSuccessMessage(null);
    setIsReviewFormOpen(false);
    setReviewRating(5);
    setHoverRating(0);
    setHeaderHoverRating(0);
    setSummaryHoverRating(0);
    setSelectedRatingFilter('all');
    setActiveReviewPage(1);
    setShowAllReviews(false);
    setNewlySubmittedReviewId(null);
    setOpenReviewMenuId(null);
    setConfirmDeleteReviewId(null);
    setEditingReviewId(null);
    setEditReviewError(null);
    setRecentlyEditedReviewId(null);
    setHasManuallyEditedCity(false);
    setHasManuallyToggledVerifiedBuyer(false);
    setIsVerifiedBuyer(purchasedOrdersForProduct.length > 0);

    try {
      const openFor = sessionStorage.getItem('probaho_open_review_for');
      if (openFor && (openFor === product.id || openFor === product.slug)) {
        sessionStorage.removeItem('probaho_open_review_for');
        setIsReviewFormOpen(true);
        setTimeout(() => {
          const el = document.getElementById('customer-reviews');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 180);
      }
    } catch (e) {
      console.error(e);
    }
  }, [product.id]);

  // Sync review verification status from customer orders unless user manually toggled the checkbox
  useEffect(() => {
    if (purchasedOrdersForProduct.length > 0) {
      const firstOrder = purchasedOrdersForProduct[0];
      setVerifiedOrderMatch(firstOrder.orderNumber);
      if (!hasManuallyToggledVerifiedBuyer) {
        setIsVerifiedBuyer(true);
      }
      if (!reviewerName && firstOrder.customer?.name) {
        setReviewerName(firstOrder.customer.name);
      }
    } else {
      setVerifiedOrderMatch(null);
      if (!hasManuallyToggledVerifiedBuyer) {
        setIsVerifiedBuyer(false);
      }
    }
  }, [product.id, purchasedOrdersForProduct.length, hasManuallyToggledVerifiedBuyer]);

  // Automatically populate customer's name and City/District when profile, auth user, or orders become available
  useEffect(() => {
    const resolvedCustomerName = (
      currentUser?.name ||
      firebaseUser?.displayName ||
      (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
      purchasedOrdersForProduct[0]?.customer?.name ||
      (!firebaseUser ? orders[0]?.customer?.name : '') ||
      ''
    ).trim();

    if (resolvedCustomerName && !reviewerName.trim()) {
      setReviewerName(resolvedCustomerName);
    }

    const resolvedDistrict = (
      currentUser?.district ||
      currentUser?.savedAddresses?.find((a) => a.isDefault)?.district ||
      currentUser?.savedAddresses?.[0]?.district ||
      purchasedOrdersForProduct[0]?.customer?.district ||
      (!firebaseUser ? orders[0]?.customer?.district : '') ||
      ''
    ).trim();

    if (resolvedDistrict && !hasManuallyEditedCity) {
      setReviewerCity(resolvedDistrict);
    } else if (!resolvedDistrict && !hasManuallyEditedCity && !firebaseUser) {
      setReviewerCity('Dhaka');
    }
  }, [
    currentUser?.name,
    currentUser?.district,
    currentUser?.savedAddresses,
    firebaseUser?.displayName,
    firebaseUser?.email,
    purchasedOrdersForProduct,
    orders,
    hasManuallyEditedCity,
  ]);

  const ratingDescriptions: Record<number, { en: string; bn: string }> = {
    1: { en: '1 Star - Terrible / Poor', bn: '১ স্টার: খুবই খারাপ' },
    2: { en: '2 Stars - Below Average', bn: '২ স্টার: অসন্তোষজনক' },
    3: { en: '3 Stars - Average / Fair', bn: '৩ স্টার: সাধারণ' },
    4: { en: '4 Stars - Good / Satisfied', bn: '৪ স্টার: খুব ভালো' },
    5: { en: '5 Stars - Outstanding / Excellent!', bn: '৫ স্টার: অসাধারণ ও চমৎকার!' },
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewFormError(null);

    if (reviewRating < 1 || reviewRating > 5) {
      setReviewFormError(
        language === 'bn'
          ? 'অনুগ্রহ করে ১ থেকে ৫ এর মধ্যে স্টার রেটিং নির্বাচন করুন।'
          : 'Please select a star rating between 1 and 5.'
      );
      return;
    }

    if (!reviewComment.trim() || reviewComment.trim().length < 5) {
      setReviewFormError(
        language === 'bn'
          ? 'অনুগ্রহ করে কমপক্ষে ৫ অক্ষরের বিস্তারিত রিভিউ লিখুন।'
          : 'Please write at least 5 characters for your review.'
      );
      return;
    }

    const nameToUse = isAnonymous
      ? `*******${Math.floor(100 + Math.random() * 900)}`
      : reviewerName.trim() ||
        currentUser?.name ||
        firebaseUser?.displayName ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        'Verified Customer';

    const created = addReview({
      productId: product.id,
      userName: nameToUse,
      city: reviewerCity,
      rating: reviewRating,
      comment: reviewComment.trim(),
      photos: reviewPhotos.length > 0 ? reviewPhotos : undefined,
      verifiedBuyer: isVerifiedBuyer,
    });

    setNewlySubmittedReviewId(created.id);
    setSelectedRatingFilter('all');
    setSelectedSort('recent');
    setReviewSuccessMessage(
      language === 'bn'
        ? 'ধন্যবাদ! আপনার কাস্টমার রিভিউ ও রেটিং সফলভাবে জমা নেওয়া হয়েছে।'
        : 'Thank you! Your review and star rating have been published.'
    );

    // Reset form
    setReviewComment('');
    setReviewPhotos([]);
    setPhotoUrlInput('');
    setIsPhotoInputOpen(false);
    setHasManuallyToggledVerifiedBuyer(false);
    setIsVerifiedBuyer(purchasedOrdersForProduct.length > 0);
    setIsReviewFormOpen(false);
    setActiveReviewPage(1);

    setTimeout(() => {
      setReviewSuccessMessage(null);
    }, 6000);
  };

  const handlePhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = Math.max(0, 4 - reviewPhotos.length);
    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    e.target.value = '';

    for (const file of selectedFiles) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressed = await readFileAsDataUrl(file, {
          maxWidth: 900,
          maxHeight: 900,
          maxBytes: 180_000,
        });
        setReviewPhotos((prev) =>
          prev.includes(compressed) || prev.length >= 4 ? prev : [...prev, compressed]
        );
      } catch (err) {
        setReviewFormError(
          err instanceof Error
            ? err.message
            : language === 'bn'
              ? 'ছবি আপলোড করতে সমস্যা হয়েছে।'
              : 'Could not process the selected image.'
        );
      }
    }
  };

  const openReviewFormAndScroll = () => {
    setIsReviewFormOpen(true);
    setTimeout(() => {
      const formEl = document.getElementById('customer-review-form');
      const sectionEl = document.getElementById('customer-reviews');
      (formEl || sectionEl)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const openReviewFormWithRating = (rating: number) => {
    const clamped = Math.max(1, Math.min(5, rating));
    setReviewRating(clamped);
    setHoverRating(0);
    setHeaderHoverRating(0);
    setSummaryHoverRating(0);
    setReviewFormError(null);
    setIsReviewFormOpen(true);
    setTimeout(() => {
      const formEl = document.getElementById('customer-review-form');
      const sectionEl = document.getElementById('customer-reviews');
      (formEl || sectionEl)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleAddCustomPhoto = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    const normalized = normalizeProductImageUrl(trimmed);
    if (!isValidImageUrl(normalized)) {
      setReviewFormError(
        language === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ ছবির লিঙ্ক (https://...) দিন।'
          : 'Please enter a valid image URL (https://...).'
      );
      return;
    }
    if (!reviewPhotos.includes(normalized) && reviewPhotos.length < 4) {
      setReviewPhotos((prev) => [...prev, normalized]);
    }
    setPhotoUrlInput('');
    setIsPhotoInputOpen(false);
  };

  const canManageReview = (rev: Review): boolean => {
    if (isAdminVerified) return true;
    if (firebaseUser && rev.userId) {
      return rev.userId === firebaseUser.uid;
    }
    if (!rev.userId && newlySubmittedReviewId === rev.id) return true;
    if (!firebaseUser && !rev.userId) return true;
    return false;
  };

  const handleStartEditReview = (rev: Review) => {
    setOpenReviewMenuId(null);
    setConfirmDeleteReviewId(null);
    setEditingReviewId(rev.id);
    setEditReviewRating(rev.rating || 5);
    setEditReviewHoverRating(0);
    setEditReviewerName(rev.userName || '');
    setEditReviewerCity(rev.city || 'Dhaka');
    setEditReviewComment(rev.comment || '');
    setEditReviewPhotos(rev.photos ? [...rev.photos] : []);
    setEditPhotoUrlInput('');
    setIsEditPhotoInputOpen(false);
    setEditVerifiedBuyer(Boolean(rev.verifiedBuyer));
    setEditReviewError(null);
  };

  const handleCancelEditReview = () => {
    setEditingReviewId(null);
    setEditReviewError(null);
    setEditPhotoUrlInput('');
    setIsEditPhotoInputOpen(false);
  };

  const handleEditPhotoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = Math.max(0, 4 - editReviewPhotos.length);
    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    e.target.value = '';

    for (const file of selectedFiles) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressed = await readFileAsDataUrl(file, {
          maxWidth: 900,
          maxHeight: 900,
          maxBytes: 180_000,
        });
        setEditReviewPhotos((prev) =>
          prev.includes(compressed) || prev.length >= 4 ? prev : [...prev, compressed]
        );
      } catch (err) {
        setEditReviewError(
          err instanceof Error
            ? err.message
            : language === 'bn'
              ? 'ছবি আপলোড করতে সমস্যা হয়েছে।'
              : 'Could not process the selected image.'
        );
      }
    }
  };

  const handleAddEditCustomPhoto = () => {
    const trimmed = editPhotoUrlInput.trim();
    if (!trimmed) return;
    const normalized = normalizeProductImageUrl(trimmed);
    if (!isValidImageUrl(normalized)) {
      setEditReviewError(
        language === 'bn'
          ? 'অনুগ্রহ করে একটি বৈধ ছবির লিঙ্ক (https://...) দিন।'
          : 'Please enter a valid image URL (https://...).'
      );
      return;
    }
    if (!editReviewPhotos.includes(normalized) && editReviewPhotos.length < 4) {
      setEditReviewPhotos((prev) => [...prev, normalized]);
    }
    setEditPhotoUrlInput('');
    setIsEditPhotoInputOpen(false);
    setEditReviewError(null);
  };

  const handleSaveEditReview = (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    setEditReviewError(null);

    if (editReviewRating < 1 || editReviewRating > 5) {
      setEditReviewError(
        language === 'bn'
          ? 'অনুগ্রহ করে ১ থেকে ৫ এর মধ্যে স্টার রেটিং নির্বাচন করুন।'
          : 'Please select a star rating between 1 and 5.'
      );
      return;
    }

    if (!editReviewerName.trim()) {
      setEditReviewError(
        language === 'bn'
          ? 'অনুগ্রহ করে রিভিউয়ারের নাম লিখুন।'
          : 'Please enter a reviewer name.'
      );
      return;
    }

    if (!editReviewComment.trim() || editReviewComment.trim().length < 5) {
      setEditReviewError(
        language === 'bn'
          ? 'অনুগ্রহ করে কমপক্ষে ৫ অক্ষরের বিস্তারিত রিভিউ লিখুন।'
          : 'Please write at least 5 characters for your review.'
      );
      return;
    }

    const targetReview = reviews.find((r) => r.id === reviewId);
    const canEditVerifiedBadge = isAdminVerified || !targetReview?.userId;

    updateReview(reviewId, {
      userName: editReviewerName.trim().slice(0, 100),
      city: (editReviewerCity.trim() || 'Dhaka').slice(0, 64),
      rating: editReviewRating,
      comment: editReviewComment.trim().slice(0, 2000),
      photos: editReviewPhotos.slice(0, 4),
      ...(canEditVerifiedBadge ? { verifiedBuyer: editVerifiedBuyer } : {}),
    });

    setEditingReviewId(null);
    setRecentlyEditedReviewId(reviewId);
    setToastType('success');
    setToastMessage(
      language === 'bn' ? 'রিভিউ সফলভাবে আপডেট করা হয়েছে!' : 'Review updated successfully!'
    );
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDeleteReviewConfirmed = async (reviewId: string) => {
    try {
      await deleteReview(reviewId);
      setOpenReviewMenuId(null);
      setConfirmDeleteReviewId(null);
      if (editingReviewId === reviewId) {
        setEditingReviewId(null);
      }
      setToastType('success');
      setToastMessage(language === 'bn' ? 'রিভিউ মুছে ফেলা হয়েছে।' : 'Review deleted.');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      setToastType('error');
      setToastMessage(
        err instanceof Error
          ? err.message
          : language === 'bn'
            ? 'রিভিউ মুছতে সমস্যা হয়েছে।'
            : 'Failed to delete review.'
      );
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  // Star counts and metrics
  const totalReviewsCount = productReviews.length;
  const starCounts: Record<number, number> = {
    5: productReviews.filter((r) => r.rating === 5).length,
    4: productReviews.filter((r) => r.rating === 4).length,
    3: productReviews.filter((r) => r.rating === 3).length,
    2: productReviews.filter((r) => r.rating === 2).length,
    1: productReviews.filter((r) => r.rating === 1).length,
  };
  const averageRating =
    totalReviewsCount > 0
      ? (productReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviewsCount).toFixed(1)
      : (product.rating || 5.0).toFixed(1);
  const positiveReviewsCount = productReviews.filter((r) => r.rating >= 4).length;
  const satisfactionRate =
    totalReviewsCount > 0 ? Math.round((positiveReviewsCount / totalReviewsCount) * 100) : 100;

  // Filtered and sorted reviews
  const filteredReviews = productReviews
    .filter((r) => {
      if (selectedRatingFilter === 'all') return true;
      if (selectedRatingFilter === 'with-photos') return r.photos && r.photos.length > 0;
      return r.rating === selectedRatingFilter;
    })
    .sort((a, b) => {
      if (selectedSort === 'recent') {
        if (a.date === 'Just now' && b.date !== 'Just now') return -1;
        if (b.date === 'Just now' && a.date !== 'Just now') return 1;
        return 0;
      }
      if (selectedSort === 'highest') {
        return b.rating - a.rating;
      }
      if (selectedSort === 'helpful') {
        return (b.helpfulCount || 0) - (a.helpfulCount || 0);
      }
      return 0;
    });

  const scrollToAllReviews = () => {
    setSelectedRatingFilter('all');
    setSelectedSort('recent');
    setActiveReviewPage(1);
    setShowAllReviews(true);
    setTimeout(() => {
      const el = document.getElementById('customer-reviews');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const REVIEWS_PER_PAGE = 4;
  const totalReviewPages = showAllReviews
    ? 1
    : Math.max(1, Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE));
  const paginatedReviews = showAllReviews
    ? filteredReviews
    : filteredReviews.slice(
        (activeReviewPage - 1) * REVIEWS_PER_PAGE,
        activeReviewPage * REVIEWS_PER_PAGE
      );

  const [isLinkCopied, setIsLinkCopied] = useState(false);

  const copyCurrentProductUrl = async (): Promise<boolean> => {
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        return true;
      } catch {
        // Fallback to textarea selection below
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  // Copy product link
  const handleCopyLink = async () => {
    const ok = await copyCurrentProductUrl();
    if (ok) {
      setIsLinkCopied(true);
      setTimeout(() => setIsLinkCopied(false), 2000);
      showProductToast(
        language === 'bn' ? 'প্রোডাক্ট লিঙ্ক কপি করা হয়েছে!' : 'Product link copied to clipboard!'
      );
    } else {
      showProductToast(
        language === 'bn' ? 'লিঙ্ক কপি করা যায়নি।' : 'Unable to copy product link.',
        'error'
      );
    }
  };

  // Share product
  const handleShareProduct = async () => {
    const shareTitle = language === 'bn' ? product.nameBn || product.name : product.name;
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareTitle,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    const ok = await copyCurrentProductUrl();
    if (ok) {
      showProductToast(
        language === 'bn'
          ? 'শেয়ার করার জন্য প্রোডাক্ট লিঙ্ক কপি করা হয়েছে!'
          : 'Product link copied — ready to share!'
      );
    }
  };

  const validateBeforeOrdering = (): ProductColor | null => {
    if (productMaxStock <= 0) {
      showProductToast(
        language === 'bn' ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।' : 'Sorry, this product is currently out of stock.',
        'error'
      );
      return null;
    }

    if (requiresColorChoice && !selectedColor) {
      setColorSelectionError(true);
      showProductToast(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে আপনার পছন্দের রঙ নির্বাচন করুন।'
          : 'Please select your preferred color before placing an order.',
        'error'
      );
      document.getElementById('product-color-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }

    const chosenColor = selectedColor || defaultColors[0];
    if (!chosenColor) {
      return { name: 'Standard', nameBn: 'স্ট্যান্ডার্ড', hex: '#111827', image: product.images?.[0] };
    }
    return chosenColor;
  };

  // Add to Cart
  const handleAddToCart = () => {
    const isMatched =
      lastProductClickLocation &&
      (lastProductClickLocation.productId === product.id ||
        lastProductClickLocation.slug === product.slug);

    const sourceLocation = isMatched ? lastProductClickLocation.location : undefined;
    const sourceLocationBn = isMatched ? lastProductClickLocation.locationBn : undefined;
    const sourceSectionId = isMatched ? lastProductClickLocation.sectionId : undefined;

    if (selectedVariantsList.length > 0) {
      if (productMaxStock <= 0) {
        showProductToast(
          language === 'bn'
            ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
            : 'Sorry, this product is currently out of stock.',
          'error'
        );
        return;
      }
      if (totalQuantity > remainingProductStock) {
        showProductToast(
          language === 'bn'
            ? `আপনি এই পণ্যের সর্বোচ্চ ${remainingProductStock} টি আরও যোগ করতে পারবেন (মোট স্টক: ${productMaxStock})।`
            : `You can only add up to ${remainingProductStock} more unit(s) (max stock: ${productMaxStock}).`,
          'error'
        );
        return;
      }

      let addedCount = 0;
      selectedVariantsList.forEach((entry) => {
        const res = addToCart(
          product,
          entry.quantity,
          entry.size,
          entry.color,
          sourceLocation,
          sourceLocationBn,
          sourceSectionId
        );
        if (res.added) addedCount += res.addedQuantity;
      });

      if (addedCount <= 0) {
        showProductToast(
          language === 'bn'
            ? `সর্বোচ্চ স্টক সীমা (${productMaxStock}) পূর্ণ হয়েছে।`
            : `Maximum available stock (${productMaxStock}) reached.`,
          'error'
        );
        return;
      }

      setVariantQuantities({});
      showProductToast(
        distinctSelectedColorKeys.length > 1
          ? language === 'bn'
            ? `${distinctSelectedColorKeys.length}টি রঙের ${addedCount}টি পণ্য কার্টে যোগ করা হয়েছে!`
            : `Added ${addedCount} items across ${distinctSelectedColorKeys.length} colors to cart!`
          : language === 'bn'
          ? 'কার্টে পণ্য সফলভাবে যোগ করা হয়েছে!'
          : 'Added to cart successfully!'
      );
      return;
    }

    const chosenColor = validateBeforeOrdering();
    if (!chosenColor) return;

    if (availableSizes.length > 1) {
      setSizeSelectionError(true);
      showProductToast(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ এবং পরিমাণ নির্বাচন করুন।'
          : 'Please select the specific size and quantity you wish to purchase.',
        'error'
      );
      document.getElementById('product-size-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (remainingForSelectedColor < 1) {
      showProductToast(
        language === 'bn'
          ? `সর্বোচ্চ স্টক (${selectedColorMaxStock} টি) ইতিমধ্যেই আপনার কার্টে রয়েছে।`
          : `Maximum available stock (${selectedColorMaxStock}) is already in your cart.`,
        'error'
      );
      return;
    }

    const singleSize = availableSizes[0]?.size;
    const res = addToCart(
      product,
      1,
      singleSize,
      chosenColor,
      sourceLocation,
      sourceLocationBn,
      sourceSectionId
    );
    if (!res.added) {
      showProductToast(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${selectedColorMaxStock}) পূর্ণ হয়েছে।`
          : `Maximum available stock (${selectedColorMaxStock}) reached.`,
        'error'
      );
      return;
    }

    showProductToast(
      language === 'bn' ? 'কার্টে পণ্য সফলভাবে যোগ করা হয়েছে!' : 'Added to cart successfully!'
    );
  };

  // Buy Now -> Proceeds directly to checkout without adding items to the shopping cart
  const handleBuyNow = () => {
    const isMatched =
      lastProductClickLocation &&
      (lastProductClickLocation.productId === product.id ||
        lastProductClickLocation.slug === product.slug);

    const sourceLocation = isMatched ? lastProductClickLocation.location : undefined;
    const sourceLocationBn = isMatched ? lastProductClickLocation.locationBn : undefined;
    const sourceSectionId = isMatched ? lastProductClickLocation.sectionId : undefined;

    if (selectedVariantsList.length > 0) {
      if (productMaxStock <= 0) {
        showProductToast(
          language === 'bn'
            ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
            : 'Sorry, this product is currently out of stock.',
          'error'
        );
        return;
      }
      if (totalQuantity > productMaxStock) {
        showProductToast(
          language === 'bn'
            ? `আপনি সর্বোচ্চ ${productMaxStock} টি অর্ডার করতে পারবেন।`
            : `Cannot exceed available stock (${productMaxStock}).`,
          'error'
        );
        return;
      }

      const directItems = selectedVariantsList.map((entry) => ({
        product,
        quantity: entry.quantity,
        selectedSize: entry.size,
        selectedColor: entry.color,
        sourceLocation,
        sourceLocationBn,
        sourceSectionId,
      }));

      const couponForThisOrder = appliedPanelCoupon;
      setVariantQuantities({});
      setAppliedPanelCoupon(null);
      setCouponInput('');
      setCouponFeedback(null);
      startBuyNowCheckout(directItems, couponForThisOrder);
      return;
    }

    const chosenColor = validateBeforeOrdering();
    if (!chosenColor) return;

    if (availableSizes.length > 1) {
      setSizeSelectionError(true);
      showProductToast(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ এবং পরিমাণ নির্বাচন করুন।'
          : 'Please select the specific size and quantity you wish to purchase.',
        'error'
      );
      document.getElementById('product-size-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (productMaxStock < 1 || getColorMaxStock(chosenColor) < 1) {
      showProductToast(
        language === 'bn' ? 'এই পণ্যটি বর্তমানে স্টকে নেই।' : 'This item is currently out of stock.',
        'error'
      );
      return;
    }

    const singleSize = availableSizes[0]?.size;
    const couponForThisOrder = appliedPanelCoupon;
    setAppliedPanelCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
    startBuyNowCheckout(
      [
        {
          product,
          quantity: 1,
          selectedSize: singleSize,
          selectedColor: chosenColor,
          sourceLocation,
          sourceLocationBn,
          sourceSectionId,
        },
      ],
      couponForThisOrder
    );
  };

  return (
    <div className="bg-[#f8f9fa] dark:bg-neutral-950 min-h-screen pb-16 transition-colors duration-200">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-20 right-4 z-50 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-top-3 ${
            toastType === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950'
          }`}
        >
          {toastType === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 stroke-[3] shrink-0" />
          )}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Fixed Left Category Menu on Desktop */}
      <div className="hidden md:block fixed left-0 top-[67px] bottom-0 w-56 lg:w-60 z-30">
        <CategorySidebar
          isFixedLeft
          selectedCategorySlug={product.category}
          onSelectCategory={(slug) => {
            navigateToCategory(slug);
          }}
          onSelectSubcategory={(catSlug, subSlug) => {
            navigateToSubcategory(catSlug, subSlug);
          }}
        />
      </div>

      {/* Main Content shifted right of Fixed Left Menu */}
      <div className="md:pl-56 lg:pl-60">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 pt-3 sm:pt-5">
          {/* Mobile Category Toggle Button */}
        <div className="md:hidden mb-3">
          <button
            type="button"
            onClick={() => setIsMobileCategoryOpen(!isMobileCategoryOpen)}
            className="w-full flex items-center justify-between p-3 bg-white dark:bg-neutral-900 rounded-xl border border-blue-200 dark:border-neutral-800 text-blue-700 dark:text-neutral-100 font-semibold text-xs shadow-2xs cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
              <span>
                {language === 'bn'
                  ? 'সকল ক্যাটাগরি মেনু'
                  : 'All Categories Menu'}
              </span>
            </div>
            <ChevronRight className={`w-4 h-4 transition-transform ${isMobileCategoryOpen ? 'rotate-90' : ''}`} />
          </button>

          {isMobileCategoryOpen && (
            <div className="mt-2">
              <CategorySidebar
                selectedCategorySlug={product.category}
                onSelectCategory={(slug) => {
                  setIsMobileCategoryOpen(false);
                  navigateToCategory(slug);
                }}
                onSelectSubcategory={(catSlug, subSlug) => {
                  setIsMobileCategoryOpen(false);
                  navigateToSubcategory(catSlug, subSlug);
                }}
              />
            </div>
          )}
        </div>

          {/* Main Product Ordering Page Area */}
          <div className="min-w-0 space-y-4">
            {/* 1. Breadcrumbs Row matching screenshot */}
            <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-neutral-300 font-medium overflow-x-auto whitespace-nowrap pb-1">
              <button
                type="button"
                onClick={navigateBackFromProduct}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-neutral-900 hover:bg-blue-100 dark:hover:bg-neutral-800 text-blue-700 dark:text-neutral-100 font-bold border border-blue-200 dark:border-neutral-700 transition-colors cursor-pointer shrink-0 shadow-2xs"
                title={language === 'bn' ? 'আগের জায়গায় ফিরে যান' : 'Back to previous place'}
              >
                <ChevronLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{language === 'bn' ? 'ফিরে যান' : 'Back'}</span>
              </button>
              <span className="text-slate-300 dark:text-neutral-700">|</span>
              <button
                type="button"
                onClick={navigateToHome}
                className="hover:underline text-blue-600 dark:text-neutral-200 font-semibold cursor-pointer"
              >
                {language === 'bn' ? 'হোম' : 'Home'}
              </button>
              <span className="text-slate-400 dark:text-neutral-600">/</span>
              <button
                type="button"
                onClick={() => navigateToCategory(product.category)}
                className="hover:underline text-blue-600 dark:text-neutral-200 font-semibold cursor-pointer"
              >
                {language === 'bn'
                  ? product.categoryBn || 'পুরুষের ফ্যাশন'
                  : product.category || "Men's Wear"}
              </button>
              <span className="text-slate-400 dark:text-neutral-600">/</span>
              <span className="hover:underline text-blue-600 dark:text-neutral-200 cursor-pointer">
                {language === 'bn'
                  ? product.subcategoryBn || 'টি-শার্ট'
                  : product.subcategory || 'T-Shirt'}
              </span>
              <span className="text-slate-400 dark:text-neutral-600">/</span>
              <span className="text-slate-600 dark:text-neutral-400 font-normal truncate max-w-xs sm:max-w-md">
                {language === 'bn' ? product.nameBn : product.name}
              </span>
            </div>

            {/* 2. Product Header Title & Social Share Row */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-3 sm:p-4 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {/* Circular double chevron back button « */}
                  <button
                    type="button"
                    onClick={navigateBackFromProduct}
                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-white border border-slate-200 dark:border-neutral-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 mt-0.5"
                    title="Back to Previous Page"
                  >
                    <ChevronsLeft className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <div>
                    {/* Title */}
                    <h1 className="text-sm sm:text-base md:text-lg font-bold text-slate-900 dark:text-neutral-100 leading-snug">
                      {product.name}
                    </h1>

                    {/* Rating row: interactive stars, average score, review count link & quick Write a Review trigger */}
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                      <div
                        className="flex items-center text-amber-400 dark:text-neutral-200"
                        onMouseLeave={() => setHeaderHoverRating(0)}
                        aria-label={language === 'bn' ? 'স্টার রেটিং নির্বাচন করুন' : 'Select a star rating'}
                      >
                        {[1, 2, 3, 4, 5].map((s) => {
                          const activeStar = headerHoverRating || Math.round(Number(averageRating));
                          const isFilled = s <= activeStar;
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => openReviewFormWithRating(s)}
                              onMouseEnter={() => setHeaderHoverRating(s)}
                              className="p-0.5 rounded hover:scale-120 transition-transform cursor-pointer focus:outline-none"
                              title={
                                language === 'bn'
                                  ? `${s} স্টার রেটিং দিয়ে রিভিউ লিখুন`
                                  : `Rate ${s} Star${s > 1 ? 's' : ''} & Write a Review`
                              }
                              aria-label={
                                language === 'bn'
                                  ? `${s} স্টার রেটিং দিন`
                                  : `Rate ${s} star${s > 1 ? 's' : ''}`
                              }
                            >
                              <Star
                                className={`w-3.5 h-3.5 transition-colors ${
                                  isFilled
                                    ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'
                                    : 'text-slate-300 dark:text-neutral-700'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={scrollToAllReviews}
                        className="font-extrabold text-slate-800 dark:text-neutral-100 hover:text-blue-600 dark:hover:text-white transition-colors cursor-pointer"
                        title={language === 'bn' ? 'সকল রেটিং ও রিভিউ দেখুন' : 'View rating breakdown & reviews'}
                      >
                        {headerHoverRating ? `${headerHoverRating}.0/5` : `${averageRating}/5`}
                      </button>
                      <button
                        type="button"
                        onClick={scrollToAllReviews}
                        className="text-blue-600 dark:text-neutral-200 font-semibold hover:underline cursor-pointer ml-1"
                      >
                        {totalReviewsCount}{' '}
                        {language === 'bn' ? 'টি রিভিউ' : 'Product Reviews'}
                      </button>
                      <span className="text-slate-300 dark:text-neutral-700">•</span>
                      <button
                        type="button"
                        onClick={openReviewFormAndScroll}
                        className="inline-flex items-center gap-1 text-blue-600 dark:text-neutral-200 hover:text-blue-700 dark:hover:text-white font-bold hover:underline cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>{language === 'bn' ? 'রিভিউ লিখুন' : 'Write a Review'}</span>
                      </button>
                      {product.sku && (
                        <>
                          <span className="text-slate-300 dark:text-neutral-700" aria-hidden="true">·</span>
                          <span className="font-mono text-slate-500 dark:text-neutral-400 tabular-nums">
                            {tr.sku}: <strong className="font-semibold text-slate-700 dark:text-neutral-200">{product.sku}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side utility icons: Share product & Copy product link */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleShareProduct()}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-neutral-500 bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-white flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
                    title={language === 'bn' ? 'পণ্য শেয়ার করুন' : 'Share product'}
                    aria-label={language === 'bn' ? 'পণ্য শেয়ার করুন' : 'Share product'}
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {language === 'bn' ? 'পণ্য শেয়ার করুন' : 'Share product'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className={`h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-2xs whitespace-nowrap shrink-0 ${
                      isLinkCopied
                        ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-neutral-500 bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-white'
                    }`}
                    title={language === 'bn' ? 'প্রোডাক্ট লিঙ্ক কপি করুন' : 'Copy product link'}
                    aria-label={language === 'bn' ? 'প্রোডাক্ট লিঙ্ক কপি করুন' : 'Copy product link'}
                  >
                    {isLinkCopied ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="hidden sm:inline">
                      {isLinkCopied
                        ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied')
                        : (language === 'bn' ? 'প্রোডাক্ট লিঙ্ক কপি' : 'Copy product link')}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. 3-Compartment Product Order Card matching Screenshot */}
            <div id="product-order-panel" className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-4 sm:p-5 shadow-2xs scroll-mt-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Compartment 1: Product Media Gallery (Images with Hover Zoom + Videos) */}
                <div className="lg:col-span-4 space-y-2.5">
                  {displayedMedia.type === 'video' ? (
                    <div className="relative aspect-square sm:aspect-[4/5] rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-neutral-700 shadow-2xs flex items-center justify-center">
                      {displayedVideoEmbedUrl ? (
                        <iframe
                          src={displayedVideoEmbedUrl}
                          title={`${product.name} video`}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          key={displayedMedia.src}
                          src={displayedMedia.src}
                          controls
                          autoPlay
                          playsInline
                          className="w-full h-full object-contain bg-black"
                        />
                      )}
                      <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                        <Video className="w-3 h-3" />
                        <span>{language === 'bn' ? 'প্রোডাক্ট ভিডিও' : 'Product Video'}</span>
                      </span>
                    </div>
                  ) : (
                    <div
                      onMouseEnter={() => setIsHoverZoomActive(true)}
                      onMouseMove={handleGalleryMouseMove}
                      onMouseLeave={handleGalleryMouseLeave}
                      onClick={() => {
                        setLightboxCaption(language === 'bn' ? product.nameBn : product.name);
                        setLightboxPhoto(normalizeProductImageUrl(displayedMedia.src));
                      }}
                      className="relative aspect-square sm:aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shadow-2xs cursor-zoom-in group select-none"
                      title={language === 'bn' ? 'ডিটেইল দেখতে মাউস ধরুন বা ক্লিক করুন' : 'Hover to inspect detail • Click to enlarge'}
                    >
                      <img
                        src={normalizeProductImageUrl(displayedMedia.src)}
                        alt={product.name}
                        style={{
                          transformOrigin: `${zoomCoords.x}% ${zoomCoords.y}%`,
                          transform: isHoverZoomActive ? `scale(${zoomScale})` : 'scale(1)',
                        }}
                        className={`w-full h-full object-cover object-top will-change-transform ${
                          isHoverZoomActive
                            ? 'transition-transform duration-75 ease-out'
                            : 'transition-transform duration-300 ease-out'
                        }`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          applyGoogleDriveImageFallback(e.currentTarget, displayedMedia.src);
                        }}
                      />

                      {/* Subtle Zoom Level Indicator / Controls */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setZoomScale((prev) => (prev === 2.5 ? 3.5 : 2.5));
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-900/70 hover:bg-slate-900/90 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                          title="Toggle zoom magnification"
                        >
                          <ZoomIn className="w-3 h-3" />
                          <span>{zoomScale}x</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxCaption(language === 'bn' ? product.nameBn : product.name);
                            setLightboxPhoto(displayedMedia.src);
                          }}
                          className="w-7 h-7 rounded-lg bg-slate-900/70 hover:bg-slate-900/90 backdrop-blur-xs text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                          title={language === 'bn' ? 'পূর্ণ স্ক্রিনে দেখুন' : 'View full image'}
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Bottom Hint Pill when idle */}
                      {!isHoverZoomActive && (
                        <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-slate-900/65 backdrop-blur-xs text-white text-[10px] font-semibold flex items-center gap-1.5 whitespace-nowrap shadow-xs">
                          <ZoomIn className="w-3 h-3" />
                          <span>
                            {language === 'bn' ? 'জুম করতে মাউস ধরুন' : 'Hover to zoom'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Compartment 2: Price, Colors, Size Matrix Table (Middle, 4.5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Special Price Tinted Box */}
                  <div className="bg-slate-50 dark:bg-neutral-800 rounded-xl p-3 border border-slate-100 dark:border-neutral-700 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500 dark:text-neutral-400 block">Special Price:</span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-xl sm:text-2xl font-black text-blue-600 dark:text-neutral-100 tabular-nums">
                          ৳{product.discountPrice?.toFixed(2) || '0.00'}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                          ৳{product.regularPrice?.toFixed(2) || '0.00'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                          productMaxStock > 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                        }`}
                      >
                        {productMaxStock > 0
                          ? language === 'bn'
                            ? `স্টক: ${productMaxStock} টি`
                            : `Max Stock: ${productMaxStock}`
                          : language === 'bn'
                          ? 'স্টক শেষ'
                          : 'Out of Stock'}
                      </span>
                      {inCartForThisProduct > 0 && productMaxStock > 0 && (
                        <span className="block text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                          {language === 'bn'
                            ? `কার্টে: ${inCartForThisProduct} · বাকি: ${remainingProductStock}`
                            : `In cart: ${inCartForThisProduct} · Left: ${remainingProductStock}`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Color Selector with Thumbnails (multi-color accumulation preserved) */}
                  <div
                    id="product-color-selector"
                    className={
                      colorSelectionError
                        ? 'p-2.5 -mx-2.5 rounded-xl border border-rose-400 bg-rose-50/60 dark:bg-neutral-800/80 transition-all'
                        : ''
                    }
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-2 font-medium flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-slate-600 dark:text-neutral-400">
                          {language === 'bn' ? 'রং:' : 'Color:'}
                        </span>
                        {selectedColor ? (
                          <span className="text-blue-600 dark:text-neutral-100 font-bold">
                            {language === 'bn'
                              ? selectedColor.nameBn || selectedColor.name
                              : selectedColor.name}
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-amber-300 font-bold">
                            {language === 'bn'
                              ? 'অনুগ্রহ করে আপনার পছন্দের রঙ নির্বাচন করুন *'
                              : 'Please select your preferred color *'}
                          </span>
                        )}
                      </div>
                      {defaultColors.length > 1 && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                            {language === 'bn'
                              ? 'একাধিক রঙ একসাথে যোগ করুন'
                              : 'Combine multiple colors in one order'}
                          </span>
                          {remainingProductStock > 0 && (
                            <button
                              type="button"
                              onClick={handleSelectAllVariantsStock}
                              className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-blue-200 dark:border-neutral-600 text-blue-700 dark:text-neutral-100 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                              title={
                                language === 'bn'
                                  ? 'সব ভ্যারিয়েন্ট তাদের স্টক পরিমাণসহ একসাথে নির্বাচন করুন'
                                  : 'Select all available variants with their respective stock quantities'
                              }
                            >
                              {language === 'bn' ? 'সব স্টক নির্বাচন করুন' : 'Select All Stock'}
                            </button>
                          )}
                          {selectedVariantsList.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setVariantQuantities({})}
                              className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {language === 'bn' ? 'মুছুন' : 'Clear'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {defaultColors.map((col, idx) => {
                        const isActivePreview =
                          selectedColor?.name === col.name && selectedColor?.hex === col.hex;
                        const colorSelectedQty = getSelectedQtyForColor(col);
                        const colorMax = getColorMaxStock(col);
                        const colorInCart = getInCartForColor(col);
                        const colorRemaining = Math.min(
                          remainingProductStock,
                          Math.max(0, colorMax - colorInCart)
                        );
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setSelectedColor(col);
                              setColorSelectionError(false);
                              setSizeSelectionError(false);
                            }}
                            className={`group flex flex-col items-center gap-1 p-1 rounded-xl border-2 transition-all cursor-pointer ${
                              isActivePreview
                                ? 'border-blue-600 dark:border-neutral-100 ring-2 ring-blue-100 dark:ring-neutral-700 bg-blue-50/40 dark:bg-neutral-800 shadow-xs'
                                : colorSelectedQty > 0
                                ? 'border-blue-600 dark:border-neutral-300 bg-blue-50/40 dark:bg-neutral-800/80 shadow-xs'
                                : 'border-slate-200 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-neutral-500 bg-white dark:bg-neutral-900'
                            }`}
                            title={`${col.name} — Stock: ${colorRemaining}`}
                          >
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden">
                              {col.image ? (
                                <img
                                  src={col.image}
                                  alt={col.name}
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                <span
                                  className="w-full h-full block"
                                  style={{ backgroundColor: col.hex }}
                                />
                              )}
                              {isActivePreview && (
                                <span className="absolute top-0 left-0 bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[9px] font-bold w-3.5 h-3.5 rounded-br-md flex items-center justify-center leading-none">
                                  ✓
                                </span>
                              )}
                              {colorSelectedQty > 0 && (
                                <span className="absolute top-0 right-0 bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[9px] font-black px-1 py-0.5 rounded-bl-md leading-none tabular-nums">
                                  ×{colorSelectedQty}
                                </span>
                              )}
                            </div>
                            <span className="flex items-center gap-1 px-0.5 max-w-[68px]">
                              <span
                                className="w-2 h-2 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                                style={{ backgroundColor: col.hex }}
                              />
                              <span className="text-[10px] font-semibold text-slate-700 dark:text-neutral-200 truncate">
                                {language === 'bn' ? col.nameBn || col.name : col.name}
                              </span>
                            </span>
                            <span
                              className={`text-[9px] font-bold leading-none tabular-nums pb-0.5 ${
                                colorRemaining <= 0
                                  ? 'text-rose-500 dark:text-rose-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {colorRemaining <= 0
                                ? language === 'bn'
                                  ? 'স্টক শেষ'
                                  : 'Out'
                                : language === 'bn'
                                ? `স্টক: ${colorRemaining}`
                                : `Stock: ${colorRemaining}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Size Matrix Table */}
                  <div
                    id="product-size-selector"
                    className={`rounded-xl overflow-x-auto shadow-2xs transition-all border ${
                      sizeSelectionError
                        ? 'border-rose-500 ring-2 ring-rose-200 dark:ring-rose-900/40'
                        : 'border-slate-200 dark:border-neutral-800'
                    }`}
                  >
                    {sizeSelectionError && (
                      <div className="px-3 py-1.5 bg-rose-50 dark:bg-neutral-800 text-rose-700 dark:text-amber-300 text-[11px] font-bold border-b border-rose-200 dark:border-neutral-700 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {language === 'bn'
                            ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ এবং পরিমাণ নির্বাচন করুন।'
                            : 'Please click "Add" on the specific size you wish to purchase.'}
                        </span>
                      </div>
                    )}
                    {defaultColors.length > 1 && selectedColor && (
                      <div className="px-3 py-1.5 bg-slate-50/80 dark:bg-neutral-800/60 border-b border-slate-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-neutral-200">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                            style={{ backgroundColor: selectedColor.hex }}
                          />
                          <span>
                            {language === 'bn' ? 'নির্বাচিত রঙের পরিমাণ:' : 'Quantity for'}{' '}
                            <strong>
                              {language === 'bn'
                                ? selectedColor.nameBn || selectedColor.name
                                : selectedColor.name}
                            </strong>
                          </span>
                        </span>
                        <span className="text-slate-500 dark:text-neutral-400 tabular-nums">
                          {language === 'bn'
                            ? `মোট স্টক: ${productMaxStock} · বাকি: ${Math.max(0, remainingProductStock - totalQuantity)}`
                            : `Total: ${productMaxStock} · Left: ${Math.max(0, remainingProductStock - totalQuantity)}`}
                        </span>
                      </div>
                    )}
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-b border-slate-200 dark:border-neutral-700">
                        <tr>
                          <th className="py-2 px-3 text-left font-bold">Size</th>
                          <th className="py-2 px-3 text-left font-bold">Price</th>
                          <th className="py-2 px-3 text-center font-bold">Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                        {availableSizes.map((szRow) => {
                          const targetColor =
                            selectedColor || (!requiresColorChoice ? defaultColors[0] : null);
                          const vKey = targetColor ? makeVariantKey(targetColor, szRow.size) : '';
                          const qty = vKey ? variantQuantities[vKey]?.quantity || 0 : 0;
                          const rowAllowedMax = targetColor
                            ? getAllowedMaxForVariant(targetColor, szRow.size)
                            : szRow.stock;
                          const canAddNew =
                            szRow.stock > 0 &&
                            (targetColor
                              ? rowAllowedMax >= 1
                              : remainingProductStock - totalQuantity > 0);
                          const canIncrement = targetColor ? qty < rowAllowedMax : false;

                          return (
                            <tr
                              key={szRow.size}
                              className="hover:bg-slate-50/50 dark:hover:bg-neutral-800/50 transition-colors"
                            >
                              <td className="py-2 px-3 font-extrabold text-slate-800 dark:text-neutral-100">
                                {szRow.size}
                              </td>

                              <td className="py-2 px-3">
                                <span className="font-bold text-blue-600 dark:text-neutral-100 tabular-nums block">
                                  ৳ {szRow.price.toFixed(2)}
                                </span>
                                {(szRow.regularPrice || product.regularPrice) > szRow.price && (
                                  <span className="text-[10px] text-slate-400 dark:text-neutral-500 line-through tabular-nums block">
                                    ৳ {szRow.regularPrice || product.regularPrice}
                                  </span>
                                )}
                              </td>

                              <td className="py-2 px-3 text-center">
                                {qty > 0 && targetColor ? (
                                  <div className="inline-flex flex-col items-center">
                                    <div className="inline-flex items-center border border-blue-200 dark:border-neutral-700 rounded-lg overflow-hidden bg-white dark:bg-neutral-800 shadow-2xs">
                                      <button
                                        type="button"
                                        onClick={() => handleDecrementVariant(targetColor, szRow.size)}
                                        className="p-1 hover:bg-blue-50 dark:hover:bg-neutral-700 text-blue-600 dark:text-neutral-200 transition-colors cursor-pointer"
                                        title="Decrease Quantity"
                                      >
                                        <Minus className="w-3 h-3 stroke-[2.5]" />
                                      </button>
                                      <input
                                        type="number"
                                        min={0}
                                        max={rowAllowedMax}
                                        value={qty}
                                        onChange={(e) =>
                                          handleSetVariantQty(targetColor, szRow.size, Number(e.target.value))
                                        }
                                        aria-label={`Quantity for ${targetColor.name} ${szRow.size}`}
                                        className="w-10 text-center text-xs font-black text-slate-900 dark:text-neutral-100 bg-transparent tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                      />
                                      <button
                                        type="button"
                                        disabled={!canIncrement}
                                        onClick={() => handleIncrementVariant(targetColor, szRow.size)}
                                        className={`p-1 transition-colors ${
                                          canIncrement
                                            ? 'hover:bg-blue-50 dark:hover:bg-neutral-700 text-blue-600 dark:text-neutral-200 cursor-pointer'
                                            : 'text-slate-300 dark:text-neutral-600 cursor-not-allowed'
                                        }`}
                                        title={
                                          canIncrement
                                            ? 'Increase Quantity'
                                            : `Maximum stock (${rowAllowedMax}) reached`
                                        }
                                      >
                                        <Plus className="w-3 h-3 stroke-[2.5]" />
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-slate-400 dark:text-neutral-500 tabular-nums">
                                      <span>Stock {szRow.stock}</span>
                                      {rowAllowedMax > qty && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetVariantQty(targetColor, szRow.size, rowAllowedMax)
                                          }
                                          className="font-bold text-blue-600 dark:text-neutral-200 hover:underline cursor-pointer"
                                        >
                                          {language === 'bn' ? 'সর্বোচ্চ' : 'Max'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="inline-flex flex-col items-center">
                                    <button
                                      type="button"
                                      disabled={!canAddNew}
                                      onClick={() => handleAddSize(szRow.size, szRow.stock)}
                                      className={`px-3.5 py-1 rounded-full font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-colors ${
                                        canAddNew
                                          ? 'bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white text-white dark:text-neutral-950 cursor-pointer'
                                          : 'bg-slate-200 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 cursor-not-allowed'
                                      }`}
                                    >
                                      <ShoppingCart className="w-3 h-3" />
                                      <span>{szRow.stock <= 0 ? 'Out' : 'Add'}</span>
                                    </button>
                                    <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-slate-400 dark:text-neutral-500 tabular-nums">
                                      <span>Stock {szRow.stock}</span>
                                      {targetColor && rowAllowedMax > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSetVariantQty(targetColor, szRow.size, rowAllowedMax)
                                          }
                                          className="font-bold text-blue-600 dark:text-neutral-200 hover:underline cursor-pointer"
                                        >
                                          {language === 'bn' ? `সব (${rowAllowedMax})` : `All (${rowAllowedMax})`}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Compartment 3: Order Summary & Order Actions (Right, 3 cols) */}
                <div className="lg:col-span-3 space-y-3.5">
                  {/* Order Summary Box */}
                  <div className="bg-[#f0f7ff] dark:bg-neutral-800/80 rounded-xl p-4 border border-blue-100 dark:border-neutral-700 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-blue-200/70 dark:border-neutral-700 pb-2 gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-neutral-100">
                        {language === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          selectedVariantsList.length > 0 || selectedColor
                            ? 'text-blue-700 dark:text-neutral-200 bg-white dark:bg-neutral-900 border-blue-100 dark:border-neutral-700'
                            : 'text-rose-600 dark:text-amber-300 bg-rose-50 dark:bg-neutral-900 border-rose-200 dark:border-neutral-700'
                        }`}
                      >
                        {distinctSelectedColorKeys.length > 1
                          ? language === 'bn'
                            ? `${distinctSelectedColorKeys.length}টি রঙ`
                            : `${distinctSelectedColorKeys.length} Colors`
                          : selectedVariantsList.length === 1
                          ? language === 'bn'
                            ? selectedVariantsList[0].color.nameBn || selectedVariantsList[0].color.name
                            : selectedVariantsList[0].color.name
                          : selectedColor
                          ? language === 'bn'
                            ? selectedColor.nameBn || selectedColor.name
                            : selectedColor.name
                          : language === 'bn'
                          ? 'রং নির্বাচন করুন'
                          : 'Select Color'}
                      </span>
                    </div>

                    {/* Selected Color Variants List */}
                    {selectedVariantsList.length > 0 && (
                      <div className="divide-y divide-blue-200/50 dark:divide-neutral-700/60 border-b border-blue-200/70 dark:border-neutral-700 pb-2 space-y-1.5">
                        {selectedVariantsList.map((entry) => {
                          const canIncEntry =
                            entry.quantity < getAllowedMaxForVariant(entry.color, entry.size);
                          const unitPrice = getUnitPriceForSize(entry.size);
                          return (
                            <div
                              key={makeVariantKey(entry.color, entry.size)}
                              className="pt-1.5 first:pt-0 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedColor(entry.color);
                                }}
                                className="flex items-center gap-1.5 min-w-0 text-left hover:underline cursor-pointer"
                                title={entry.color.name}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                                  style={{ backgroundColor: entry.color.hex }}
                                />
                                <span className="font-semibold text-slate-800 dark:text-neutral-100 truncate">
                                  {language === 'bn'
                                    ? entry.color.nameBn || entry.color.name
                                    : entry.color.name}
                                  {entry.size && entry.size !== 'Standard' ? ` (${entry.size})` : ''}
                                </span>
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <div className="inline-flex items-center border border-blue-200 dark:border-neutral-700 rounded-md overflow-hidden bg-white dark:bg-neutral-900">
                                  <button
                                    type="button"
                                    onClick={() => handleDecrementVariant(entry.color, entry.size)}
                                    className="px-1 py-0.5 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-300 cursor-pointer"
                                    title="Decrease"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="px-1.5 text-[11px] font-bold text-slate-900 dark:text-neutral-100 tabular-nums">
                                    {entry.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!canIncEntry}
                                    onClick={() => handleIncrementVariant(entry.color, entry.size)}
                                    className={`px-1 py-0.5 ${
                                      canIncEntry
                                        ? 'hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-300 cursor-pointer'
                                        : 'text-slate-300 dark:text-neutral-600 cursor-not-allowed'
                                    }`}
                                    title="Increase"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                                <span className="font-bold text-blue-600 dark:text-neutral-100 tabular-nums min-w-[46px] text-right">
                                  ৳{(unitPrice * entry.quantity).toFixed(0)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVariant(entry.color, entry.size)}
                                  className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                  title="Remove"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Coupon Code Space inside Product Order Summary */}
                    <div className="pb-2 border-b border-blue-200/60 dark:border-neutral-700/70">
                      {appliedPanelCoupon ? (
                        <div className="space-y-1">
                          <div className="px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-neutral-900 border border-emerald-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0 text-emerald-800 dark:text-emerald-300">
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span className="truncate">
                                {language === 'bn' ? 'কুপন:' : 'Coupon:'}{' '}
                                <strong className="font-extrabold">{appliedPanelCoupon.code}</strong>
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleRemoveOrderPanelCoupon}
                              className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer"
                            >
                              {language === 'bn' ? 'মুছুন' : 'Remove'}
                            </button>
                          </div>
                          {appliedPanelCoupon.minOrder > 0 && totalProductPrice < appliedPanelCoupon.minOrder && (
                            <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              {language === 'bn'
                                ? `ছাড় পেতে সর্বনিম্ন ৳${appliedPanelCoupon.minOrder} অর্ডার করুন।`
                                : `Min order ৳${appliedPanelCoupon.minOrder} required for discount.`}
                            </p>
                          )}
                        </div>
                      ) : (
                        <form onSubmit={handleApplyOrderPanelCoupon} className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1 min-w-0">
                              <Tag className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={couponInput}
                                onChange={(e) => {
                                  setCouponInput(e.target.value);
                                  if (couponFeedback) setCouponFeedback(null);
                                }}
                                placeholder={
                                  language === 'bn' ? 'কুপন কোড' : 'Coupon Code'
                                }
                                aria-label="Coupon Code"
                                className="w-full py-1.5 pl-7 pr-2 text-xs bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 placeholder:normal-case border border-blue-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 uppercase font-semibold"
                              />
                            </div>
                            <button
                              type="submit"
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-[11px] font-bold rounded-lg transition-colors shrink-0 cursor-pointer"
                            >
                              {language === 'bn' ? 'প্রয়োগ' : 'Apply'}
                            </button>
                          </div>
                          {couponFeedback?.message && (
                            <p
                              className={`text-[10px] font-semibold ${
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

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-neutral-300">
                      <span>{language === 'bn' ? 'মোট পরিমাণ' : 'Total Quantity'}</span>
                      <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                        {totalQuantity === 0 ? '00' : totalQuantity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-neutral-300">
                      <span>{language === 'bn' ? 'পণ্যের মূল্য' : 'Product Price'}</span>
                      <span className="font-bold text-blue-600 dark:text-neutral-100 tabular-nums">
                        ৳ {totalProductPrice.toFixed(2)}
                      </span>
                    </div>

                    {summaryDiscount > 0 && appliedPanelCoupon && (
                      <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                        <span>
                          {language === 'bn'
                            ? `কুপন ছাড় (${appliedPanelCoupon.code})`
                            : `Discount (${appliedPanelCoupon.code})`}
                        </span>
                        <span className="tabular-nums">-৳ {summaryDiscount.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-neutral-300">
                      <span>{language === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery Charge'}</span>
                      <span className="font-bold text-slate-900 dark:text-neutral-100 tabular-nums">
                        ৳ {deliveryCharge}
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-blue-200/80 dark:border-neutral-700 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-neutral-200">
                        {language === 'bn' ? 'সর্বমোট' : 'Total Pay'}
                      </span>
                      <span className="text-base font-black text-blue-600 dark:text-neutral-100 tabular-nums">
                        ৳ {totalPay.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Responsive Action Buttons: stacked clean rows on desktop, 2+1 balanced layout on mobile */}
                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
                    {/* Buy Now -> Primary CTA */}
                    <button
                      type="button"
                      disabled={productMaxStock <= 0}
                      onClick={handleBuyNow}
                      className="col-span-2 lg:col-span-1 w-full py-3 px-4 rounded-xl bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-neutral-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Zap className="w-4 h-4 fill-white dark:fill-neutral-950 shrink-0" />
                      <span>
                        {productMaxStock <= 0
                          ? language === 'bn'
                            ? 'স্টক শেষ'
                            : 'Out of Stock'
                          : totalQuantity > 0
                          ? language === 'bn'
                            ? `এখনই কিনুন (${totalQuantity})`
                            : `Buy Now (${totalQuantity})`
                          : language === 'bn'
                          ? 'এখনই কিনুন'
                          : 'Buy Now'}
                      </span>
                    </button>

                    {/* Add to Cart */}
                    <button
                      type="button"
                      disabled={productMaxStock <= 0}
                      onClick={handleAddToCart}
                      className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 dark:text-neutral-100 hover:text-blue-600 dark:hover:text-white border border-slate-300 dark:border-neutral-700 hover:border-blue-400 dark:hover:border-neutral-500 font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingCart className="w-4 h-4 shrink-0" />
                      <span>
                        {totalQuantity > 0
                          ? language === 'bn'
                            ? `কার্টে যোগ (${totalQuantity})`
                            : `Add to Cart (${totalQuantity})`
                          : language === 'bn'
                          ? 'কার্টে যোগ করুন'
                          : 'Add to Cart'}
                      </span>
                    </button>

                    {/* Wishlist */}
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className={`w-full py-2.5 px-3 rounded-xl border transition-all cursor-pointer shadow-2xs flex items-center justify-center gap-1.5 text-xs sm:text-[13px] whitespace-nowrap ${
                        isWishlisted
                          ? 'border-blue-500 dark:border-neutral-100 bg-blue-50 dark:bg-neutral-100 text-blue-600 dark:text-neutral-950 font-bold'
                          : 'border-slate-200 dark:border-neutral-700 hover:border-slate-300 dark:hover:border-neutral-500 text-slate-700 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-white bg-white dark:bg-neutral-800 font-semibold'
                      }`}
                      title={isWishlisted ? 'Saved in Profile Wishlist' : 'Add to Wishlist'}
                    >
                      <Heart
                        className={`w-4 h-4 shrink-0 transition-transform active:scale-125 ${
                          isWishlisted ? 'fill-blue-600 text-blue-600 dark:fill-neutral-950 dark:text-neutral-950' : ''
                        }`}
                      />
                      <span>
                        {isWishlisted
                          ? language === 'bn'
                            ? 'সংরক্ষিত'
                            : 'Saved'
                          : language === 'bn'
                          ? 'উইশলিস্ট'
                          : 'Wishlist'}
                      </span>
                    </button>
                  </div>

                  {/* Quick Order Assurance Highlights */}
                  <div className="bg-slate-50 dark:bg-neutral-800/60 rounded-xl border border-slate-200/80 dark:border-neutral-800 p-3 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 text-[11px] text-slate-600 dark:text-neutral-300">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                      <span className="font-medium text-slate-700 dark:text-neutral-200">
                        {language === 'bn' ? 'ক্যাশ অন ডেলিভারি সুবিধা' : 'Cash on Delivery Available'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                      <span className="font-medium text-slate-700 dark:text-neutral-200">
                        {language === 'bn' ? '১০০% অরিজিনাল কোয়ালিটি' : '100% Genuine Quality'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                      <span className="font-medium text-slate-700 dark:text-neutral-200">
                        {language === 'bn' ? '৩ দিনের সহজ রিটার্ন পলিসি' : '3-Day Easy Return Policy'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Verified Customer Reviews Container matching Screenshot & Interactive Rating System */}
            <div id="customer-reviews" className="scroll-mt-24 bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-4 sm:p-6 shadow-2xs space-y-6">
              {/* Header with Title and "Write a Review" button */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-neutral-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                      RaSa Shop Verified Customer Reviews
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700">
                      <Sparkles className="w-3 h-3 text-blue-600 dark:text-neutral-200" />
                      {totalReviewsCount} {language === 'bn' ? 'রিভিউ' : 'Reviews'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
                    {language === 'bn' 
                      ? 'ঢাকা, চট্টগ্রাম, সিলেট ও রাজশাহীসহ সমগ্র বাংলাদেশের গ্রাহকদের বাস্তব মতামত'
                      : 'Verified buyers from Dhaka, Chittagong, Sylhet, Rajshahi and across Bangladesh'}
                  </p>

                  {/* Stars summary & score */}
                  <div className="flex items-center gap-2 mt-2">
                    <div
                      className="flex items-center gap-0.5"
                      onMouseLeave={() => setSummaryHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((s) => {
                        const starNum = summaryHoverRating || Math.round(Number(averageRating));
                        const isFilled = s <= starNum;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => openReviewFormWithRating(s)}
                            onMouseEnter={() => setSummaryHoverRating(s)}
                            className="p-0.5 rounded hover:scale-115 transition-transform cursor-pointer focus:outline-none"
                            title={
                              language === 'bn'
                                ? `${s} স্টার রেটিং দিন`
                                : `Rate ${s} Star${s > 1 ? 's' : ''}`
                            }
                            aria-label={
                              language === 'bn'
                                ? `${s} স্টার রেটিং দিন`
                                : `Rate ${s} star${s > 1 ? 's' : ''}`
                            }
                          >
                            <Star
                              className={`w-4 h-4 transition-colors ${
                                isFilled ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200' : 'text-slate-300 dark:text-neutral-700'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-sm font-black text-slate-900 dark:text-neutral-100">
                      {summaryHoverRating ? `${summaryHoverRating}.0` : averageRating}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-neutral-500">/ 5.0</span>
                    <span className="text-xs text-emerald-600 dark:text-neutral-300 font-bold ml-1">
                      ({satisfactionRate}% {language === 'bn' ? 'সন্তুষ্টি' : 'Satisfaction'})
                    </span>
                  </div>
                </div>

                {/* Write a Review Button */}
                <button
                  type="button"
                  onClick={() => setIsReviewFormOpen(!isReviewFormOpen)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white active:scale-98 text-white dark:text-neutral-950 text-xs font-bold shadow-sm hover:shadow transition-all cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>
                    {isReviewFormOpen 
                      ? (language === 'bn' ? 'ফর্ম বন্ধ করুন' : 'Close Review Form')
                      : (language === 'bn' ? 'রিভিউ লিখুন ও রেটিং দিন' : 'Write a Review & Rate')}
                  </span>
                </button>
              </div>

              {/* Verified Purchase Status Strip */}
              {(hasPurchasedItem || verifiedOrderMatch) && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-neutral-800/80 border border-emerald-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shrink-0">
                      <PackageCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-emerald-900 dark:text-neutral-100">
                        {language === 'bn'
                          ? `ভেরিফাইড ক্রয় শনাক্ত হয়েছে (অর্ডার #${verifiedOrderMatch || purchasedOrdersForProduct[0]?.orderNumber})`
                          : `Verified Purchase Detected (Order #${verifiedOrderMatch || purchasedOrdersForProduct[0]?.orderNumber})`}
                      </p>
                      <p className="text-[11px] text-emerald-700 dark:text-neutral-400">
                        {language === 'bn'
                          ? 'আপনি এই পণ্যটি ক্রয় করেছেন — আপনার স্টার রেটিং ও মতামত শেয়ার করুন।'
                          : 'You have ordered this item — leave a star rating and share your experience below.'}
                      </p>
                    </div>
                  </div>
                  {!isReviewFormOpen && (
                    <button
                      type="button"
                      onClick={() => setIsReviewFormOpen(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 dark:bg-neutral-100 hover:bg-emerald-700 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                    >
                      {language === 'bn' ? 'রেটিং দিন' : 'Rate Purchased Item'}
                    </button>
                  )}
                </div>
              )}

              {/* Success Notification Banner */}
              {reviewSuccessMessage && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 text-emerald-800 dark:text-neutral-100 text-xs flex items-center justify-between gap-3 animate-in fade-in duration-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-neutral-100 shrink-0" />
                    <span className="font-semibold">{reviewSuccessMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReviewSuccessMessage(null)}
                    className="p-1 hover:text-emerald-950 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Review Submission Form (Expandable) */}
              {isReviewFormOpen && (
                <form
                  id="customer-review-form"
                  onSubmit={handleReviewSubmit}
                  className="scroll-mt-24 bg-gradient-to-br from-blue-50/60 via-white to-slate-50/60 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800/80 rounded-2xl border-2 border-blue-200 dark:border-neutral-700 p-4 sm:p-6 space-y-5 shadow-xs transition-all"
                >
                  <div className="flex items-center justify-between border-b border-blue-100 dark:border-neutral-800 pb-3">
                    <div>
                      <h4 className="text-sm font-extrabold text-blue-900 dark:text-neutral-100 flex items-center gap-1.5">
                        <Star className="w-4 h-4 fill-blue-600 text-blue-600 dark:fill-neutral-100 dark:text-neutral-100" />
                        {language === 'bn' ? 'আপনার রেটিং ও রিভিউ জমা দিন' : 'Rate this Product & Write a Review'}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        {language === 'bn'
                          ? 'পণ্যের মান, সাইজ, সেলারের ব্যবহার ও ডেলিভারি সম্পর্কে আপনার বাস্তব অভিজ্ঞতা শেয়ার করুন'
                          : 'Share your genuine experience about fabric quality, fitting, packaging, and delivery'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsReviewFormOpen(false)}
                      className="p-1.5 text-slate-400 dark:text-neutral-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {reviewFormError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-600 text-rose-700 dark:text-neutral-200 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-neutral-200 shrink-0" />
                      <span>{reviewFormError}</span>
                    </div>
                  )}

                  {/* 1. Star Rating Picker */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                      {language === 'bn' ? 'আপনার রেটিং নির্বাচন করুন *' : 'Select Your Star Rating *'}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 shadow-2xs">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const activeStar = hoverRating || reviewRating;
                          const isHighlighted = star <= activeStar;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(0)}
                              className="p-1 hover:scale-120 transition-transform cursor-pointer focus:outline-none"
                              title={`${star} Star`}
                            >
                              <Star
                                className={`w-6 h-6 transition-colors ${
                                  isHighlighted
                                    ? 'fill-amber-400 text-amber-400 dark:fill-neutral-100 dark:text-neutral-100'
                                    : 'text-slate-200 dark:text-neutral-600 hover:text-amber-300 dark:hover:text-neutral-300'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>

                      {/* Descriptive Label */}
                      <span className="text-xs font-bold text-blue-700 dark:text-neutral-100 bg-blue-50 dark:bg-neutral-800 px-3 py-1.5 rounded-lg border border-blue-200/80 dark:border-neutral-700">
                        {ratingDescriptions[hoverRating || reviewRating]?.[language] ||
                          `${reviewRating} Stars`}
                      </span>
                    </div>
                  </div>

                  {/* 2. Reviewer Identity */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                          {language === 'bn' ? 'আপনার নাম' : 'Your Name'}
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsAnonymous(!isAnonymous)}
                          className="text-[11px] text-blue-600 dark:text-neutral-300 hover:underline font-semibold cursor-pointer"
                        >
                          {isAnonymous 
                            ? (language === 'bn' ? 'নাম প্রকাশ করুন' : 'Show Name')
                            : (language === 'bn' ? 'গোপন রাখুন (যেমন: *******266)' : 'Post as Anonymous')}
                        </button>
                      </div>

                      {isAnonymous ? (
                        <div className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-xl text-slate-500 dark:text-neutral-400 font-mono">
                          *******266 ({language === 'bn' ? 'গোপন প্রোফাইল' : 'Anonymous Buyer'})
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          placeholder="Name"
                          className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:ring-1 focus:ring-blue-500 dark:focus:ring-neutral-300 focus:outline-none"
                        />
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-neutral-200 block mb-1">
                        {language === 'bn' ? 'শহর / জেলা' : 'Your City / District'}
                      </label>
                      <select
                        value={reviewerCity}
                        onChange={(e) => {
                          setHasManuallyEditedCity(true);
                          setReviewerCity(e.target.value);
                        }}
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:ring-1 focus:ring-blue-500 dark:focus:ring-neutral-300 focus:outline-none cursor-pointer"
                      >
                        {reviewerCity &&
                          !BANGLADESH_DISTRICTS.some((d) => d.name === reviewerCity) && (
                            <option value={reviewerCity}>{reviewerCity}</option>
                          )}
                        {BANGLADESH_DISTRICTS.map((dist) => (
                          <option key={dist.name} value={dist.name}>
                            {dist.name} ({dist.nameBn})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 3. Text Review */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                        {language === 'bn' ? 'বিস্তারিত রিভিউ লিখুন *' : 'Your Review Comment *'}
                      </label>
                      <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                        {reviewComment.length} {language === 'bn' ? 'অক্ষর (কমপক্ষে ৫)' : 'chars (min 5)'}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder={
                        language === 'bn'
                          ? 'হাতে পেলাম কিছুক্ষণ আগে, কাপড় ভালোই মনে হলো, আরামদায়ক কি না, ডেলিভারি ও সাইজ ঠিক ছিল কি না জানান...'
                          : 'Write your honest feedback about fabric texture, fitting, seller communication, delivery time, or packaging...'
                      }
                      className="w-full px-3 py-2.5 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:ring-1 focus:ring-blue-500 dark:focus:ring-neutral-300 focus:outline-none placeholder:text-slate-400 dark:placeholder:text-neutral-500"
                    />
                  </div>

                  {/* 4. Customer Photos Attachment */}
                  <div className="rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/70 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-neutral-800 border border-blue-100 dark:border-neutral-700 flex items-center justify-center shrink-0">
                          <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-200" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800 dark:text-neutral-100">
                              {language === 'bn' ? 'প্রোডাক্টের ছবি' : 'Product Photos'}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-400 dark:text-neutral-400 tabular-nums">
                              ({reviewPhotos.length}/4)
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 dark:text-neutral-500">
                            {language === 'bn'
                              ? 'সর্বোচ্চ ৪টি ছবি আপলোড বা লিঙ্ক যোগ করুন'
                              : 'Upload from device or paste up to 4 image links'}
                          </p>
                        </div>
                      </div>

                      {reviewPhotos.length < 4 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-neutral-700 bg-emerald-50 dark:bg-neutral-800 hover:bg-emerald-100/80 dark:hover:bg-neutral-700 text-emerald-700 dark:text-neutral-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{language === 'bn' ? 'ছবি আপলোড' : 'Upload Photo'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={handlePhotoFileUpload}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setIsPhotoInputOpen(!isPhotoInputOpen)}
                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              isPhotoInputOpen
                                ? 'border-blue-500 bg-blue-600 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                                : 'border-blue-200 dark:border-neutral-700 bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100/80 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-200'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{language === 'bn' ? 'ইমেজ URL যোগ' : 'Add Image URL'}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Custom URL Input Field */}
                    {isPhotoInputOpen && reviewPhotos.length < 4 && (
                      <div className="flex items-center gap-2 p-1.5 pl-2.5 bg-slate-50 dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-700">
                        <ImageIcon className="w-4 h-4 text-slate-400 dark:text-neutral-400 shrink-0" />
                        <input
                          type="url"
                          value={photoUrlInput}
                          onChange={(e) => setPhotoUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomPhoto();
                            }
                          }}
                          placeholder="https://example.com/my-product-photo.jpg"
                          className="flex-1 text-xs outline-none bg-transparent dark:text-neutral-100 dark:placeholder:text-neutral-500"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomPhoto}
                          className="px-3 py-1.5 bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white text-white dark:text-neutral-950 text-[11px] font-bold rounded-lg cursor-pointer transition-colors"
                        >
                          {language === 'bn' ? 'যোগ করুন' : 'Add'}
                        </button>
                      </div>
                    )}

                    {/* Attached Photos Preview Grid */}
                    {reviewPhotos.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100 dark:border-neutral-700/80">
                        {reviewPhotos.map((imgUrl, i) => (
                          <div
                            key={i}
                            className="relative group w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-600 shadow-2xs bg-slate-50 dark:bg-neutral-900"
                          >
                            <img
                              src={imgUrl}
                              alt={`Review attachment ${i + 1}`}
                              onError={(e) => applyGoogleDriveImageFallback(e.currentTarget, imgUrl)}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setReviewPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                              className="absolute top-1 right-1 w-4.5 h-4.5 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer transition-colors"
                              title="Remove photo"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 5. Verified Purchase Checkbox & Submission Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-blue-100 dark:border-neutral-800">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isVerifiedBuyer}
                        onChange={(e) => {
                          setHasManuallyToggledVerifiedBuyer(true);
                          setIsVerifiedBuyer(e.target.checked);
                        }}
                        className="w-4 h-4 text-blue-600 dark:accent-neutral-100 rounded border-slate-300 dark:border-neutral-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-700 dark:text-neutral-300 font-medium flex flex-wrap items-center gap-1.5">
                        <CheckCheck
                          className={`w-3.5 h-3.5 transition-colors ${
                            isVerifiedBuyer
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-neutral-500'
                          }`}
                        />
                        <span>
                          {language === 'bn'
                            ? 'আমি এই পণ্যটি RaSa Shop থেকে ক্রয় করেছি (ভেরিফাইড ব্যাজ)'
                            : 'I purchased this item from RaSa Shop (Verified Buyer badge)'}
                        </span>
                        {isVerifiedBuyer && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-neutral-800 text-emerald-700 dark:text-neutral-200 border border-emerald-200 dark:border-neutral-700">
                            {language === 'bn' ? 'ভেরিফাইড বায়ার' : 'Verified Buyer'}
                          </span>
                        )}
                      </span>
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsReviewFormOpen(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {language === 'bn' ? 'বাতিল' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white active:scale-98 text-white dark:text-neutral-950 text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{language === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Rating Distribution Breakdown Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-100 dark:border-neutral-800">
                {/* Score summary */}
                <div className="flex flex-col items-center justify-center p-3 text-center border-b md:border-b-0 md:border-r border-slate-200/80 dark:border-neutral-700">
                  <span className="text-3xl font-black text-slate-900 dark:text-neutral-100 leading-none">
                    {averageRating}
                  </span>
                  <div className="flex items-center gap-1 my-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(Number(averageRating))
                            ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'
                            : 'text-slate-300 dark:text-neutral-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-600 dark:text-neutral-300">
                    {totalReviewsCount} {language === 'bn' ? 'টি গ্রাহক রিভিউ' : 'Customer Reviews'}
                  </span>
                  <span className="text-[11px] text-emerald-600 dark:text-neutral-300 font-semibold mt-0.5">
                    {satisfactionRate}% {language === 'bn' ? 'পণ্যটি সুপারিশ করেছেন' : 'would recommend this'}
                  </span>
                </div>

                {/* Rating Distribution Bars */}
                <div className="md:col-span-2 space-y-1 justify-center flex flex-col">
                  {[5, 4, 3, 2, 1].map((stars) => {
                    const count = starCounts[stars] || 0;
                    const percent = totalReviewsCount > 0 ? Math.round((count / totalReviewsCount) * 100) : 0;
                    const isSelected = selectedRatingFilter === stars;
                    return (
                      <button
                        key={stars}
                        type="button"
                        onClick={() => {
                          setSelectedRatingFilter(isSelected ? 'all' : stars);
                          setActiveReviewPage(1);
                        }}
                        className={`w-full flex items-center gap-2 text-xs px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-neutral-700/80 ring-1 ring-blue-300 dark:ring-neutral-500'
                            : 'hover:bg-slate-100/80 dark:hover:bg-neutral-700/40'
                        }`}
                        title={
                          language === 'bn'
                            ? `${stars} স্টার রিভিউ ফিল্টার করুন`
                            : `Filter by ${stars} star reviews`
                        }
                      >
                        <span className="w-12 text-slate-600 dark:text-neutral-300 font-medium flex items-center gap-0.5 shrink-0">
                          {stars} <Star className="w-3 h-3 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200 inline" />
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-neutral-700 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 dark:bg-neutral-200 rounded-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="w-8 text-[11px] text-slate-400 dark:text-neutral-400 tabular-nums text-right shrink-0">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter Tabs & Sort */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRatingFilter('all');
                      setActiveReviewPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      selectedRatingFilter === 'all'
                        ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    All ({totalReviewsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRatingFilter('with-photos');
                      setActiveReviewPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                      selectedRatingFilter === 'with-photos'
                        ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    <Camera className="w-3 h-3" />
                    With Photos ({productReviews.filter((r) => r.photos && r.photos.length > 0).length})
                  </button>
                  {[5, 4, 3, 2, 1].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSelectedRatingFilter(s);
                        setActiveReviewPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-0.5 ${
                        selectedRatingFilter === s
                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                          : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {s} <Star className={`w-2.5 h-2.5 ${selectedRatingFilter === s ? 'fill-amber-400 text-amber-400 dark:fill-neutral-950 dark:text-neutral-950' : 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'}`} />
                    </button>
                  ))}
                </div>

                {/* Sort selector */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 dark:text-neutral-400 font-medium">Sort:</span>
                  <select
                    value={selectedSort}
                    onChange={(e) => setSelectedSort(e.target.value as any)}
                    className="bg-slate-50 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg px-2 py-1 text-slate-700 dark:text-neutral-100 font-bold focus:outline-none focus:border-blue-500 dark:focus:border-neutral-300 cursor-pointer"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="highest">Highest Rating</option>
                    <option value="helpful">Most Helpful</option>
                  </select>
                </div>
              </div>

              {/* Reviews List */}
              <div className="space-y-6 divide-y divide-slate-100 dark:divide-neutral-800">
                {paginatedReviews.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 dark:text-neutral-500 space-y-2">
                    <MessageSquarePlus className="w-8 h-8 mx-auto text-slate-300 dark:text-neutral-600" />
                    <p className="text-xs">
                      {language === 'bn' 
                        ? 'এই ফিল্টারে কোন রিভিউ পাওয়া যায়নি। আপনিই প্রথম রিভিউটি লিখুন!'
                        : 'No reviews found for this filter. Be the first to share your review!'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsReviewFormOpen(true)}
                      className="px-4 py-1.5 rounded-lg bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-bold hover:bg-blue-700 dark:hover:bg-white cursor-pointer"
                    >
                      Write a Review
                    </button>
                  </div>
                ) : (
                  paginatedReviews.map((rev) => {
                    const isEditingThis = editingReviewId === rev.id;
                    const isManageable = canManageReview(rev);
                    const isMenuOpen = openReviewMenuId === rev.id;
                    const isConfirmingDelete = confirmDeleteReviewId === rev.id;

                    return (
                      <div
                        key={rev.id}
                        className={`pt-4 first:pt-0 space-y-2.5 animate-in fade-in duration-200 ${
                          isEditingThis
                            ? 'bg-blue-50/60 dark:bg-neutral-900 border border-blue-200 dark:border-neutral-700 rounded-xl p-4 -mx-1'
                            : newlySubmittedReviewId === rev.id
                              ? 'bg-emerald-50/60 dark:bg-neutral-800/80 border border-emerald-200 dark:border-neutral-700 rounded-xl p-3.5 -mx-1'
                              : ''
                        }`}
                      >
                        {isEditingThis ? (
                          <form
                            onSubmit={(e) => handleSaveEditReview(e, rev.id)}
                            className="space-y-3.5"
                          >
                            <div className="flex items-center justify-between border-b border-blue-100 dark:border-neutral-800 pb-2.5">
                              <div className="flex items-center gap-2">
                                <span className="w-6 h-6 rounded-lg bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center">
                                  <Edit3 className="w-3.5 h-3.5" />
                                </span>
                                <span className="text-xs font-extrabold text-slate-900 dark:text-neutral-100">
                                  {language === 'bn' ? 'রিভিউ সম্পাদনা করুন' : 'Edit Review'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={handleCancelEditReview}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-neutral-200 hover:bg-white dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                                title={language === 'bn' ? 'বন্ধ করুন' : 'Cancel'}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            {editReviewError && (
                              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-600 text-rose-700 dark:text-neutral-200 text-xs flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-neutral-200 shrink-0" />
                                <span>{editReviewError}</span>
                              </div>
                            )}

                            {/* Star Rating Picker */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-slate-700 dark:text-neutral-200 block">
                                {language === 'bn' ? 'রেটিং *' : 'Rating *'}
                              </label>
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-700">
                                  {[1, 2, 3, 4, 5].map((star) => {
                                    const activeStar = editReviewHoverRating || editReviewRating;
                                    const isHighlighted = star <= activeStar;
                                    return (
                                      <button
                                        key={star}
                                        type="button"
                                        onClick={() => setEditReviewRating(star)}
                                        onMouseEnter={() => setEditReviewHoverRating(star)}
                                        onMouseLeave={() => setEditReviewHoverRating(0)}
                                        className="p-0.5 hover:scale-115 transition-transform cursor-pointer focus:outline-none"
                                        title={`${star} Star`}
                                      >
                                        <Star
                                          className={`w-5 h-5 transition-colors ${
                                            isHighlighted
                                              ? 'fill-amber-400 text-amber-400 dark:fill-neutral-100 dark:text-neutral-100'
                                              : 'text-slate-200 dark:text-neutral-600 hover:text-amber-300'
                                          }`}
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                                <span className="text-[11px] font-bold text-blue-700 dark:text-neutral-100 bg-white dark:bg-neutral-800 px-2.5 py-1 rounded-lg border border-blue-200/80 dark:border-neutral-700">
                                  {ratingDescriptions[editReviewHoverRating || editReviewRating]?.[language] ||
                                    `${editReviewRating} Stars`}
                                </span>
                              </div>
                            </div>

                            {/* Reviewer Name & City */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-700 dark:text-neutral-200 block mb-1">
                                  {language === 'bn' ? 'আপনার নাম *' : 'Reviewer Name *'}
                                </label>
                                <input
                                  type="text"
                                  value={editReviewerName}
                                  maxLength={100}
                                  onChange={(e) => setEditReviewerName(e.target.value)}
                                  className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="text-xs font-bold text-slate-700 dark:text-neutral-200 block mb-1">
                                  {language === 'bn' ? 'শহর / জেলা' : 'City / District'}
                                </label>
                                <select
                                  value={editReviewerCity}
                                  onChange={(e) => setEditReviewerCity(e.target.value)}
                                  className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:outline-none cursor-pointer"
                                >
                                  {editReviewerCity &&
                                    !BANGLADESH_DISTRICTS.some(
                                      (d) => d.name === editReviewerCity
                                    ) && (
                                      <option value={editReviewerCity}>{editReviewerCity}</option>
                                    )}
                                  {BANGLADESH_DISTRICTS.map((dist) => (
                                    <option key={dist.name} value={dist.name}>
                                      {dist.name} ({dist.nameBn})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Comment */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-slate-700 dark:text-neutral-200 block">
                                  {language === 'bn' ? 'রিভিউ মন্তব্য *' : 'Review Comment *'}
                                </label>
                                <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                                  {editReviewComment.length}/2000
                                </span>
                              </div>
                              <textarea
                                rows={3}
                                maxLength={2000}
                                value={editReviewComment}
                                onChange={(e) => setEditReviewComment(e.target.value)}
                                className="w-full px-3 py-2 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 border border-slate-200 dark:border-neutral-700 rounded-xl focus:border-blue-500 dark:focus:border-neutral-300 focus:outline-none"
                              />
                            </div>

                            {/* Edit Photos */}
                            <div className="space-y-2 pt-1 border-t border-blue-100/70 dark:border-neutral-800">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-700 dark:text-neutral-200 flex items-center gap-1.5">
                                  <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-200" />
                                  {language === 'bn'
                                    ? `সংযুক্ত ছবি (${editReviewPhotos.length}/৪)`
                                    : `Review Photos (${editReviewPhotos.length}/4)`}
                                </span>
                                {editReviewPhotos.length < 4 && (
                                  <div className="flex items-center gap-3">
                                    <label className="text-[11px] font-bold text-emerald-700 dark:text-neutral-200 hover:text-emerald-800 dark:hover:text-white flex items-center gap-1 cursor-pointer bg-emerald-50 dark:bg-neutral-800 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-neutral-700">
                                      <Upload className="w-3 h-3" />
                                      <span>{language === 'bn' ? 'ছবি আপলোড' : 'Upload Photo'}</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleEditPhotoFileUpload}
                                        className="hidden"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setIsEditPhotoInputOpen(!isEditPhotoInputOpen)}
                                      className="text-[11px] font-bold text-blue-600 dark:text-neutral-200 hover:text-blue-700 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                      {language === 'bn' ? 'ইমেজ URL' : 'Add Image URL'}
                                    </button>
                                  </div>
                                )}
                              </div>

                              {isEditPhotoInputOpen && (
                                <div className="flex items-center gap-2 p-2 bg-white dark:bg-neutral-800 rounded-xl border border-slate-200 dark:border-neutral-700">
                                  <ImageIcon className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                                  <input
                                    type="url"
                                    value={editPhotoUrlInput}
                                    onChange={(e) => setEditPhotoUrlInput(e.target.value)}
                                    placeholder="https://example.com/photo.jpg"
                                    className="flex-1 text-xs outline-none bg-transparent dark:text-neutral-100"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddEditCustomPhoto}
                                    className="px-3 py-1 bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white text-white dark:text-neutral-950 text-[11px] font-bold rounded-lg cursor-pointer"
                                  >
                                    {language === 'bn' ? 'যোগ করুন' : 'Add'}
                                  </button>
                                </div>
                              )}

                              {editReviewPhotos.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  {editReviewPhotos.map((imgUrl, i) => (
                                    <div
                                      key={i}
                                      className="relative w-14 h-14 rounded-lg overflow-hidden border border-blue-300 dark:border-neutral-600"
                                    >
                                      <img
                                        src={imgUrl}
                                        alt={`Edit photo ${i + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditReviewPhotos((prev) =>
                                            prev.filter((_, idx) => idx !== i)
                                          )
                                        }
                                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-900/80 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                                        title="Remove photo"
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Save / Cancel buttons */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100 dark:border-neutral-800">
                              {(isAdminVerified || !rev.userId) ? (
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={editVerifiedBuyer}
                                    onChange={(e) => setEditVerifiedBuyer(e.target.checked)}
                                    className="w-4 h-4 text-blue-600 dark:accent-neutral-100 rounded border-slate-300 dark:border-neutral-600 focus:ring-blue-500 cursor-pointer"
                                  />
                                  <span className="text-xs text-slate-700 dark:text-neutral-300 font-medium flex items-center gap-1.5">
                                    <CheckCheck
                                      className={`w-3.5 h-3.5 ${
                                        editVerifiedBuyer
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-slate-400 dark:text-neutral-500'
                                      }`}
                                    />
                                    <span>
                                      {language === 'bn'
                                        ? 'ভেরিফাইড বায়ার ব্যাজ'
                                        : 'Verified Buyer badge'}
                                    </span>
                                  </span>
                                </label>
                              ) : (
                                <span />
                              )}
                              <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleCancelEditReview}
                                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 text-xs font-bold transition-colors cursor-pointer"
                              >
                                {language === 'bn' ? 'বাতিল' : 'Cancel'}
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-1.5 rounded-xl bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-black shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{language === 'bn' ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}</span>
                              </button>
                              </div>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex items-center justify-between">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-slate-800 dark:text-neutral-100">
                                  {rev.userName}
                                </span>
                                {newlySubmittedReviewId === rev.id && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950">
                                    {language === 'bn' ? 'নতুন' : 'Just Posted'}
                                  </span>
                                )}
                                {recentlyEditedReviewId === rev.id && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border border-slate-200 dark:border-neutral-700">
                                    {language === 'bn' ? 'সম্পাদিত' : 'Edited'}
                                  </span>
                                )}
                                {rev.verifiedBuyer && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-neutral-800 text-emerald-700 dark:text-neutral-200 border border-emerald-200 dark:border-neutral-700">
                                    <CheckCircle className="w-2.5 h-2.5 text-emerald-600 dark:text-neutral-200" />
                                    {language === 'bn' ? 'ভেরিফাইড বায়ার' : 'Verified Buyer'}
                                  </span>
                                )}
                                <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                                  • {rev.city}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-neutral-500">
                                {/* Stars */}
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={`w-3 h-3 ${
                                        s <= rev.rating
                                          ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'
                                          : 'text-slate-200 dark:text-neutral-700'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="tabular-nums">{rev.date}</span>
                              </div>
                            </div>

                            {/* Review Comment text */}
                            <p className="text-xs text-slate-800 dark:text-neutral-300 leading-relaxed font-normal">
                              {rev.comment}
                            </p>

                            {/* Photo Attachment if available */}
                            {rev.photos && rev.photos.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {rev.photos.map((photoUrl, pIdx) => (
                                  <div
                                    key={pIdx}
                                    onClick={() => setLightboxPhoto(photoUrl)}
                                    className="w-20 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 shadow-2xs cursor-pointer hover:opacity-90 hover:scale-105 transition-all group relative"
                                    title="Click to view full photo"
                                  >
                                    <img
                                      src={photoUrl}
                                      alt={`Customer review photo ${pIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Sparkles className="w-4 h-4 text-white drop-shadow" />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Thumbs up & 3-dots Options Menu */}
                            <div className="flex items-center justify-between text-slate-400 dark:text-neutral-400 text-xs pt-1">
                              <button
                                type="button"
                                onClick={() => toggleReviewHelpful(rev.id)}
                                className="flex items-center gap-1.5 transition-colors cursor-pointer hover:text-blue-600 dark:hover:text-white active:scale-95 text-slate-600 dark:text-neutral-300"
                              >
                                <ThumbsUp
                                  className={`w-3.5 h-3.5 ${
                                    (rev.helpfulCount || 0) > 0
                                      ? 'text-blue-600 dark:text-neutral-100 fill-blue-50 dark:fill-neutral-700'
                                      : ''
                                  }`}
                                />
                                <span className="tabular-nums font-medium">
                                  {rev.helpfulCount || 0}{' '}
                                  {language === 'bn' ? 'সাহায্যকারী' : 'Helpful'}
                                </span>
                              </button>

                              <div className="flex items-center gap-1.5">
                                {isAdminVerified && (
                                  isConfirmingDelete && !isMenuOpen ? (
                                    <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-700 rounded-lg px-2 py-1">
                                      <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                                        {language === 'bn' ? 'মুছবেন?' : 'Delete?'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => void handleDeleteReviewConfirmed(rev.id)}
                                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                      >
                                        {language === 'bn' ? 'হ্যাঁ' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteReviewId(null)}
                                        className="px-1.5 py-0.5 rounded bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 text-slate-600 dark:text-neutral-200 text-[10px] font-semibold cursor-pointer"
                                      >
                                        {language === 'bn' ? 'না' : 'Cancel'}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenReviewMenuId(null);
                                        setConfirmDeleteReviewId(rev.id);
                                      }}
                                      title={
                                        language === 'bn'
                                          ? 'অ্যাডমিন: অনুপযুক্ত রিভিউ মুছুন'
                                          : 'Admin: Delete unapproved review'
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-neutral-700 border border-rose-200/70 dark:border-neutral-700 cursor-pointer transition-colors"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>{language === 'bn' ? 'মুছুন' : 'Delete'}</span>
                                    </button>
                                  )
                                )}

                              <div className="relative" data-review-menu-root>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenReviewMenuId((prev) => (prev === rev.id ? null : rev.id));
                                    setConfirmDeleteReviewId(null);
                                  }}
                                  aria-expanded={isMenuOpen}
                                  aria-label={language === 'bn' ? 'রিভিউ অপশন' : 'Review options'}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
                                  title={language === 'bn' ? 'অপশন' : 'Review options'}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {isMenuOpen && (
                                  <div className="absolute right-0 bottom-full mb-1.5 w-48 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-xl shadow-lg py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                                    {isManageable && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleStartEditReview(rev)}
                                          className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-blue-50 dark:hover:bg-neutral-800 hover:text-blue-700 dark:hover:text-white flex items-center gap-2 cursor-pointer transition-colors"
                                        >
                                          <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                                          <span>
                                            {language === 'bn' ? 'রিভিউ এডিট করুন' : 'Edit Review'}
                                          </span>
                                        </button>

                                        {isConfirmingDelete ? (
                                          <div className="px-3 py-2 bg-rose-50 dark:bg-neutral-800/90 border-y border-rose-100 dark:border-neutral-700 space-y-1.5">
                                            <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                                              {language === 'bn'
                                                ? 'রিভিউটি মুছে ফেলবেন?'
                                                : 'Delete this review?'}
                                            </p>
                                            <div className="flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => void handleDeleteReviewConfirmed(rev.id)}
                                                className="flex-1 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                              >
                                                {language === 'bn' ? 'হ্যাঁ, মুছুন' : 'Delete'}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setConfirmDeleteReviewId(null)}
                                                className="flex-1 py-1 rounded-lg bg-white dark:bg-neutral-700 border border-slate-200 dark:border-neutral-600 text-slate-700 dark:text-neutral-200 text-[11px] font-semibold cursor-pointer"
                                              >
                                                {language === 'bn' ? 'না' : 'Cancel'}
                                              </button>
                                            </div>
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteReviewId(rev.id)}
                                            className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer transition-colors"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>
                                              {language === 'bn' ? 'রিভিউ মুছুন' : 'Delete Review'}
                                            </span>
                                          </button>
                                        )}
                                      </>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (
                                          typeof navigator !== 'undefined' &&
                                          navigator.clipboard?.writeText
                                        ) {
                                          void navigator.clipboard
                                            .writeText(
                                              `${window.location.origin}${window.location.pathname}#product/${product.slug}`
                                            )
                                            .catch(() => undefined);
                                        }
                                        setOpenReviewMenuId(null);
                                        setConfirmDeleteReviewId(null);
                                        setToastType('success');
                                        setToastMessage(
                                          language === 'bn'
                                            ? 'রিভিউ লিঙ্ক কপি করা হয়েছে!'
                                            : 'Review link copied!'
                                        );
                                        setTimeout(() => setToastMessage(null), 3000);
                                      }}
                                      className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer transition-colors"
                                    >
                                      <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-neutral-400" />
                                      <span>
                                        {language === 'bn' ? 'রিভিউ লিঙ্ক কপি' : 'Copy Review Link'}
                                      </span>
                                    </button>
                                  </div>
                                )}
                              </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Working Pagination controls & Show All toggle */}
              {(totalReviewPages > 1 || (showAllReviews && filteredReviews.length > REVIEWS_PER_PAGE)) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAllReviews((prev) => !prev);
                      setActiveReviewPage(1);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 text-xs font-bold text-blue-600 dark:text-neutral-200 cursor-pointer transition-colors"
                  >
                    {showAllReviews
                      ? language === 'bn'
                        ? 'পেজ অনুযায়ী দেখুন'
                        : 'Show 4 per Page'
                      : language === 'bn'
                        ? `সবগুলো রিভিউ দেখুন (${filteredReviews.length})`
                        : `View All Reviews (${filteredReviews.length})`}
                  </button>

                  {totalReviewPages > 1 && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => setActiveReviewPage((p) => Math.max(1, p - 1))}
                        disabled={activeReviewPage === 1}
                        className="w-8 h-8 rounded-md border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 flex items-center justify-center text-slate-500 dark:text-neutral-300 text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Previous Page"
                      >
                        &lt;
                      </button>

                      {Array.from({ length: totalReviewPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setActiveReviewPage(page)}
                          className={`w-8 h-8 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            activeReviewPage === page
                              ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                              : 'border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-300'
                          }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setActiveReviewPage((p) => Math.min(totalReviewPages, p + 1))}
                        disabled={activeReviewPage === totalReviewPages}
                        className="w-8 h-8 rounded-md border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 flex items-center justify-center text-slate-500 dark:text-neutral-300 text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Next Page"
                      >
                        &gt;
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5. Related Products Section in rows of 4 */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-4 sm:p-6 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-neutral-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 flex items-center justify-center font-bold border border-blue-200/60 dark:border-neutral-700 shadow-2xs">
                    <Layers className="w-5 h-5 text-blue-600 dark:text-neutral-100" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                        {language === 'bn' ? 'সম্পর্কিত অন্যান্য পণ্য' : 'Related Products'}
                      </h3>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200 dark:border-neutral-700">
                        {language === 'bn' ? (product.categoryBn || product.category) : product.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                      {language === 'bn'
                        ? 'একই ক্যাটাগরির জনপ্রিয় এবং নির্বাচিত পণ্যসমূহ'
                        : 'Customers who viewed this item also explored these recommendations'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigateToCategory(product.category)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-blue-600 dark:text-neutral-200 hover:text-blue-700 dark:hover:text-white hover:bg-blue-50 dark:hover:bg-neutral-800 border border-blue-200/70 dark:border-neutral-700 transition-all cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs"
                >
                  <span>{language === 'bn' ? 'সবগুলো দেখুন' : 'View Category'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Grid in rows of 4 */}
              {relatedProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
                  {relatedProducts.map((relProduct) => (
                    <ProductCard key={relProduct.id} product={relProduct} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400 dark:text-neutral-500 text-xs">
                  {language === 'bn' ? 'কোন সম্পর্কিত পণ্য পাওয়া যায়নি।' : 'No related products found.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Product & Customer Review Photos */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 dark:bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setLightboxPhoto(null);
            setLightboxCaption(null);
          }}
        >
          <div
            className="relative max-w-2xl w-full max-h-[85vh] bg-white dark:bg-neutral-900 dark:border dark:border-neutral-800 rounded-2xl overflow-hidden shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setLightboxPhoto(null);
                setLightboxCaption(null);
              }}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-slate-900/70 dark:bg-neutral-800/90 hover:bg-slate-900 dark:hover:bg-neutral-700 text-white flex items-center justify-center cursor-pointer shadow-md"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxPhoto}
              alt={lightboxCaption || 'Product Photo Enlarged'}
              className="w-full h-auto max-h-[80vh] object-contain rounded-xl"
            />
            <div className="p-3 text-center text-xs text-slate-600 dark:text-neutral-300 font-semibold">
              {lightboxCaption ||
                (language === 'bn'
                  ? 'RaSa Shop ভেরিফাইড কাস্টমার ফটো'
                  : 'RaSa Shop Verified Buyer Photo')}
            </div>
          </div>
        </div>
      )}

      {/* Floating Chat Widget Button on Bottom-Right matching screenshot */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={() => setIsLiveChatOpen(true)}
          className="w-12 h-12 rounded-full bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white active:scale-95 text-white dark:text-neutral-950 shadow-xl hover:shadow-2xl flex items-center justify-center transition-all cursor-pointer group"
          title="Live Chat Support"
        >
          <MessageCircle className="w-6 h-6 stroke-[2.2] group-hover:scale-110 transition-transform" />
        </button>
      </div>

      {/* Modals */}
      {isGetAppOpen && <GetAppModal isOpen={isGetAppOpen} onClose={() => setIsGetAppOpen(false)} />}
      <LiveChatWidget isOpen={isLiveChatOpen} onToggle={() => setIsLiveChatOpen(!isLiveChatOpen)} />
    </div>
  );
};
