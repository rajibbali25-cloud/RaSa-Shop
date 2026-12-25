import React, { useState, useEffect } from 'react';
import { Truck, X, ArrowRight, TrendingDown, BellRing } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { OrderNotification } from '../../types';
import { formatRaSaOrderCode, replaceLegacyOrderCodes } from '../../utils';

export const NotificationToast: React.FC = () => {
  const {
    activeRealtimeAlert,
    dismissActiveAlert,
    setActivePage,
    navigateToProduct,
  } = useShop();

  const [currentAlert, setCurrentAlert] = useState<OrderNotification | null>(activeRealtimeAlert);
  const [isExiting, setIsExiting] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (activeRealtimeAlert) {
      setCurrentAlert(activeRealtimeAlert);
      setIsExiting(false);
      const rAF = requestAnimationFrame(() => {
        setHasEntered(true);
      });
      return () => cancelAnimationFrame(rAF);
    } else if (currentAlert && !isExiting) {
      setIsExiting(true);
      const timer = setTimeout(() => {
        setCurrentAlert(null);
        setIsExiting(false);
        setHasEntered(false);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [activeRealtimeAlert]);

  const handleDismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => {
      dismissActiveAlert();
      setCurrentAlert(null);
      setIsExiting(false);
      setHasEntered(false);
    }, 350);
  };

  const handlePrimaryAction = () => {
    const slug = currentAlert?.productSlug;
    const isPriceDrop = currentAlert?.type === 'price-drop';
    handleDismiss();
    if (isPriceDrop && slug) {
      navigateToProduct(slug, 'Price Alert Notification', 'মূল্য হ্রাস নোটিফিকেশন');
      return;
    }
    setActivePage('account');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!currentAlert) return null;

  const notif = currentAlert;
  const isPriceDrop = notif.type === 'price-drop';
  const isVisible = hasEntered && !isExiting;

  return (
    <div
      className={`fixed top-[4.25rem] right-3 sm:right-5 z-[80] w-[calc(100vw-1.5rem)] max-w-[320px] transition-all duration-300 ease-out transform ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 -translate-y-3 scale-95 pointer-events-none'
      }`}
    >
      <div className="bg-slate-900/95 dark:bg-neutral-900/95 text-white dark:text-neutral-100 rounded-xl shadow-xl border border-slate-700/80 dark:border-neutral-700 px-3 py-2.5 flex flex-col gap-1.5 backdrop-blur-md">
        {/* Compact Header Row */}
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 rounded-lg text-white dark:text-neutral-950 flex items-center justify-center shrink-0 shadow-sm ${
              isPriceDrop ? 'bg-emerald-600 dark:bg-neutral-100' : 'bg-orange-600 dark:bg-neutral-100'
            }`}
          >
            {isPriceDrop ? (
              notif.oldPrice !== undefined ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <BellRing className="w-3.5 h-3.5" />
              )
            ) : (
              <Truck className="w-3.5 h-3.5" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                  isPriceDrop ? 'text-emerald-400 dark:text-neutral-400' : 'text-orange-400 dark:text-neutral-400'
                }`}
              >
                {isPriceDrop ? 'Price Drop' : 'Order Update'}
              </span>
              <span className="text-slate-600 text-[10px]">·</span>
              <h4 className="text-[11px] font-bold text-white dark:text-neutral-100 truncate">
                {isPriceDrop
                  ? notif.title
                  : formatRaSaOrderCode(notif.orderNumber)}
              </h4>
            </div>

            {isPriceDrop && notif.oldPrice !== undefined && notif.newPrice !== undefined ? (
              <div className="flex items-center gap-1 text-[10px] font-mono mt-0.5">
                <span className="text-slate-400 dark:text-neutral-500 line-through">৳{notif.oldPrice.toFixed(0)}</span>
                <span className="text-emerald-400 dark:text-neutral-400 font-bold">→</span>
                <span className="text-emerald-300 dark:text-neutral-100 font-extrabold bg-emerald-950/90 dark:bg-neutral-800 px-1.5 py-px rounded border border-emerald-700/80 dark:border-neutral-700">
                  ৳{notif.newPrice.toFixed(0)}
                </span>
              </div>
            ) : (
              notif.oldStatus && (
                <div className="flex items-center gap-1 text-[10px] font-mono mt-0.5">
                  <span className="text-slate-400 dark:text-neutral-500 truncate">{notif.oldStatus}</span>
                  <span className="text-orange-400 dark:text-neutral-400 font-bold">→</span>
                  <span className="text-emerald-400 dark:text-neutral-100 font-bold bg-emerald-950/80 dark:bg-neutral-800 px-1.5 py-px rounded border border-emerald-800/80 dark:border-neutral-700 shrink-0">
                    {notif.newStatus}
                  </span>
                </div>
              )
            )}
          </div>

          <button
            onClick={handleDismiss}
            className="p-1 rounded-md text-slate-400 dark:text-neutral-400 hover:text-slate-100 dark:hover:text-neutral-100 hover:bg-slate-800 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0 self-start"
            title="Dismiss notification"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact Message & Action Row */}
        <div className="pt-1.5 border-t border-slate-800/90 dark:border-neutral-800 flex items-center justify-between gap-2">
          <p className="text-slate-300 dark:text-neutral-300 text-[11px] leading-snug line-clamp-1 min-w-0 flex-1">
            {isPriceDrop
              ? notif.message
              : replaceLegacyOrderCodes(notif.message, formatRaSaOrderCode(notif.orderNumber))}
          </p>
          <button
            onClick={handlePrimaryAction}
            className={`py-1 px-2 text-white dark:text-neutral-950 font-bold rounded-md transition-colors flex items-center gap-1 shadow-xs text-[10px] whitespace-nowrap shrink-0 cursor-pointer ${
              isPriceDrop
                ? 'bg-emerald-600 hover:bg-emerald-500 dark:bg-neutral-100 dark:hover:bg-white'
                : 'bg-orange-600 hover:bg-orange-500 dark:bg-neutral-100 dark:hover:bg-white'
            }`}
          >
            <span>{isPriceDrop && notif.productSlug ? 'View' : 'Account'}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
