import { Product, ProductColor } from '../types';

interface PaletteColor {
  name: string;
  nameBn: string;
  hex: string;
  keywords: string[];
}

const COLOR_PALETTE: PaletteColor[] = [
  {
    name: 'Sky Blue',
    nameBn: 'স্কাই ব্লু',
    hex: '#38bdf8',
    keywords: ['sky blue', 'light blue', 'baby blue', 'powder blue', 'আকাশি'],
  },
  {
    name: 'Navy Blue',
    nameBn: 'নেভি ব্লু',
    hex: '#1e3a8a',
    keywords: ['navy blue', 'navy', 'indigo', 'denim', 'নেভি'],
  },
  {
    name: 'Olive Green',
    nameBn: 'অলিভ গ্রিন',
    hex: '#4d7c0f',
    keywords: ['olive green', 'olive', 'army green', 'sage', 'moss', 'অলিভ'],
  },
  {
    name: 'Cream Ivory',
    nameBn: 'ক্রিম আইভরি',
    hex: '#f5f0e1',
    keywords: ['off-white', 'off white', 'ivory', 'cream', 'ক্রিম'],
  },
  {
    name: 'Rose Pink',
    nameBn: 'রোজ পিংক',
    hex: '#f472b6',
    keywords: ['rose pink', 'pink', 'rose', 'blush', 'fuchsia', 'magenta', 'পিংক', 'গোলাপি'],
  },
  {
    name: 'Royal Blue',
    nameBn: 'রয়্যাল ব্লু',
    hex: '#2563eb',
    keywords: ['royal blue', 'blue', 'cobalt', 'sapphire', 'ব্লু', 'নীল'],
  },
  {
    name: 'Maroon',
    nameBn: 'মেরুন',
    hex: '#881337',
    keywords: ['maroon', 'burgundy', 'wine', 'মেরুন'],
  },
  {
    name: 'Crimson Red',
    nameBn: 'ক্রিমসন রেড',
    hex: '#dc2626',
    keywords: ['crimson', 'scarlet', 'ruby', 'cherry', 'red', 'রেড', 'লাল'],
  },
  {
    name: 'Warm Beige',
    nameBn: 'ওয়ার্ম বেইজ',
    hex: '#d6c0a1',
    keywords: ['beige', 'khaki', 'sand', 'taupe', 'camel', 'oatmeal', 'tan', 'বেইজ'],
  },
  {
    name: 'Pearl White',
    nameBn: 'পার্ল হোয়াইট',
    hex: '#f8fafc',
    keywords: ['pearl white', 'pure white', 'snow white', 'white', 'হোয়াইট', 'সাদা'],
  },
  {
    name: 'Jet Black',
    nameBn: 'জেট ব্ল্যাক',
    hex: '#111827',
    keywords: ['jet black', 'matte black', 'black', 'ebony', 'onyx', 'ব্ল্যাক', 'কালো'],
  },
  {
    name: 'Charcoal Gray',
    nameBn: 'চারকোল গ্রে',
    hex: '#475569',
    keywords: ['charcoal', 'slate', 'graphite', 'grey', 'gray', 'গ্রে', 'ধূসর'],
  },
  {
    name: 'Metallic Silver',
    nameBn: 'মেটালিক সিলভার',
    hex: '#cbd5e1',
    keywords: ['silver', 'chrome', 'platinum', 'stainless', 'সিলভার'],
  },
  {
    name: 'Champagne Gold',
    nameBn: 'শ্যাম্পেইন গোল্ড',
    hex: '#eab308',
    keywords: ['champagne', 'golden', 'gold', 'mustard', 'yellow', 'lemon', 'amber', 'গোল্ড', 'হলুদ'],
  },
  {
    name: 'Emerald Green',
    nameBn: 'এমেরাল্ড গ্রিন',
    hex: '#10b981',
    keywords: ['emerald', 'mint', 'forest green', 'green', 'গ্রিন', 'সবুজ'],
  },
  {
    name: 'Teal',
    nameBn: 'টিল',
    hex: '#0d9488',
    keywords: ['teal', 'turquoise', 'aqua', 'cyan'],
  },
  {
    name: 'Coral Orange',
    nameBn: 'কোরাল অরেঞ্জ',
    hex: '#f97316',
    keywords: ['coral', 'peach', 'tangerine', 'orange', 'অরেঞ্জ', 'কমলা'],
  },
  {
    name: 'Lavender Purple',
    nameBn: 'ল্যাভেন্ডার পার্পল',
    hex: '#9333ea',
    keywords: ['lavender', 'lilac', 'violet', 'purple', 'plum', 'পার্পল', 'বেগুনি'],
  },
  {
    name: 'Chestnut Brown',
    nameBn: 'চেস্টনাট ব্রাউন',
    hex: '#78350f',
    keywords: ['chestnut', 'chocolate', 'coffee', 'espresso', 'walnut', 'brown', 'ব্রাউন', 'বাদামি'],
  },
  {
    name: 'Floral Multi',
    nameBn: 'ফ্লোরাল মাল্টি',
    hex: '#ec4899',
    keywords: ['multicolor', 'multi-color', 'rainbow', 'floral', 'polka', 'printed'],
  },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
}

