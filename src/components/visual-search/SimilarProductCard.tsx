import React from 'react';
import { ShoppingCart, Eye, Star, Play, Package } from 'lucide-react';
import { Product } from '../../types';
import { formatBDT } from '../../data/bangladeshData';
import {
  isVideoSource,
  getVideoThumbnailUrl,
  getVimeoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

export interface ScoredProduct {
  product: Product;
  similarityScore: number;
}

interface SimilarProductCardProps {
  item: ScoredProduct;
  language: 'en' | 'bn';
  onViewProduct: (slug: string) => void;
  onAddToCart: (product: Product) => void;
}

export const SimilarProductCard: React.FC<SimilarProductCardProps> = ({
  item,
  language,
  onViewProduct,
  onAddToCart,
}) => {
  const { product, similarityScore } = item;

  const discountPercent =
    product.discountPercentage > 0
      ? product.discountPercentage
      : product.regularPrice > product.discountPrice
      ? Math.round(((product.regularPrice - product.discountPrice) / product.regularPrice) * 100)
      : 0;

  const regularPrice =
    product.regularPrice && product.regularPrice > product.discountPrice
      ? product.regularPrice
      : discountPercent > 0
      ? Math.round(product.discountPrice / (1 - discountPercent / 100))
      : product.discountPrice;

  return (
    <div className="group p-2.5 rounded-2xl border border-slate-200 dark:border-neutral-800 hover:border-blue-500 dark:hover:border-neutral-600 bg-white dark:bg-neutral-900 transition-all hover:shadow-md flex flex-col justify-between">
      <div>
        <div
          onClick={() => onViewProduct(product.slug)}
          className="relative aspect-square rounded-xl overflow-hidden bg-slate-50 dark:bg-neutral-800 mb-2 cursor-pointer"
        >
          {(() => {
            const primaryImg = product.images?.find((src) => Boolean(src && !isVideoSource(src))) || '';
            const primaryVid = product.videos?.[0] || '';
            if (primaryImg) {
              return (
                <img
                  src={normalizeProductImageUrl(primaryImg)}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    applyGoogleDriveImageFallback(e.currentTarget, primaryImg);
                  }}
                />
              );
            }
            if (primaryVid) {
              const videoThumb = getVideoThumbnailUrl(primaryVid);
              const vimeoEmbed = !videoThumb ? getVimeoEmbedUrl(primaryVid) : null;
              if (videoThumb) {
                return (
                  <div className="relative w-full h-full bg-slate-950">
                    <img
                      src={videoThumb}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        applyGoogleDriveImageFallback(e.currentTarget, primaryVid);
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <Play className="w-6 h-6 text-white fill-white" />
                    </div>
                  </div>
                );
              }
              if (vimeoEmbed) {
                return (
                  <iframe
                    src={vimeoEmbed}
                    title={product.name}
                    className="w-full h-full border-0 pointer-events-none bg-slate-950"
                  />
                );
              }
              return (
                <video
                  src={primaryVid}
                  muted
                  autoPlay
                  loop
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover bg-slate-950"
                />
              );
            }
            return (
              <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-neutral-600">
                <Package className="w-8 h-8" />
              </div>
            );
          })()}
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-blue-600/90 dark:bg-neutral-950/90 dark:border dark:border-neutral-700 text-white dark:text-neutral-100 text-[10px] font-extrabold tabular-nums">
            {similarityScore}% Match
          </span>
          {discountPercent > 0 && (
            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[10px] font-extrabold tabular-nums">
              -{discountPercent}%
            </span>
          )}
        </div>

        <h5
          onClick={() => onViewProduct(product.slug)}
          className="text-xs font-bold text-slate-800 dark:text-neutral-100 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-white cursor-pointer"
        >
          {language === 'bn' ? product.nameBn : product.name}
        </h5>

        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs font-extrabold text-blue-600 dark:text-neutral-100 tabular-nums">
              {formatBDT(product.discountPrice)}
            </span>
            {regularPrice > product.discountPrice && (
              <span className="text-[10px] text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                {formatBDT(regularPrice)}
              </span>
            )}
          </div>
          <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500 dark:text-neutral-300 tabular-nums">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200" />
            {product.rating}
          </span>
        </div>
      </div>

      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-neutral-800 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAddToCart(product)}
          disabled={!product.inStock}
          className="flex-1 py-1.5 px-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white disabled:bg-slate-300 dark:disabled:bg-neutral-700 text-white dark:text-neutral-950 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <ShoppingCart className="w-3 h-3" />
          <span>{language === 'bn' ? 'কার্ট' : 'Add'}</span>
        </button>
        <button
          type="button"
          onClick={() => onViewProduct(product.slug)}
          className="py-1.5 px-2.5 rounded-xl bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
          title={language === 'bn' ? 'বিস্তারিত দেখুন' : 'View Product'}
        >
          <Eye className="w-3 h-3" />
          <span>{language === 'bn' ? 'দেখুন' : 'View'}</span>
        </button>
      </div>
    </div>
  );
};
