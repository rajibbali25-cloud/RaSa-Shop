import React, { useState, useEffect } from 'react';
import { Flame } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { t } from '../../data/translations';

export const FlashSaleCountdown: React.FC = () => {
  const { language } = useShop();
  const tr = t[language];

  // Simulated ticking countdown towards 8 hours from now
  const [timeLeft, setTimeLeft] = useState({
    hours: 7,
    minutes: 42,
    seconds: 19,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5 text-orange-600 dark:text-neutral-200 font-bold text-xs uppercase tracking-wide">
        <Flame className="w-4 h-4 fill-orange-500 dark:fill-neutral-200 animate-pulse" />
        <span>{tr.endsIn}:</span>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
        <span className="px-2 py-1 bg-slate-900 dark:bg-neutral-800 text-white dark:text-neutral-100 dark:border dark:border-neutral-700 rounded-md shadow-xs">
          {String(timeLeft.hours).padStart(2, '0')}
        </span>
        <span className="text-slate-900 dark:text-neutral-400">:</span>
        <span className="px-2 py-1 bg-slate-900 dark:bg-neutral-800 text-white dark:text-neutral-100 dark:border dark:border-neutral-700 rounded-md shadow-xs">
          {String(timeLeft.minutes).padStart(2, '0')}
        </span>
        <span className="text-slate-900 dark:text-neutral-400">:</span>
        <span className="px-2 py-1 bg-orange-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-md shadow-xs">
          {String(timeLeft.seconds).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
};