export function generateColorNameFromHex(hex: string): { name: string; nameBn: string } {
  const target = hexToRgb(hex);
  if (!target) {
    return { name: 'Classic Black', nameBn: 'ক্লাসিক ব্ল্যাক' };
  }

  let best = COLOR_PALETTE[0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const item of COLOR_PALETTE) {
    const rgb = hexToRgb(item.hex);
    if (!rgb) continue;
    const dist =
      (target.r - rgb.r) ** 2 +
      (target.g - rgb.g) ** 2 +
      (target.b - rgb.b) ** 2;
    if (dist < minDistance) {
      minDistance = dist;
      best = item;
    }
  }

  return { name: best.name, nameBn: best.nameBn };
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const CATEGORY_FALLBACK_COLORS: Record<string, PaletteColor[]> = {
  'baby-items': [
    COLOR_PALETTE[4], // Rose Pink
    COLOR_PALETTE[0], // Sky Blue
    COLOR_PALETTE[3], // Cream Ivory
    COLOR_PALETTE[8], // Warm Beige
  ],
  'mens-wear': [
    COLOR_PALETTE[1], // Navy Blue
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[11], // Charcoal Gray
    COLOR_PALETTE[2], // Olive Green
  ],
  'womens-wear': [
    COLOR_PALETTE[4], // Rose Pink
    COLOR_PALETTE[6], // Maroon
    COLOR_PALETTE[3], // Cream Ivory
    COLOR_PALETTE[17], // Lavender Purple
  ],
  shoes: [
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[18], // Chestnut Brown
    COLOR_PALETTE[9], // Pearl White
    COLOR_PALETTE[1], // Navy Blue
  ],
  watches: [
    COLOR_PALETTE[12], // Metallic Silver
    COLOR_PALETTE[13], // Champagne Gold
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[1], // Navy Blue
  ],
  eyewear: [
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[13], // Champagne Gold
    COLOR_PALETTE[18], // Chestnut Brown
    COLOR_PALETTE[12], // Metallic Silver
  ],
  jewelry: [
    COLOR_PALETTE[13], // Champagne Gold
    COLOR_PALETTE[12], // Metallic Silver
    COLOR_PALETTE[4], // Rose Pink
  ],
  beauty: [
    COLOR_PALETTE[4], // Rose Pink
    COLOR_PALETTE[16], // Coral Orange
    COLOR_PALETTE[6], // Maroon
    COLOR_PALETTE[3], // Cream Ivory
  ],
  bags: [
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[18], // Chestnut Brown
    COLOR_PALETTE[8], // Warm Beige
    COLOR_PALETTE[1], // Navy Blue
  ],
  electronics: [
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[12], // Metallic Silver
    COLOR_PALETTE[11], // Charcoal Gray
    COLOR_PALETTE[9], // Pearl White
  ],
  'home-kitchen': [
    COLOR_PALETTE[12], // Metallic Silver
    COLOR_PALETTE[9], // Pearl White
    COLOR_PALETTE[15], // Teal
    COLOR_PALETTE[11], // Charcoal Gray
  ],
};

function matchesKeyword(haystack: string, keyword: string): boolean {
  if (/^[a-z0-9\s-]+$/i.test(keyword)) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    return regex.test(haystack);
  }
  return haystack.includes(keyword);
}

export function getAutoProductColor(
  product: Pick<Partial<Product>, 'id' | 'name' | 'nameBn' | 'description' | 'slug' | 'category' | 'images'>,
  preferredHex?: string
): ProductColor {
  const searchSpace = `${product.name || ''} ${product.nameBn || ''} ${product.slug || ''} ${product.description || ''}`.toLowerCase();

  for (const paletteColor of COLOR_PALETTE) {
    if (paletteColor.keywords.some((kw) => matchesKeyword(searchSpace, kw))) {
      return {
        name: paletteColor.name,
        nameBn: paletteColor.nameBn,
        hex: preferredHex && preferredHex !== '#111827' ? preferredHex : paletteColor.hex,
        image: product.images?.[0] || '',
      };
    }
  }

  if (preferredHex && preferredHex.trim() && preferredHex.toLowerCase() !== '#111827') {
    const fromHex = generateColorNameFromHex(preferredHex);
    return {
      name: fromHex.name,
      nameBn: fromHex.nameBn,
      hex: preferredHex,
      image: product.images?.[0] || '',
    };
  }

  const categoryKey = (product.category || '').toLowerCase().trim();
  const pool = CATEGORY_FALLBACK_COLORS[categoryKey] || [
    COLOR_PALETTE[10], // Jet Black
    COLOR_PALETTE[1],  // Navy Blue
    COLOR_PALETTE[3],  // Cream Ivory
    COLOR_PALETTE[11], // Charcoal Gray
    COLOR_PALETTE[4],  // Rose Pink
  ];

  const seed = `${product.id || ''}-${product.slug || ''}-${product.name || 'product'}`;
  const chosen = pool[hashString(seed) % pool.length];

  return {
    name: chosen.name,
    nameBn: chosen.nameBn,
    hex: chosen.hex,
    image: product.images?.[0] || '',
  };
}

export function resolveProductColors(product: Product): ProductColor[] {
  const fallbackImage = product.images?.[0] || '';

  if (product.colors && product.colors.length > 0) {
    return product.colors.map((col) => {
      const trimmedName = (col.name || '').trim();
      const isPlaceholderName =
        !trimmedName ||
        trimmedName.toLowerCase() === 'default' ||
        trimmedName === 'ডিফল্ট';

      if (!isPlaceholderName) {
        return {
          ...col,
          image: col.image || fallbackImage,
        };
      }

      const generated = getAutoProductColor(product, col.hex);
      return {
        name: generated.name,
        nameBn: col.nameBn && col.nameBn !== 'ডিফল্ট' ? col.nameBn : generated.nameBn,
        hex: col.hex || generated.hex,
        image: col.image || fallbackImage,
      };
    });
  }

  return [getAutoProductColor(product)];
}

export function hasMultipleColors(
  product: Pick<Product, 'id' | 'name' | 'nameBn' | 'description' | 'slug' | 'category' | 'images' | 'colors'>
): boolean {
  if (Array.isArray(product.colors) && product.colors.length > 1) {
    return true;
  }
  return false;
}

