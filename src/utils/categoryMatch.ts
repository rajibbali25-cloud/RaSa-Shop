import { Product } from '../types';

export const doesProductMatchCategory = (product: Product, categorySlug: string): boolean => {
  const pCat = (product.category || '').toLowerCase().trim();
  const normalizedCat = categorySlug.toLowerCase().trim();
  if (!normalizedCat) return true;

  return (
    pCat === normalizedCat ||
    (normalizedCat === 'baby-items' && (pCat === 'baby-items' || pCat === 'kids-baby')) ||
    (normalizedCat === 'mens-wear' &&
      (pCat === 'mens-wear' || pCat === 'mens-clothing' || pCat === 'mens-fashion')) ||
    (normalizedCat === 'womens-wear' &&
      (pCat === 'womens-wear' ||
        pCat === 'womens-clothing' ||
        pCat === 'womens-fashion' ||
        pCat === 'clothing')) ||
    (normalizedCat === 'shoes' && (pCat === 'shoes' || pCat === 'footwear')) ||
    (normalizedCat === 'beauty' &&
      (pCat === 'beauty' || pCat === 'beauty-care' || pCat === 'beauty-personal-care')) ||
    (normalizedCat === 'stationery' && (pCat === 'stationery' || pCat === 'office-school')) ||
    (normalizedCat === 'home-kitchen' && (pCat === 'home-kitchen' || pCat === 'home-living'))
  );
};

export const doesProductMatchSubcategory = (
  product: Product,
  subcategorySlug: string,
  subcategoryName?: string
): boolean => {
  const pSub = (product.subcategory || '').toLowerCase().trim();
  const normalizedSub = subcategorySlug.toLowerCase().trim();
  const normalizedName = (subcategoryName || '').toLowerCase().trim();
  if (!normalizedSub) return true;
  if (!pSub) return false;

  const slugifiedPSub = pSub.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  return (
    pSub === normalizedSub ||
    slugifiedPSub === normalizedSub ||
    (Boolean(normalizedName) && (pSub === normalizedName || slugifiedPSub === normalizedName.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))) ||
    (normalizedSub === 'shirt' && (pSub === 'shirt' || pSub === 'shirts')) ||
    (normalizedSub === 'shirts' && (pSub === 'shirt' || pSub === 'shirts')) ||
    (normalizedSub === 't-shirt' && (pSub === 't-shirt' || pSub === 't-shirts')) ||
    (normalizedSub === 't-shirts' && (pSub === 't-shirt' || pSub === 't-shirts')) ||
    (normalizedSub === 'jacket' &&
      (pSub === 'jacket' || pSub === 'jackets' || pSub === 'jackets-blazers')) ||
    (normalizedSub === 'jackets' &&
      (pSub === 'jacket' || pSub === 'jackets' || pSub === 'jackets-blazers')) ||
    (normalizedSub === 'pants' &&
      (pSub === 'pants' || pSub === 'pant' || pSub === 'jeans' || pSub === 'trousers')) ||
    (normalizedSub === 'boxer-shorts' &&
      (pSub === 'boxer-shorts' || pSub === 'boxer' || pSub === 'boxers')) ||
    (normalizedSub === 'dress' && (pSub === 'dress' || pSub === 'dresses')) ||
    (normalizedSub === 'dresses' && (pSub === 'dress' || pSub === 'dresses')) ||
    (normalizedSub === 'bra-panties' &&
      (pSub === 'bra-panties' || pSub === 'bra-panti' || pSub === 'lingerie')) ||
    (normalizedSub === 'mens-shoes' &&
      (pSub === 'mens-shoes' || pSub === 'canvas-sneakers' || pSub === 'loafers-oxfords')) ||
    (normalizedSub === 'audio-headphones' &&
      (pSub === 'audio-headphones' || pSub === 'smart-audio')) ||
    (normalizedSub === 'cookware' &&
      (pSub === 'cookware' || pSub === 'coffee-tea-makers'))
  );
};
