import React from 'react';
import { Heart, Eye, ArrowRightLeft, Camera, Star, Play, Video, Package } from 'lucide-react';
import { Product } from '../../types';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { t } from '../../data/translations';
import {
  isVideoSource,
  getVideoThumbnailUrl,
  getVimeoEmbedUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
} from '../../utils';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  sourceLocation?: string;
  sourceLocationBn?: string;
  sectionId?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  sourceLocation,
  sourceLocationBn,
  sectionId,
}) => {
  const {
    language,
    navigateToProduct,
    selectedCategorySlug,
    selectedSubcategorySlug,
    toggleWishlist,
    isInWishlist,
    addToCompare,
    openQuickView,
  } = useShop();

  const tr = t[language];
  const isWishlisted = isInWishlist(product.id);

  // Compute percentage discount and regular price accurately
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
    <div
      id={`product-card-${product.id}`}
      data-product-slug={product.slug}
      onClick={() =>
        navigateToProduct(
          product.slug,
          sourceLocation || `Shelf · ${product.category}`,
          sourceLocationBn || `শেলফ · ${product.categoryBn || product.category}`,
          sectionId || `product-card-${product.id}`,
          {
            categorySlug:
              selectedCategorySlug ||
              (sectionId === 'section-category-view' || sectionId?.includes('baby-items')
                ? product.category
                : undefined),
            subcategorySlug: selectedSubcategorySlug || undefined,
            elementId: `product-card-${product.id}`,
            productId: product.id,
          }
        )
      }
      className="group relative bg-white dark:bg-neutral-900 rounded-2xl border border-slate-200/90 dark:border-neutral-800 hover:border-blue-500 dark:hover:border-neutral-500 hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden cursor-pointer h-full"
    >
      {/* 1. Image / Video Container */}
      <div className="relative aspect-square bg-slate-50 dark:bg-neutral-800 overflow-hidden">
        {(() => {
          const validImages = (product.images || []).filter(Boolean);
          const validVideos = (product.videos || []).filter(Boolean);
          const primaryImage = validImages.find((src) => !isVideoSource(src)) || '';
          const primaryVideo =
            validVideos[0] || validImages.find((src) => isVideoSource(src)) || '';
          const videoThumb = primaryVideo ? getVideoThumbnailUrl(primaryVideo) : null;
          const vimeoEmbed =
            primaryVideo && !videoThumb ? getVimeoEmbedUrl(primaryVideo) : null;

          if (primaryImage) {
            return (
              <>
                <img
                  src={normalizeProductImageUrl(primaryImage)}
                  alt={product.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={(e) => {
                    applyGoogleDriveImageFallback(e.currentTarget, primaryImage);
                  }}
                />
                {primaryVideo && (
                  <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-xs shadow-2xs pointer-events-none">
                    <Video className="w-3 h-3" />
                    <span>{language === 'bn' ? 'ভিডিও' : 'Video'}</span>
                  </div>
                )}
              </>
            );
          }

          if (primaryVideo) {
            return (
              <>
                {videoThumb ? (
                  <div className="relative w-full h-full bg-slate-950">
                    <img
                      src={videoThumb}
                      alt={product.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        applyGoogleDriveImageFallback(e.currentTarget, primaryVideo);
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                      <div className="w-10 h-10 rounded-full bg-slate-950/75 text-white flex items-center justify-center shadow-md backdrop-blur-xs">
                        <Play className="w-4 h-4 fill-white ml-0.5" />
                      </div>
                    </div>
                  </div>
                ) : vimeoEmbed ? (
                  <iframe
                    src={vimeoEmbed}
                    title={product.name}
                    className="w-full h-full border-0 pointer-events-none bg-slate-950"
                    allow="autoplay; fullscreen; picture-in-picture"
                  />
                ) : (
                  <video
                    src={primaryVideo}
                    muted
                    autoPlay
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 bg-slate-950"
                  />
                )}
                <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold flex items-center gap-1 backdrop-blur-xs shadow-2xs pointer-events-none">
                  <Play className="w-2.5 h-2.5 fill-white" />
                  <span>{language === 'bn' ? 'ভিডিও' : 'Video'}</span>
                </div>
              </>
            );
          }

          return (
            <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-neutral-600">
              <Package className="w-10 h-10" />
            </div>
          );
        })()}

        {/* Discount Badge */}
        {discountPercent > 0 && (
          <div className="absolute top-2 left-2 bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 font-extrabold text-[11px] px-1.5 py-0.5 rounded-sm shadow-2xs tabular-nums leading-tight">
            -{discountPercent}%
          </div>
        )}

        {/* Camera visual search icon in bottom-right matching screenshot */}
        <div className="absolute bottom-2 right-2 p-1.5 rounded-full bg-black/40 dark:bg-neutral-950/75 text-white backdrop-blur-xs shadow-2xs pointer-events-none group-hover:bg-blue-600/80 dark:group-hover:bg-neutral-100 dark:group-hover:text-neutral-950 transition-colors">
          <Camera className="w-3.5 h-3.5 opacity-90" />
        </div>

        {/* Hover Quick Action Icons */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            className={`p-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 dark:border dark:border-neutral-700 shadow-md transition-colors ${
              isWishlisted ? 'text-blue-600 dark:text-white' : 'text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-white'
            }`}
            title="Wishlist"
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-blue-600 text-blue-600 dark:fill-white dark:text-white' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openQuickView(product);
            }}
            className="p-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 dark:border dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-white shadow-md transition-colors"
            title={tr.quickView}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              addToCompare(product);
            }}
            className="p-1.5 rounded-full bg-white/95 dark:bg-neutral-900/95 dark:border dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:text-blue-600 dark:hover:text-white shadow-md transition-colors"
            title="Compare"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Content Info */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Price & Rating Line matching reference screenshot */}
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-sm sm:text-base font-black text-blue-600 dark:text-neutral-100 tabular-nums">
                {formatBDT(product.discountPrice)}
              </span>
              {regularPrice > product.discountPrice && (
                <span className="text-[11px] font-medium text-slate-400 dark:text-neutral-500 line-through tabular-nums">
                  {formatBDT(regularPrice)}
                </span>
              )}
            </div>

            {/* Stars rating with numeric score */}
            <div className="flex items-center gap-1 shrink-0">
              <div className="flex text-amber-400 dark:text-neutral-200">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-2.5 h-2.5 ${
                      s <= Math.round(product.rating)
                        ? 'fill-amber-400 text-amber-400 dark:fill-neutral-200 dark:text-neutral-200'
                        : 'fill-slate-200 text-slate-200 dark:fill-neutral-700 dark:text-neutral-700'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[10px] font-bold text-slate-700 dark:text-neutral-300 tabular-nums">
                {product.rating}
              </span>
            </div>
          </div>

          {/* Product Name (truncated to 1 or 2 lines) */}
          <h3 className="text-xs font-normal text-slate-700 dark:text-neutral-200 line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-white transition-colors">
            {language === 'bn' ? product.nameBn : product.name}
          </h3>

          {/* SKU Code */}
          {product.sku && (
            <p className="mt-0.5 text-[10px] font-mono text-slate-500 dark:text-neutral-400 truncate tabular-nums">
              {tr.sku}: {product.sku}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
