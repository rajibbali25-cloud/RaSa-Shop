/**
 * Utility functions for client-side image file reading, validation, and optimization.
 * Designed to avoid Firebase Storage Blaze billing while keeping Firestore documents
 * well within Firestore's 1MB document limit and schema maxLength bounds.
 */

export interface ReadImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxBytes?: number;
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const MAX_INPUT_FILE_BYTES = 5 * 1024 * 1024; // 5MB input cap
const DEFAULT_MAX_DATA_URL_LENGTH = 260_000; // Safe inside 350KB Firestore field ceiling

/**
 * Validates external or data-URI image URLs safely.
 */
export const isValidImageUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 350_000) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Reads a single image File and returns an optimized Base64 Data URL.
 * Automatically validates file type/size and adaptively compresses large images
 * so they remain safely under Firestore document field size limits on the Spark plan.
 */
export const readFileAsDataUrl = (
  file: File,
  options: ReadImageOptions = {}
): Promise<string> => {
  const {
    maxWidth = 1000,
    maxHeight = 1000,
    quality = 0.82,
    maxBytes = DEFAULT_MAX_DATA_URL_LENGTH,
  } = options;

  return new Promise((resolve, reject) => {
    const hasValidMime = ALLOWED_IMAGE_MIME.has(file.type.toLowerCase());
    const hasValidExt = /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);

    if (!hasValidMime && !hasValidExt) {
      reject(new Error('Please select a valid image file (PNG, JPG, JPEG, WEBP, GIF, or SVG).'));
      return;
    }

    if (file.size > MAX_INPUT_FILE_BYTES) {
      reject(new Error('Image file is too large. Please select an image under 5MB.'));
      return;
    }

    // SVGs do not need canvas resizing, but enforce size limit
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        if (result.length > maxBytes) {
          reject(new Error('SVG file exceeds the maximum allowed size.'));
          return;
        }
        resolve(result);
      };
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('File reading resulted in empty data.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.max(1, Math.round((height * maxWidth) / width));
            width = maxWidth;
          } else {
            width = Math.max(1, Math.round((width * maxHeight) / height));
            height = maxHeight;
          }
        }

        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl.slice(0, maxBytes));
            return;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Try PNG / WebP / JPEG adaptive quality so output fits safely in Firestore
          const isPng = file.type === 'image/png';
          let output = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : quality);

          if (output.length > maxBytes && isPng) {
            // Try WebP first to preserve alpha transparency at smaller size
            for (const q of [0.85, 0.72, 0.58]) {
              const webpCandidate = canvas.toDataURL('image/webp', q);
              if (webpCandidate.startsWith('data:image/webp') && webpCandidate.length < output.length) {
                output = webpCandidate;
                if (output.length <= maxBytes) break;
              }
            }
          }

          if (output.length > maxBytes) {
            // Re-encode using JPEG with stepped quality reduction if output still exceeds budget
            for (const q of [0.76, 0.65, 0.55, 0.42]) {
              output = canvas.toDataURL('image/jpeg', q);
              if (output.length <= maxBytes) break;
            }
          }

          if (output.length > maxBytes) {
            // Downscale dimensions once more as final safeguard
            const scale = Math.sqrt(maxBytes / output.length) * 0.85;
            const smallerCanvas = document.createElement('canvas');
            smallerCanvas.width = Math.max(120, Math.round(width * scale));
            smallerCanvas.height = Math.max(120, Math.round(height * scale));
            const smallerCtx = smallerCanvas.getContext('2d');
            if (smallerCtx) {
              smallerCtx.imageSmoothingEnabled = true;
              smallerCtx.imageSmoothingQuality = 'high';
              smallerCtx.drawImage(img, 0, 0, smallerCanvas.width, smallerCanvas.height);
              output = smallerCanvas.toDataURL('image/jpeg', 0.65);
            }
          }

          resolve(output);
        } catch {
          if (rawDataUrl.length <= maxBytes) {
            resolve(rawDataUrl);
          } else {
            reject(new Error('Could not compress image small enough for free-tier database storage. Try using an HTTPS image URL instead.'));
          }
        }
      };

      img.onerror = () => {
        if (rawDataUrl.length <= maxBytes) {
          resolve(rawDataUrl);
        } else {
          reject(new Error('Selected image could not be processed.'));
        }
      };

      img.src = rawDataUrl;
    };

    reader.onerror = () => reject(new Error('Error reading the selected image file.'));
    reader.readAsDataURL(file);
  });
};

/**
 * Reads multiple image files concurrently and returns an array of Base64 Data URLs
 */
