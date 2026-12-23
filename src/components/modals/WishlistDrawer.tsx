import React from 'react';
import {
  Heart,
  X,
  Trash2,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  ExternalLink,
  CheckCircle,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { hasMultipleColors } from '../../utils/colorGenerator';

export const WishlistDrawer: React.FC = () => {
  const {
    language,
    isWishlistOpen,
    setIsWishlistOpen,
    wishlist,
    removeFromWishlist,
    clearWishlist,
    products,
    addToCart,
    openQuickView,
    navigateToProduct,
    setActivePage,
    setActiveAccountTab,
    currentUser,
  } = useShop();

  const tr = t[language];

  if (!isWishlistOpen) return null;

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  const handleAddAllToCart = () => {
    const needsSelection = (prod: (typeof wishlistedProducts)[number]) =>
      hasMultipleColors(prod) || (Array.isArray(prod.sizes) && prod.sizes.length > 1);
    const firstRequiringSelection = wishlistedProducts.find(needsSelection);
    wishlistedProducts
      .filter((prod) => !needsSelection(prod))
      .forEach((prod) => {
        addToCart(prod, 1);
      });
    if (firstRequiringSelection) {
      setIsWishlistOpen(false);
      openQuickView(firstRequiringSelection);
    }
  };

  const handleGoToAccountWishlist = () => {
    setIsWishlistOpen(false);
    setActiveAccountTab('wishlist');
    setActivePage('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={() => setIsWishlistOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-neutral-900 shadow-2xl border-l border-transparent dark:border-neutral-800 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between bg-blue-50/60 dark:bg-neutral-950">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs shrink-0">
                <Heart className="w-4 h-4 fill-white dark:fill-neutral-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                    {language === 'bn' ? 'আমার উইশলিস্ট' : 'My Wishlist'}
                  </h2>
                  <span className="text-xs bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold px-2 py-0.5 rounded-full shadow-2xs tabular-nums">
                    {wishlist.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400 font-medium">
                  {language === 'bn'
                    ? `${currentUser?.name || 'কাস্টমার'} প্রোফাইলে সংরক্ষিত`
                    : `Saved to ${currentUser?.name || 'Customer'}'s profile`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsWishlistOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-100 hover:bg-slate-200/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Close Wishlist"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {wishlistedProducts.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-blue-500 dark:text-neutral-300 flex items-center justify-center mx-auto shadow-2xs">
                  <Heart className="w-8 h-8 stroke-[1.8]" />
                </div>
                <h3 className="text-base font-bold text-slate-800 dark:text-neutral-100">
                  {language === 'bn' ? 'আপনার উইশলিস্ট খালি' : 'Your wishlist is empty'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-xs mx-auto">
                  {language === 'bn'
                    ? 'পছন্দের পণ্যগুলোতে লাভ (Heart) আইকনে ক্লিক করে প্রোফাইলে সেভ করে রাখুন।'
                    : 'Tap the heart icon on any product to save it to your persistent profile list.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsWishlistOpen(false);
                    setActivePage('products');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  {language === 'bn' ? 'পণ্য এক্সপ্লোর করুন' : 'Explore Products'}
                </button>
              </div>
            ) : (
              wishlistedProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 bg-white dark:bg-neutral-800/60 shadow-2xs flex gap-3 transition-all group"
                >
                  {/* Thumbnail */}
                  <div
                    onClick={() => {
                      setIsWishlistOpen(false);
                      navigateToProduct(prod.slug);
                    }}
                    className="w-20 h-20 rounded-xl overflow-hidden bg-slate-50 dark:bg-neutral-800 border border-slate-100 dark:border-neutral-700 shrink-0 cursor-pointer relative"
                  >
                    <img
                      src={prod.images[0]}
                      alt={prod.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    {prod.discountPercentage > 0 && (
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded text-[9px] font-extrabold bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs">
                        -{prod.discountPercentage}%
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-neutral-400">
                          {language === 'bn' ? prod.categoryBn : prod.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(prod.id)}
                          className="text-slate-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-neutral-100 transition-colors p-1 -mr-1 -mt-1 cursor-pointer"
                          title="Remove from wishlist"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <h4
                        onClick={() => {
                          setIsWishlistOpen(false);
                          navigateToProduct(prod.slug);
                        }}
                        className="text-xs font-bold text-slate-800 dark:text-neutral-100 line-clamp-2 hover:text-blue-600 dark:hover:text-white transition-colors cursor-pointer mt-0.5"
                      >
                        {language === 'bn' ? prod.nameBn : prod.name}
                      </h4>
                      {prod.sku && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400 mt-0.5">
                          {tr.sku}: {prod.sku.replace(/^PBD-/i, '')}
                        </p>
                      )}
                    </div>

                    {/* Price and Add to Cart action */}
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-neutral-700/70">
                      <div>
                        <span className="text-sm font-black text-blue-600 dark:text-neutral-100 tabular-nums">
                          {formatBDT(prod.discountPrice)}
                        </span>
                        {prod.regularPrice > prod.discountPrice && (
                          <span className="block text-[10px] text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                            {formatBDT(prod.regularPrice)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const res = addToCart(prod, 1);
                          if (res.reason === 'color-required' || res.reason === 'size-required') {
                            setIsWishlistOpen(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white active:scale-95 text-white dark:text-neutral-950 text-xs font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>Add to Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Actions */}
          {wishlistedProducts.length > 0 && (
            <div className="p-4 border-t border-slate-200 dark:border-neutral-800 bg-slate-50/80 dark:bg-neutral-950 space-y-2.5">
              <button
                type="button"
                onClick={handleAddAllToCart}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white active:scale-98 text-white dark:text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>
                  {language === 'bn' ? 'সবগুলো কার্টে যোগ করুন' : 'Move All Items to Cart'}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={clearWishlist}
                  className="text-slate-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-neutral-100 font-semibold cursor-pointer transition-colors"
                >
                  {language === 'bn' ? 'উইশলিস্ট খালি করুন' : 'Clear Wishlist'}
                </button>

                <button
                  type="button"
                  onClick={handleGoToAccountWishlist}
                  className="text-blue-600 dark:text-neutral-200 hover:text-blue-800 dark:hover:text-white font-bold flex items-center gap-1 cursor-pointer hover:underline"
                >
                  <span>{language === 'bn' ? 'প্রোফাইলে দেখুন' : 'View in Profile'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
