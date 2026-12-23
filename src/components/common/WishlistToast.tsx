import React, { useState, useEffect } from 'react';
import { Heart, X, ArrowRight } from 'lucide-react';
import { useShop } from '../../context/ShopContext';

export const WishlistToast: React.FC = () => {
  const { wishlistToast, dismissWishlistToast, setIsWishlistOpen, language } = useShop();

  const [currentToast, setCurrentToast] = useState(wishlistToast);
  const [isExiting, setIsExiting] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (wishlistToast) {
      setCurrentToast(wishlistToast);
      setIsExiting(false);
      const rAF = requestAnimationFrame(() => {
        setHasEntered(true);
      });
      return () => cancelAnimationFrame(rAF);
    } else if (currentToast && !isExiting) {
      setIsExiting(true);
      const timer = setTimeout(() => {
        setCurrentToast(null);
        setIsExiting(false);
        setHasEntered(false);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [wishlistToast]);

  const handleDismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => {
      dismissWishlistToast();
      setCurrentToast(null);
      setIsExiting(false);
      setHasEntered(false);
    }, 350);
  };

  const handleOpenWishlist = () => {
    handleDismiss();
    setIsWishlistOpen(true);
  };

  if (!currentToast) return null;

  const isVisible = hasEntered && !isExiting;

  return (
    <div
      className={`fixed bottom-6 left-4 sm:left-6 z-50 max-w-sm sm:max-w-md w-full transition-all duration-300 ease-out transform ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
      }`}
    >
      <div className="bg-slate-900/95 dark:bg-neutral-900/95 text-white dark:text-neutral-100 rounded-2xl shadow-2xl border border-blue-500/40 dark:border-neutral-700 p-4 flex items-center justify-between gap-3 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs transition-colors ${
              currentToast.isAdded
                ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950'
                : 'bg-slate-800 dark:bg-neutral-800 text-slate-400 dark:text-neutral-400 border border-slate-700 dark:border-neutral-700'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                currentToast.isAdded ? 'fill-white dark:fill-neutral-950 text-white dark:text-neutral-950 animate-bounce' : 'text-slate-400'
              }`}
            />
          </div>

          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-400 dark:text-neutral-400 block">
              {language === 'bn' ? 'প্রোফাইল উইশলিস্ট' : 'Profile Wishlist'}
            </span>
            <p className="text-xs font-bold text-white dark:text-neutral-100 truncate">
              {currentToast.productName || (language === 'bn' ? 'পণ্য' : 'Product')}
            </p>
            <p className="text-[11px] text-slate-300 dark:text-neutral-300 mt-0.5">{currentToast.message}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenWishlist}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
          >
            <span>{language === 'bn' ? 'দেখুন' : 'View'}</span>
            <ArrowRight className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-white hover:bg-slate-800 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
