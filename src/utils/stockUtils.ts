import { CartItem, Product, ProductColor } from '../types';

export function getEffectiveProductStock(
  product: Pick<Product, 'stock' | 'inStock'>
): number {
  if (product.inStock === false) return 0;
  return Math.max(0, Math.floor(Number(product.stock) || 0));
}

export function isSameColorVariant(
  itemColor: ProductColor | undefined,
  colorHex?: string,
  colorName?: string
): boolean {
  const itemHex = (itemColor?.hex || '').trim().toLowerCase();
  const targetHex = (colorHex || '').trim().toLowerCase();
  if (itemHex !== targetHex) return false;

  const itemName = (itemColor?.name || '').trim().toLowerCase();
  const targetName = (colorName || '').trim().toLowerCase();
  if (itemName && targetName) {
    return itemName === targetName;
  }
  return true;
}

export function getCartQuantityForProduct(
  cart: CartItem[],
  productId: string,
  exclude?: { size?: string; colorHex?: string; colorName?: string }
): number {
  return cart.reduce((sum, item) => {
    if (item.product.id !== productId) return sum;
    if (
      exclude &&
      item.selectedSize === exclude.size &&
      isSameColorVariant(item.selectedColor, exclude.colorHex, exclude.colorName)
    ) {
      return sum;
    }
    return sum + Math.max(0, Math.floor(Number(item.quantity) || 0));
  }, 0);
}

export function getMaxQuantityForLine(
  product: Product,
  cart: CartItem[],
  size?: string,
  colorHex?: string,
  colorName?: string
): number {
  const totalStock = getEffectiveProductStock(product);
  if (totalStock <= 0) return 0;

  const otherProductQty = getCartQuantityForProduct(cart, product.id, {
    size,
    colorHex,
    colorName,
  });
  const remainingGlobal = Math.max(0, totalStock - otherProductQty);

  const matchedColor =
    (colorHex || colorName) && Array.isArray(product.colors)
      ? product.colors.find((c) => isSameColorVariant(c, colorHex, colorName))
      : undefined;

  let colorRemaining = remainingGlobal;
  if (matchedColor && typeof matchedColor.stock === 'number') {
    const colorCap = Math.max(0, Math.floor(Number(matchedColor.stock)));
    const otherSameColorQty = cart.reduce((sum, item) => {
      if (
        item.product.id === product.id &&
        isSameColorVariant(item.selectedColor, colorHex, colorName) &&
        item.selectedSize !== size
      ) {
        return sum + Math.max(0, Math.floor(Number(item.quantity) || 0));
      }
      return sum;
    }, 0);
    colorRemaining = Math.min(remainingGlobal, Math.max(0, colorCap - otherSameColorQty));
  }

  if (size && Array.isArray(product.sizeVariants) && product.sizeVariants.length > 0) {
    const matchedVariant = product.sizeVariants.find((sv) => sv.size === size);
    if (matchedVariant && typeof matchedVariant.stock === 'number') {
      const variantCap = Math.max(0, Math.floor(Number(matchedVariant.stock)));
      const otherSameSizeQty = cart.reduce((sum, item) => {
        if (
          item.product.id === product.id &&
          item.selectedSize === size &&
          !isSameColorVariant(item.selectedColor, colorHex, colorName)
        ) {
          return sum + Math.max(0, Math.floor(Number(item.quantity) || 0));
        }
        return sum;
      }, 0);
      const remainingSize = Math.max(0, variantCap - otherSameSizeQty);
      return Math.min(colorRemaining, remainingSize);
    }
  }

  return colorRemaining;
}

export interface StockAdjustmentItem {
  productId: string;
  quantity: number;
  size?: string;
  colorName?: string;
  colorHex?: string;
}

export interface ProductStockUpdateResult {
  stock: number;
  inStock: boolean;
  soldCount: number;
  sizeVariants?: Product['sizeVariants'];
  colors?: ProductColor[];
  sizeVariantsChanged: boolean;
  colorsChanged: boolean;
}

export function computeProductStockAdjustment(
  product: Product,
  itemsForProduct: StockAdjustmentItem[],
  mode: 'decrement' | 'restore' = 'decrement'
): ProductStockUpdateResult {
  let nextStock = Math.max(0, Math.floor(Number(product.stock) || 0));
  let nextSoldCount = Math.max(0, Math.floor(Number(product.soldCount) || 0));
  const nextSizeVariants = Array.isArray(product.sizeVariants)
    ? product.sizeVariants.map((sv) => ({ ...sv }))
    : undefined;
  const nextColors = Array.isArray(product.colors)
    ? product.colors.map((c) => ({ ...c }))
    : undefined;

  let sizeVariantsChanged = false;
  let colorsChanged = false;

  for (const item of itemsForProduct) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    if (mode === 'decrement') {
      nextStock = Math.max(0, nextStock - qty);
      nextSoldCount = nextSoldCount + qty;
    } else {
      nextStock = nextStock + qty;
      nextSoldCount = Math.max(0, nextSoldCount - qty);
    }

    if (nextColors && (item.colorHex || item.colorName)) {
      const targetColor =
        (item.colorHex
          ? nextColors.find((c) => isSameColorVariant(c, item.colorHex, item.colorName))
          : undefined) ||
        (item.colorName
          ? nextColors.find(
              (c) => (c.name || '').trim().toLowerCase() === item.colorName!.trim().toLowerCase()
            )
          : undefined);

      if (targetColor && typeof targetColor.stock === 'number') {
        const currentColorStock = Math.max(0, Math.floor(Number(targetColor.stock)));
        targetColor.stock =
          mode === 'decrement'
            ? Math.max(0, currentColorStock - qty)
            : currentColorStock + qty;
        colorsChanged = true;
      }
    }

    if (nextSizeVariants && item.size) {
      const targetVariant = nextSizeVariants.find((sv) => sv.size === item.size);
      if (targetVariant && typeof targetVariant.stock === 'number') {
        const currentVarStock = Math.max(0, Math.floor(Number(targetVariant.stock)));
        targetVariant.stock =
          mode === 'decrement'
            ? Math.max(0, currentVarStock - qty)
            : currentVarStock + qty;
        sizeVariantsChanged = true;
      }
    }
  }

  return {
    stock: nextStock,
    inStock: nextStock > 0,
    soldCount: nextSoldCount,
    sizeVariants: nextSizeVariants,
    colors: nextColors,
    sizeVariantsChanged,
    colorsChanged,
  };
}

