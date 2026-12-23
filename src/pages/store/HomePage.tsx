import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Flame,
  ShieldCheck,
  Truck,
  Sparkles,
  Award,
  Star,
  ChevronRight,
  Baby,
  Footprints,
  Shirt,
  Smartphone,
  Tag,
  SlidersHorizontal,
  ChevronLeft,
  X,
  Box,
  Layers,
  ArrowRight,
  BadgePercent,
  Copy,
  Check,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useShop, DEFAULT_BANNER_SLIDES, BannerSlide } from '../../context/ShopContext';
import { ProductCard } from '../../components/product/ProductCard';
import { CategorySidebar } from '../../components/layout/CategorySidebar';
import { FlashSaleCountdown } from '../../components/product/FlashSaleCountdown';
import { GetAppModal } from '../../components/modals/GetAppModal';
import { LiveChatWidget } from '../../components/common/LiveChatWidget';
import { t } from '../../data/translations';
import { formatBDT } from '../../data/bangladeshData';
import { INITIAL_PRODUCTS } from '../../data/mockData';
import { doesProductMatchCategory, doesProductMatchSubcategory } from '../../utils/categoryMatch';
import {
  isVideoSource,
  getVideoThumbnailUrl,
  getVideoEmbedUrl,
  getYouTubeEmbedUrl,
  getVimeoEmbedUrl,
  resolvePublicAssetUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

export const HomePage: React.FC = () => {
  const {
    language,
    products,
    categories,
    coupons,
    reviews,
    selectedCategorySlug,
    setSelectedCategorySlug,
    selectedSubcategorySlug,
    setSelectedSubcategorySlug,
    setActivePage,
    navigateToCategory,
    navigateToProduct,
    adminSettings,
    homeResetKey,
    openSpecialOfferPanel,
    topCategoryProducts,
    openTopCategoryPanel,
    openTopCategoryProductOrder,
  } = useShop();

  const tr = t[language];
  const [copiedCouponCode, setCopiedCouponCode] = useState<string | null>(null);
  const [reviewLightboxPhoto, setReviewLightboxPhoto] = useState<string | null>(null);

  const activePromoCoupons = coupons.filter((c) => {
    if (!c.active) return false;
    if (c.expiryDate) {
      const expMs = new Date(c.expiryDate).getTime();
      if (!Number.isNaN(expMs) && expMs < Date.now() - 86_400_000) return false;
    }
    return true;
  });

  const handleCopyCouponCode = (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCouponCode(code);
    setTimeout(() => {
      setCopiedCouponCode((prev) => (prev === code ? null : prev));
    }, 2000);
  };

  // Selected Category and Subcategory state for the view
  // null means show full Multi-Shelf & Hero Home View
  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(selectedCategorySlug || null);
  const [activeSubcategorySlug, setActiveSubcategorySlug] = useState<string | null>(selectedSubcategorySlug || null);

  // Reset to full home view whenever logo is clicked
  useEffect(() => {
    setActiveCategorySlug(null);
    setActiveSubcategorySlug(null);
    setIsMobileCategoryOpen(false);
  }, [homeResetKey]);

  useEffect(() => {
    setActiveCategorySlug(selectedCategorySlug || null);
  }, [selectedCategorySlug]);

  useEffect(() => {
    setActiveSubcategorySlug(selectedSubcategorySlug || null);
  }, [selectedSubcategorySlug]);

  // 4-Image Banner Carousel featuring Special Offer products
  const bannerSlides =
    Array.isArray(adminSettings.bannerSlides) && adminSettings.bannerSlides.length > 0
      ? adminSettings.bannerSlides
      : DEFAULT_BANNER_SLIDES;

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const [isBannerVideoMuted, setIsBannerVideoMuted] = useState(true);
  const bannerVideoRefs = useRef<Record<number, HTMLVideoElement | null>>({});

  const isSlideVideoActive = (slide?: BannerSlide | null): boolean => {
    if (!slide) return false;
    const vid = (slide.videoUrl || '').trim();
    if (!vid) return false;
    if (slide.mediaType === 'image') return false;
    return slide.mediaType === 'video' || Boolean(vid);
  };

  const getBannerEmbedPlaybackUrl = (rawUrl: string): string | null => {
    const ytEmbed = getYouTubeEmbedUrl(rawUrl);
    if (ytEmbed) {
      const vidId = ytEmbed.split('/').pop() || '';
      return `${ytEmbed}?autoplay=1&mute=1&loop=1&controls=0&playsinline=1&rel=0${vidId ? `&playlist=${vidId}` : ''}`;
    }
    const vimeoEmbed = getVimeoEmbedUrl(rawUrl);
    if (vimeoEmbed) {
      return `${vimeoEmbed}?autoplay=1&muted=1&loop=1&background=1`;
    }
    return getVideoEmbedUrl(rawUrl);
  };

  const activeBannerSlide = bannerSlides[currentSlideIndex];
  const isCurrentSlideVideo = isSlideVideoActive(activeBannerSlide);
  const isCurrentSlideDirectVideo =
    isCurrentSlideVideo &&
    Boolean(activeBannerSlide?.videoUrl && !getVideoEmbedUrl(activeBannerSlide.videoUrl));

  useEffect(() => {
    if (currentSlideIndex >= bannerSlides.length) {
      setCurrentSlideIndex(0);
    }
  }, [bannerSlides.length, currentSlideIndex]);

  useEffect(() => {
    Object.entries(bannerVideoRefs.current).forEach(([idxStr, videoEl]) => {
      if (!videoEl) return;
      const idx = Number(idxStr);
      if (idx === currentSlideIndex) {
        videoEl.muted = isBannerVideoMuted;
        void videoEl.play().catch(() => {});
      } else {
        videoEl.pause();
      }
    });
  }, [currentSlideIndex, isBannerVideoMuted, bannerSlides]);

  // Auto-slide effect (3.8s for images, 7.5s for video slides; pauses on hover or when unmuted)
  useEffect(() => {
    if (isSlidePaused || (!isBannerVideoMuted && isCurrentSlideDirectVideo) || bannerSlides.length <= 1) return;
    const delayMs = isCurrentSlideVideo ? 7500 : 3800;
    const interval = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % bannerSlides.length);
    }, delayMs);
    return () => clearInterval(interval);
  }, [isSlidePaused, isBannerVideoMuted, isCurrentSlideVideo, isCurrentSlideDirectVideo, bannerSlides.length]);

  const handlePrevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlideIndex((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length);
  };

  const handleNextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlideIndex((prev) => (prev + 1) % bannerSlides.length);
  };

  const handleBannerActionClick = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    openSpecialOfferPanel();
  };

  // Top Category Products continuous horizontal auto-scroll
  const activeTopCategoryItems = useMemo(
    () => topCategoryProducts.filter((item) => item.isActive !== false),
    [topCategoryProducts]
  );
  const topCatShouldAutoScroll = activeTopCategoryItems.length > 1;
  const topCatRepeatCount = topCatShouldAutoScroll
    ? Math.max(2, Math.ceil(15 / activeTopCategoryItems.length) + 1)
    : 1;

  const [isTopCatPaused, setIsTopCatPaused] = useState(false);
  const topCatScrollRef = useRef<HTMLDivElement | null>(null);
  const topCatFirstSetRef = useRef<HTMLDivElement | null>(null);
  const topCatSecondSetRef = useRef<HTMLDivElement | null>(null);
  const topCatVirtualScrollRef = useRef<number>(0);
  const topCatManualPauseRef = useRef<boolean>(false);
  const topCatResumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (topCatResumeTimerRef.current) {
        window.clearTimeout(topCatResumeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!topCatShouldAutoScroll || activeCategorySlug) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const container = topCatScrollRef.current;
    if (!container) return;

    let animationFrameId = 0;
    let lastTime = performance.now();
    const SCROLL_SPEED_PX_PER_SEC = 42;

    topCatVirtualScrollRef.current = container.scrollLeft;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const el = topCatScrollRef.current;
      const firstSet = topCatFirstSetRef.current;
      const secondSet = topCatSecondSetRef.current;

      if (el && firstSet && secondSet && !isTopCatPaused && !topCatManualPauseRef.current) {
        const cycleWidth = secondSet.offsetLeft - firstSet.offsetLeft;
        if (cycleWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
          if (Math.abs(el.scrollLeft - topCatVirtualScrollRef.current) > 2) {
            topCatVirtualScrollRef.current = el.scrollLeft;
          }
          topCatVirtualScrollRef.current += SCROLL_SPEED_PX_PER_SEC * dt;
          if (topCatVirtualScrollRef.current >= cycleWidth) {
            topCatVirtualScrollRef.current -= cycleWidth;
          }
          el.scrollLeft = topCatVirtualScrollRef.current;
        }
      } else if (el) {
        topCatVirtualScrollRef.current = el.scrollLeft;
      }

      animationFrameId = window.requestAnimationFrame(step);
    };

    animationFrameId = window.requestAnimationFrame(step);
    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [topCatShouldAutoScroll, activeCategorySlug, isTopCatPaused, activeTopCategoryItems.length]);

  const handleScrollTopCategories = (direction: 'left' | 'right') => {
    const el = topCatScrollRef.current;
    const firstSet = topCatFirstSetRef.current;
    const secondSet = topCatSecondSetRef.current;
    if (!el) return;

    const cycleWidth = firstSet && secondSet ? secondSet.offsetLeft - firstSet.offsetLeft : 0;
    const stepAmount = Math.max(220, Math.round(el.clientWidth * 0.45));

    if (direction === 'left' && el.scrollLeft < stepAmount && cycleWidth > 0) {
      el.scrollLeft += cycleWidth;
      topCatVirtualScrollRef.current = el.scrollLeft;
    }

    const targetLeft =
      direction === 'right' ? el.scrollLeft + stepAmount : Math.max(0, el.scrollLeft - stepAmount);

    topCatManualPauseRef.current = true;
    if (topCatResumeTimerRef.current) {
      window.clearTimeout(topCatResumeTimerRef.current);
    }

    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    topCatResumeTimerRef.current = window.setTimeout(() => {
      const currentEl = topCatScrollRef.current;
      if (currentEl) {
        if (cycleWidth > 0 && currentEl.scrollLeft >= cycleWidth) {
          currentEl.scrollLeft -= cycleWidth;
        }
        topCatVirtualScrollRef.current = currentEl.scrollLeft;
      }
      topCatManualPauseRef.current = false;
    }, 1600);
  };

  // Modals state
  const [isGetAppOpen, setIsGetAppOpen] = useState(false);
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState(false);

  // Current active category and subcategory objects
  const currentCategory = categories.find((c) => c.slug === activeCategorySlug);
  const currentSubcategory = currentCategory?.subcategories?.find(
    (s) => s.slug === activeSubcategorySlug
  );

  // Products filtered for the currently selected category view
  const categoryProducts = activeCategorySlug
    ? products.filter((p) => {
        if (p.isActive === false) return false;
        if (!doesProductMatchCategory(p, activeCategorySlug)) return false;
        if (activeSubcategorySlug) {
          return doesProductMatchSubcategory(p, activeSubcategorySlug, currentSubcategory?.name);
        }
        return true;
      })
    : [];

  // Group active products for multi-shelf home view (rows of 4 across every menu item)
  const activeProducts = products.filter((p) => p.isActive !== false);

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

  const getCategoryIconUrl = (slug?: string | null, iconUrl?: string) => {
    const raw = iconUrl || (slug ? CATEGORY_ICON_MAP[slug] : undefined);
    return raw ? resolvePublicAssetUrl(raw) : undefined;
  };

  const menuCategoryShelves = useMemo(
    () =>
      categories
        .filter((cat) => cat.isActive !== false)
        .map((cat) => ({
          category: cat,
          items: activeProducts
            .filter((p) => doesProductMatchCategory(p, cat.slug))
            .slice(0, 4),
        }))
        .filter((shelf) => shelf.items.length > 0),
    [categories, activeProducts]
  );

  // Top Category circular strip matching Attachment 2
  const topCircularCategories = [
    {
      name: 'Office Supplies',
      nameBn: 'অফিস সাপ্লাই',
      slug: 'office-school',
      priceFrom: '35৳',
      img: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=200&q=80',
    },
    {
      name: 'Winter Items',
      nameBn: 'শীতের পোশাক',
      slug: 'mens-clothing',
      priceFrom: '2৳',
      img: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=200&q=80',
    },
    {
      name: 'Phone Accessories',
      nameBn: 'ফোন সামগ্রী',
      slug: 'phone-accessories',
      priceFrom: '1৳',
      img: 'https://images.unsplash.com/photo-1586105251261-72a756497a11?w=200&q=80',
    },
    {
      name: 'Sports & Fitness',
      nameBn: 'স্পোর্টস আইটেম',
      slug: 'sports-fitness',
      priceFrom: '40৳',
      img: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=200&q=80',
    },
    {
      name: 'Entertainment',
      nameBn: 'গেমিং সামগ্রী',
      slug: 'entertainment-items',
      priceFrom: '2000৳',
      img: 'https://images.unsplash.com/photo-1612287232230-05e839e5b225?w=200&q=80',
    },
    {
      name: 'Watches & Jewelry',
      nameBn: 'ঘড়ি ও জুয়েলারি',
      slug: 'jewelry',
      priceFrom: '80৳',
      img: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=200&q=80',
    },
    {
      name: 'Automotive',
      nameBn: 'অটোমোবাইল পার্টস',
      slug: 'tools-hardware',
      priceFrom: '108৳',
      img: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=200&q=80',
    },
    {
      name: 'Groceries',
      nameBn: 'গ্রোসারি সামগ্রী',
      slug: 'home-kitchen',
      priceFrom: '110৳',
      img: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=200&q=80',
    },
    {
      name: 'Outdoor Gear',
      nameBn: 'আউটডোর ট্রাভেল',
      slug: 'sports-fitness',
      priceFrom: '620৳',
      img: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=200&q=80',
    },
    {
      name: 'Electronics',
      nameBn: 'ইলেকট্রনিক্স',
      slug: 'electronics',
      priceFrom: '45৳',
      img: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=200&q=80',
    },
  ];

  const handleSelectCategory = (slug: string, keepMobileMenuOpen = false) => {
    if (!keepMobileMenuOpen) {
      setIsMobileCategoryOpen(false);
    }
    setActiveCategorySlug(slug);
    setActiveSubcategorySlug(null);
    setSelectedCategorySlug(slug);
    setSelectedSubcategorySlug(null);
    if (!keepMobileMenuOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectSubcategory = (categorySlug: string, subcategorySlug: string) => {
    setIsMobileCategoryOpen(false);
    setActiveCategorySlug(categorySlug);
    setActiveSubcategorySlug(subcategorySlug);
    setSelectedCategorySlug(categorySlug);
    setSelectedSubcategorySlug(subcategorySlug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToAllShelves = () => {
    setActiveCategorySlug(null);
    setActiveSubcategorySlug(null);
    setSelectedCategorySlug(null);
    setSelectedSubcategorySlug(null);
  };

  return (
    <div className="bg-[#f8f9fa] dark:bg-neutral-950 min-h-screen pb-16 transition-colors duration-200">
      {/* Fixed Left Category Menu on Desktop */}
      <div className="hidden md:block fixed left-0 top-[67px] bottom-0 w-56 lg:w-60 z-30">
        <CategorySidebar
          isFixedLeft
          selectedCategorySlug={activeCategorySlug}
          selectedSubcategorySlug={activeSubcategorySlug}
          resetSignal={homeResetKey}
          onOpenGetApp={() => setIsGetAppOpen(true)}
          onOpenLiveChat={() => setIsLiveChatOpen(true)}
          onSelectCategory={handleSelectCategory}
          onSelectSubcategory={handleSelectSubcategory}
        />
      </div>

      {/* Main Content Area shifted right of Fixed Left Menu */}
      <div className="md:pl-56 lg:pl-60">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 pt-3 sm:pt-5">
          {/* Mobile Category Toggle Button */}
        <div className="md:hidden mb-3">
          <button
            type="button"
            onClick={() => setIsMobileCategoryOpen(!isMobileCategoryOpen)}
            className="w-full flex items-center justify-between p-3 bg-white dark:bg-neutral-900 rounded-xl border border-blue-200 dark:border-neutral-800 text-blue-700 dark:text-neutral-100 font-semibold text-xs shadow-2xs cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-neutral-200 shrink-0" />
              <span className="truncate">
                {language === 'bn' ? 'সকল ক্যাটাগরি মেনু' : 'All Categories Menu'}
              </span>
              {currentCategory && (
                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 border border-blue-200/80 dark:border-neutral-700 text-[10px] font-bold truncate">
                  {language === 'bn' ? currentCategory.nameBn : currentCategory.name}
                </span>
              )}
            </div>
            <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isMobileCategoryOpen ? 'rotate-90' : ''}`} />
          </button>

          {isMobileCategoryOpen && (
            <div className="mt-2">
              <CategorySidebar
                selectedCategorySlug={activeCategorySlug}
                selectedSubcategorySlug={activeSubcategorySlug}
                resetSignal={homeResetKey}
                onOpenGetApp={() => {
                  setIsMobileCategoryOpen(false);
                  setIsGetAppOpen(true);
                }}
                onOpenLiveChat={() => {
                  setIsMobileCategoryOpen(false);
                  setIsLiveChatOpen(true);
                }}
                onSelectCategory={(slug, hasSubcategories) => {
                  handleSelectCategory(slug, Boolean(hasSubcategories));
                }}
                onSelectSubcategory={(catSlug, subSlug) => {
                  setIsMobileCategoryOpen(false);
                  handleSelectSubcategory(catSlug, subSlug);
                }}
              />
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="min-w-0 space-y-5 sm:space-y-6">
            {/* VIEW A: Category Selected View matching Home Page Menu Shelf layout */}
            {activeCategorySlug && currentCategory ? (
              <section
                id="section-category-view"
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/80 dark:border-neutral-800 p-3.5 sm:p-5 shadow-2xs"
              >
                {/* Shelf Header matching Home Page menu shelves */}
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-blue-100 dark:border-neutral-800 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-100 flex items-center justify-center border border-blue-200 dark:border-neutral-700 p-1 shrink-0">
                      {getCategoryIconUrl(currentCategory.slug, currentCategory.iconUrl) ? (
                        <img
                          src={getCategoryIconUrl(currentCategory.slug, currentCategory.iconUrl)}
                          alt={currentCategory.name}
                          className="w-5 h-5 object-contain"
                        />
                      ) : (
                        <Layers className="w-4 h-4 text-blue-600 dark:text-neutral-900" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <h2 className="text-base sm:text-lg font-black text-blue-600 dark:text-neutral-100 tracking-tight">
                        {language === 'bn' ? currentCategory.nameBn : currentCategory.name}
                      </h2>
                      {activeSubcategorySlug && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-neutral-400 font-medium">
                          <span>/</span>
                          <span className="text-blue-600 dark:text-neutral-100 font-bold bg-blue-50 dark:bg-neutral-800 px-2 py-0.5 rounded-md border border-blue-200 dark:border-neutral-700">
                            {language === 'bn'
                              ? currentSubcategory?.nameBn || currentSubcategory?.name || activeSubcategorySlug
                              : currentSubcategory?.name || activeSubcategorySlug}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSubcategorySlug(null);
                              setSelectedSubcategorySlug(null);
                            }}
                            className="p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-400 dark:text-neutral-300 cursor-pointer"
                            title="Clear subcategory filter"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleBackToAllShelves}
                    className="px-3.5 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-neutral-200 hover:text-white dark:hover:text-neutral-950 border border-blue-400 dark:border-neutral-700 hover:bg-blue-600 dark:hover:bg-neutral-100 transition-all flex items-center gap-1 cursor-pointer shadow-2xs shrink-0"
                  >
                    <span>{language === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 4-Column Product Grid matching Home Page Shelves */}
                {categoryProducts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
                    {categoryProducts.map((prod) => (
                      <ProductCard
                        key={prod.id}
                        product={prod}
                        sourceLocation={`Home Page · ${currentCategory.name}`}
                        sourceLocationBn={`হোম পেজ · ${currentCategory.nameBn}`}
                        sectionId="section-category-view"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 dark:border-neutral-800 p-10 text-center">
                    <p className="text-sm font-semibold text-slate-600 dark:text-neutral-300">
                      {language === 'bn' ? 'এই সাব-ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি।' : 'No products found in this subcategory.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSubcategorySlug(null);
                        setSelectedSubcategorySlug(null);
                      }}
                      className="mt-3 px-4 py-2 bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-xl text-xs font-semibold hover:bg-blue-700 dark:hover:bg-white cursor-pointer"
                    >
                      {language === 'bn' ? 'সকল পণ্য দেখুন' : 'Show All Items'}
                    </button>
                  </div>
                )}
              </section>
            ) : (
              /* VIEW B: Multi-Shelf & Hero Home View (Matching Attachment 2) */
              <>
                {/* 1. Promotional Hero Banner - Compact 4-Image Auto-Sliding Carousel featuring Special Offers */}
                <div
                  onMouseEnter={() => setIsSlidePaused(true)}
                  onMouseLeave={() => setIsSlidePaused(false)}
                  className="w-full relative overflow-hidden rounded-2xl shadow-xs border border-blue-200/80 dark:border-neutral-800 bg-slate-950 dark:bg-neutral-900 group h-36 sm:h-44 md:h-52 lg:h-56"
                >
                  {/* Sliding Media (Images & Videos without overlay text) */}
                  {bannerSlides.map((slide, idx) => {
                    const isActive = idx === currentSlideIndex;
                    const showVideo = isSlideVideoActive(slide);
                    const rawVideoUrl = (slide.videoUrl || '').trim();
                    const embedUrl = showVideo ? getBannerEmbedPlaybackUrl(rawVideoUrl) : null;
                    const fallbackPoster =
                      slide.imageUrl ||
                      (rawVideoUrl ? getVideoThumbnailUrl(rawVideoUrl) || '' : '') ||
                      DEFAULT_BANNER_SLIDES[0]?.imageUrl ||
                      '';

                    return (
                      <div
                        key={slide.id || idx}
                        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                          isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                        }`}
                      >
                        {showVideo ? (
                          embedUrl ? (
                            <>
                              {fallbackPoster && (
                                <img
                                  src={fallbackPoster}
                                  alt={slide.title || 'Special Offer Banner'}
                                  className="w-full h-full object-cover object-center"
                                />
                              )}
                              {isActive && (
                                <iframe
                                  src={embedUrl}
                                  title={slide.title || `Banner Video Slide ${idx + 1}`}
                                  className="absolute inset-0 w-full h-full border-0"
                                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                  allowFullScreen
                                />
                              )}
                            </>
                          ) : (
                            <video
                              ref={(el) => {
                                bannerVideoRefs.current[idx] = el;
                              }}
                              src={rawVideoUrl}
                              poster={fallbackPoster || undefined}
                              autoPlay={isActive}
                              muted={isBannerVideoMuted}
                              loop
                              playsInline
                              className="w-full h-full object-cover object-center"
                            />
                          )
                        ) : (
                          <img
                            src={slide.imageUrl}
                            alt={slide.title || 'Special Offer Banner'}
                            className="w-full h-full object-cover object-center transform scale-100 group-hover:scale-[1.01] transition-transform duration-700"
                          />
                        )}
                      </div>
                    );
                  })}

                  {/* Action Button - Positioned at Bottom Left */}
                  <div className="absolute bottom-3 sm:bottom-4 md:bottom-5 left-3 sm:left-4 md:left-6 z-20">
                    <button
                      id="section-banner-offer-button"
                      type="button"
                      onClick={handleBannerActionClick}
                      className="px-4 py-2 sm:px-5 sm:py-2.5 bg-blue-600 dark:bg-neutral-100 hover:bg-blue-700 dark:hover:bg-white active:scale-95 text-white dark:text-neutral-950 font-extrabold text-[11px] sm:text-xs md:text-sm rounded-xl shadow-lg hover:shadow-blue-500/40 dark:hover:shadow-none transition-all flex items-center gap-2 cursor-pointer border border-blue-400/50 dark:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-neutral-300"
                    >
                      <BadgePercent className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-white dark:text-neutral-950 shrink-0 stroke-[2.2]" aria-hidden="true" />
                      <span>
                        {language === 'bn'
                          ? (adminSettings.heroBannerButtonTextBn === 'স্পেশাল অফার কালেকশনস'
                              ? 'অফার কালেকশনস'
                              : adminSettings.heroBannerButtonTextBn || 'অফার কালেকশনস')
                          : (adminSettings.heroBannerButtonText === 'Special Offer Collections'
                              ? 'Offer Collections'
                              : adminSettings.heroBannerButtonText || 'Offer Collections')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5" />
                    </button>
                  </div>

                  {/* Manual Arrow Controls (Prev / Next) */}
                  {bannerSlides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevSlide}
                        aria-label="Previous Slide"
                        className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-950/40 dark:bg-neutral-950/75 hover:bg-blue-600/90 dark:hover:bg-neutral-100 text-white dark:hover:text-neutral-950 backdrop-blur-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/20"
                      >
                        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={handleNextSlide}
                        aria-label="Next Slide"
                        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-950/40 dark:bg-neutral-950/75 hover:bg-blue-600/90 dark:hover:bg-neutral-100 text-white dark:hover:text-neutral-950 backdrop-blur-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer border border-white/20"
                      >
                        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </>
                  )}

                  {/* Bottom-Right Controls: Mute/Unmute (for video slides) + Dot Indicators */}
                  {(isCurrentSlideDirectVideo || bannerSlides.length > 1) && (
                    <div className="absolute bottom-2.5 right-3 sm:right-6 z-20 flex items-center gap-2">
                      {isCurrentSlideDirectVideo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsBannerVideoMuted((prev) => !prev);
                          }}
                          aria-label={isBannerVideoMuted ? 'Unmute banner video' : 'Mute banner video'}
                          title={isBannerVideoMuted ? 'Unmute video' : 'Mute video'}
                          className="w-7 h-7 rounded-full bg-slate-950/60 dark:bg-neutral-950/80 hover:bg-blue-600 dark:hover:bg-neutral-100 text-white dark:hover:text-neutral-950 backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer border border-white/15"
                        >
                          {isBannerVideoMuted ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      {bannerSlides.length > 1 && (
                        <div className="flex items-center gap-1.5 bg-slate-950/50 dark:bg-neutral-950/75 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/10">
                          {bannerSlides.map((_, dotIdx) => (
                            <button
                              key={dotIdx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCurrentSlideIndex(dotIdx);
                              }}
                              className={`h-1.5 transition-all rounded-full cursor-pointer ${
                                dotIdx === currentSlideIndex
                                  ? 'w-5 bg-blue-500 dark:bg-neutral-100'
                                  : 'w-1.5 bg-white/50 hover:bg-white'
                              }`}
                              aria-label={`Go to slide ${dotIdx + 1}`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Top Category Product Panel matching Attachment Top_Category_Products_9e7f4c10.jpg */}
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 p-4 sm:p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-3.5 gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-800 flex items-center justify-center border border-blue-200 dark:border-neutral-700 p-1 shrink-0">
                        <Layers className="w-5 h-5 text-blue-600 dark:text-neutral-100 stroke-[2.5]" />
                      </div>
                      <h2 className="text-base sm:text-lg font-black text-blue-600 dark:text-neutral-100 tracking-tight">
                        {language === 'bn' ? 'টপ ক্যাটাগরি প্রোডাক্ট' : 'Top Category Product'}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      {topCatShouldAutoScroll && (
                        <div className="hidden sm:flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleScrollTopCategories('left')}
                            aria-label={language === 'bn' ? 'বামে স্ক্রল করুন' : 'Scroll top categories left'}
                            className="w-7 h-7 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-700 hover:text-blue-600 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleScrollTopCategories('right')}
                            aria-label={language === 'bn' ? 'ডানে স্ক্রল করুন' : 'Scroll top categories right'}
                            className="w-7 h-7 rounded-full border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-blue-50 dark:hover:bg-neutral-700 hover:text-blue-600 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={openTopCategoryPanel}
                        className="px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full border border-blue-500 dark:border-neutral-700 text-blue-600 dark:text-neutral-200 hover:bg-blue-50 dark:hover:bg-neutral-800 dark:hover:text-white active:scale-95 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
                      >
                        <span>{language === 'bn' ? 'আরও দেখুন' : 'View More'}</span>
                        <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  <div
                    className="relative"
                    onMouseEnter={() => setIsTopCatPaused(true)}
                    onMouseLeave={() => setIsTopCatPaused(false)}
                    onFocusCapture={() => setIsTopCatPaused(true)}
                    onBlurCapture={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setIsTopCatPaused(false);
                      }
                    }}
                    onTouchStart={() => setIsTopCatPaused(true)}
                    onTouchEnd={() => setIsTopCatPaused(false)}
                  >
                    <div
                      ref={topCatScrollRef}
                      id="section-top-category-products"
                      className="flex items-center gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar pb-1"
                    >
                      {Array.from({ length: topCatRepeatCount }).map((_, copyIdx) => (
                        <div
                          key={`top-cat-track-${copyIdx}`}
                          ref={
                            copyIdx === 0
                              ? topCatFirstSetRef
                              : copyIdx === 1
                              ? topCatSecondSetRef
                              : undefined
                          }
                          aria-hidden={copyIdx > 0 ? true : undefined}
                          className="flex items-center gap-3.5 sm:gap-4 shrink-0"
                        >
                          {activeTopCategoryItems.map((item) => {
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
                              <button
                                key={`${copyIdx}-${item.id}`}
                                id={copyIdx === 0 ? `top-cat-home-item-${item.id}` : undefined}
                                tabIndex={copyIdx > 0 ? -1 : undefined}
                                type="button"
                                onClick={() =>
                                  openTopCategoryProductOrder(
                                    item,
                                    'Home Page · Top Category Product',
                                    'হোম পেজ · টপ ক্যাটাগরি প্রোডাক্ট',
                                    `top-cat-home-item-${item.id}`
                                  )
                                }
                                className="group flex flex-col items-center text-center shrink-0 w-18 sm:w-20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
                                title={
                                  language === 'bn'
                                    ? `${item.nameBn || item.name} এর অর্ডার প্যানেল খুলুন`
                                    : `Open Order Panel for ${item.name}`
                                }
                              >
                                <div className="relative w-14 sm:w-16 h-14 sm:h-16 rounded-full overflow-hidden border-2 border-blue-400 dark:border-neutral-600 p-0.5 group-hover:border-blue-600 dark:group-hover:border-neutral-200 transition-colors shadow-2xs bg-white dark:bg-neutral-800">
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
                                          if (!applyGoogleDriveImageFallback(e.currentTarget, mediaSrc)) {
                                            e.currentTarget.src =
                                              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80';
                                          }
                                        }}
                                      />
                                    );
                                  })()}
                                </div>

                                {/* Price badge pill matching the attachment (e.g. ৳ 550) */}
                                <span className="mt-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-extrabold text-[10px] sm:text-[11px] tabular-nums shadow-xs leading-none">
                                  ৳ {item.price}
                                </span>

                                <span className="mt-1 text-[11px] font-medium text-slate-700 dark:text-neutral-200 truncate w-full group-hover:text-blue-600 dark:group-hover:text-white transition-colors">
                                  {language === 'bn' ? item.nameBn : item.name}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400 dark:text-neutral-500 truncate w-full tabular-nums">
                                  {itemSku}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3+. Category Shelves for every menu item */}
                {menuCategoryShelves.map(({ category, items }) => {
                  const shelfIconUrl = getCategoryIconUrl(category.slug, category.iconUrl);
                  return (
                    <section
                      key={category.id}
                      id={`section-shelf-${category.slug}`}
                      className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/80 dark:border-neutral-800 p-3.5 sm:p-5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between mb-4 pb-2 border-b border-blue-100 dark:border-neutral-800">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-neutral-100 flex items-center justify-center border border-blue-200 dark:border-neutral-700 p-1">
                            {shelfIconUrl ? (
                              <img
                                src={shelfIconUrl}
                                alt={category.name}
                                className="w-5 h-5 object-contain"
                              />
                            ) : (
                              <Layers className="w-4 h-4 text-blue-600 dark:text-neutral-900" />
                            )}
                          </div>
                          <h2 className="text-base sm:text-lg font-black text-blue-600 dark:text-neutral-100 tracking-tight">
                            {language === 'bn' ? category.nameBn : category.name}
                          </h2>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectCategory(category.slug)}
                          className="px-3.5 py-1 rounded-full text-xs font-semibold text-blue-600 dark:text-neutral-200 hover:text-white dark:hover:text-neutral-950 border border-blue-400 dark:border-neutral-700 hover:bg-blue-600 dark:hover:bg-neutral-100 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <span>{language === 'bn' ? 'আরও দেখুন' : 'View More'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
                        {items.map((prod) => (
                          <ProductCard
                            key={prod.id}
                            product={prod}
                            sourceLocation={`Home Page · ${category.name}`}
                            sourceLocationBn={`হোম পেজ · ${category.nameBn}`}
                            sectionId={`section-shelf-${category.slug}`}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </>
            )}

            {/* 8. Bangladesh Trust & Sourcing Pillars */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/80 dark:border-neutral-800 shadow-2xs">
              <div className="flex items-center gap-3 p-2">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 dark:border dark:border-neutral-700 flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-neutral-100">{tr.fastDelivery}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">Dhaka 24-48h · 64 Districts</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-neutral-800 text-emerald-600 dark:text-neutral-100 dark:border dark:border-neutral-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-neutral-100">{tr.cashOnDelivery}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">Pay after parcel check</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-neutral-800 text-sky-600 dark:text-neutral-100 dark:border dark:border-neutral-700 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-neutral-100">{tr.authenticGuarantee}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">100% Genuine Origin</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-neutral-800 text-amber-600 dark:text-neutral-100 dark:border dark:border-neutral-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-neutral-100">{tr.easyReturn}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    {language === 'bn' ? '৩ দিনের ঝামেলামুক্ত এক্সচেঞ্জ' : '3 Days Hassle-free Exchange'}
                  </p>
                </div>
              </div>
            </section>

            {/* 9. Promotional Coupon Banner (synced with Admin Promotional Vouchers & Coupons) */}
            {activePromoCoupons.length > 0 && (
              <section className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-sky-600 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800 dark:border dark:border-neutral-800 text-white shadow-md shadow-blue-600/20 dark:shadow-none space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 dark:border dark:border-neutral-700 flex items-center justify-center shrink-0 shadow-xs">
                      <Tag className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold dark:text-neutral-100">
                        {language === 'bn'
                          ? 'রাসা শপ প্রোমোশনাল ভাউচার ও ডিসকাউন্ট কুপন'
                          : 'RaSa Shop Promotional Vouchers & Coupons'}
                      </h3>
                      <p className="text-xs text-blue-100 dark:text-neutral-400 mt-0.5">
                        {language === 'bn'
                          ? 'যেকোনো কুপন কোডে ক্লিক করে কপি করুন এবং কার্ট বা চেকআউটে ব্যবহার করুন।'
                          : 'Click any active promo code below to copy and apply at checkout.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActivePage('products');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-5 py-2.5 bg-white dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 font-bold text-xs rounded-xl hover:bg-blue-50 dark:hover:bg-white transition-colors shadow-2xs shrink-0 cursor-pointer self-start md:self-auto"
                  >
                    {language === 'bn' ? 'অফারটি নিন' : 'Shop Collections'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {activePromoCoupons.map((coupon) => {
                    const isCopied = copiedCouponCode === coupon.code;
                    return (
                      <button
                        key={coupon.code}
                        type="button"
                        onClick={() => handleCopyCouponCode(coupon.code)}
                        className="p-3 rounded-xl bg-white/12 hover:bg-white/20 dark:bg-neutral-800/80 dark:hover:bg-neutral-800 border border-white/20 dark:border-neutral-700 text-left transition-all cursor-pointer flex flex-col justify-between gap-2"
                        title={`Copy promo code ${coupon.code}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-extrabold text-xs px-2 py-0.5 rounded-md bg-white text-blue-700 dark:bg-neutral-100 dark:text-neutral-950 shrink-0">
                              {coupon.code}
                            </span>
                            <span className="text-xs font-extrabold text-white dark:text-neutral-100 tabular-nums truncate">
                              {coupon.discountType === 'percentage'
                                ? `${coupon.value}% OFF`
                                : `${formatBDT(coupon.value)} OFF`}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/15 dark:bg-neutral-700 text-white dark:text-neutral-100 shrink-0">
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>{language === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{language === 'bn' ? 'কপি' : 'Copy'}</span>
                              </>
                            )}
                          </span>
                        </div>

                        <p className="text-[11px] text-blue-50 dark:text-neutral-300 line-clamp-1">
                          {language === 'bn' ? coupon.descriptionBn || coupon.description : coupon.description}
                        </p>

                        <div className="flex items-center justify-between text-[10px] text-blue-100/90 dark:text-neutral-400 tabular-nums">
                          <span>
                            {language === 'bn' ? 'সর্বনিম্ন:' : 'Min:'} {formatBDT(coupon.minOrder)}
                            {coupon.maxDiscount ? ` · Cap ${formatBDT(coupon.maxDiscount)}` : ''}
                          </span>
                          <span>
                            {language === 'bn' ? 'মেয়াদ:' : 'Exp:'} {coupon.expiryDate}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 10. Customer Reviews Across Bangladesh */}
            {reviews.length > 0 && (
            <section className="bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/80 dark:border-neutral-800 p-5 shadow-2xs">
              <div className="mb-4">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-neutral-100">
                  {language === 'bn' ? 'রাসা শপ গ্রাহকদের বাস্তব অভিজ্ঞতা ও রিভিউ' : 'RaSa Shop Verified Customer Reviews'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Verified buyers from Dhaka, Chittagong, Sylhet and Rajshahi
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {reviews.slice(0, 4).map((rev) => {
                  const activeProduct = products.find(
                    (p) => p.id === rev.productId || p.slug === rev.productId
                  );
                  const fallbackProduct = INITIAL_PRODUCTS.find(
                    (p) => p.id === rev.productId || p.slug === rev.productId
                  );
                  const productCode =
                    activeProduct?.sku || fallbackProduct?.sku || rev.productId;
                  const reviewPhotos = (rev.photos || []).filter(Boolean);

                  return (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-200/70 dark:border-neutral-700 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1 text-amber-500 dark:text-neutral-200">
                            {[...Array(rev.rating)].map((_, i) => (
                              <Star
                                key={i}
                                className="w-3 h-3 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200"
                              />
                            ))}
                          </div>
                          {productCode && (
                            <button
                              type="button"
                              onClick={() => {
                                if (activeProduct?.slug) {
                                  navigateToProduct(activeProduct.slug);
                                }
                              }}
                              disabled={!activeProduct?.slug}
                              title={
                                activeProduct
                                  ? `${activeProduct.name} (${productCode})`
                                  : productCode
                              }
                              className={`text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 truncate max-w-[115px] ${
                                activeProduct?.slug
                                  ? 'hover:border-blue-400 hover:text-blue-600 dark:hover:text-white cursor-pointer transition-colors'
                                  : 'cursor-default'
                              }`}
                            >
                              {productCode}
                            </button>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-700 dark:text-neutral-300 leading-relaxed italic line-clamp-3">
                          &ldquo;{rev.comment}&rdquo;
                        </p>

                        {reviewPhotos.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            {reviewPhotos.slice(0, 3).map((photoUrl, pIdx) => {
                              const resolvedPhoto = normalizeProductImageUrl(photoUrl);
                              return (
                                <button
                                  key={pIdx}
                                  type="button"
                                  onClick={() => setReviewLightboxPhoto(resolvedPhoto)}
                                  className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:scale-105 transition-transform cursor-pointer shrink-0"
                                  title="View customer photo"
                                >
                                  <img
                                    src={resolvedPhoto}
                                    alt={`Customer review ${pIdx + 1}`}
                                    onError={(e) =>
                                      applyGoogleDriveImageFallback(e.currentTarget, resolvedPhoto)
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              );
                            })}
                            {reviewPhotos.length > 3 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewLightboxPhoto(normalizeProductImageUrl(reviewPhotos[3]))
                                }
                                className="w-12 h-12 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] font-bold text-slate-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
                              >
                                +{reviewPhotos.length - 3}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-neutral-700 flex items-center justify-between text-[10px]">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-neutral-100 block">
                            {rev.userName}
                          </span>
                          <span className="text-slate-500 dark:text-neutral-400">{rev.city}</span>
                        </div>
                        {rev.verifiedBuyer && (
                          <span className="text-emerald-700 dark:text-neutral-200 font-semibold bg-emerald-50 dark:bg-neutral-900 px-1.5 py-0.5 rounded border border-emerald-200/60 dark:border-neutral-700">
                            Verified
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
            )}
          </div>
        </div>
      </div>

      {/* Review Photo Lightbox */}
      {reviewLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReviewLightboxPhoto(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white dark:bg-neutral-900 rounded-2xl p-2 shadow-2xl border border-slate-200 dark:border-neutral-700"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setReviewLightboxPhoto(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
              aria-label="Close photo preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={reviewLightboxPhoto}
              alt="Customer review photo"
              onError={(e) => applyGoogleDriveImageFallback(e.currentTarget, reviewLightboxPhoto)}
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* Get App Modal */}
      <GetAppModal isOpen={isGetAppOpen} onClose={() => setIsGetAppOpen(false)} />

      {/* Live Chat Widget with floating chat bubble matching screenshot */}
      <LiveChatWidget isOpen={isLiveChatOpen} onToggle={() => setIsLiveChatOpen(!isLiveChatOpen)} />
    </div>
  );
};
