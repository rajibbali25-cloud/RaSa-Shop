import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import { Product } from '../types';
import { ScoredProduct } from '../components/visual-search/SimilarProductCard';
import { isVideoSource, normalizeProductImageUrl } from './index';

interface CatalogVisualFeature {
  url: string;
  embedding: Float32Array | null;
  gridDescriptor: Float32Array;
  colorName: string;
  rgb: [number, number, number];
}

export interface VisualSearchResultPayload {
  results: ScoredProduct[];
  detectedItem?: string;
  detectedCategory?: string;
  detectedColor?: string;
}

const CATALOG_CACHE = new Map<string, CatalogVisualFeature>();
let modelPromise: Promise<mobilenet.MobileNet | null> | null = null;

// Maps ImageNet object labels from MobileNet to e-commerce keywords & store categories
const LABEL_TO_KEYWORDS: Array<{ match: RegExp; keywords: string[]; categoryHint: string }> = [
  {
    match: /shoe|sneaker|sandal|clog|loafer|boot|footwear|slipper|running shoe|moccasin/i,
    keywords: ['shoe', 'shoes', 'sneaker', 'loafer', 'sandal', 'wedge', 'boot', 'walking', 'footwear', 'heel'],
    categoryHint: 'Shoes',
  },
  {
    match: /watch|stopwatch|clock|timepiece|chronometer/i,
    keywords: ['watch', 'watches', 'smartwatch', 'amoled', 'chronos', 'mechanical', 'dial', 'strap'],
    categoryHint: 'Watches',
  },
  {
    match: /backpack|bag|handbag|purse|mailbag|satchel|tote|wallet|luggage|suitcase/i,
    keywords: ['bag', 'bags', 'backpack', 'handbag', 'tote', 'wallet', 'purse', 'leather', 'pack'],
    categoryHint: 'Bags',
  },
  {
    match: /headphone|earphone|headset|microphone|loudspeaker|speaker|ipod|cellular|phone|earpiece/i,
    keywords: ['headphone', 'headphones', 'earbud', 'earbuds', 'audio', 'speaker', 'anc', 'wireless', 'electronics'],
    categoryHint: 'Electronics',
  },
  {
    match: /keyboard|mouse|laptop|monitor|computer|notebook|power|adapter|charger|radio|joystick/i,
    keywords: ['keyboard', 'mouse', 'electronics', 'charger', 'powerbank', 'tech', 'wireless', 'gadget'],
    categoryHint: 'Electronics',
  },
  {
    match: /sunglass|glasses|spectacle|eyeglass|goggle/i,
    keywords: ['eyewear', 'sunglass', 'sunglasses', 'glasses', 'polarized', 'uv', 'frame'],
    categoryHint: 'Eyewear',
  },
  {
    match: /necklace|ring|bracelet|chain|earring|jewel|pearl|diamond|bead/i,
    keywords: ['jewelry', 'jewellery', 'necklace', 'pearl', 'ring', 'bracelet', 'gold', 'silver'],
    categoryHint: 'Jewelry',
  },
  {
    match: /dress|gown|skirt|frock|vestment|kimono|abaya|robe/i,
    keywords: ['dress', 'gown', 'frock', 'kurti', 'women', 'baby', 'floral', 'romper'],
    categoryHint: "Women's Wear",
  },
  {
    match: /sweater|cardigan|sweatshirt|hoodie|jacket|coat|trench|parka|jersey|pullover/i,
    keywords: ['sweater', 'knitwear', 'hoodie', 'jacket', 'cardigan', 'turtleneck', 'mens', 'winter'],
    categoryHint: "Men's Wear",
  },
  {
    match: /shirt|tee|polo|tunic|blouse|pajama|garment|suit|blazer|jean|trouser|pant/i,
    keywords: ['shirt', 't-shirt', 'polo', 'panjabi', 'kurta', 'denim', 'wear', 'cotton', 'men', 'women'],
    categoryHint: "Men's Wear",
  },
  {
    match: /vase|pot|pan|kettle|teapot|espresso|coffee|plate|bowl|cup|mug|pitcher|blender|frying|cooker|kitchen/i,
    keywords: ['vase', 'ceramic', 'pan', 'pot', 'kettle', 'espresso', 'kitchen', 'home', 'dining', 'plate'],
    categoryHint: 'Home & Kitchen',
  },
  {
    match: /perfume|lotion|lipstick|cream|cosmetic|soap|bottle|sunscreen|face powder|makeup/i,
    keywords: ['beauty', 'cream', 'serum', 'lipstick', 'skincare', 'perfume', 'cosmetic', 'makeup'],
    categoryHint: 'Beauty',
  },
  {
    match: /book|notebook|binder|envelope|pen|pencil|crayon|stationery|diary/i,
    keywords: ['stationery', 'notebook', 'pen', 'journal', 'diary', 'office', 'organizer'],
    categoryHint: 'Stationery',
  },
  {
    match: /baby|bib|cradle|pacifier|diaper|doll|teddy|toy/i,
    keywords: ['baby', 'kids', 'infant', 'romper', 'frock', 'toddler', 'children'],
    categoryHint: 'Baby Items',
  },
  {
    match: /dumbbell|barbell|ball|racket|bicycle|tent|backpack|helmet|fitness|sport/i,
    keywords: ['sports', 'fitness', 'outdoor', 'gym', 'gear', 'camping'],
    categoryHint: 'Sports',
  },
];

