import React from 'react';
import { X, Trash2, ShoppingCart, Star, Check } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';

export const CompareModal: React.FC = () => {
  const {
    language,
    isCompareOpen,
    setIsCompareOpen,
    compareList,
    removeFromCompare,
    clearCompare,
    addToCart,
    navigateToProduct,
  } = useShop();

  const tr = t[language];

  if (!isCompareOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCompareOpen(false)}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-5xl bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-neutral-800">
          {/* Header */}
          <div className="p-4 bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
                {language === 'bn' ? 'পণ্য তুলনা (কম্পেয়ার)' : 'Product Comparison Matrix'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                Comparing {compareList.length} of 4 items
              </p>
            </div>
            <div className="flex items-center gap-2">
              {compareList.length > 0 && (
                <button
                  onClick={clearCompare}
                  className="text-xs text-red-600 dark:text-neutral-300 hover:underline font-medium px-2 py-1"
                >
                  Clear All
                </button>
              )}
              <button
                onClick={() => setIsCompareOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-100 hover:bg-slate-200 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Matrix Content */}
          <div className="p-6 overflow-x-auto">
            {compareList.length === 0 ? (
              <div className="py-12 text-center text-slate-500 dark:text-neutral-400">
                <p className="text-sm font-semibold text-slate-700 dark:text-neutral-200">No products added for comparison yet.</p>
                <p className="text-xs text-slate-400 dark:text-neutral-500 mt-1">
                  Click the comparison icon on any product card to compare prices & specs side-by-side.
                </p>
              </div>
            ) : (
              <div className="min-w-[600px]">
                <div
                  className="grid gap-4"
                  style={{ gridTemplateColumns: `160px repeat(${compareList.length}, minmax(180px, 1fr))` }}
                >
                  {/* Row 1: Header / Image / Remove */}
                  <div className="font-bold text-xs text-slate-400 dark:text-neutral-500 uppercase pt-2">Product</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="relative flex flex-col items-center text-center p-3 rounded-xl bg-slate-50 dark:bg-neutral-800/70 border border-slate-100 dark:border-neutral-800">
                      <button
                        onClick={() => removeFromCompare(prod.id)}
                        className="absolute top-2 right-2 p-1 text-slate-400 dark:text-neutral-400 hover:text-red-600 dark:hover:text-white"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <img
                        src={prod.images[0]}
                        alt={prod.name}
                        className="w-24 h-24 object-cover rounded-lg bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 cursor-pointer"
                        onClick={() => {
                          setIsCompareOpen(false);
                          navigateToProduct(prod.slug);
                        }}
                        referrerPolicy="no-referrer"
                      />
                      <h4
                        className="text-xs font-bold text-slate-900 dark:text-neutral-100 mt-2 line-clamp-2 cursor-pointer hover:text-blue-900 dark:hover:text-white"
                        onClick={() => {
                          setIsCompareOpen(false);
                          navigateToProduct(prod.slug);
                        }}
                      >
                        {language === 'bn' ? prod.nameBn : prod.name}
                      </h4>
                      <div className="mt-2">
                        <span className="text-sm font-extrabold text-blue-600 dark:text-neutral-100 tabular-nums">
                          {formatBDT(prod.discountPrice)}
                        </span>
                        {prod.regularPrice > prod.discountPrice && (
                          <span className="block text-[11px] text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                            {formatBDT(prod.regularPrice)}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          const res = addToCart(prod, 1);
                          if (res.reason === 'color-required' || res.reason === 'size-required') {
                            setIsCompareOpen(false);
                          }
                        }}
                        className="mt-3 w-full py-1.5 px-2 bg-orange-600 hover:bg-orange-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 shadow-xs"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    </div>
                  ))}

                  {/* Row 2: SKU */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">{tr.sku}</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs font-mono text-slate-700 dark:text-neutral-300 py-2 border-t border-slate-100 dark:border-neutral-800 tabular-nums">
                      {prod.sku || '—'}
                    </div>
                  ))}

                  {/* Row 3: Brand */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">Brand</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs font-medium text-slate-800 dark:text-neutral-200 py-2 border-t border-slate-100 dark:border-neutral-800">
                      {prod.brand}
                    </div>
                  ))}

                  {/* Row 3: Rating */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">Rating</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs flex items-center gap-1 py-2 border-t border-slate-100 dark:border-neutral-800">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200" />
                      <span className="font-bold text-slate-900 dark:text-neutral-100 tabular-nums">{prod.rating}</span>
                      <span className="text-slate-400 dark:text-neutral-500 text-[10px]">({prod.reviewsCount})</span>
                    </div>
                  ))}

                  {/* Row 4: Stock */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">Stock Status</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs text-emerald-600 dark:text-neutral-200 font-semibold py-2 border-t border-slate-100 dark:border-neutral-800">
                      {prod.inStock ? 'In Stock (Available)' : 'Out of Stock'}
                    </div>
                  ))}

                  {/* Row 5: Warranty */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">Warranty</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs text-slate-700 dark:text-neutral-300 py-2 border-t border-slate-100 dark:border-neutral-800">
                      {language === 'bn' ? prod.warrantyBn || '৩ দিনের রিটার্ন' : prod.warranty || '3-Day Return Policy'}
                    </div>
                  ))}

                  {/* Row 6: Key Specifications */}
                  <div className="font-semibold text-xs text-slate-500 dark:text-neutral-400 py-2 border-t border-slate-100 dark:border-neutral-800">Specifications</div>
                  {compareList.map((prod) => (
                    <div key={prod.id} className="text-xs space-y-1 py-2 border-t border-slate-100 dark:border-neutral-800">
                      {prod.specifications.slice(0, 3).map((spec, i) => (
                        <div key={i} className="text-[11px]">
                          <span className="text-slate-400 dark:text-neutral-500">{language === 'bn' ? spec.labelBn : spec.label}:</span>{' '}
                          <span className="font-medium text-slate-800 dark:text-neutral-200">{language === 'bn' ? spec.valueBn : spec.value}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
