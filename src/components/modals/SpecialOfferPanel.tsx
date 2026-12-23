import React, { useState } from 'react';
import {
  Flame,
  X,
  ShoppingCart,
  Zap,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Tag,
  Star,
  Check,
  SlidersHorizontal,
  ChevronRight,
  Play,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { Product } from '../../types';
import { CategorySidebar } from '../layout/CategorySidebar';
import {
  isVideoSource,
  getVideoThumbnailUrl,
  getVimeoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

export const SpecialOfferPanel: React.FC = () => {
  const {
    language,
    isSpecialOfferPanelOpen,
    closeSpecialOfferPanel,
    specialOfferProducts,
    addToCart,
    navigateToProduct,
    navigateToSubcategory,
    setActivePage,
  } = useShop();

  const tr = t[language];
  const [selectedFilterCategory, setSelectedFilterCategory] = useState<string>('all');
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!isSpecialOfferPanelOpen) return null;

  // Filter products by category if selected
  const filteredProducts =
    selectedFilterCategory === 'all'
      ? specialOfferProducts
      : specialOfferProducts.filter((p) => p.category === selectedFilterCategory);

  // Collect distinct categories from offer products for quick filter pills
  const availableCategories = Array.from(
    new Set(specialOfferProducts.map((p) => p.category))
  );

  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    const res = addToCart(
      product,
      1,
      undefined,
      undefined,
      'Offer Collections',
      'অফার কালেকশনস',
      'section-banner-offer-button'
    );
    if (res.reason === 'color-required' || res.reason === 'size-required') {
      closeSpecialOfferPanel();
      return;
    }
    if (!res.added) {
      return;
    }
    setAddedMap((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [product.id]: false }));
    }, 1800);
  };

  const handleBuyNow = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    closeSpecialOfferPanel();
    navigateToProduct(
      product.slug,
      'Offer Collections',
      'অফার কালেকশনস',
      `special-offer-card-${product.id}`,
      {
        fromSpecialOfferPanel: true,
        elementId: `special-offer-card-${product.id}`,
        productId: product.id,
      }
    );
  };

  const handleProductClick = (slug: string, prodId?: string) => {
    closeSpecialOfferPanel();
    const prod = specialOfferProducts.find((p) => p.slug === slug || p.id === prodId || p.id === slug);
    const targetElementId = prod ? `special-offer-card-${prod.id}` : undefined;
    navigateToProduct(
      slug,
      'Offer Collections',
      'অফার কালেকশনস',
      targetElementId || 'section-banner-offer-button',
      {
        fromSpecialOfferPanel: true,
        elementId: targetElementId,
        productId: prod?.id,
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/65 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={closeSpecialOfferPanel}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-8">
        <div className="w-screen max-w-5xl bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-slate-200 dark:border-neutral-800">
          {/* Header */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-900 dark:border-b dark:border-neutral-800 text-white relative shrink-0">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 dark:bg-neutral-800 dark:border dark:border-neutral-700 backdrop-blur-md flex items-center justify-center shadow-inner">
                  <Flame className="w-6 h-6 text-amber-300 dark:text-neutral-100 fill-amber-300 dark:fill-neutral-100 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400 dark:bg-neutral-100 text-slate-950 dark:text-neutral-950">
                      Limited Time
                    </span>
                    <span className="text-xs text-blue-100 dark:text-neutral-400 font-medium">
                      {specialOfferProducts.length} {language === 'bn' ? 'টি স্পেশাল অফার' : 'Exclusive Offers'}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-white dark:text-neutral-100 mt-0.5 flex items-center gap-2">
                    <span>
                      {language === 'bn' ? 'অফার কালেকশনস' : 'Offer Collections'}
                    </span>
                    <Sparkles className="w-4 h-4 text-amber-300 dark:text-neutral-300" />
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={closeSpecialOfferPanel}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:border dark:border-neutral-700 text-white dark:text-neutral-200 transition-colors cursor-pointer focus:outline-none"
                title={language === 'bn' ? 'বন্ধ করুন' : 'Close panel'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-blue-100/90 dark:text-neutral-400 mt-2">
              {language === 'bn'
                ? 'বামে ক্যাটাগরি মেনু থেকে পছন্দের পণ্য বেছে নিন অথবা নিচের বিশেষ অফার থেকে সরাসরি অর্ডার করুন।'
                : 'Browse products from the menu on the left or order directly from our curated promotional offers.'}
            </p>
          </div>

          {/* Two-Column Panel Body: Menu on the left, Products on the right */}
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50 dark:bg-neutral-950 min-h-0">
            {/* Left Side Menu matching Menu_a1b8c5e1.jpg */}
            <div className="hidden md:flex flex-col w-56 lg:w-64 shrink-0 border-r border-slate-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 overflow-y-auto">
              <div className="text-[11px] font-bold text-slate-400 dark:text-neutral-500 uppercase tracking-wider px-1 pb-2">
                {language === 'bn' ? 'ক্যাটাগরি মেনু' : 'Category Menu'}
              </div>
              <CategorySidebar
                selectedCategorySlug={selectedFilterCategory === 'all' ? null : selectedFilterCategory}
                onSelectCategory={(catSlug) => {
                  setSelectedFilterCategory(catSlug);
                }}
                onSelectSubcategory={(catSlug, subSlug) => {
                  closeSpecialOfferPanel();
                  navigateToSubcategory(catSlug, subSlug);
                }}
                className="w-full shadow-none border border-slate-200/90 dark:border-neutral-800"
              />
            </div>

            {/* Mobile Category Menu Toggle Button */}
            <div className="md:hidden p-3 bg-white dark:bg-neutral-900 border-b border-slate-200 dark:border-neutral-800 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-blue-200 dark:border-neutral-700 text-blue-700 dark:text-neutral-100 font-bold text-xs bg-blue-50/50 dark:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
                  <span>
                    {language === 'bn'
                      ? 'সকল ক্যাটাগরি মেনু'
                      : 'All Categories Menu'}
                  </span>
                </div>
                <ChevronRight className={`w-4 h-4 transition-transform ${isMobileMenuOpen ? 'rotate-90' : ''}`} />
              </button>

              {isMobileMenuOpen && (
                <div className="mt-2">
                  <CategorySidebar
                    selectedCategorySlug={selectedFilterCategory === 'all' ? null : selectedFilterCategory}
                    onSelectCategory={(catSlug, hasSubcategories) => {
                      setSelectedFilterCategory(catSlug);
                      if (!hasSubcategories) {
                        setIsMobileMenuOpen(false);
                      }
                    }}
                    onSelectSubcategory={(catSlug, subSlug) => {
                      setIsMobileMenuOpen(false);
                      closeSpecialOfferPanel();
                      navigateToSubcategory(catSlug, subSlug);
                    }}
                    className="w-full border border-slate-200 dark:border-neutral-800 shadow-2xs"
                  />
                </div>
              )}
            </div>

            {/* Right Side Products Area */}
            <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Category Filter Pills if more than 1 category */}
              {availableCategories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedFilterCategory('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selectedFilterCategory === 'all'
                        ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                        : 'bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                    }`}
                  >
                    {language === 'bn' ? 'সকল অফার' : 'All Deals'} ({specialOfferProducts.length})
                  </button>
                  {availableCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedFilterCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap capitalize ${
                        selectedFilterCategory === cat
                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                          : 'bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      {cat.replace(/-/g, ' ')}
                    </button>
                  ))}
                </div>
              )}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-16 px-4 bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800">
                <Tag className="w-12 h-12 text-slate-300 dark:text-neutral-600 mx-auto mb-3" />
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-neutral-100">
                  {language === 'bn' ? 'কোনো অফার পণ্য পাওয়া যায়নি' : 'No Special Offers Found'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                  {language === 'bn'
                    ? 'এডমিন প্যানেলে স্পেশাল অফার প্রোডাক্ট যুক্ত করুন অথবা অন্যান্য পণ্য ব্রাউজ করুন।'
                    : 'Check back soon for new promotions or add special offer items via the admin panel.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeSpecialOfferPanel();
                    setActivePage('products');
                  }}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  {language === 'bn' ? 'সকল পণ্য দেখুন' : 'Browse All Products'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredProducts.map((product) => {
                  const discountPercent =
                    product.regularPrice > product.discountPrice
                      ? Math.round(
                          ((product.regularPrice - product.discountPrice) / product.regularPrice) * 100
                        )
                      : 0;

                  const isAdded = addedMap[product.id];

                  return (
                    <div
                      key={product.id}
                      id={`special-offer-card-${product.id}`}
                      onClick={() => handleProductClick(product.slug, product.id)}
                      className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col cursor-pointer group"
                    >
                      {/* Top Image / Video area */}
                      <div className="relative aspect-4/3 bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                        {(() => {
                          const primaryImg = product.images?.find((src) => Boolean(src && !isVideoSource(src))) || '';
                          const primaryVid = product.videos?.[0] || '';
                          if (primaryImg) {
                            return (
                              <img
                                src={normalizeProductImageUrl(primaryImg)}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                onError={(e) => {
                                  applyGoogleDriveImageFallback(e.currentTarget, primaryImg);
                                }}
                              />
                            );
                          }
                          if (primaryVid) {
                            const videoThumb = getVideoThumbnailUrl(primaryVid);
                            const vimeoEmbed = !videoThumb ? getVimeoEmbedUrl(primaryVid) : null;
                            if (videoThumb) {
                              return (
                                <div className="relative w-full h-full bg-slate-950">
                                  <img
                                    src={videoThumb}
                                    alt={product.name}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    onError={(e) => {
                                      applyGoogleDriveImageFallback(e.currentTarget, primaryVid);
                                    }}
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                    <Play className="w-7 h-7 text-white fill-white" />
                                  </div>
                                </div>
                              );
                            }
                            if (vimeoEmbed) {
                              return (
                                <iframe
                                  src={vimeoEmbed}
                                  title={product.name}
                                  className="w-full h-full border-0 pointer-events-none bg-slate-950"
                                />
                              );
                            }
                            return (
                              <video
                                src={primaryVid}
                                muted
                                autoPlay
                                loop
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover bg-slate-950"
                              />
                            );
                          }
                          return (
                            <img
                              src="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80"
                              alt={product.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          );
                        })()}

                        {/* Special Offer Badge */}
                        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                          <span className="px-2 py-0.5 rounded-md bg-rose-600 dark:bg-neutral-950/90 dark:border dark:border-neutral-700 text-white dark:text-neutral-100 font-extrabold text-[10px] tracking-wide uppercase shadow-sm">
                            {product.specialOfferBadge || `${discountPercent}% OFF`}
                          </span>
                        </div>

                        {/* Rating pill */}
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/95 dark:bg-neutral-950/90 dark:border dark:border-neutral-800 backdrop-blur-xs text-slate-800 dark:text-neutral-100 text-[10px] font-bold flex items-center gap-1 shadow-2xs">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500 dark:text-neutral-200 dark:fill-neutral-200" />
                          <span>{product.rating || 4.9}</span>
                        </div>
                      </div>

                      {/* Content Area */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-[10px] font-bold text-blue-600 dark:text-neutral-400 uppercase tracking-wider mb-0.5">
                            {product.brand || product.category.replace(/-/g, ' ')}
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-neutral-100 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-white transition-colors">
                            {language === 'bn' ? product.nameBn || product.name : product.name}
                          </h4>
                          {product.sku && (
                            <p className="mt-1 text-[10px] font-mono text-slate-500 dark:text-neutral-500 truncate tabular-nums">
                              {tr.sku}: {product.sku}
                            </p>
                          )}

                          {/* Pricing */}
                          <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-base font-black text-blue-600 dark:text-neutral-100 tabular-nums">
                              {formatBDT(product.discountPrice)}
                            </span>
                            {product.regularPrice > product.discountPrice && (
                              <span className="text-xs text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                                {formatBDT(product.regularPrice)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-neutral-800 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={(e) => handleAddToCart(product, e)}
                            className={`py-2 px-2.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                              isAdded
                                ? 'bg-emerald-600 dark:bg-neutral-200 text-white dark:text-neutral-950 border-emerald-600 dark:border-neutral-200'
                                : 'bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 hover:bg-blue-100 dark:hover:bg-neutral-700 border-blue-200 dark:border-neutral-700'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{language === 'bn' ? 'যুক্ত হয়েছে' : 'Added!'}</span>
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>{language === 'bn' ? 'কার্টে দিন' : 'Add to Cart'}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleBuyNow(product, e)}
                            className="py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                          >
                            <Zap className="w-3.5 h-3.5 fill-current" />
                            <span>{language === 'bn' ? 'অর্ডার করুন' : 'Buy Now'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Bar */}
          <div className="p-4 bg-white dark:bg-neutral-950 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                closeSpecialOfferPanel();
                setActivePage('products');
              }}
              className="text-xs font-bold text-slate-600 dark:text-neutral-400 hover:text-blue-600 dark:hover:text-neutral-100 flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === 'bn' ? 'সকল ক্যাটালগ দেখুন' : 'View Full Catalog'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                closeSpecialOfferPanel();
                setActivePage('cart');
              }}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <span>{language === 'bn' ? 'কার্ট পেইজে যান' : 'Go to Cart'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