export function warmUpVisualSearchModel(): void {
  void getMobileNetModel();
}

async function getMobileNetModel(): Promise<mobilenet.MobileNet | null> {
  if (!modelPromise) {
    modelPromise = (async () => {
      try {
        await tf.ready();
        const model = await mobilenet.load({ version: 2, alpha: 0.5 });
        return model;
      } catch (err) {
        console.warn('MobileNet model load fallback:', err);
        return null;
      }
    })();
  }
  return modelPromise;
}

function classifyColorFromRgb(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;

  if (max < 55) return 'black';
  if (min > 205 && sat < 0.16) return 'white';
  if (sat < 0.15) {
    return max > 140 ? 'silver' : 'grey';
  }
  if (r > 195 && g > 165 && b > 125 && r >= g && g >= b) return 'beige';
  if (r > 180 && g > 140 && b < 110 && r - b > 60) return 'gold';
  if (r > 105 && g > 55 && b < 75 && r > g) return 'brown';
  if (r > 195 && g > 110 && b > 140 && r > g + 35) return 'pink';
  if (r > g + 45 && r > b + 45) return 'red';
  if (b > r + 25 && b >= g) return 'blue';
  if (g > r + 20 && g > b + 20) return 'green';
  if (r > 180 && g > 170 && b < 90) return 'yellow';
  if (r > 190 && g > 100 && b < 80) return 'orange';
  if (r > 110 && b > 120 && g < 100) return 'purple';
  return '';
}

function drawToStandardCanvas(img: HTMLImageElement, size = 224): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  const w = img.naturalWidth || img.width || size;
  const h = img.naturalHeight || img.height || size;
  const scale = Math.min(size / w, size / h);
  const drawW = w * scale;
  const drawH = h * scale;
  const dx = (size - drawW) / 2;
  const dy = (size - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas;
}

function extractCenterColorAndGrid(canvas: HTMLCanvasElement): {
  colorName: string;
  rgb: [number, number, number];
  gridDescriptor: Float32Array;
} {
  const small = document.createElement('canvas');
  small.width = 16;
  small.height = 16;
  const ctx = small.getContext('2d');
  if (!ctx) {
    return { colorName: '', rgb: [128, 128, 128], gridDescriptor: new Float32Array(768) };
  }
  ctx.drawImage(canvas, 0, 0, 16, 16);
  const data = ctx.getImageData(0, 0, 16, 16).data;

  // Build normalized RGB spatial descriptor focusing on center 12x12 foreground pixels
  const grid = new Float32Array(16 * 16 * 3);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let wSum = 0;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const idx = (y * 16 + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const gIdx = (y * 16 + x) * 3;
      grid[gIdx] = r / 255;
      grid[gIdx + 1] = g / 255;
      grid[gIdx + 2] = b / 255;

      // Center region (rows 3..12, cols 3..12), downweight pure white/near-white studio backdrop
      const inCenter = x >= 3 && x <= 12 && y >= 3 && y <= 12;
      const isNearWhiteBg = r > 238 && g > 238 && b > 238;
      const weight = inCenter ? (isNearWhiteBg ? 0.15 : 2.0) : isNearWhiteBg ? 0.05 : 0.4;
      rSum += r * weight;
      gSum += g * weight;
      bSum += b * weight;
      wSum += weight;
    }
  }

  // L2-normalize spatial grid
  let norm = 0;
  for (let i = 0; i < grid.length; i++) norm += grid[i] * grid[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < grid.length; i++) grid[i] /= norm;

  const avgR = Math.round(rSum / (wSum || 1));
  const avgG = Math.round(gSum / (wSum || 1));
  const avgB = Math.round(bSum / (wSum || 1));

  return {
    colorName: classifyColorFromRgb(avgR, avgG, avgB),
    rgb: [avgR, avgG, avgB],
    gridDescriptor: grid,
  };
}

function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

