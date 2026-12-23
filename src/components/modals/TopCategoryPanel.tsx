import React, { useState } from 'react';
import {
  Layers,
  X,
  ArrowRight,
  ExternalLink,
  Tag,
  Check,
  ShoppingCart,
  ChevronRight,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { TopCategoryProduct } from '../../types';
import { CategorySidebar } from '../layout/CategorySidebar';
import {
  isVideoSource,
  getVideoThumbnailUrl,
  getVimeoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

export const TopCategoryPanel: React.FC = () => {
  const {
    language,
    isTopCategoryPanelOpen,
    closeTopCategoryPanel,
    topCategoryProducts,
    navigateToCategory,
    navigateToSubcategory,
    products,
    addToCart,
    setActivePage,
    navigateToProduct,
    openTopCategoryProductOrder,
  } = useShop();

  const tr = t[language];
  const [selectedFilterSlug, setSelectedFilterSlug] = useState<string>('all');
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!isTopCategoryPanelOpen) return null;

  const activeTopCategoryProducts = topCategoryProducts.filter((item) => item.isActive !== false);

  const filteredItems =
    selectedFilterSlug === 'all'
      ? activeTopCategoryProducts
      : activeTopCategoryProducts.filter((item) => item.categorySlug === selectedFilterSlug);

  const availableCategories = Array.from(
    new Set(activeTopCategoryProducts.map((p) => p.categorySlug))
  );

  const handleSelectCategory = (catSlug: string) => {
    setSelectedFilterSlug(catSlug);
  };

  const handleItemClick = (item: TopCategoryProduct) => {
    openTopCategoryProductOrder(
      item,
      `Top Category · ${item.name}`,
      `টপ ক্যাটাগরি · ${item.nameBn || item.name}`,
      `top-cat-modal-item-${item.id}`
    );
  };

  const handleQuickAdd = (item: TopCategoryProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    // Find matching catalog product if exists, or fallback to first catalog product
    const matchingProd =
      products.find(
        (p) =>
          p.name.toLowerCase() === item.name.toLowerCase() ||
          p.category === item.categorySlug
      ) || products[0];
    if (!matchingProd) return;
    const res = addToCart(
      matchingProd,
      1,
      undefined,
      undefined,
      `Top Category · ${item.name}`,
      `টপ ক্যাটাগরি · ${item.nameBn || item.name}`,
      'section-top-category-products'
    );
    if (res.reason === 'color-required' || res.reason === 'size-required') {
      closeTopCategoryPanel();
      return;
    }
    if (!res.added) return;
    setAddedMap((prev) => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [item.id]: false }));
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/65 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={closeTopCategoryPanel}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-8">
        <div className="w-screen max-w-5xl bg-white dark:bg-neutral-900 shadow-2xl flex flex-col border-l border-slate-200 dark:border-neutral-800">
          {/* Header */}
          <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-900 dark:border-b dark:border-neutral-800 text-white relative shrink-0">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 dark:bg-neutral-800 dark:border dark:border-neutral-700 backdrop-blur-md flex items-center justify-center shadow-inner">
                  <Layers className="w-5 h-5 text-white dark:text-neutral-100" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-300 dark:bg-neutral-100 text-blue-950 dark:text-neutral-950">
                      Curated
                    </span>
                    <span className="text-xs text-blue-100 dark:text-neutral-400 font-medium">
                      {topCategoryProducts.length} {language === 'bn' ? 'টি টপ ক্যাটাগরি প্রোডাক্ট' : 'Top Category Items'}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight text-white dark:text-neutral-100 mt-0.5 flex items-center gap-2">
                    <span>
                      {language === 'bn' ? 'টপ ক্যাটাগরি প্রোডাক্টস' : 'Top Category Products'}
                    </span>
                    <Sparkles className="w-4 h-4 text-amber-300 dark:text-neutral-300" />
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={closeTopCategoryPanel}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:border dark:border-neutral-700 text-white dark:text-neutral-200 transition-colors cursor-pointer focus:outline-none"
                title={language === 'bn' ? 'বন্ধ করুন' : 'Close panel'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-blue-100/90 dark:text-neutral-400 mt-2">
              {language === 'bn'
                ? 'বামে ক্যাটাগরি মেনু থেকে পছন্দের পণ্য ব্রাউজ করুন অথবা নিচের টপ ক্যাটাগরি প্রোডাক্টগুলো সরাসরি অর্ডার করুন।'
                : 'Browse products from the menu on the left or order directly from our curated top category products.'}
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
                selectedCategorySlug={selectedFilterSlug === 'all' ? null : selectedFilterSlug}
                onSelectCategory={(catSlug) => {
                  setSelectedFilterSlug(catSlug);
                }}
                onSelectSubcategory={(catSlug, subSlug) => {
                  closeTopCategoryPanel();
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
                    selectedCategorySlug={selectedFilterSlug === 'all' ? null : selectedFilterSlug}
                    onSelectCategory={(catSlug, hasSubcategories) => {
                      setSelectedFilterSlug(catSlug);
                      if (!hasSubcategories) {
                        setIsMobileMenuOpen(false);
                      }
                    }}
                    onSelectSubcategory={(catSlug, subSlug) => {
                      setIsMobileMenuOpen(false);
                      closeTopCategoryPanel();
                      navigateToSubcategory(catSlug, subSlug);
                    }}
                    className="w-full border border-slate-200 dark:border-neutral-800 shadow-2xs"
                  />
                </div>
              )}
            </div>

            {/* Right Side Products Area */}
            <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedFilterSlug('all')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    selectedFilterSlug === 'all'
                      ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                      : 'bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                  }`}
                >
                  {language === 'bn' ? 'সকল আইটেম' : 'All Products'} ({topCategoryProducts.length})
                </button>
                {availableCategories.map((slug) => {
                  const item = topCategoryProducts.find((p) => p.categorySlug === slug);
                  const label = item ? (language === 'bn' ? item.nameBn : item.name) : slug;
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => setSelectedFilterSlug(slug)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap capitalize ${
                        selectedFilterSlug === slug
                          ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-xs'
                          : 'bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {filteredItems.map((item) => {
                const isAdded = addedMap[item.id];
                const matchedProd = products.find(
                  (p) =>
                    p.id === item.id ||
                    p.slug === `top-cat-${item.id}` ||
                    p.name.toLowerCase() === item.name.toLowerCase()
                );
                const itemSku =
                  item.sku ||
                  matchedProd?.sku ||
                  `TC-${item.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || '550'}`;
                return (
                  <div
                    key={item.id}
                    id={`top-cat-modal-item-${item.id}`}
                    onClick={() => handleItemClick(item)}
                    className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-300 dark:hover:border-neutral-600 shadow-2xs hover:shadow-md transition-all p-3 flex flex-col items-center text-center cursor-pointer group"
                  >
                    {/* Circular Image / Video Area matching the screenshot */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-blue-400 dark:border-neutral-700 p-0.5 bg-white dark:bg-neutral-800 shadow-2xs group-hover:border-blue-600 dark:group-hover:border-neutral-400 transition-colors">
                      {(() => {
                        const matchedImg = matchedProd?.images?.[0];
                        const matchedVid = matchedProd?.videos?.[0];
                        const mediaSrc =
                          matchedImg ||
                          (isVideoSource(item.imageUrl) ? item.imageUrl : matchedVid || item.imageUrl);
                        const isVid = Boolean(mediaSrc && isVideoSource(mediaSrc));
                        const videoThumb = isVid ? getVideoThumbnailUrl(mediaSrc) : null;
                        const vimeoEmbed =
                          isVid && !videoThumb ? getVimeoEmbedUrl(mediaSrc) : null;
                        if (isVid && !videoThumb && !vimeoEmbed) {
                          return (
                            <video
                              src={mediaSrc}
                              muted
                              autoPlay
                              loop
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover rounded-full bg-slate-950"
                            />
                          );
                        }
                        return (
                          <img
                            src={videoThumb || normalizeProductImageUrl(mediaSrc)}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-300"
                            onError={(e) => {
                              applyGoogleDriveImageFallback(e.currentTarget, mediaSrc);
                            }}
                          />
                        );
                      })()}
                    </div>

                    {/* Price Pill directly under circle */}
                    <span className="mt-2.5 px-3 py-0.5 rounded-full bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-extrabold text-[11px] sm:text-xs tabular-nums shadow-xs">
                      {formatBDT(item.price)}
                    </span>

                    {/* Name */}
                    <span className="mt-1.5 text-xs font-bold text-slate-800 dark:text-neutral-100 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-white transition-colors">
                      {language === 'bn' ? item.nameBn : item.name}
                    </span>

                    {/* SKU Code */}
                    <span className="mt-0.5 text-[10px] font-mono text-slate-500 dark:text-neutral-500 truncate w-full tabular-nums">
                      {tr.sku}: {itemSku}
                    </span>

                    {item.badge && (
                      <span className="mt-0.5 text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-100 dark:bg-neutral-800 text-amber-800 dark:text-neutral-200 dark:border dark:border-neutral-700">
                        {item.badge}
                      </span>
                    )}

                    {/* Action buttons */}
                    <div className="mt-3 w-full flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(item, e)}
                        className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer border ${
                          isAdded
                            ? 'bg-emerald-600 dark:bg-neutral-200 text-white dark:text-neutral-950 border-emerald-600 dark:border-neutral-200'
                            : 'bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 hover:bg-blue-100 dark:hover:bg-neutral-700 border-blue-200 dark:border-neutral-700'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>{language === 'bn' ? 'যুক্ত' : 'Added'}</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3 h-3" />
                            <span>{language === 'bn' ? 'কার্ট' : 'Add'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleItemClick(item);
                        }}
                        className="py-1 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-[10px] flex items-center justify-center gap-0.5 cursor-pointer shadow-2xs transition-colors"
                        title={language === 'bn' ? `${item.nameBn || item.name} এর অর্ডার প্যানেল খুলুন` : `Open ${item.name} Order Panel`}
                      >
                        <span>{language === 'bn' ? 'অর্ডার' : 'Order'}</span>
                        <ChevronRight className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
          <div className="p-4 bg-white dark:bg-neutral-950 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                closeTopCategoryPanel();
                setActivePage('products');
              }}
              className="text-xs font-bold text-slate-600 dark:text-neutral-400 hover:text-blue-600 dark:hover:text-neutral-100 flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === 'bn' ? 'সকল ক্যাটাগরি পেইজ' : 'All Categories Page'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={closeTopCategoryPanel}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>{language === 'bn' ? 'ঠিক আছে' : 'Done'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
