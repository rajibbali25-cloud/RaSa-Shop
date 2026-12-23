/**
 * Shared utility functions
 */

export { formatBDT } from '../data/bangladeshData';
export {
  readFileAsDataUrl,
  readMultipleFilesAsDataUrls,
  isValidImageUrl,
  isVideoFile,
  isValidVideoUrl,
  isVideoSource,
  isGoogleDriveFolderUrl,
  extractGoogleDriveFileId,
  isGoogleDriveUrl,
  getGoogleDriveImageUrl,
  getGoogleDriveFallbackImageUrl,
  getGoogleDriveVideoEmbedUrl,
  resolvePublicAssetUrl,
  normalizeProductImageUrl,
  applyGoogleDriveImageFallback,
  probeGoogleDriveVideo,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getVimeoEmbedUrl,
  getVideoEmbedUrl,
  getVideoThumbnailUrl,
  readVideoFile,
  readMultipleVideoFiles,
} from './fileUpload';

/**
 * Format order dates into readable localized format
 */
export function formatDate(dateString: string, locale: 'en' | 'bn' = 'en'): string {
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

/**
 * Truncate long strings with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

/**
 * Validate and normalize an external HTTP(S) or internal relative URL.
 * Returns null for empty strings or unsafe schemes (e.g. javascript:, data:).
 */
export function sanitizeAppUrl(raw?: string | null): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/[^\s]*)?$/.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return null;
  }
}

/**
 * Formats any stored orderNumber (including legacy RS-/PBD- numbers) into `#RaSa-XXX` display format.
 */
export function formatRaSaOrderCode(orderNumber?: string): string {
  const raw = (orderNumber || '').trim().replace(/^#/, '');
  if (!raw) return '#RaSa-101';
  if (/^RaSa-/i.test(raw)) {
    return `#RaSa-${raw.slice(5)}`;
  }
  const pbdMatch = raw.match(/^PBD-(\d+)$/i);
  if (pbdMatch?.[1]) {
    return `#RaSa-${pbdMatch[1]}`;
  }
  const digits = raw.replace(/\D/g, '');
  if (digits) {
    const num = parseInt(digits, 10);
    const code = 101 + (num % 899);
    return `#RaSa-${String(code).padStart(3, '0')}`;
  }
  return '#RaSa-101';
}

/**
 * Replaces legacy RS-/PBD- or unformatted order references in notification text with `#RaSa-XXX`.
 */
export function replaceLegacyOrderCodes(text: string, resolvedCode?: string): string {
  if (!text) return '';
  return text.replace(/#?(?:RS|PBD|RaSa)-[A-Za-z0-9-]+/gi, (match) => {
    return resolvedCode || formatRaSaOrderCode(match);
  });
}

export const ORDER_CANCELLATION_WINDOW_MS = 3 * 60 * 60 * 1000;

export const CANCELLABLE_ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing'] as const;

export function getOrderPlacedTimeMs(order: {
  createdAt?: unknown;
  date?: string;
  id?: string;
}): number {
  const rawCreated = order.createdAt;
  if (rawCreated && typeof rawCreated === 'object') {
    const tsObj = rawCreated as { toMillis?: () => number; seconds?: number };
    if (typeof tsObj.toMillis === 'function') {
      const ms = tsObj.toMillis();
      if (Number.isFinite(ms) && ms > 0) return ms;
    }
    if (typeof tsObj.seconds === 'number' && Number.isFinite(tsObj.seconds)) {
      return tsObj.seconds * 1000;
    }
  }
  if (typeof rawCreated === 'number' && Number.isFinite(rawCreated) && rawCreated > 0) {
    return rawCreated;
  }
  if (typeof rawCreated === 'string' && rawCreated) {
    const parsed = Date.parse(rawCreated);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }

  const idMatch = String(order.id || '').match(/(\d{12,15})/);
  if (idMatch) {
    const idMs = Number(idMatch[1]);
    if (Number.isFinite(idMs) && idMs > 0) return idMs;
  }

  if (typeof order.date === 'string' && order.date) {
    const parsedDate = Date.parse(order.date);
    if (!Number.isNaN(parsedDate) && parsedDate > 0) return parsedDate;
  }

  return 0;
}

export function getOrderCancellationRemainingMs(
  order: { status: string; createdAt?: unknown; date?: string; id?: string },
  nowMs: number = Date.now()
): number {
  if (!(CANCELLABLE_ORDER_STATUSES as readonly string[]).includes(order.status)) {
    return 0;
  }
  const placedMs = getOrderPlacedTimeMs(order);
  if (placedMs <= 0) return 0;
  return Math.max(0, placedMs + ORDER_CANCELLATION_WINDOW_MS - nowMs);
}

export function formatCountdownHMS(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatOrderDateTime(
  order: { createdAt?: unknown; date?: string; id?: string },
  monthStyle: 'long' | 'short' = 'short'
): { dateText: string; timeText: string; fullText: string } {
  const ms = getOrderPlacedTimeMs(order);
  if (ms <= 0) {
    const fallback = order.date || '';
    return { dateText: fallback, timeText: '', fullText: fallback };
  }
  const d = new Date(ms);
  const hasExactTime =
    Boolean(order.createdAt) ||
    /(\d{12,15})/.test(String(order.id || '')) ||
    (typeof order.date === 'string' && order.date.includes('T'));
  const dateText = d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: monthStyle,
    year: 'numeric',
  });
  const timeText = hasExactTime
    ? d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : '';
  return {
    dateText,
    timeText,
    fullText: timeText ? `${dateText}, ${timeText}` : dateText,
  };
}

