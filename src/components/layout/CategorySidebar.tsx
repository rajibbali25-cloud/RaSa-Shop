import React, { useState, useEffect, useRef } from 'react';
import {
  Footprints,
  ShoppingBag,
  Gem,
  Sparkles,
  Shirt,
  Heart,
  Baby,
  Glasses,
  BookOpen,
  Smartphone,
  Dumbbell,
  Gamepad2,
  ChevronRight,
  ChevronDown,
  Download,
  Headphones,
  Laptop,
  Home,
  Wrench,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { Category } from '../../types';
import { resolvePublicAssetUrl, sanitizeAppUrl } from '../../utils';

interface CategorySidebarProps {
  onOpenGetApp?: () => void;
  onOpenLiveChat?: () => void;
  selectedCategorySlug?: string | null;
  selectedSubcategorySlug?: string | null;
  onSelectCategory?: (slug: string, hasSubcategories?: boolean) => void;
  onSelectSubcategory?: (categorySlug: string, subcategorySlug: string) => void;
  className?: string;
  hideFooter?: boolean;
  isFixedLeft?: boolean;
  resetSignal?: number;
}

const CATEGORY_ICONS: Record<string, string> = {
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

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  onOpenGetApp,
  onOpenLiveChat,
  selectedCategorySlug,
  selectedSubcategorySlug,
  onSelectCategory,
  onSelectSubcategory,
  className = '',
  hideFooter = false,
  isFixedLeft = false,
  resetSignal,
}) => {
  const {
    categories,
    language,
    navigateToCategory,
    navigateToSubcategory,
    lastProductNavigationOrigin,
    openGetApp,
    openLiveChat,
    activePage,
    setActivePage,
    adminSettings,
  } = useShop();

  const safeGetAppUrl = sanitizeAppUrl(adminSettings.getAppUrl);

  const handleOpenGetApp = () => {
    if (onOpenGetApp) {
      onOpenGetApp();
    } else {
      openGetApp();
    }
  };

  const handleOpenLiveChat = () => {
    if (onOpenLiveChat) {
      onOpenLiveChat();
    } else {
      openLiveChat();
    }
  };

  // Manage expanded category and active subcategory state
  const [expandedCategory, setExpandedCategory] = useState<string | null>(
    selectedCategorySlug || lastProductNavigationOrigin?.categorySlug || null
  );
  const [activeSubSlug, setActiveSubSlug] = useState<string | null>(
    selectedSubcategorySlug || lastProductNavigationOrigin?.subcategorySlug || null
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const prevResetSignalRef = useRef<number | undefined>(resetSignal);

  // Sync expanded category when selectedCategorySlug changes
  useEffect(() => {
    if (selectedCategorySlug !== undefined) {
      setExpandedCategory(selectedCategorySlug);
    }
  }, [selectedCategorySlug]);

  // Sync active subcategory when selectedSubcategorySlug changes
  useEffect(() => {
    if (selectedSubcategorySlug !== undefined) {
      setActiveSubSlug(selectedSubcategorySlug);
    }
  }, [selectedSubcategorySlug]);

  // Sync expanded category/subcategory when returning from product detail page
  useEffect(() => {
    if (lastProductNavigationOrigin?.categorySlug) {
      setExpandedCategory(lastProductNavigationOrigin.categorySlug);
    }
    if (lastProductNavigationOrigin?.subcategorySlug) {
      setActiveSubSlug(lastProductNavigationOrigin.subcategorySlug);
    }
  }, [lastProductNavigationOrigin]);

  // Keep menu in its clean default state when website logo resets home view
  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== prevResetSignalRef.current) {
      prevResetSignalRef.current = resetSignal;
      setExpandedCategory(null);
      setActiveSubSlug(null);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [resetSignal]);

  const renderCategoryIcon = (category: Category) => {
    const iconPath = resolvePublicAssetUrl(category.iconUrl || CATEGORY_ICONS[category.slug]);
    if (iconPath) {
      return (
        <img
          src={iconPath}
          alt={category.name}
          className="w-5 h-5 object-contain shrink-0 group-hover:scale-110 transition-transform"
          loading="lazy"
        />
      );
    }

    return <Sparkles className="w-5 h-5 text-blue-600 dark:text-neutral-300 group-hover:scale-110 transition-transform" />;
  };

  const handleCategoryClick = (category: Category) => {
    const activeSubs = (category.subcategories || []).filter((s) => s.isActive !== false);
    const hasSubcategories = activeSubs.length > 0;

    if (hasSubcategories) {
      const isCurrentlyExpanded = expandedCategory === category.slug;
      const shouldCollapse = isCurrentlyExpanded && !activeSubSlug;
      setExpandedCategory(shouldCollapse ? null : category.slug);
      setActiveSubSlug(null);
    } else {
      setExpandedCategory(category.slug);
      setActiveSubSlug(null);
    }

    if (onSelectCategory) {
      onSelectCategory(category.slug, hasSubcategories);
    } else {
      navigateToCategory(category.slug);
    }
  };

  const handleSubcategoryClick = (categorySlug: string, subcategorySlug: string) => {
    setExpandedCategory(categorySlug);
    setActiveSubSlug(subcategorySlug);

    if (onSelectSubcategory) {
      onSelectSubcategory(categorySlug, subcategorySlug);
    } else {
      navigateToSubcategory(categorySlug, subcategorySlug);
    }
  };

  return (
    <aside
      className={
        isFixedLeft
          ? `w-[calc(100%-0.5rem)] h-[calc(100%-0.5rem)] m-1 bg-white dark:bg-neutral-900 rounded-2xl border-2 border-blue-600 dark:border-neutral-800 shadow-xs flex flex-col overflow-hidden transition-colors ${className}`
          : `w-full md:w-56 lg:w-60 bg-white dark:bg-neutral-900 rounded-2xl border-2 border-blue-600 dark:border-neutral-800 shadow-xs flex flex-col shrink-0 overflow-hidden transition-colors ${className}`
      }
    >
      {/* Scrollable Category List */}
      <div
        ref={scrollContainerRef}
        className={
          isFixedLeft
            ? 'flex-1 overflow-y-auto divide-y divide-blue-100/80 dark:divide-neutral-800 py-1 custom-sidebar-scroll'
            : 'overflow-y-auto max-h-[340px] sm:max-h-[440px] md:max-h-[560px] divide-y divide-blue-100/80 dark:divide-neutral-800 py-1 custom-sidebar-scroll'
        }
      >
        {categories
          .filter((category) => category.isActive !== false)
          .map((category) => {
          const isSelected = selectedCategorySlug === category.slug;
          const isExpanded = expandedCategory === category.slug;
          const isActiveMenu = isSelected || isExpanded;
          const activeSubcategories = (category.subcategories || []).filter(
            (s) => s.isActive !== false
          );
          const hasSubcategories = activeSubcategories.length > 0;

          return (
            <div key={category.id} id={`menu-cat-container-${category.slug}`} className="relative py-0.5">
              {/* Category Row */}
              <button
                type="button"
                id={`menu-cat-${category.slug}`}
                onClick={() => handleCategoryClick(category)}
                className={`w-[calc(100%-0.75rem)] mx-1.5 flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all group cursor-pointer bg-white dark:bg-neutral-900 ${
                  isActiveMenu
                    ? 'border-2 border-blue-600 dark:border-neutral-200 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 font-semibold shadow-2xs'
                    : 'border-2 border-transparent text-black dark:text-neutral-200 hover:bg-blue-50/50 dark:hover:bg-neutral-800/70'
                }`}
                title={
                  hasSubcategories
                    ? isExpanded
                      ? language === 'bn' ? 'সাব-ক্যাটাগরি বন্ধ করুন' : 'Collapse subcategories'
                      : language === 'bn' ? 'সাব-মেনু ও পণ্য দেখুন' : 'View products & subcategories'
                    : language === 'bn' ? 'সকল পণ্য দেখুন' : 'View products'
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-6 h-6 flex items-center justify-center shrink-0 dark:bg-neutral-100 dark:rounded-md dark:p-0.5">
                    {renderCategoryIcon(category)}
                  </div>
                  <span
                    className={`text-xs font-semibold truncate ${
                      isActiveMenu ? 'text-blue-600 dark:text-neutral-100' : 'text-black dark:text-neutral-200'
                    }`}
                  >
                    {language === 'bn' ? category.nameBn : category.name}
                  </span>
                </div>

                {/* Arrow icon */}
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 shrink-0 stroke-[2.5] text-blue-600 dark:text-neutral-100" />
                ) : (
                  <ChevronRight className="w-4 h-4 transition-colors shrink-0 stroke-[2.5] text-blue-600 dark:text-neutral-400 group-hover:dark:text-neutral-100" />
                )}
              </button>

              {/* Accordion Subcategories List */}
              {isExpanded && hasSubcategories && (
                <div className="bg-white dark:bg-neutral-950/60 py-1.5 pl-9 pr-2 space-y-1 border-t border-blue-100 dark:border-neutral-800 animate-in fade-in duration-200">
                  {activeSubcategories.map((sub) => {
                    const isSubSelected =
                      selectedSubcategorySlug === sub.slug || activeSubSlug === sub.slug;

                    return (
                      <button
                        key={sub.id}
                        type="button"
                        id={`menu-sub-${category.slug}-${sub.slug}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSubcategoryClick(category.slug, sub.slug);
                        }}
                        className={`w-full flex items-center justify-between py-1.5 px-2.5 rounded-xl text-xs text-left transition-all cursor-pointer group/item bg-white dark:bg-neutral-900 ${
                          isSubSelected
                            ? 'border-2 border-blue-600 dark:border-neutral-200 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 font-bold shadow-2xs'
                            : 'border-2 border-transparent text-black dark:text-neutral-300 hover:bg-blue-50/50 dark:hover:bg-neutral-800/80'
                        }`}
                        title={
                          language === 'bn'
                            ? `${sub.nameBn || sub.name} পণ্য তালিকা দেখুন`
                            : `View ${sub.name} products`
                        }
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {sub.iconUrl && (
                            <img
                              src={resolvePublicAssetUrl(sub.iconUrl)}
                              alt={language === 'bn' ? sub.nameBn || sub.name : sub.name}
                              className="w-4 h-4 rounded object-contain shrink-0 dark:bg-neutral-100 dark:p-0.5"
                              loading="lazy"
                            />
                          )}
                          <span
                            className={`truncate group-hover/item:font-semibold ${
                              isSubSelected ? 'text-blue-600 dark:text-neutral-100' : 'text-black dark:text-neutral-300'
                            }`}
                          >
                            {language === 'bn' ? sub.nameBn : sub.name}
                          </span>
                        </div>

                        <ChevronRight className="w-3 h-3 text-blue-600 dark:text-neutral-400 group-hover/item:translate-x-0.5 transition-transform shrink-0 ml-1" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Order Option in Home Page & Left Menu */}
        <div className="py-0.5">
          <button
            type="button"
            onClick={() => setActivePage('cart')}
            className={`w-[calc(100%-0.75rem)] mx-1.5 flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all group cursor-pointer bg-white dark:bg-neutral-900 ${
              activePage === 'cart'
                ? 'border-2 border-blue-600 dark:border-neutral-200 dark:bg-neutral-800 text-blue-600 dark:text-neutral-100 font-semibold shadow-2xs'
                : 'border-2 border-transparent text-black dark:text-neutral-200 hover:bg-blue-50/50 dark:hover:bg-neutral-800/70'
            }`}
            title={language === 'bn' ? 'অর্ডার পেজ খুলুন' : 'Open Order Page'}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5 text-blue-600 dark:text-neutral-300 group-hover:scale-110 transition-transform" />
              </div>
              <span
                className={`text-xs font-semibold truncate ${
                  activePage === 'cart' ? 'text-blue-600 dark:text-neutral-100' : 'text-black dark:text-neutral-200'
                }`}
              >
                {language === 'bn' ? 'অর্ডার' : 'Order'}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-600 dark:text-neutral-400 transition-colors shrink-0 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Side-by-side Get App & Chat Card */}
      {!hideFooter && (
        <div className="p-2 sm:p-2.5 bg-white dark:bg-neutral-900 border-t border-blue-100 dark:border-neutral-800 flex items-center justify-around gap-2 shrink-0">
          {safeGetAppUrl ? (
            <a
              href={safeGetAppUrl}
              target={safeGetAppUrl.startsWith('/') ? undefined : '_blank'}
              rel={safeGetAppUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
              className="flex-1 flex flex-col items-center justify-center p-2 rounded-xl bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-black dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 shadow-2xs transition-all cursor-pointer group"
              title={language === 'bn' ? 'মোবাইল অ্যাপ ডাউনলোড করুন' : 'Get Mobile App'}
            >
              <Download className="w-5 h-5 mb-1 stroke-[2.2] text-blue-600 dark:text-neutral-200 transition-colors" />
              <span className="text-[11px] font-bold text-black dark:text-neutral-100">Get App</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleOpenGetApp}
              className="flex-1 flex flex-col items-center justify-center p-2 rounded-xl bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-black dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 shadow-2xs transition-all cursor-pointer group"
              title={language === 'bn' ? 'মোবাইল অ্যাপ ডাউনলোড করুন' : 'Get Mobile App'}
            >
              <Download className="w-5 h-5 mb-1 stroke-[2.2] text-blue-600 dark:text-neutral-200 transition-colors" />
              <span className="text-[11px] font-bold text-black dark:text-neutral-100">Get App</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenLiveChat}
            className="flex-1 flex flex-col items-center justify-center p-2 rounded-xl bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 text-black dark:text-neutral-100 border border-blue-200 dark:border-neutral-700 shadow-2xs transition-all cursor-pointer group"
            title={language === 'bn' ? 'কাস্টমার সার্ভিসের সাথে চ্যাট করুন' : 'Chat with Customer Service'}
          >
            <Headphones className="w-5 h-5 mb-1 stroke-[2.2] text-blue-600 dark:text-neutral-200 transition-colors" />
            <span className="text-[11px] font-bold text-black dark:text-neutral-100">Chat</span>
          </button>
        </div>
      )}
    </aside>
  );
};