export const readMultipleFilesAsDataUrls = async (
  files: FileList | File[],
  options: ReadImageOptions = {}
): Promise<string[]> => {
  const fileArray = Array.from(files);
  const promises = fileArray.map((file) =>
    readFileAsDataUrl(file, options).catch((err) => {
      console.warn(`Skipped invalid file ${file.name}:`, err);
      return null;
    })
  );

  const results = await Promise.all(promises);
  return results.filter((url): url is string => Boolean(url));
};

const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'video/x-m4v',
  'video/x-matroska',
]);

const MAX_VIDEO_INPUT_BYTES = 50 * 1024 * 1024; // 50MB cap for video upload
const MAX_FIRESTORE_VIDEO_BYTES = 450 * 1024; // 450KB limit for direct Data URI persistence in Firestore

export interface ReadVideoResult {
  url: string;
  isSessionOnly: boolean;
  name: string;
}

/**
 * Checks whether a File is a supported video file.
 */
export const isVideoFile = (file: File): boolean => {
  const hasValidMime = ALLOWED_VIDEO_MIME.has(file.type.toLowerCase());
  const hasValidExt = /\.(mp4|webm|ogg|ogv|mov|m4v|mkv)$/i.test(file.name);
  return hasValidMime || hasValidExt;
};

/**
 * Checks whether a URL is a Google Drive folder link.
 */
export const isGoogleDriveFolderUrl = (rawUrl: string): boolean => {
  const trimmed = (rawUrl || '').trim();
  return /drive\.google\.com\/(?:drive\/)?(?:u\/\d+\/)?folders\//i.test(trimmed);
};

/**
 * Extracts a Google Drive file ID from common share, view, preview, open, uc, thumbnail, or googleusercontent links.
 */
export const extractGoogleDriveFileId = (rawUrl: string): string | null => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || isGoogleDriveFolderUrl(trimmed)) return null;

  const pathMatch = trimmed.match(
    /(?:drive\.google\.com\/(?:u\/\d+\/|a\/[^/]+\/)?file\/d\/|lh\d+\.googleusercontent\.com\/d\/)([a-zA-Z0-9_-]{10,})/i
  );
  if (pathMatch?.[1]) return pathMatch[1];

  if (/(?:drive\.google\.com|drive\.usercontent\.google\.com)/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
        return idParam;
      }
    } catch {
      const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
      if (queryMatch?.[1]) return queryMatch[1];
    }
  }

  return null;
};

/**
 * Returns true if the URL references a Google Drive file.
 */
export const isGoogleDriveUrl = (rawUrl: string): boolean => {
  return Boolean(extractGoogleDriveFileId(rawUrl));
};

/**
 * Converts any Google Drive file link into a reliable direct image URL for <img> tags.
 */
export const getGoogleDriveImageUrl = (rawUrl: string, size = 1600): string | null => {
  const fileId = extractGoogleDriveFileId(rawUrl);
  if (!fileId) return null;
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${size}`;
};

/**
 * Returns a secondary Googleusercontent CDN fallback URL for a Google Drive file.
 */
export const getGoogleDriveFallbackImageUrl = (rawUrl: string): string | null => {
  const fileId = extractGoogleDriveFileId(rawUrl);
  if (!fileId) return null;
  return `https://lh3.googleusercontent.com/d/${fileId}`;
};

/**
 * Converts a Google Drive file link into an embeddable Google Drive video player /preview URL.
 */
export const getGoogleDriveVideoEmbedUrl = (rawUrl: string): string | null => {
  const fileId = extractGoogleDriveFileId(rawUrl);
  if (!fileId) return null;
  return `https://drive.google.com/file/d/${fileId}/preview`;
};

/**
 * Extracts an embeddable YouTube URL if the input is a YouTube link.
 */
export const getYouTubeEmbedUrl = (rawUrl: string): string | null => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

/**
 * Extracts a YouTube preview thumbnail URL if the input is a YouTube link.
 */
export const getYouTubeThumbnailUrl = (rawUrl: string): string | null => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
};

/**
 * Extracts an embeddable Vimeo URL if the input is a Vimeo link.
 */
export const getVimeoEmbedUrl = (rawUrl: string): string | null => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  return match ? `https://player.vimeo.com/video/${match[1]}` : null;
};

/**
 * Returns an iframe embed URL for YouTube, Vimeo, or Google Drive video links.
 */
export const getVideoEmbedUrl = (rawUrl: string): string | null => {
  return (
    getYouTubeEmbedUrl(rawUrl) ||
    getVimeoEmbedUrl(rawUrl) ||
    getGoogleDriveVideoEmbedUrl(rawUrl)
  );
};

/**
 * Returns a preview thumbnail image URL for YouTube or Google Drive video links.
 */
export const getVideoThumbnailUrl = (rawUrl: string): string | null => {
  return getYouTubeThumbnailUrl(rawUrl) || getGoogleDriveImageUrl(rawUrl, 1000);
};

