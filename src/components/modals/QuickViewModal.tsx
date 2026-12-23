import React, { useEffect, useState } from 'react';
import { X, Star, Heart, Check, ShoppingCart, ArrowRight, AlertCircle, Plus, Minus, Play } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { ProductColor } from '../../types';
import {
  getVideoEmbedUrl,
  isVideoSource,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';
import { hasMultipleColors, resolveProductColors } from '../../utils/colorGenerator';
import {
  getCartQuantityForProduct,
  getEffectiveProductStock,
  isSameColorVariant,
} from '../../utils/stockUtils';

export const QuickViewModal: React.FC = () => {
  const {
    language,
    quickViewProduct,
    closeQuickView,
    addToCart,
    startBuyNowCheckout,
    cart,
    products,
    navigateToProduct,
    toggleWishlist,
    isInWishlist,
    setActivePage,
    setIsCartOpen,
  } = useShop();

  const tr = t[language];
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [preferColorImage, setPreferColorImage] = useState(true);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [selectedColor, setSelectedColor] = useState<ProductColor | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [stagedItems, setStagedItems] = useState<
    Array<{ color: ProductColor; size?: string; quantity: number }>
  >([]);
  const [addedNotice, setAddedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!quickViewProduct) return;
    const liveProd = products.find((p) => p.id === quickViewProduct.id) || quickViewProduct;
    const resolved = resolveProductColors(liveProd);
    const initialColor = hasMultipleColors(liveProd) ? undefined : resolved[0];
    const initialSizes =
      initialColor?.sizes && initialColor.sizes.length > 0
        ? initialColor.sizes
        : liveProd.sizes || [];
    setSelectedImageIdx(0);
    setPreferColorImage(true);
    setSelectedSize(initialSizes.length === 1 ? initialSizes[0] : undefined);
    setSelectedColor(initialColor);
    setQuantity(1);
    setStagedItems([]);
    setAddedNotice(false);
    setValidationError(null);
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const product = products.find((p) => p.id === quickViewProduct.id) || quickViewProduct;
  const isWishlisted = isInWishlist(product.id);
  const productColors = resolveProductColors(product);
  const requiresColorChoice = hasMultipleColors(product);

  const activeColor = requiresColorChoice ? selectedColor : (selectedColor || productColors[0]);
  const availableSizesList =
    activeColor?.sizes && activeColor.sizes.length > 0
      ? activeColor.sizes
      : product.sizes || [];
  const requiresSizeChoice = availableSizesList.length > 1;
  const activeSize = requiresSizeChoice
    ? selectedSize
    : (selectedSize || availableSizesList[0]);

  const productMaxStock = getEffectiveProductStock(product);
  const inCartForProduct = getCartQuantityForProduct(cart, product.id);
  const remainingGlobalProduct = Math.max(0, productMaxStock - inCartForProduct);
  const stagedTotalQty = stagedItems.reduce((sum, item) => sum + item.quantity, 0);

  const getColorKey = (col: ProductColor): string =>
    `${(col.hex || '#111827').trim().toLowerCase()}::${(col.name || '').trim().toLowerCase()}`;

  const getRemainingForVariant = (col?: ProductColor, size?: string): number => {
    if (productMaxStock <= 0) return 0;
    const globalLeftAfterStaged = Math.max(0, remainingGlobalProduct - stagedTotalQty);
    if (!col) return globalLeftAfterStaged;

    const colorCap =
      typeof col.stock === 'number'
        ? Math.min(productMaxStock, Math.max(0, Math.floor(col.stock)))
        : productMaxStock;
    const inCartColor = cart.reduce(
      (sum, item) =>
        item.product.id === product.id &&
        isSameColorVariant(item.selectedColor, col.hex, col.name)
          ? sum + Math.max(0, Math.floor(Number(item.quantity) || 0))
          : sum,
      0
    );
    const stagedColor = stagedItems
      .filter((s) => isSameColorVariant(s.color, col.hex, col.name))
      .reduce((sum, s) => sum + s.quantity, 0);
    const colorLeft = Math.max(0, colorCap - inCartColor - stagedColor);

    let sizeLeft = productMaxStock;
    if (size && Array.isArray(product.sizeVariants) && product.sizeVariants.length > 0) {
      const matchedSv = product.sizeVariants.find((sv) => sv.size === size);
      if (matchedSv && typeof matchedSv.stock === 'number') {
        const sizeCap = Math.max(0, Math.floor(matchedSv.stock));
        const inCartSize = cart.reduce(
          (sum, item) =>
            item.product.id === product.id && item.selectedSize === size
              ? sum + Math.max(0, Math.floor(Number(item.quantity) || 0))
              : sum,
          0
        );
        const stagedSize = stagedItems
          .filter((s) => s.size === size)
          .reduce((sum, s) => sum + s.quantity, 0);
        sizeLeft = Math.max(0, sizeCap - inCartSize - stagedSize);
      }
    }

    return Math.min(globalLeftAfterStaged, colorLeft, sizeLeft);
  };

  const activeVariantStockCap =
    activeColor && typeof activeColor.stock === 'number'
      ? Math.min(productMaxStock, Math.max(0, Math.floor(activeColor.stock)))
      : productMaxStock;
  const remainingAddable = getRemainingForVariant(activeColor, activeSize);
  const existingLineQty =
    cart.find(
      (i) =>
        i.product.id === product.id &&
        i.selectedSize === activeSize &&
        isSameColorVariant(i.selectedColor, activeColor?.hex, activeColor?.name)
    )?.quantity || 0;
  const safeQuantity = remainingAddable > 0 ? Math.min(quantity, remainingAddable) : 1;

  const handleStageCurrentColor = () => {
    if (productMaxStock <= 0 || activeVariantStockCap <= 0) {
      setValidationError(
        language === 'bn'
          ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
          : 'Sorry, this product variant is currently out of stock.'
      );
      return;
    }
    if (!activeColor) {
      setValidationError(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে আপনার পছন্দের রঙ নির্বাচন করুন।'
          : 'Please select a color first.'
      );
      return;
    }
    if (requiresSizeChoice && !activeSize) {
      setValidationError(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ নির্বাচন করুন।'
          : 'Please select the specific size first.'
      );
      return;
    }
    if (remainingAddable <= 0) {
      setValidationError(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${activeVariantStockCap}) পূর্ণ হয়েছে।`
          : `Maximum available stock (${activeVariantStockCap}) reached.`
      );
      return;
    }

    setStagedItems((prev) => {
      const idx = prev.findIndex(
        (it) =>
          isSameColorVariant(it.color, activeColor.hex, activeColor.name) &&
          it.size === activeSize
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + safeQuantity };
        return next;
      }
      return [...prev, { color: activeColor, size: activeSize, quantity: safeQuantity }];
    });

    if (requiresColorChoice) {
      setSelectedColor(undefined);
      setSelectedSize(undefined);
    }
    setQuantity(1);
    setValidationError(null);
  };

  const handleRemoveStaged = (col: ProductColor, size?: string) => {
    setStagedItems((prev) =>
      prev.filter(
        (it) => !(isSameColorVariant(it.color, col.hex, col.name) && it.size === size)
      )
    );
  };

  const buildOrderBatch = (): Array<{
    color: ProductColor;
    size?: string;
    quantity: number;
  }> | null => {
    if (productMaxStock <= 0) {
      setValidationError(
        language === 'bn'
          ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
          : 'Sorry, this product is currently out of stock.'
      );
      return null;
    }

    // If user already staged colors and hasn't picked another active color yet, submit stagedItems
    if (stagedItems.length > 0 && !activeColor) {
      return stagedItems;
    }

    if (requiresColorChoice && !activeColor) {
      setValidationError(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে আপনার পছন্দের রঙ/পণ্য নির্বাচন করুন।'
          : 'Please select your preferred product/color first.'
      );
      return null;
    }
    if (requiresSizeChoice && !activeSize) {
      setValidationError(
        language === 'bn'
          ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ নির্বাচন করুন।'
          : 'Please select the specific size you wish to purchase.'
      );
      return null;
    }

    const merged = [...stagedItems];
    if (activeColor && remainingAddable > 0) {
      const existingIdx = merged.findIndex(
        (it) =>
          isSameColorVariant(it.color, activeColor.hex, activeColor.name) &&
          it.size === activeSize
      );
      if (existingIdx > -1) {
        merged[existingIdx] = {
          ...merged[existingIdx],
          quantity: merged[existingIdx].quantity + safeQuantity,
        };
      } else {
        merged.push({ color: activeColor, size: activeSize, quantity: safeQuantity });
      }
    }

    if (merged.length === 0) {
      setValidationError(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${activeVariantStockCap}) ইতিমধ্যেই আপনার কার্টে রয়েছে।`
          : `Maximum available stock (${activeVariantStockCap}) is already in your cart.`
      );
      return null;
    }

    return merged;
  };

  const handleAddToCart = () => {
    const batch = buildOrderBatch();
    if (!batch) return;

    let addedAny = false;
    batch.forEach((entry) => {
      const res = addToCart(product, entry.quantity, entry.size, entry.color);
      if (res.added) addedAny = true;
    });

    if (!addedAny) {
      setValidationError(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${activeVariantStockCap}) পূর্ণ হয়েছে।`
          : `Cannot exceed available stock (${activeVariantStockCap}).`
      );
      return;
    }

    setStagedItems([]);
    setQuantity(1);
    setValidationError(null);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    if (productMaxStock <= 0) {
      setValidationError(
        language === 'bn'
          ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
          : 'Sorry, this product is currently out of stock.'
      );
      return;
    }

    let directBatch: Array<{ color: ProductColor; size?: string; quantity: number }> = [];
    if (stagedItems.length > 0 && !activeColor) {
      directBatch = [...stagedItems];
    } else {
      if (requiresColorChoice && !activeColor) {
        setValidationError(
          language === 'bn'
            ? 'অর্ডার করার আগে অনুগ্রহ করে আপনার পছন্দের রঙ/পণ্য নির্বাচন করুন।'
            : 'Please select your preferred product/color first.'
        );
        return;
      }
      if (requiresSizeChoice && !activeSize) {
        setValidationError(
          language === 'bn'
            ? 'অর্ডার করার আগে অনুগ্রহ করে নির্দিষ্ট সাইজ নির্বাচন করুন।'
            : 'Please select the specific size you wish to purchase.'
        );
        return;
      }
      const chosenColor = activeColor;
      if (!chosenColor) return;
      const merged = [...stagedItems];
      const qtyToBuy = Math.max(1, Math.min(activeVariantStockCap, safeQuantity));
      const existingIdx = merged.findIndex(
        (it) =>
          isSameColorVariant(it.color, chosenColor.hex, chosenColor.name) &&
          it.size === activeSize
      );
      if (existingIdx > -1) {
        merged[existingIdx] = {
          ...merged[existingIdx],
          quantity: merged[existingIdx].quantity + qtyToBuy,
        };
      } else {
        merged.push({ color: chosenColor, size: activeSize, quantity: qtyToBuy });
      }
      directBatch = merged;
    }

    if (directBatch.length === 0) return;

    const totalDirectQty = directBatch.reduce((sum, entry) => sum + entry.quantity, 0);
    if (totalDirectQty > productMaxStock) {
      setValidationError(
        language === 'bn'
          ? `সর্বোচ্চ স্টক সীমা (${productMaxStock}) পূর্ণ হয়েছে।`
          : `Cannot exceed available stock (${productMaxStock}).`
      );
      return;
    }

    const directItems = directBatch.map((entry) => ({
      product,
      quantity: entry.quantity,
      selectedSize: entry.size,
      selectedColor: entry.color,
    }));

    setStagedItems([]);
    closeQuickView();
    startBuyNowCheckout(directItems);
  };

  const combinedPreviewTotalQty =
    stagedTotalQty + (activeColor && remainingAddable > 0 && (!requiresSizeChoice || activeSize) ? safeQuantity : 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={closeQuickView}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-3xl bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-neutral-800">
          {/* Close button */}
          <button
            onClick={closeQuickView}
            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-500 dark:text-neutral-300 hover:text-slate-800 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Left: Gallery */}
            {(() => {
              const validImages = (product.images || []).filter(Boolean);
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
              const fallbackImage = validImages.find((src) => !isVideoSource(src)) || '';
              const selectedGalleryItem = galleryMediaItems[selectedImageIdx] || {
                type: 'image' as const,
                src: fallbackImage,
              };
              const activeDisplayItem =
                preferColorImage && activeColor?.image && !isVideoSource(activeColor.image)
                  ? { type: 'image' as const, src: activeColor.image }
                  : selectedGalleryItem;
              const embedSrc =
                activeDisplayItem.type === 'video'
                  ? getVideoEmbedUrl(activeDisplayItem.src)
                  : null;

              return (
                <div className="p-6 bg-slate-50 dark:bg-neutral-950 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-200 dark:border-neutral-800">
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm">
                    {activeDisplayItem.type === 'video' ? (
                      embedSrc ? (
                        <iframe
                          src={embedSrc}
                          title={`${product.name} video`}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          key={activeDisplayItem.src}
                          src={activeDisplayItem.src}
                          controls
                          autoPlay
                          playsInline
                          className="w-full h-full object-contain bg-black"
                        />
                      )
                    ) : (
                      <img
                        src={normalizeProductImageUrl(activeDisplayItem.src)}
                        alt={product.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          applyGoogleDriveImageFallback(e.currentTarget, activeDisplayItem.src);
                        }}
                      />
                    )}
                    {product.discountPercentage > 0 && activeDisplayItem.type === 'image' && (
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-orange-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs tabular-nums">
                        -{product.discountPercentage}%
                      </span>
                    )}
                  </div>

                  {galleryMediaItems.length > 1 && (
                    <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
                      {galleryMediaItems.map((media, idx) => {
                        const isActiveThumb =
                          !preferColorImage && selectedImageIdx === idx;
                        return (
                          <button
                            key={`${media.type}-${idx}`}
                            type="button"
                            onClick={() => {
                              setSelectedImageIdx(idx);
                              setPreferColorImage(false);
                            }}
                            className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                              isActiveThumb
                                ? 'border-blue-900 dark:border-neutral-100 scale-105'
                                : 'border-slate-200 dark:border-neutral-700 opacity-70 hover:opacity-100'
                            }`}
                          >
                            {media.type === 'video' ? (
                              <div className="w-full h-full bg-slate-900 text-white flex flex-col items-center justify-center">
                                <Play className="w-4 h-4 fill-white" />
                                <span className="text-[8px] font-bold uppercase mt-0.5">Video</span>
                              </div>
                            ) : (
                              <img
                                src={normalizeProductImageUrl(media.src)}
                                alt=""
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  applyGoogleDriveImageFallback(e.currentTarget, media.src);
                                }}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-neutral-800 text-[11px] text-slate-500 dark:text-neutral-400 flex items-center justify-between">
                <span>Product ID: <strong className="text-slate-700 dark:text-neutral-200 tabular-nums">{product.sku}</strong></span>
                <span>{product.sourceOrigin || 'Guaranteed Import'}</span>
              </div>
            </div>
              );
            })()}

            {/* Right: Info & Actions */}
            <div className="p-6 flex flex-col justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-neutral-400">
                  {product.brand}
                </span>

                <h2 className="text-lg font-bold text-slate-900 dark:text-neutral-100 mt-1 leading-snug">
                  {language === 'bn' ? product.nameBn : product.name}
                </h2>

                {/* Rating & Live Stock */}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <div className="flex items-center text-amber-500 dark:text-neutral-200">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200" />
                    <span className="text-xs font-bold ml-1 text-slate-800 dark:text-neutral-200 tabular-nums">{product.rating}</span>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-neutral-600">·</span>
                  <span className="text-xs text-slate-500 dark:text-neutral-400">{product.reviewsCount} {language === 'bn' ? 'রিভিউ' : 'reviews'}</span>
                  <span className="text-xs text-slate-400 dark:text-neutral-600">·</span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      productMaxStock > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {productMaxStock > 0
                      ? `${tr.inStock} (${productMaxStock})`
                      : language === 'bn'
                      ? 'স্টক শেষ'
                      : 'Out of Stock'}
                  </span>
                </div>

                {/* Price */}
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-blue-600 dark:text-neutral-100 tabular-nums">
                    {formatBDT(product.discountPrice)}
                  </span>
                  {product.regularPrice > product.discountPrice && (
                    <span className="text-sm text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                      {formatBDT(product.regularPrice)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-neutral-300 mt-3 line-clamp-3 leading-relaxed">
                  {language === 'bn' ? product.descriptionBn : product.description}
                </p>

                {/* Color Selector */}
                {productColors.length > 0 && (
                  <div className="mt-4">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-200 mb-1.5">
                      {tr.selectColor}:{' '}
                      {activeColor ? (
                        <span className="font-bold text-slate-800 dark:text-neutral-100">
                          {language === 'bn' ? activeColor.nameBn || activeColor.name : activeColor.name}
                        </span>
                      ) : (
                        <span className="font-bold text-rose-600 dark:text-amber-300">
                          {language === 'bn' ? 'পছন্দের রঙ নির্বাচন করুন *' : 'Please select a color *'}
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {productColors.map((c) => {
                        const isSelected = activeColor?.name === c.name && activeColor?.hex === c.hex;
                        const nextColorSizes =
                          c.sizes && c.sizes.length > 0 ? c.sizes : product.sizes || [];
                        return (
                          <button
                            key={`${c.name}-${c.hex}`}
                            type="button"
                            onClick={() => {
                              setSelectedColor(c);
                              setPreferColorImage(true);
                              if (selectedSize && !nextColorSizes.includes(selectedSize)) {
                                setSelectedSize(
                                  nextColorSizes.length === 1 ? nextColorSizes[0] : undefined
                                );
                              }
                              setValidationError(null);
                            }}
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-blue-900 dark:border-neutral-100 bg-blue-50/50 dark:bg-neutral-800 shadow-sm'
                                : 'border-slate-200 dark:border-neutral-700 hover:border-slate-400 dark:hover:border-neutral-500 bg-white dark:bg-neutral-900'
                            }`}
                            title={c.name}
                          >
                            {c.image ? (
                              <img
                                src={c.image}
                                alt={c.name}
                                className="w-6 h-6 rounded-md object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            ) : null}
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0 flex items-center justify-center"
                              style={{ backgroundColor: c.hex }}
                            >
                              {isSelected && !c.image && (
                                <Check className={`w-2.5 h-2.5 ${c.hex === '#FFFFFF' || c.hex === '#f8fafc' || c.hex === '#F3F4F6' ? 'text-black' : 'text-white'}`} />
                              )}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
                              {language === 'bn' ? c.nameBn || c.name : c.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Size Selector */}
                {availableSizesList.length > 0 && (
                  <div className="mt-4">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-200 mb-1.5">
                      {tr.selectSize}:{' '}
                      {activeSize ? (
                        <span className="font-bold text-slate-800 dark:text-neutral-100">{activeSize}</span>
                      ) : (
                        <span className="font-bold text-rose-600 dark:text-amber-300">
                          {language === 'bn' ? 'নির্দিষ্ট সাইজ নির্বাচন করুন *' : 'Please select a size *'}
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {availableSizesList.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setSelectedSize(s);
                            setValidationError(null);
                          }}
                          className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                            activeSize === s
                              ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-900 dark:border-neutral-100 shadow-sm'
                              : 'bg-white dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-slate-200 dark:border-neutral-700 hover:border-slate-300 dark:hover:border-neutral-600'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity & Multi-Color Batch Staging */}
                <div className="mt-4 flex items-center gap-3 flex-wrap">
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">{tr.quantity}:</label>
                  <div className="flex items-center border border-slate-200 dark:border-neutral-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-neutral-800">
                    <button
                      type="button"
                      disabled={safeQuantity <= 1}
                      onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
                      className="px-2.5 py-1 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 py-1 text-xs font-bold text-slate-800 dark:text-neutral-100 tabular-nums">
                      {remainingAddable <= 0 ? 0 : safeQuantity}
                    </span>
                    <button
                      type="button"
                      disabled={remainingAddable <= 0 || safeQuantity >= remainingAddable}
                      onClick={() => setQuantity(Math.min(remainingAddable, safeQuantity + 1))}
                      className="px-2.5 py-1 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-neutral-400 tabular-nums">
                    {remainingAddable > 0
                      ? `Max available: ${remainingAddable}`
                      : productMaxStock > 0
                      ? stagedTotalQty > 0
                        ? `All ${productMaxStock} selected`
                        : `All ${productMaxStock} in cart`
                      : 'Unavailable'}
                  </span>

                  {productColors.length > 1 && remainingAddable > 0 && activeColor && (
                    <button
                      type="button"
                      onClick={handleStageCurrentColor}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-neutral-700 bg-blue-50 dark:bg-neutral-800 hover:bg-blue-100 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-100 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>
                        {language === 'bn' ? 'আরেকটি রঙ যোগ করুন' : 'Add Another Color'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Staged Multi-Color Selection Summary */}
                {stagedItems.length > 0 && (
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-200 dark:border-neutral-700 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-neutral-200">
                      <span>
                        {language === 'bn'
                          ? `নির্বাচিত রঙসমূহ (${stagedItems.length})`
                          : `Selected Colors (${stagedItems.length})`}
                      </span>
                      <span className="tabular-nums text-blue-700 dark:text-neutral-100">
                        {language === 'bn'
                          ? `মোট: ${combinedPreviewTotalQty} টি (${formatBDT(product.discountPrice * combinedPreviewTotalQty)})`
                          : `Total: ${combinedPreviewTotalQty} · ${formatBDT(product.discountPrice * combinedPreviewTotalQty)}`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {stagedItems.map((item) => (
                        <span
                          key={`${getColorKey(item.color)}-${item.size || 'std'}`}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 text-[11px] text-slate-800 dark:text-neutral-200"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-neutral-600 shrink-0"
                            style={{ backgroundColor: item.color.hex }}
                          />
                          <span className="font-semibold">
                            {language === 'bn' ? item.color.nameBn || item.color.name : item.color.name}
                            {item.size && item.size !== 'Standard' ? ` (${item.size})` : ''}
                          </span>
                          <span className="font-black tabular-nums">×{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveStaged(item.color, item.size)}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            title="Remove"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {validationError && (
                  <div className="mt-3 p-2.5 rounded-xl bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-700 text-rose-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{validationError}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-2 pt-4 border-t border-slate-100 dark:border-neutral-800">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={productMaxStock <= 0}
                    onClick={handleAddToCart}
                    className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>{addedNotice ? 'Added to Cart!' : tr.addToCart}</span>
                  </button>

                  <button
                    type="button"
                    disabled={productMaxStock <= 0}
                    onClick={handleBuyNow}
                    className="flex-1 py-2.5 px-4 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed text-white dark:text-neutral-100 border border-transparent dark:border-neutral-700 text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{tr.buyNow}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className={`p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 transition-colors cursor-pointer ${
                      isWishlisted ? 'text-red-600 dark:text-white bg-red-50 dark:bg-neutral-800' : 'text-slate-600 dark:text-neutral-300 hover:text-red-500 dark:hover:text-white bg-white dark:bg-neutral-800'
                    }`}
                    title="Wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-600 dark:fill-white' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    closeQuickView();
                    navigateToProduct(product.slug);
                  }}
                  className="w-full text-center text-xs text-blue-800 dark:text-neutral-300 hover:underline py-1 font-medium cursor-pointer"
                >
                  View full specifications & customer reviews →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
