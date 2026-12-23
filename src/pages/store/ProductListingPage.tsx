import React, { useState, useMemo, useEffect } from 'react';
import {
  SlidersHorizontal,
  X,
  Star,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Layers,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { ProductCard } from '../../components/product/ProductCard';
import { CategorySidebar } from '../../components/layout/CategorySidebar';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import { doesProductMatchCategory, doesProductMatchSubcategory } from '../../utils/categoryMatch';
import { resolvePublicAssetUrl } from '../../utils';

export const ProductListingPage: React.FC = () => {
  const {
    language,
    products,
    categories,
    selectedCategorySlug,
    setSelectedCategorySlug,
    selectedSubcategorySlug,
    setSelectedSubcategorySlug,
    searchQuery,
    setSearchQuery,
    navigateToHome,
  } = useShop();

  const tr = t[language];

  // Dynamic maximum catalog price
  const maxCatalogPrice = useMemo(() => {
    if (!products || products.length === 0) return 30000;
    const max = Math.max(...products.map((p) => p.discountPrice));
    return Math.max(10000, Math.ceil(max / 1000) * 1000);
  }, [products]);

  // Filters State
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(maxCatalogPrice);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<
    'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest'
  >('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [showInlineFilters, setShowInlineFilters] = useState(false);
  const [isPricePanelExpanded, setIsPricePanelExpanded] = useState(true);
  const [minPriceDraft, setMinPriceDraft] = useState<string>('0');
  const [maxPriceDraft, setMaxPriceDraft] = useState<string>(String(maxCatalogPrice));
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 12;

  useEffect(() => {
    setMaxPrice((prev) => (prev > maxCatalogPrice ? maxCatalogPrice : prev));
  }, [maxCatalogPrice]);

  useEffect(() => {
    setMinPriceDraft(String(minPrice));
  }, [minPrice]);

  useEffect(() => {
    setMaxPriceDraft(String(maxPrice));
  }, [maxPrice]);

  // Quick Budget Presets
  const budgetPresets = useMemo(
    () => [
      { label: language === 'bn' ? 'সকল মূল্য' : 'All', min: 0, max: maxCatalogPrice },
      { label: language === 'bn' ? '৳ ৫০০ নিচে' : '< ৳500', min: 0, max: 500 },
      { label: '৳ 500 - 1.5K', min: 500, max: 1500 },
      { label: '৳ 1.5K - 3K', min: 1500, max: 3000 },
      { label: '৳ 3K - 6K', min: 3000, max: 6000 },
      { label: '৳ 6K+', min: 6000, max: maxCatalogPrice },
    ],
    [language, maxCatalogPrice]
  );

  const minPercent = Math.min(100, Math.max(0, (minPrice / maxCatalogPrice) * 100));
  const maxPercent = Math.min(100, Math.max(0, (maxPrice / maxCatalogPrice) * 100));

  const isPriceFiltered = minPrice > 0 || maxPrice < maxCatalogPrice;
  const hasActiveFilters =
    isPriceFiltered ||
    selectedBrands.length > 0 ||
    minRating > 0 ||
    inStockOnly ||
    Boolean(searchQuery.trim());

  // Available unique brands
  const allBrands = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.brand)));
  }, [products]);


  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Exclude inactive products
        if (p.isActive === false) {
          return false;
        }
        // Category filter
        if (selectedCategorySlug && !doesProductMatchCategory(p, selectedCategorySlug)) {
          return false;
        }

        // Subcategory filter
        if (selectedSubcategorySlug) {
          const catObj = categories.find((c) => c.slug === selectedCategorySlug);
          const subObj = catObj?.subcategories?.find((s) => s.slug === selectedSubcategorySlug);
          if (!doesProductMatchSubcategory(p, selectedSubcategorySlug, subObj?.name)) {
            return false;
          }
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName =
            p.name.toLowerCase().includes(q) ||
            p.nameBn.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q);
          if (!matchName) return false;
        }
        // Brand filter
        if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) {
          return false;
        }
        // Price filter
        if (p.discountPrice < minPrice || p.discountPrice > maxPrice) {
          return false;
        }
        // Rating filter
        if (minRating > 0 && p.rating < minRating) {
          return false;
        }
        // In stock
        if (inStockOnly && !p.inStock) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.discountPrice - b.discountPrice;
        if (sortBy === 'price-desc') return b.discountPrice - a.discountPrice;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
        return 0; // featured default
      });
  }, [
    products,
    categories,
    selectedCategorySlug,
    selectedSubcategorySlug,
    searchQuery,
    selectedBrands,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));

  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCategorySlug,
    selectedSubcategorySlug,
    searchQuery,
    selectedBrands,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly,
    sortBy,
  ]);

  const paginatedProducts = useMemo(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleToggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const handleMinPriceInput = (raw: string) => {
    setMinPriceDraft(raw);
    if (raw === '') return;
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= Math.max(0, maxPrice - 100)) {
      setMinPrice(parsed);
    }
  };

  const commitMinPriceInput = () => {
    const parsed = Math.max(0, Number(minPriceDraft) || 0);
    const clamped = Math.min(parsed, Math.max(0, maxPrice - 100));
    setMinPrice(clamped);
    setMinPriceDraft(String(clamped));
  };

  const handleMaxPriceInput = (raw: string) => {
    setMaxPriceDraft(raw);
    if (raw === '') return;
    const parsed = Number(raw);
    if (
      !Number.isNaN(parsed) &&
      parsed >= Math.min(maxCatalogPrice, minPrice + 100) &&
      parsed <= maxCatalogPrice
    ) {
      setMaxPrice(parsed);
    }
  };

  const commitMaxPriceInput = () => {
    const parsed = Math.min(maxCatalogPrice, Number(maxPriceDraft) || maxCatalogPrice);
    const clamped = Math.max(parsed, Math.min(maxCatalogPrice, minPrice + 100));
    setMaxPrice(clamped);
    setMaxPriceDraft(String(clamped));
  };

  const handleResetFilters = () => {
    setSelectedBrands([]);
    setMinPrice(0);
    setMaxPrice(maxCatalogPrice);
    setMinRating(0);
    setInStockOnly(false);
    setSearchQuery('');
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategorySlug);
  const activeSubcategoryObj = activeCategoryObj?.subcategories?.find(
    (s) => s.slug === selectedSubcategorySlug
  );

  const CATEGORY_ICON_MAP: Record<string, string> = {
    'baby-items': '/assets/aistudio/Baby_Items_ffc7a259.png',
    'mens-wear': '/assets/aistudio/Men_s_Wears_9e75fc6e.png',
    'mens-clothing': '/assets/aistudio/Men_s_Wears_9e75fc6e.png',
    'womens-wear': '/assets/aistudio/Women_s_Wears_9ed170da.png',
    'womens-clothing': '/assets/aistudio/Women_s_Wears_9ed170da.png',
    'shoes': '/assets/aistudio/Shoes_494da5ce.png',
    'watches': '/assets/aistudio/Watches_b7d600a1.png',
    'eyewear': '/assets/aistudio/Eyewear_f13a1203.png',
    'jewelry': '/assets/aistudio/Jewelry_37ad7b75.png',
    'beauty': '/assets/aistudio/Beauty_842c6d76.png',
    'beauty-care': '/assets/aistudio/Beauty_842c6d76.png',
    'bags': '/assets/aistudio/Bags_5e77568b.png',
    'stationery': '/assets/aistudio/Stationery_8ee39e84.png',
    'office-school': '/assets/aistudio/Stationery_8ee39e84.png',
    'electronics': '/assets/aistudio/Electronics_92d838a7.png',
    'home-kitchen': '/assets/aistudio/Home___Kitchen_c03301c5.png',
  };

  const activeCategoryIconUrl = (() => {
    const raw =
      activeCategoryObj?.iconUrl ||
      (activeCategoryObj?.slug ? CATEGORY_ICON_MAP[activeCategoryObj.slug] : undefined);
    return raw ? resolvePublicAssetUrl(raw) : undefined;
  })();

  return (
    <div className="bg-[#f8f9fa] dark:bg-neutral-950 min-h-screen pb-16 transition-colors duration-200">
      {/* Fixed Left Category Menu on Desktop */}
      <div className="hidden md:block fixed left-0 top-[67px] bottom-0 w-56 lg:w-60 z-30">
        <CategorySidebar
          isFixedLeft
          selectedCategorySlug={selectedCategorySlug}
          selectedSubcategorySlug={selectedSubcategorySlug}
          onSelectCategory={(slug) => {
            setSelectedCategorySlug(slug);
            setSelectedSubcategorySlug(null);
          }}
          onSelectSubcategory={(catSlug, subSlug) => {
            setSelectedCategorySlug(catSlug);
            setSelectedSubcategorySlug(subSlug);
          }}
        />
      </div>

      <div className="md:pl-56 lg:pl-60">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
          {/* Mobile All Categories Menu Toggle Button + Filters */}
          <div className="md:hidden mb-4 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileCategoryOpen(!isMobileCategoryOpen)}
                className="flex-1 flex items-center justify-between p-3 bg-white dark:bg-neutral-900 rounded-xl border border-blue-200 dark:border-neutral-800 text-blue-700 dark:text-neutral-100 font-semibold text-xs shadow-2xs cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
                  <span className="truncate">
                    {language === 'bn' ? 'সকল ক্যাটাগরি মেনু' : 'All Categories Menu'}
                  </span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    isMobileCategoryOpen ? 'rotate-90' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(true)}
                className="px-3 py-3 bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200 font-bold text-xs shadow-2xs cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                <span>{tr.filters}</span>
              </button>
            </div>

            {isMobileCategoryOpen && (
              <div>
                <CategorySidebar
                  selectedCategorySlug={selectedCategorySlug}
                  selectedSubcategorySlug={selectedSubcategorySlug}
                  onSelectCategory={(slug, hasSubcategories) => {
                    setSelectedCategorySlug(slug);
                    setSelectedSubcategorySlug(null);
                    if (!hasSubcategories) {
                      setIsMobileCategoryOpen(false);
                    }
                  }}
                  onSelectSubcategory={(catSlug, subSlug) => {
                    setSelectedCategorySlug(catSlug);
                    setSelectedSubcategorySlug(subSlug);
                    setIsMobileCategoryOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          {/* Main Product Shelf matching Home Page Menu Items */}
          <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/80 dark:border-neutral-800 p-3.5 sm:p-5 shadow-2xs space-y-4">
            {/* Shelf Header matching Home Page */}
            <div className="flex flex-wrap items-center justify-between pb-2 border-b border-blue-100 dark:border-neutral-800 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-100 flex items-center justify-center border border-blue-200 dark:border-neutral-700 p-1 shrink-0">
                  {activeCategoryIconUrl ? (
                    <img
                      src={activeCategoryIconUrl}
                      alt={activeCategoryObj?.name || 'Category'}
                      className="w-5 h-5 object-contain"
                    />
                  ) : (
                    <Layers className="w-4 h-4 text-blue-600 dark:text-neutral-900" />
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <h2 className="text-base sm:text-lg font-black text-blue-600 dark:text-neutral-100 tracking-tight">
                    {activeCategoryObj
                      ? language === 'bn'
                        ? activeCategoryObj.nameBn
                        : activeCategoryObj.name
                      : language === 'bn'
                      ? 'সকল পণ্য'
                      : 'All Products'}
                  </h2>

                  {selectedSubcategorySlug && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutral-400 font-medium">
                      <span>/</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 text-xs font-bold">
                        <span>
                          {language === 'bn'
                            ? activeSubcategoryObj?.nameBn || activeSubcategoryObj?.name || selectedSubcategorySlug
                            : activeSubcategoryObj?.name || selectedSubcategorySlug}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedSubcategorySlug(null)}
                          className="p-0.5 rounded-full hover:bg-blue-100 dark:hover:bg-neutral-700 cursor-pointer"
                          title="Clear subcategory filter"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-neutral-700 text-rose-700 dark:text-neutral-200 text-xs font-bold border border-rose-200 dark:border-neutral-700 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{language === 'bn' ? 'রিসেট' : 'Reset'}</span>
                  </button>
                )}

                {(Boolean(searchQuery.trim()) || showInlineFilters || hasActiveFilters) && (
                  <button
                    type="button"
                    onClick={() => setShowInlineFilters((prev) => !prev)}
                    className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                      showInlineFilters || hasActiveFilters
                        ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100'
                        : 'text-blue-600 dark:text-neutral-200 hover:text-white dark:hover:text-neutral-950 border-blue-400 dark:border-neutral-700 hover:bg-blue-600 dark:hover:bg-neutral-100'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{tr.filters}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={navigateToHome}
                  className="px-3.5 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-neutral-200 hover:text-white dark:hover:text-neutral-950 border border-blue-400 dark:border-neutral-700 hover:bg-blue-600 dark:hover:bg-neutral-100 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <span>{language === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Expandable Inline Price & Sort Filters */}
            {showInlineFilters && (
              <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-neutral-800">
                <div className="bg-slate-50/70 dark:bg-neutral-950/60 rounded-xl border border-slate-200 dark:border-neutral-800 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-neutral-200">
                      {tr.priceRange} (BDT ৳): <strong className="text-blue-600 dark:text-neutral-100 tabular-nums">{formatBDT(minPrice)} – {formatBDT(maxPrice)}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPricePanelExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-[11px] font-bold border border-slate-200 dark:border-neutral-700 transition-colors cursor-pointer"
                    >
                      <span>{language === 'bn' ? 'বাজেট স্লাইডার' : 'Budget Slider'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isPricePanelExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {isPricePanelExpanded && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                      {/* Left: Dual-Thumb Price Range Slider */}
                      <div className="lg:col-span-6 space-y-2">
                        <div className="relative h-7 flex items-center">
                          <div className="absolute left-0 right-0 h-2 bg-slate-200 dark:bg-neutral-800 rounded-full" />
                          <div
                            className="absolute h-2 bg-blue-600 dark:bg-neutral-200 rounded-full"
                            style={{
                              left: `${minPercent}%`,
                              width: `${Math.max(0, maxPercent - minPercent)}%`,
                            }}
                          />
                          <input
                            type="range"
                            aria-label="Minimum price"
                            min={0}
                            max={maxCatalogPrice}
                            step={50}
                            value={minPrice}
                            onChange={(e) => {
                              const val = Math.min(Number(e.target.value), maxPrice - 100);
                              setMinPrice(Math.max(0, val));
                            }}
                            className={`absolute inset-x-0 w-full pointer-events-none appearance-none bg-transparent h-2 cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white dark:[&::-webkit-slider-thumb]:bg-neutral-950 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 dark:[&::-webkit-slider-thumb]:border-neutral-100 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white dark:[&::-moz-range-thumb]:bg-neutral-950 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600 dark:[&::-moz-range-thumb]:border-neutral-100 [&::-moz-range-thumb]:shadow-md ${
                              minPercent > 90 ? 'z-30' : 'z-20'
                            }`}
                          />
                          <input
                            type="range"
                            aria-label="Maximum price"
                            min={0}
                            max={maxCatalogPrice}
                            step={50}
                            value={maxPrice}
                            onChange={(e) => {
                              const val = Math.max(Number(e.target.value), minPrice + 100);
                              setMaxPrice(Math.min(maxCatalogPrice, val));
                            }}
                            className="absolute inset-x-0 w-full pointer-events-none appearance-none bg-transparent h-2 z-20 cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600 dark:[&::-webkit-slider-thumb]:bg-neutral-100 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white dark:[&::-webkit-slider-thumb]:border-neutral-950 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-blue-600 dark:[&::-moz-range-thumb]:bg-neutral-100 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white dark:[&::-moz-range-thumb]:border-neutral-950 [&::-moz-range-thumb]:shadow-md"
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-neutral-500 font-semibold tabular-nums">
                          <span>{formatBDT(0)}</span>
                          <span>{formatBDT(Math.round(maxCatalogPrice / 2))}</span>
                          <span>{formatBDT(maxCatalogPrice)}</span>
                        </div>
                      </div>

                      {/* Middle: Exact Min / Max Price Inputs */}
                      <div className="lg:col-span-3 grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-neutral-400 mb-1">
                            {language === 'bn' ? 'সর্বনিম্ন (৳)' : 'Min (৳)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, maxPrice - 100)}
                            step={50}
                            value={minPriceDraft}
                            onChange={(e) => handleMinPriceInput(e.target.value)}
                            onBlur={commitMinPriceInput}
                            onKeyDown={(e) => e.key === 'Enter' && commitMinPriceInput()}
                            className="w-full px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-neutral-100 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 dark:text-neutral-400 mb-1">
                            {language === 'bn' ? 'সর্বোচ্চ (৳)' : 'Max (৳)'}
                          </label>
                          <input
                            type="number"
                            min={Math.min(maxCatalogPrice, minPrice + 100)}
                            max={maxCatalogPrice}
                            step={50}
                            value={maxPriceDraft}
                            onChange={(e) => handleMaxPriceInput(e.target.value)}
                            onBlur={commitMaxPriceInput}
                            onKeyDown={(e) => e.key === 'Enter' && commitMaxPriceInput()}
                            className="w-full px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-neutral-100 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300 tabular-nums"
                          />
                        </div>
                      </div>

                      {/* Right: Quick Budget Presets */}
                      <div className="lg:col-span-3 space-y-1.5">
                        <span className="block text-[10px] font-bold text-slate-500 dark:text-neutral-400">
                          {language === 'bn' ? 'দ্রুত বাজেট নির্বাচন' : 'Quick Budget'}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {budgetPresets.map((preset) => {
                            const isSelected = minPrice === preset.min && maxPrice === preset.max;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  setMinPrice(preset.min);
                                  setMaxPrice(preset.max);
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                  isSelected
                                    ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                                    : 'bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-700 border-slate-200 dark:border-neutral-700'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls Bar */}
                <div className="p-2.5 bg-slate-50/70 dark:bg-neutral-950/60 rounded-xl border border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setIsMobileFiltersOpen(true)}
                      className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-blue-700 dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'সব ফিল্টার' : 'All Filters'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setInStockOnly((prev) => !prev)}
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        inStockOnly
                          ? 'bg-emerald-50 dark:bg-neutral-100 border-emerald-300 dark:border-neutral-100 text-emerald-700 dark:text-neutral-950'
                          : 'bg-white dark:bg-neutral-800 border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {tr.inStock}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMinRating((prev) => (prev === 4 ? 0 : 4))}
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        minRating >= 4
                          ? 'bg-amber-50 dark:bg-neutral-100 border-amber-300 dark:border-neutral-100 text-amber-700 dark:text-neutral-950'
                          : 'bg-white dark:bg-neutral-800 border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-700'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200" />
                      <span>4+</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-600 dark:text-neutral-400">{tr.sortBy}</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="py-1.5 px-3 bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-neutral-100 focus:outline-none focus:border-blue-600 dark:focus:border-neutral-300"
                      >
                        <option value="featured">{tr.sortFeatured}</option>
                        <option value="price-asc">{tr.sortPriceLow}</option>
                        <option value="price-desc">{tr.sortPriceHigh}</option>
                        <option value="rating">{tr.sortTopRated}</option>
                        <option value="newest">{tr.sortNewest}</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 border border-slate-200 dark:border-neutral-700 rounded-lg p-0.5 bg-white dark:bg-neutral-800">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 rounded-md transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-blue-50 dark:bg-neutral-100 text-blue-600 dark:text-neutral-950 shadow-xs'
                          : 'text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="Grid View"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 rounded-md transition-colors ${
                        viewMode === 'list'
                          ? 'bg-blue-50 dark:bg-neutral-100 text-blue-600 dark:text-neutral-950 shadow-xs'
                          : 'text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="List View"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Product Items Display matching Home Page Shelf Grid */}
            {filteredProducts.length === 0 ? (
              <div className="p-10 text-center rounded-xl border border-slate-200 dark:border-neutral-800">
                <Search className="w-10 h-10 text-slate-300 dark:text-neutral-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800 dark:text-neutral-100">No products match your criteria</h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
                  Try widening your price range, clearing brand filters, or searching for general terms.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="mt-4 px-5 py-2 bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-xl text-xs font-semibold hover:bg-blue-700 dark:hover:bg-white transition-colors cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
                {paginatedProducts.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    sourceLocation={
                      activeCategoryObj ? `Menu · ${activeCategoryObj.name}` : 'All Products'
                    }
                    sourceLocationBn={
                      activeCategoryObj ? `মেনু · ${activeCategoryObj.nameBn}` : 'সকল পণ্য'
                    }
                    sectionId={
                      activeCategoryObj ? `section-shelf-${activeCategoryObj.slug}` : 'section-all-products'
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {paginatedProducts.map((prod) => (
                  <div key={prod.id} className="max-w-2xl">
                    <ProductCard
                      product={prod}
                      sourceLocation={
                        activeCategoryObj ? `Menu · ${activeCategoryObj.name}` : 'All Products'
                      }
                      sourceLocationBn={
                        activeCategoryObj ? `মেনু · ${activeCategoryObj.nameBn}` : 'সকল পণ্য'
                      }
                    />
                  </div>
                ))}
              </div>
            )}

          {totalPages > 1 && (
            <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-neutral-800">
              <span className="text-xs text-slate-500 dark:text-neutral-400">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredProducts.length)} of {filteredProducts.length} products
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setCurrentPage(pageNum);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-8 h-8 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      pageNum === currentPage
                        ? 'bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950'
                        : 'bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-200 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
            )}
          </section>
        </div>
      </div>

      {/* Filters Drawer (Desktop & Mobile) */}
      {isMobileFiltersOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs"
            onClick={() => setIsMobileFiltersOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-sm bg-white dark:bg-neutral-900 dark:border-l dark:border-neutral-800 shadow-2xl flex flex-col p-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-neutral-800">
                <span className="font-bold text-sm text-slate-900 dark:text-neutral-100">{tr.filters}</span>
                <button
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="p-1 text-slate-500 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-6">
                {/* Category Menu matching Menu_a1b8c5e1.jpg */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 uppercase mb-2">
                    {language === 'bn' ? 'ক্যাটাগরি মেনু' : 'Category Menu'}
                  </h4>
                  <CategorySidebar
                    selectedCategorySlug={selectedCategorySlug}
                    selectedSubcategorySlug={selectedSubcategorySlug}
                    onSelectCategory={(slug, hasSubcategories) => {
                      setSelectedCategorySlug(slug);
                      setSelectedSubcategorySlug(null);
                      if (!hasSubcategories) {
                        setIsMobileFiltersOpen(false);
                      }
                    }}
                    onSelectSubcategory={(catSlug, subSlug) => {
                      setSelectedCategorySlug(catSlug);
                      setSelectedSubcategorySlug(subSlug);
                      setIsMobileFiltersOpen(false);
                    }}
                    className="w-full border border-slate-200 dark:border-neutral-800"
                  />
                </div>

                {/* Range-Slider Price Filter (Mobile) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 uppercase tracking-wider">
                      {tr.priceRange} (BDT ৳)
                    </h4>
                    {(minPrice > 0 || maxPrice < maxCatalogPrice) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMinPrice(0);
                          setMaxPrice(maxCatalogPrice);
                        }}
                        className="text-[11px] font-bold text-blue-600 dark:text-neutral-200 hover:underline cursor-pointer"
                      >
                        {language === 'bn' ? 'রিসেট' : 'Reset'}
                      </button>
                    )}
                  </div>

                  {/* Badge */}
                  <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-neutral-800 border border-blue-100 dark:border-neutral-700 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                      {language === 'bn' ? 'বাজেট:' : 'Budget:'}
                    </span>
                    <span className="text-xs font-black text-blue-700 dark:text-neutral-100 tabular-nums">
                      {formatBDT(minPrice)} – {formatBDT(maxPrice)}
                    </span>
                  </div>

                  {/* Dual Range Track */}
                  <div className="relative h-7 flex items-center px-1">
                    <div className="absolute left-1 right-1 h-2 bg-slate-200 dark:bg-neutral-800 rounded-full" />
                    <div
                      className="absolute h-2 bg-blue-600 dark:bg-neutral-200 rounded-full"
                      style={{
                        left: `${minPercent}%`,
                        width: `${Math.max(0, maxPercent - minPercent)}%`,
                      }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={maxCatalogPrice}
                      step={100}
                      value={minPrice}
                      onChange={(e) => {
                        const val = Math.min(Number(e.target.value), maxPrice - 100);
                        setMinPrice(Math.max(0, val));
                      }}
                      className="absolute w-full pointer-events-none appearance-none bg-transparent h-2 z-20 cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white dark:[&::-webkit-slider-thumb]:bg-neutral-950 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 dark:[&::-webkit-slider-thumb]:border-neutral-100 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white dark:[&::-moz-range-thumb]:bg-neutral-950 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-blue-600 dark:[&::-moz-range-thumb]:border-neutral-100 [&::-moz-range-thumb]:shadow-md"
                    />
                    <input
                      type="range"
                      min={0}
                      max={maxCatalogPrice}
                      step={100}
                      value={maxPrice}
                      onChange={(e) => {
                        const val = Math.max(Number(e.target.value), minPrice + 100);
                        setMaxPrice(Math.min(maxCatalogPrice, val));
                      }}
                      className="absolute w-full pointer-events-none appearance-none bg-transparent h-2 z-20 cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600 dark:[&::-webkit-slider-thumb]:bg-neutral-100 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white dark:[&::-webkit-slider-thumb]:border-neutral-950 [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-blue-600 dark:[&::-moz-range-thumb]:bg-neutral-100 [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white dark:[&::-moz-range-thumb]:border-neutral-950 [&::-moz-range-thumb]:shadow-md"
                    />
                  </div>

                  {/* Preset Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {budgetPresets.map((preset) => {
                      const isSelected = minPrice === preset.min && maxPrice === preset.max;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setMinPrice(preset.min);
                            setMaxPrice(preset.max);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                            isSelected
                              ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 border-blue-600 dark:border-neutral-100 shadow-2xs'
                              : 'bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-700 border-slate-200 dark:border-neutral-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Brands */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 uppercase mb-2">Brand</h4>
                  <div className="space-y-2">
                    {allBrands.map((b) => (
                      <label key={b} className="flex items-center gap-2 text-xs text-slate-700 dark:text-neutral-300">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(b)}
                          onChange={() => handleToggleBrand(b)}
                          className="rounded text-blue-600 dark:accent-neutral-100"
                        />
                        <span>{b}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                className="w-full py-3 bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs rounded-xl hover:bg-blue-800 dark:hover:bg-white cursor-pointer"
              >
                Apply Filters ({filteredProducts.length} Results)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
