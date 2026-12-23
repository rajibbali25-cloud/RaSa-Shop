import React, { useState } from 'react';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus, Tag, Check, Truck, RotateCcw, MapPin, ArrowUpRight } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { hasMultipleColors, resolveProductColors } from '../../utils/colorGenerator';
import { getEffectiveProductStock, getMaxQuantityForLine } from '../../utils/stockUtils';

export const CartPage: React.FC = () => {
  const {
    language,
    cart,
    products,
    updateCartQuantity,
    updateCartItemColor,
    removeFromCart,
    clearCart,
    clearBuyNowItems,
    cartSubtotal,
    cartDiscount,
    cartDeliveryCharge,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    setActivePage,
    navigateToProduct,
    adminSettings,
    lastProductClickLocation,
    scrollToProductSection,
  } = useShop();

  const tr = t[language];
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ success?: boolean; message?: string }>({});

  const freeShippingThreshold = adminSettings.freeShippingThreshold;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);
  const freeShippingProgress = Math.min(100, (cartSubtotal / freeShippingThreshold) * 100);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const res = applyCoupon(couponCode.trim());
    setCouponMsg(res);
    if (res.success) setCouponCode('');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-orange-50 dark:bg-neutral-900 border border-transparent dark:border-neutral-800 text-orange-600 dark:text-neutral-200 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-neutral-100">{tr.yourCartIsEmpty}</h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-2 mb-8 max-w-sm mx-auto">
          Explore direct factory electronics, traditional panjabis, espresso machines, and lifestyle essentials.
        </p>
        <button
          onClick={() => {
            setActivePage('products');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="px-8 py-3.5 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-all shadow-md inline-flex items-center gap-2"
        >
          <span>{tr.continueShopping}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Title */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-neutral-100 tracking-tight">
            {tr.shoppingCart}
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
            You have {cart.reduce((s, i) => s + i.quantity, 0)} items in your cart
          </p>
        </div>

        <button
          onClick={clearCart}
          className="text-xs text-red-600 dark:text-neutral-300 hover:underline flex items-center gap-1 font-medium"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear Shopping Cart</span>
        </button>
      </div>

      {/* Free Delivery Meter */}
      <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-neutral-900 border border-blue-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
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

      {/* Product Clicked Location Highlight Banner */}
      {lastProductClickLocation && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800 border border-amber-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs animate-in fade-in duration-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shrink-0 shadow-2xs">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-neutral-200 bg-amber-200/80 dark:bg-neutral-800 px-2 py-0.5 rounded">
                  {language === 'bn' ? 'প্রোডাক্ট ক্লিক লোকেশন' : 'Product Clicked Location'}
                </span>
                <span className="text-xs text-slate-600 dark:text-neutral-400">
                  {lastProductClickLocation.productName}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-amber-950 dark:text-neutral-100 mt-0.5">
                📍 {language === 'bn'
                  ? (lastProductClickLocation.locationBn || lastProductClickLocation.location)
                  : lastProductClickLocation.location}
              </p>
            </div>
          </div>

          {lastProductClickLocation.sectionId && (
            <button
              type="button"
              onClick={() => scrollToProductSection(lastProductClickLocation.sectionId)}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 dark:bg-neutral-100 dark:hover:bg-white active:scale-95 text-white dark:text-neutral-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs self-start sm:self-auto"
            >
              <span>{language === 'bn' ? 'প্রোডাক্টের সেলফ-এ যান' : 'Go to Product Shelf'}</span>
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items List (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-neutral-800">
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
                className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.selectedColor?.image || item.product.images[0]}
                    alt={item.product.name}
                    className="w-20 h-20 rounded-2xl object-cover bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0 cursor-pointer"
                    onClick={() => navigateToProduct(item.product.slug)}
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span className="font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
                        {item.product.brand}
                      </span>
                      {item.product.sku && (
                        <>
                          <span className="text-slate-300 dark:text-neutral-600" aria-hidden="true">·</span>
                          <span className="font-mono text-slate-500 dark:text-neutral-400 tabular-nums">
                            {tr.sku}: {item.product.sku}
                          </span>
                        </>
                      )}
                    </div>
                    <h3
                      className="text-sm font-bold text-slate-900 dark:text-neutral-100 line-clamp-1 cursor-pointer hover:text-blue-900 dark:hover:text-white transition-colors"
                      onClick={() => navigateToProduct(item.product.slug)}
                    >
                      {language === 'bn' ? item.product.nameBn : item.product.name}
                    </h3>

                    {/* Variant details */}
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-neutral-400 mt-1 flex-wrap">
                      {item.selectedSize && (
                        <span>
                          Size: <strong className="text-slate-800 dark:text-neutral-200">{item.selectedSize}</strong>
                        </span>
                      )}
                      {item.selectedColor && (
                        <span className="flex items-center gap-1">
                          Color:
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300 dark:border-neutral-600 inline-block"
                            style={{ backgroundColor: item.selectedColor.hex }}
                          />
                          <strong className="text-slate-800 dark:text-neutral-200">{item.selectedColor.name}</strong>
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
                            ? (item.sourceLocationBn || item.sourceLocation || 'হোম পেজ · ক্যাটালগ')
                            : (item.sourceLocation || 'Home Page · Catalog')}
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

                    <div className="text-xs font-bold text-slate-700 dark:text-neutral-200 mt-2 sm:hidden tabular-nums">
                      Price: {formatBDT(item.product.discountPrice)}
                    </div>
                  </div>
                </div>

                {/* Desktop Price & Quantity */}
                <div className="flex items-center justify-between sm:justify-end gap-6">
                  {/* Stepper */}
                  <div className="flex flex-col items-center gap-0.5">
                    <div className="flex items-center border border-slate-300 dark:border-neutral-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-neutral-800">
                      <button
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
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 py-1 text-xs font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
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
                        title={atMaxStock ? `Max stock: ${totalProductStock}` : 'Increase quantity'}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {atMaxStock && (
                      <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                        Max stock: {totalProductStock}
                      </span>
                    )}
                  </div>

                  {/* Total line */}
                  <div className="text-right min-w-[90px]">
                    <span className="text-sm font-extrabold text-blue-600 dark:text-neutral-100 tabular-nums block">
                      {formatBDT(item.product.discountPrice * item.quantity)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-neutral-500 tabular-nums">
                      {formatBDT(item.product.discountPrice)} / unit
                    </span>
                  </div>

                  {/* Remove */}
                  <button
                    onClick={() =>
                      removeFromCart(
                        item.product.id,
                        item.selectedSize,
                        item.selectedColor?.hex,
                        item.selectedColor?.name
                      )
                    }
                    className="p-2 text-slate-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-neutral-100 rounded-lg hover:bg-red-50 dark:hover:bg-neutral-800 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* Order Summary Right (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">{tr.orderSummary}</h3>

            {/* Coupon */}
            <div className="pt-2">
              {appliedCoupon ? (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 text-xs text-emerald-800 dark:text-neutral-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 dark:text-neutral-200" />
                    <span>
                      Coupon <strong>{appliedCoupon.code}</strong> applied
                    </span>
                  </div>
                  <button
                    onClick={removeCoupon}
                    className="text-xs text-red-600 dark:text-neutral-300 hover:underline font-bold"
                  >
                    {tr.removeCoupon}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder={language === 'bn' ? 'কুপন কোড' : 'Coupon Code'}
                        aria-label="Coupon Code"
                        className="w-full py-2.5 pl-9 pr-2 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 placeholder:normal-case border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 uppercase font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-colors"
                    >
                      {tr.apply}
                    </button>
                  </div>
                  {couponMsg.message && (
                    <p className={`text-[11px] ${couponMsg.success ? 'text-emerald-600 dark:text-neutral-200' : 'text-red-600 dark:text-neutral-400'}`}>
                      {couponMsg.message}
                    </p>
                  )}
                </form>
              )}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2 text-xs text-slate-600 dark:text-neutral-400 pt-3 border-t border-slate-100 dark:border-neutral-800">
              <div className="flex justify-between">
                <span>{tr.subtotal}</span>
                <span className="font-bold text-slate-800 dark:text-neutral-200 tabular-nums">
                  {formatBDT(cartSubtotal)}
                </span>
              </div>

              {cartDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-neutral-200 font-bold">
                  <span>{tr.discount}</span>
                  <span className="tabular-nums">-{formatBDT(cartDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>{tr.deliveryFee}</span>
                <span className="font-bold text-slate-800 dark:text-neutral-200 tabular-nums">
                  {cartDeliveryCharge === 0 ? (
                    <span className="text-emerald-600 dark:text-neutral-100 font-bold">FREE DELIVERY</span>
                  ) : (
                    formatBDT(cartDeliveryCharge)
                  )}
                </span>
              </div>

              <div className="pt-3 border-t-2 border-slate-200 dark:border-neutral-800 flex justify-between text-base font-extrabold text-blue-950 dark:text-neutral-100">
                <span>{tr.total}</span>
                <span className="text-blue-600 dark:text-white text-lg tabular-nums">
                  {formatBDT(cartTotal)}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                clearBuyNowItems();
                setActivePage('checkout');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>{tr.proceedToCheckout}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => {
                setActivePage('products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full text-center text-xs text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200 font-semibold"
            >
              ← {tr.continueShopping}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