async function extractEmbedding(
  model: mobilenet.MobileNet,
  canvas: HTMLCanvasElement
): Promise<Float32Array | null> {
  try {
    const tensor = tf.tidy(() => {
      const activation = model.infer(canvas, true) as tf.Tensor;
      const flattened = activation.flatten();
      const norm = tf.norm(flattened);
      return tf.div(flattened, tf.maximum(norm, tf.scalar(1e-6)));
    });
    const data = await tensor.data();
    tensor.dispose();
    return new Float32Array(data);
  } catch {
    return null;
  }
}

async function loadImageCanvasFromSource(source: File | string): Promise<HTMLCanvasElement | null> {
  if (source instanceof File) {
    const objUrl = URL.createObjectURL(source);
    try {
      return await new Promise<HTMLCanvasElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(drawToStandardCanvas(img));
        img.onerror = () => resolve(null);
        img.src = objUrl;
      });
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  const loadUrl = (url: string, withCors: boolean) =>
    new Promise<HTMLCanvasElement | null>((resolve) => {
      const img = new Image();
      if (withCors) img.crossOrigin = 'anonymous';
      const timer = window.setTimeout(() => resolve(null), 4000);
      img.onload = () => {
        window.clearTimeout(timer);
        try {
          const canvas = drawToStandardCanvas(img);
          // Test pixel readability
          canvas.getContext('2d')?.getImageData(0, 0, 1, 1);
          resolve(canvas);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });

  if (source.startsWith('data:') || source.startsWith('blob:') || source.startsWith('/assets/')) {
    return loadUrl(source, false);
  }

  // Try direct CORS load first (fast for Unsplash), fall back to server /api/image-proxy
  const direct = await loadUrl(source, true);
  if (direct) return direct;

  if (source.startsWith('https://')) {
    return loadUrl(`/api/image-proxy?url=${encodeURIComponent(source)}`, false);
  }
  return null;
}

function getProductPrimaryImageUrl(product: Product): string {
  const raw = product.images?.find((src) => Boolean(src && !isVideoSource(src))) || '';
  return raw ? normalizeProductImageUrl(raw) : '';
}

async function getOrComputeProductFeature(
  product: Product,
  model: mobilenet.MobileNet | null
): Promise<CatalogVisualFeature | null> {
  const imageUrl = getProductPrimaryImageUrl(product);
  if (!imageUrl) return null;

  const cached = CATALOG_CACHE.get(product.id);
  if (cached && cached.url === imageUrl && (cached.embedding !== null || model === null)) {
    return cached;
  }

  const canvas = await loadImageCanvasFromSource(imageUrl);
  if (!canvas) return null;

  const { colorName, rgb, gridDescriptor } = extractCenterColorAndGrid(canvas);
  const embedding = model ? await extractEmbedding(model, canvas) : null;

  const feature: CatalogVisualFeature = {
    url: imageUrl,
    embedding,
    gridDescriptor,
    colorName,
    rgb,
  };
  CATALOG_CACHE.set(product.id, feature);
  return feature;
}

export async function runLocalVisualProductSearch(
  imageSource: File | string,
  products: Product[],
  fileNameHint = ''
): Promise<VisualSearchResultPayload> {
  const queryCanvas = await loadImageCanvasFromSource(imageSource);
  if (!queryCanvas) {
    throw new Error('Could not read the selected image. Please try another JPG, PNG, or WEBP file.');
  }

  const queryColorInfo = extractCenterColorAndGrid(queryCanvas);
  const model = await getMobileNetModel();

  let detectedLabels: Array<{ className: string; probability: number }> = [];
  let queryEmbedding: Float32Array | null = null;

  if (model) {
    try {
      const [predictions, emb] = await Promise.all([
        model.classify(queryCanvas, 5),
        extractEmbedding(model, queryCanvas),
      ]);
      detectedLabels = predictions || [];
      queryEmbedding = emb;
    } catch (err) {
      console.warn('MobileNet classification error:', err);
    }
  }

  // Derive semantic keywords and category hint from top predicted visual classes (+ optional filename hint)
  const inferredKeywords = new Set<string>();
  let inferredCategoryHint: string | undefined;
  let primaryItemLabel: string | undefined;

  if (detectedLabels.length > 0) {
    const cleanPrimary = detectedLabels[0].className.split(',')[0].trim();
    primaryItemLabel = cleanPrimary.replace(/\b\w/g, (c) => c.toUpperCase());

    for (const pred of detectedLabels) {
      if (pred.probability < 0.03) continue;
      const lower = pred.className.toLowerCase();
      lower
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
        .forEach((w) => inferredKeywords.add(w));

      for (const mapping of LABEL_TO_KEYWORDS) {
        if (mapping.match.test(lower)) {
          if (!inferredCategoryHint && pred.probability >= 0.08) {
            inferredCategoryHint = mapping.categoryHint;
          }
          mapping.keywords.forEach((kw) => inferredKeywords.add(kw));
        }
      }
    }
  }

  if (fileNameHint) {
    fileNameHint
      .toLowerCase()
      .replace(/\.(jpe?g|png|webp|gif)$/i, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !/^(img|dsc|photo|image|camera|capture|screenshot|\d+)$/.test(w))
      .forEach((w) => {
        inferredKeywords.add(w);
        for (const mapping of LABEL_TO_KEYWORDS) {
          if (mapping.match.test(w)) {
            mapping.keywords.forEach((kw) => inferredKeywords.add(kw));
          }
        }
      });
  }

  // Score text/category relevance first so we prioritize embedding candidate images efficiently
  const preScored = products.map((product) => {
    const haystack = `${product.name} ${product.category} ${product.subcategory} ${product.brand} ${product.description}`.toLowerCase();
    let semanticHits = 0;
    inferredKeywords.forEach((kw) => {
      if (product.name.toLowerCase().includes(kw)) semanticHits += 3;
      else if (product.category.toLowerCase().includes(kw) || product.subcategory.toLowerCase().includes(kw)) semanticHits += 2.5;
      else if (haystack.includes(kw)) semanticHits += 1;
    });
    return { product, semanticHits };
  });

  // Sort candidates so semantic matches & uncached items with images are evaluated (cap at 48 items per run)
  const candidatesToEmbed = [...preScored]
    .sort((a, b) => b.semanticHits - a.semanticHits)
    .slice(0, 48);

  // Extract visual features in parallel batches of 8 (cached across runs)
  const featureMap = new Map<string, CatalogVisualFeature>();
  for (let i = 0; i < candidatesToEmbed.length; i += 8) {
    const batch = candidatesToEmbed.slice(i, i + 8);
    const results = await Promise.allSettled(
      batch.map(async ({ product }) => {
        const feat = await getOrComputeProductFeature(product, model);
        return { id: product.id, feat };
      })
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.feat) {
        featureMap.set(r.value.id, r.value.feat);
      }
    }
  }

  // Compute combined visual embedding similarity + semantic similarity + color match
  const scored = candidatesToEmbed
    .map(({ product, semanticHits }) => {
      const feat = featureMap.get(product.id);
      let embSim = 0;
      let gridSim = 0;

      if (feat) {
        if (queryEmbedding && feat.embedding) {
          embSim = Math.max(0, cosineSimilarity(queryEmbedding, feat.embedding));
        }
        gridSim = Math.max(0, cosineSimilarity(queryColorInfo.gridDescriptor, feat.gridDescriptor));
      }

      // Color bonus from foreground color + product.colors
      let colorBonus = 0;
      if (queryColorInfo.colorName) {
        const qColor = queryColorInfo.colorName;
        const matchesProductColor =
          product.name.toLowerCase().includes(qColor) ||
          product.colors?.some((c) => c.name.toLowerCase().includes(qColor));
        if (matchesProductColor) colorBonus += 0.08;
        if (feat?.colorName === qColor) colorBonus += 0.07;
        else if (feat) {
          const dist = Math.hypot(
            queryColorInfo.rgb[0] - feat.rgb[0],
            queryColorInfo.rgb[1] - feat.rgb[1],
            queryColorInfo.rgb[2] - feat.rgb[2]
          );
          if (dist < 75) colorBonus += 0.05;
        }
      }

      const semanticScore = Math.min(1, semanticHits / 6);
      const rawCombined =
        queryEmbedding && feat?.embedding
          ? embSim * 0.62 + semanticScore * 0.28 + gridSim * 0.1 + colorBonus
          : semanticScore * 0.55 + gridSim * 0.35 + colorBonus;

      const similarityScore = Math.min(99, Math.max(55, Math.round(52 + rawCombined * 48)));

      return {
        product,
        embSim,
        semanticHits,
        rawCombined,
        similarityScore,
      };
    })
    .filter((item) => {
      // Keep visually similar or semantically matching products
      if (queryEmbedding) {
        return item.embSim >= 0.42 || item.semanticHits >= 2 || item.rawCombined >= 0.45;
      }
      return item.semanticHits > 0 || item.rawCombined >= 0.45;
    })
    .sort((a, b) => b.rawCombined - a.rawCombined)
    .slice(0, 6);

  return {
    results: scored.map(({ product, similarityScore }) => ({ product, similarityScore })),
    detectedItem: primaryItemLabel,
    detectedCategory: scored[0]?.product.category || inferredCategoryHint,
    detectedColor: queryColorInfo.colorName || undefined,
  };
}