/**
 * Validates external, embed, blob, or data-URI video URLs safely.
 */
export const isValidVideoUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500_000) return false;
  if (trimmed.startsWith('data:video/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * Determines whether a media string points to a video (uploaded file, mp4/webm link, YouTube, Vimeo, or Google Drive video preview/download).
 */
export const isVideoSource = (value: string): boolean => {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:video/') || trimmed.startsWith('blob:')) return true;
  if (getYouTubeEmbedUrl(trimmed) || getVimeoEmbedUrl(trimmed)) return true;
  if (
    /drive\.google\.com\/(?:u\/\d+\/|a\/[^/]+\/)?file\/d\/[a-zA-Z0-9_-]{10,}\/preview/i.test(
      trimmed
    ) ||
    /drive\.google\.com\/uc\?.*export=download/i.test(trimmed)
  ) {
    return true;
  }
  return /\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i.test(trimmed);
};

/**
 * Resolves root-relative public asset paths (e.g. `/assets/aistudio/...`) against Vite's BASE_URL
 * so assets stored in Firestore work on both root hosting and GitHub Pages subpaths (`/RaSa-Shop/`).
 */
export const resolvePublicAssetUrl = (rawUrl?: string | null): string => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/')) {
    const base = import.meta.env.BASE_URL || './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}${trimmed.slice(1)}`;
  }
  return trimmed;
};

/**
 * Normalizes a product image URL (converting Google Drive share/view links into direct thumbnail image URLs).
 */
export const normalizeProductImageUrl = (rawUrl: string): string => {
  const trimmed = resolvePublicAssetUrl(rawUrl);
  if (!trimmed) return '';
  if (isVideoSource(trimmed)) return trimmed;
  return getGoogleDriveImageUrl(trimmed, 1600) || trimmed;
};

/**
 * Applies secondary CDN fallback once if a Google Drive image fails to load.
 */
export const applyGoogleDriveImageFallback = (
  imgEl: HTMLImageElement,
  sourceUrl?: string
): boolean => {
  const candidate = sourceUrl || imgEl.src;
  const fallback = getGoogleDriveFallbackImageUrl(candidate);
  if (fallback && imgEl.dataset.driveFallbackTried !== '1') {
    imgEl.dataset.driveFallbackTried = '1';
    imgEl.src = fallback;
    return true;
  }
  return false;
};

/**
 * Attempts a quick client-side metadata check to auto-detect whether a Google Drive file ID is a playable video.
 */
export const probeGoogleDriveVideo = (
  fileId: string,
  timeoutMs = 2000
): Promise<boolean> => {
  if (typeof document === 'undefined' || !fileId) return Promise.resolve(false);
  return new Promise((resolve) => {
    const video = document.createElement('video');
    let settled = false;
    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      try {
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore cleanup errors
      }
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      finish(video.videoWidth > 0 || video.duration > 0);
    };
    video.onerror = () => finish(false);
    video.src = `https://drive.google.com/uc?export=download&id=${fileId}`;
  });
};

/**
 * Reads a video file for preview and upload.
 * Small clips (<= 450KB) are converted to Data URLs for Firestore persistence;
 * larger clips up to 50MB load instantaneously via Object URL for current-session playback.
 */
export const readVideoFile = (file: File): Promise<ReadVideoResult> => {
  return new Promise((resolve, reject) => {
    if (!isVideoFile(file)) {
      reject(new Error('Please select a valid video file (MP4, WEBM, MOV, or OGG).'));
      return;
    }

    if (file.size > MAX_VIDEO_INPUT_BYTES) {
      reject(new Error('Video file is too large. Please select a video under 50MB.'));
      return;
    }

    if (file.size <= MAX_FIRESTORE_VIDEO_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        if (!result || result.length > 500_000) {
          resolve({
            url: URL.createObjectURL(file),
            isSessionOnly: true,
            name: file.name,
          });
          return;
        }
        resolve({
          url: result,
          isSessionOnly: false,
          name: file.name,
        });
      };
      reader.onerror = () => reject(new Error('Error reading the selected video file.'));
      reader.readAsDataURL(file);
      return;
    }

    resolve({
      url: URL.createObjectURL(file),
      isSessionOnly: true,
      name: file.name,
    });
  });
};

/**
 * Reads multiple video files concurrently.
 */
export const readMultipleVideoFiles = async (
  files: FileList | File[]
): Promise<ReadVideoResult[]> => {
  const fileArray = Array.from(files);
  const settled = await Promise.all(
    fileArray.map((file) =>
      readVideoFile(file).catch((err) => {
        console.warn(`Skipped invalid video ${file.name}:`, err);
        return null;
      })
    )
  );
  return settled.filter((item): item is ReadVideoResult => Boolean(item));
};

