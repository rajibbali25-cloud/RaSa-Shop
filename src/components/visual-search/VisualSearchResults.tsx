import React from 'react';
import { SimilarProductCard, ScoredProduct } from './SimilarProductCard';
import { Product } from '../../types';

interface VisualSearchResultsProps {
  results: ScoredProduct[];
  detectedItem?: string;
  detectedCategory?: string;
  detectedColor?: string;
  language: 'en' | 'bn';
  onViewProduct: (slug: string) => void;
  onAddToCart: (product: Product) => void;
}

export const VisualSearchResults: React.FC<VisualSearchResultsProps> = ({
  results,
  detectedItem,
  detectedCategory,
  detectedColor,
  language,
  onViewProduct,
  onAddToCart,
}) => {
  if (results.length === 0) {
    return (
      <div className="p-6 text-center rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 space-y-1.5">
        {(detectedItem || detectedCategory) && (
          <p className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
            {language === 'bn' ? 'শনাক্তকৃত পণ্য:' : 'Detected:'}{' '}
            <strong className="text-slate-700 dark:text-neutral-200">{detectedItem || detectedCategory}</strong>
          </p>
        )}
        <p className="text-xs font-bold text-slate-700 dark:text-neutral-300">
          {language === 'bn'
            ? 'দুঃখিত, এই ছবির সাথে মিলে এমন কোনো পণ্য পাওয়া যায়নি।'
            : 'No visually similar products found. Try another angle or clearer photo.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold text-slate-800 dark:text-neutral-100 uppercase tracking-wider">
          {language === 'bn'
            ? `মিল থাকা পণ্য (${results.length})`
            : `Similar Products (${results.length})`}
        </h4>
        {(detectedItem || detectedCategory || detectedColor) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-neutral-400">
            {detectedItem && (
              <span>
                {language === 'bn' ? 'শনাক্ত:' : 'Detected:'}{' '}
                <strong className="text-slate-800 dark:text-neutral-100">{detectedItem}</strong>
              </span>
            )}
            {detectedCategory && (
              <span>
                {detectedItem ? '· ' : ''}Category:{' '}
                <strong className="text-slate-800 dark:text-neutral-100">{detectedCategory}</strong>
              </span>
            )}
            {detectedColor && (
              <span>
                · Color: <strong className="text-slate-800 dark:text-neutral-100 capitalize">{detectedColor}</strong>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {results.map((item) => (
          <SimilarProductCard
            key={item.product.id}
            item={item}
            language={language}
            onViewProduct={onViewProduct}
            onAddToCart={onAddToCart}
          />
        ))}
      </div>
    </div>
  );
};
