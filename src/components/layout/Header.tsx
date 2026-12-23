import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Globe,
  X,
  Camera,
  Bell,
  Shield,
  Clock,
  ArrowUpLeft,
  Sun,
  Moon,
  Play,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { t } from '../../data/translations';
import { formatBDT } from '../../data/bangladeshData';
import { ImageSearchModal } from '../modals/ImageSearchModal';
import { VisualSearchButton } from '../visual-search/VisualSearchButton';
import {
  getVideoThumbnailUrl,
  getVimeoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

export const Header: React.FC = () => {
  const {
    language,
    toggleLanguage,
    isDarkMode,
    toggleTheme,
    activePage,
    setActivePage,
    navigateToCategory,
    navigateToProduct,
    navigateToHome,
    cart,
    setIsCartOpen,
    wishlist,
    setIsWishlistOpen,
    unreadNotificationCount,
    activeAccountTab,
    setActiveAccountTab,
    searchQuery,
    setSearchQuery,
    executeSearch,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    products,
    categories,
    currentUser,
    isAdminVerified,
    setIsAuthModalOpen,
    setAuthModalMode,
    adminSettings,
  } = useShop();

  const tr = t[language];
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Search autocomplete & recent history state
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileSearchFocused, setIsMobileSearchFocused] = useState(false);
  const [isImageSearchOpen, setIsImageSearchOpen] = useState(false);
  const [selectedSearchCat, setSelectedSearchCat] = useState<string>('all');
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null);

  // Filtered live search suggestions
  const searchSuggestions = products
    .filter((p) => {
      if (p.isActive === false) return false;
      const matchCat = selectedSearchCat === 'all' || p.category === selectedSearchCat;
      const query = searchQuery.trim().toLowerCase();
      if (!query) return false;
      const matchName =
        p.name.toLowerCase().includes(query) ||
        p.nameBn.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query);
      return matchCat && matchName;
    })
    .slice(0, 6);

  // Matching recent queries when typing
  const matchingRecentSearches = searchQuery.trim()
    ? recentSearches.filter((term) =>
        term.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : recentSearches;

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
      if (
        mobileSearchContainerRef.current &&
        !mobileSearchContainerRef.current.contains(e.target as Node)
      ) {
        setIsMobileSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      executeSearch(searchQuery.trim());
      setIsSearchFocused(false);
      setIsMobileSearchFocused(false);
    }
  };

  const handleSelectRecentSearch = (term: string) => {
    executeSearch(term);
    setIsSearchFocused(false);
    setIsMobileSearchFocused(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-blue-600 dark:bg-neutral-950 shadow-sm border-b border-blue-700/60 dark:border-neutral-800 transition-colors">
      {/* Main Navigation Bar */}
      <div className="bg-blue-600 dark:bg-neutral-950 transition-colors">
        <div className="w-full px-2.5 sm:px-6 py-1 md:py-0 md:h-[56px] flex items-center justify-between gap-2 sm:gap-6">
          {/* Left: RaSa Shop Logo - Click to go Home */}
          <div className="shrink-0 flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                navigateToHome();
              }}
              className="flex items-center gap-2 group cursor-pointer focus:outline-none max-h-11 sm:max-h-[52px] md:max-h-[56px] overflow-hidden"
              title="RaSa Shop - Return to Home Page"
            >
              {adminSettings.websiteLogo ? (
                <img
                  src={adminSettings.websiteLogo}
                  alt={adminSettings.websiteLogoText || 'RaSa Shop'}
                  className="h-12 sm:h-[58px] md:h-[64px] w-auto object-contain shrink-0 transition-transform group-hover:scale-102"
                />
              ) : (
                <div className="flex items-center gap-2 py-1 px-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-white/80 dark:border-neutral-800 group-hover:bg-blue-50 dark:group-hover:bg-neutral-800 transition-colors shadow-xs">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center font-black text-xs sm:text-sm shadow-2xs">
                    RS
                  </div>
                  <span className="font-black text-base sm:text-lg text-blue-900 dark:text-neutral-100 tracking-tight">
                    {adminSettings.websiteLogoText || 'RaSa'}<span className="text-blue-600 dark:text-neutral-400">Shop</span>
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* Middle: Live Search Bar */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-xl mx-2 sm:mx-4 hidden md:flex items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center relative">
              <div className="relative flex-1 flex items-center bg-white dark:bg-neutral-900 rounded-full border border-white/40 dark:border-neutral-700 shadow-xs hover:border-white dark:hover:border-neutral-500 focus-within:border-white dark:focus-within:border-neutral-300 focus-within:ring-2 focus-within:ring-white/30 dark:focus-within:ring-neutral-800 transition-all overflow-hidden">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  placeholder={language === 'bn' ? 'পণ্য খুঁজুন...' : 'Search Product'}
                  className="w-full py-2 px-4 text-xs sm:text-sm text-slate-800 dark:text-neutral-100 bg-transparent focus:outline-none placeholder:text-slate-400 dark:placeholder:text-neutral-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 mr-1 text-slate-400 dark:text-neutral-400 hover:text-slate-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="p-2.5 text-blue-600 dark:text-neutral-300 hover:text-blue-800 dark:hover:text-white transition-colors mr-1 cursor-pointer"
                  title={tr.search}
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </form>

            {/* Camera Visual Search Button */}
            <VisualSearchButton
              onClick={() => setIsImageSearchOpen(true)}
              title={language === 'bn' ? 'ছবি দিয়ে পণ্য খুঁজুন' : 'Search by Image'}
            />

            {/* Recent Search History & Autocomplete Suggestions Box */}
            {isSearchFocused && (searchQuery.trim().length > 0 || recentSearches.length > 0) && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-neutral-800 p-2 z-50">
                {/* Recent Searches Section (always visible when input empty, or matching recent pills when typing) */}
                {matchingRecentSearches.length > 0 && (
                  <div className={searchQuery.trim().length > 0 ? 'pb-2 mb-1 border-b border-slate-100 dark:border-neutral-800' : ''}>
                    <div className="flex items-center justify-between px-3 py-1.5">
                      <span className="text-[11px] font-semibold text-slate-400 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-blue-500 dark:text-neutral-400" />
                        <span>
                          {language === 'bn' ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearRecentSearches();
                        }}
                        className="text-[11px] font-semibold text-rose-500 dark:text-neutral-300 hover:text-rose-700 dark:hover:text-white cursor-pointer"
                      >
                        {language === 'bn' ? 'সব মুছুন' : 'Clear All'}
                      </button>
                    </div>

                    <div className="space-y-0.5">
                      {matchingRecentSearches.map((term) => (
                        <div
                          key={term}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-blue-50/60 dark:hover:bg-neutral-800 transition-colors group"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectRecentSearch(term)}
                            className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 group-hover:text-blue-600 dark:group-hover:text-neutral-100 shrink-0" />
                            <span className="text-xs font-medium text-slate-700 dark:text-neutral-200 group-hover:text-blue-700 dark:group-hover:text-white truncate">
                              {term}
                            </span>
                          </button>

                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSearchQuery(term);
                              }}
                              className="p-1 rounded-md text-slate-400 dark:text-neutral-400 hover:text-blue-600 dark:hover:text-white hover:bg-blue-100/70 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                              title={language === 'bn' ? 'সার্চ বক্সে বসান' : 'Fill search input'}
                            >
                              <ArrowUpLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeRecentSearch(term);
                              }}
                              className="p-1 rounded-md text-slate-400 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-white hover:bg-rose-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                              title={language === 'bn' ? 'মুছে ফেলুন' : 'Remove from history'}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product Suggestions Section (when typing a query) */}
                {searchQuery.trim().length > 0 && (
                  <>
                    <div className="text-[11px] font-semibold text-slate-400 dark:text-neutral-400 uppercase tracking-wider px-3 py-1">
                      {language === 'bn' ? 'প্রস্তাবিত পণ্য' : 'Suggested Products'}
                    </div>
                    {searchSuggestions.length > 0 ? (
                      <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                        {searchSuggestions.map((prod) => (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => {
                              if (searchQuery.trim()) {
                                addRecentSearch(searchQuery.trim());
                              }
                              navigateToProduct(prod.slug);
                              setIsSearchFocused(false);
                            }}
                            className="w-full flex items-center justify-between p-2.5 hover:bg-blue-50/50 dark:hover:bg-neutral-800 rounded-xl text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              {prod.images?.[0] ? (
                                <img
                                  src={normalizeProductImageUrl(prod.images[0])}
                                  alt={prod.name}
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-100 dark:border-neutral-700 shrink-0"
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    applyGoogleDriveImageFallback(e.currentTarget, prod.images[0]);
                                  }}
                                />
                              ) : prod.videos?.[0] ? (
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-900 border border-slate-100 dark:border-neutral-700 shrink-0 flex items-center justify-center relative">
                                  {getVideoThumbnailUrl(prod.videos[0]) ? (
                                    <img
                                      src={getVideoThumbnailUrl(prod.videos[0]) || ''}
                                      alt={prod.name}
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                      onError={(e) => {
                                        applyGoogleDriveImageFallback(e.currentTarget, prod.videos?.[0]);
                                      }}
                                    />
                                  ) : getVimeoEmbedUrl(prod.videos[0]) ? (
                                    <Play className="w-4 h-4 text-white fill-white" />
                                  ) : (
                                    <video
                                      src={prod.videos[0]}
                                      muted
                                      playsInline
                                      preload="metadata"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 shrink-0" />
                              )}
                              <div>
                                <p className="text-xs font-semibold text-slate-800 dark:text-neutral-100 line-clamp-1">
                                  {language === 'bn' ? prod.nameBn : prod.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                                  {prod.brand} · {language === 'bn' ? prod.categoryBn : prod.category}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-bold text-blue-600 dark:text-neutral-100 tabular-nums">
                                {formatBDT(prod.discountPrice)}
                              </span>
                              {prod.regularPrice > prod.discountPrice && (
                                <span className="block text-[10px] text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                                  {formatBDT(prod.regularPrice)}
                                </span>
                              )}
                            </div>
                          </button>
                        ))}
                        <div className="pt-2 px-3 pb-1">
                          <button
                            type="button"
                            onClick={() => {
                              executeSearch(searchQuery);
                              setIsSearchFocused(false);
                            }}
                            className="text-xs font-semibold text-blue-600 dark:text-neutral-200 hover:text-blue-800 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <span>View all matching results for &ldquo;{searchQuery}&rdquo;</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-4 text-center text-xs text-slate-500 dark:text-neutral-400">
                        No products matched &ldquo;{searchQuery}&rdquo;. Try another term.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right: Theme Toggle, Language, Cart, Wishlist, Notifications, Profile in the SAME LINE */}
          <div className="flex items-center gap-1 sm:gap-3.5 shrink-0">
            {/* Dark Mode Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-pressed={isDarkMode}
              title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
              className="flex items-center justify-center w-7 h-7 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-blue-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 hover:text-blue-700 dark:hover:text-white font-bold text-xs border border-blue-200/90 dark:border-neutral-700 transition-all cursor-pointer shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-neutral-400"
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-100 shrink-0" />
              ) : (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 shrink-0" />
              )}
              <span className="hidden lg:inline ml-1.5">
                {isDarkMode ? (language === 'bn' ? 'লাইট' : 'Light') : (language === 'bn' ? 'ডার্ক' : 'Dark')}
              </span>
            </button>

            {/* Language Switcher Button (to left of Cart icon) */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 sm:gap-1.5 h-7 sm:h-auto px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full bg-white dark:bg-neutral-900 hover:bg-blue-50 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 hover:text-blue-700 dark:hover:text-white font-bold text-[11px] sm:text-xs border border-blue-200/90 dark:border-neutral-700 transition-all cursor-pointer shadow-2xs"
              title="Toggle Language"
            >
              <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 dark:text-neutral-300 shrink-0" />
              <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
            </button>

            {/* Shopping Cart Icon with Badge -> Open Add to Cart inside Customer Profile */}
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                setIsWishlistOpen(false);
                setActiveAccountTab('cart');
                setActivePage('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center sm:p-1.5 rounded-full sm:rounded-xl transition-colors cursor-pointer group ${
                activePage === 'account' && activeAccountTab === 'cart'
                  ? 'text-white bg-white/20 dark:bg-neutral-800 dark:text-white'
                  : 'text-white/95 dark:text-neutral-200 hover:text-white hover:bg-white/15 dark:hover:bg-transparent dark:hover:text-white'
              }`}
              title={language === 'bn' ? 'অ্যাড টু কার্ট (প্রোফাইল)' : `${tr.cart} (Profile)`}
            >
              <ShoppingCart className="w-[18px] h-[18px] sm:w-6 sm:h-6 stroke-[1.9] group-hover:scale-105 transition-transform" />
              {totalCartItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1.5 px-1 sm:px-1.5 min-w-4 h-4 rounded-full bg-white dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 font-extrabold text-[9px] sm:text-[10px] flex items-center justify-center tabular-nums shadow-xs">
                  {totalCartItems}
                </span>
              )}
            </button>

            {/* Wishlist Heart Icon with Badge -> Open Wishlist inside Customer Profile */}
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                setIsWishlistOpen(false);
                setActiveAccountTab('wishlist');
                setActivePage('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center sm:p-1.5 rounded-full sm:rounded-xl transition-colors cursor-pointer group ${
                activePage === 'account' && activeAccountTab === 'wishlist'
                  ? 'text-white bg-white/20 dark:bg-neutral-800 dark:text-white'
                  : 'text-white/95 dark:text-neutral-200 hover:text-white hover:bg-white/15 dark:hover:bg-transparent dark:hover:text-white'
              }`}
              title={language === 'bn' ? 'উইশলিস্ট (প্রোফাইল)' : `${tr.wishlist} (Profile)`}
            >
              <Heart className="w-[18px] h-[18px] sm:w-6 sm:h-6 stroke-[1.9] group-hover:scale-105 transition-transform" />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1.5 w-4 h-4 rounded-full bg-white dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 font-extrabold text-[9px] sm:text-[10px] flex items-center justify-center tabular-nums shadow-xs">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Notification Icon to Right of Wishlist -> Open Live Notifications inside Customer Profile */}
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                setIsWishlistOpen(false);
                setActiveAccountTab('notifications');
                setActivePage('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center sm:p-1.5 rounded-full sm:rounded-xl transition-colors cursor-pointer group ${
                activePage === 'account' && activeAccountTab === 'notifications'
                  ? 'text-white bg-white/20 dark:bg-neutral-800 dark:text-white'
                  : 'text-white/95 dark:text-neutral-200 hover:text-white hover:bg-white/15 dark:hover:bg-transparent dark:hover:text-white'
              }`}
              title={language === 'bn' ? 'বিজ্ঞপ্তি (প্রোফাইল)' : 'Notifications (Profile)'}
            >
              <Bell className="w-[18px] h-[18px] sm:w-6 sm:h-6 stroke-[1.9] group-hover:scale-105 transition-transform" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1.5 min-w-4 h-4 px-1 rounded-full bg-white dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 font-extrabold text-[9px] sm:text-[10px] flex items-center justify-center tabular-nums shadow-xs">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {/* User Profile Icon */}
            <button
              onClick={() => {
                if (currentUser) {
                  setActivePage('account');
                } else {
                  setAuthModalMode('login');
                  setIsAuthModalOpen(true);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-8 h-8 sm:w-auto sm:h-auto flex items-center justify-center sm:p-1.5 rounded-full sm:rounded-xl text-white/95 dark:text-neutral-200 hover:text-white hover:bg-white/15 dark:hover:bg-transparent dark:hover:text-white transition-colors cursor-pointer group"
              title={currentUser ? currentUser.name : tr.login}
            >
              {currentUser ? (
                currentUser.photo ? (
                  <img
                    src={currentUser.photo}
                    alt={currentUser.name}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border-2 border-white/80 dark:border-neutral-700 shadow-2xs"
                  />
                ) : (
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white dark:bg-neutral-100 text-blue-700 dark:text-neutral-950 flex items-center justify-center font-extrabold text-[11px] sm:text-xs shadow-2xs border border-white/70">
                    {currentUser.name.charAt(0)}
                  </div>
                )
              ) : (
                <User className="w-[18px] h-[18px] sm:w-6 sm:h-6 stroke-[1.9] group-hover:scale-105 transition-transform" />
              )}
            </button>

            {/* Authenticated Admin Panel Button (hidden from guests and normal customers) */}
            {isAdminVerified && (
              <button
                type="button"
                onClick={() => {
                  setActivePage('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center justify-center gap-1.5 w-7 h-7 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-white hover:bg-blue-50 dark:bg-neutral-100 dark:hover:bg-white active:scale-95 text-blue-700 dark:text-neutral-950 font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0 border border-white/80 dark:border-neutral-200 hover:shadow-md"
                title="Open Admin Panel"
              >
                <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-800 shrink-0" />
                <span className="hidden sm:inline">Admin Panel</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search input bar with Recent Search History & Autocomplete */}
      <div
        ref={mobileSearchContainerRef}
        className="relative px-3 pb-2 md:hidden bg-blue-600 dark:bg-neutral-950 transition-colors"
      >
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsMobileSearchFocused(true)}
              placeholder={language === 'bn' ? 'পণ্য খুঁজুন...' : 'Search Product'}
              className="w-full h-9 py-2 pl-9 pr-8 text-xs bg-white dark:bg-neutral-900 text-slate-800 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 border border-white/40 dark:border-neutral-700 rounded-full focus:outline-none focus:ring-2 focus:ring-white/40 dark:focus:border-neutral-400 shadow-sm"
            />
            <Search className="w-4 h-4 absolute left-3 text-blue-600 dark:text-neutral-400" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-slate-400 dark:text-neutral-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
          <button
            type="button"
            onClick={() => setIsImageSearchOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-neutral-900 border border-white/40 dark:border-neutral-700 text-blue-600 dark:text-neutral-200 hover:bg-blue-50 shadow-sm cursor-pointer shrink-0 transition-colors"
            title={language === 'bn' ? 'ছবি দিয়ে খুঁজুন' : 'Search by photo'}
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Recent Searches Dropdown */}
        {isMobileSearchFocused && (searchQuery.trim().length > 0 || recentSearches.length > 0) && (
          <div className="absolute left-4 right-4 top-full mt-1 bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-neutral-800 p-2 z-50 max-h-80 overflow-y-auto">
            {matchingRecentSearches.length > 0 && (
              <div className={searchQuery.trim().length > 0 ? 'pb-2 mb-1 border-b border-slate-100 dark:border-neutral-800' : ''}>
                <div className="flex items-center justify-between px-2.5 py-1">
                  <span className="text-[10px] font-semibold text-slate-400 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-500 dark:text-neutral-400" />
                    <span>{language === 'bn' ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearRecentSearches();
                    }}
                    className="text-[10px] font-semibold text-rose-500 dark:text-neutral-300 hover:text-rose-700 dark:hover:text-white cursor-pointer"
                  >
                    {language === 'bn' ? 'সব মুছুন' : 'Clear All'}
                  </button>
                </div>
                <div className="space-y-0.5">
                  {matchingRecentSearches.map((term) => (
                    <div
                      key={term}
                      className="flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-blue-50/60 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectRecentSearch(term)}
                        className="flex-1 flex items-center gap-2 text-left min-w-0 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-500 shrink-0" />
                        <span className="text-xs font-medium text-slate-700 dark:text-neutral-200 truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecentSearch(term);
                        }}
                        className="p-1 text-slate-400 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-white cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {searchQuery.trim().length > 0 && (
              <>
                <div className="text-[10px] font-semibold text-slate-400 dark:text-neutral-400 uppercase tracking-wider px-2.5 py-1">
                  {language === 'bn' ? 'প্রস্তাবিত পণ্য' : 'Suggested Products'}
                </div>
                {searchSuggestions.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-neutral-800">
                    {searchSuggestions.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => {
                          if (searchQuery.trim()) {
                            addRecentSearch(searchQuery.trim());
                          }
                          navigateToProduct(prod.slug);
                          setIsMobileSearchFocused(false);
                        }}
                        className="w-full flex items-center justify-between p-2 hover:bg-blue-50/50 dark:hover:bg-neutral-800 rounded-xl text-left cursor-pointer"
                      >
                        <span className="text-xs font-semibold text-slate-800 dark:text-neutral-100 truncate pr-2">
                          {language === 'bn' ? prod.nameBn : prod.name}
                        </span>
                        <span className="text-xs font-bold text-blue-600 dark:text-neutral-100 shrink-0">
                          {formatBDT(prod.discountPrice)}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-3 text-center text-xs text-slate-500 dark:text-neutral-400">
                    No products matched &ldquo;{searchQuery}&rdquo;.
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Visual Image Search Modal */}
      <ImageSearchModal isOpen={isImageSearchOpen} onClose={() => setIsImageSearchOpen(false)} />
    </header>
  );
};
