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
      className={`fixed bottom-6 right-4 sm:right-6 z-50 max-w-sm sm:max-w-md w-full transition-all duration-300 ease-out transform ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
      }`}
    >
      <div className="bg-slate-900/95 dark:bg-neutral-900/95 text-white dark:text-neutral-100 rounded-2xl shadow-2xl border border-slate-700/80 dark:border-neutral-700 p-4 sm:p-5 flex flex-col gap-3 backdrop-blur-md">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-xl text-white dark:text-neutral-950 flex items-center justify-center shrink-0 shadow-md ${
                isPriceDrop ? 'bg-emerald-600 dark:bg-neutral-100' : 'bg-orange-600 dark:bg-neutral-100'
              }`}
            >
              {isPriceDrop ? (
                notif.oldPrice !== undefined ? (
                  <TrendingDown className="w-4 h-4 animate-bounce" />
                ) : (
                  <BellRing className="w-4 h-4 animate-pulse" />
                )
              ) : (
                <Truck className="w-4 h-4 animate-pulse" />
              )}
            </div>
            <div>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider block ${
                  isPriceDrop ? 'text-emerald-400 dark:text-neutral-400' : 'text-orange-400 dark:text-neutral-400'
                }`}
              >
                {isPriceDrop ? 'Price Drop Alert' : 'Live Order Status Update'}
              </span>
              <h4 className="text-xs font-bold text-white dark:text-neutral-100 line-clamp-1">
                {isPriceDrop
                  ? notif.title
                  : `Order ID: ${formatRaSaOrderCode(notif.orderNumber)}`}
              </h4>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="p-1 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-slate-200 dark:hover:text-neutral-100 hover:bg-slate-800 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Transition Badge & Message */}
        <div className="space-y-1.5 text-xs text-slate-300 dark:text-neutral-300">
          {isPriceDrop && notif.oldPrice !== undefined && notif.newPrice !== undefined ? (
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <span className="text-slate-400 dark:text-neutral-500 line-through">৳{notif.oldPrice.toFixed(0)}</span>
              <span className="text-emerald-400 dark:text-neutral-400 font-bold">→</span>
              <span className="text-emerald-300 dark:text-neutral-100 font-extrabold bg-emerald-950/90 dark:bg-neutral-800 px-2 py-0.5 rounded border border-emerald-700/80 dark:border-neutral-700">
                ৳{notif.newPrice.toFixed(0)}
              </span>
            </div>
          ) : (
            notif.oldStatus && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono">
                <span className="text-slate-400 dark:text-neutral-500">{notif.oldStatus}</span>
                <span className="text-orange-400 dark:text-neutral-400 font-bold">→</span>
                <span className="text-emerald-400 dark:text-neutral-100 font-bold bg-emerald-950/80 dark:bg-neutral-800 px-2 py-0.5 rounded border border-emerald-800/80 dark:border-neutral-700">
                  {notif.newStatus}
                </span>
              </div>
            )
          )}
          <p className="text-slate-300 dark:text-neutral-300 text-xs leading-relaxed">
            {isPriceDrop
              ? notif.message
              : replaceLegacyOrderCodes(notif.message, formatRaSaOrderCode(notif.orderNumber))}
          </p>
        </div>

        {/* Action Row */}
        <div className="pt-2 border-t border-slate-800 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs">
          <span className="text-[10px] text-slate-500 font-mono">Just now</span>
          <button
            onClick={handlePrimaryAction}
            className={`py-1.5 px-3 text-white dark:text-neutral-950 font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm text-xs cursor-pointer ${
              isPriceDrop
                ? 'bg-emerald-600 hover:bg-emerald-500 dark:bg-neutral-100 dark:hover:bg-white'
                : 'bg-orange-600 hover:bg-orange-500 dark:bg-neutral-100 dark:hover:bg-white'
            }`}
          >
            <span>{isPriceDrop && notif.productSlug ? 'View Product' : 'View in Account'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
