import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, UploadCloud, Search, Sparkles, AlertCircle } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { Product } from '../../types';
import { CameraCapture } from './CameraCapture';
import { ImagePreview } from './ImagePreview';
import { VisualSearchLoading } from './VisualSearchLoading';
import { VisualSearchResults } from './VisualSearchResults';
import { ScoredProduct } from './SimilarProductCard';
import { hasMultipleColors } from '../../utils/colorGenerator';
import {
  runLocalVisualProductSearch,
  warmUpVisualSearchModel,
} from '../../utils/visualSearchEngine';

interface ImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxSizeMB?: number;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const ImageUploadModal: React.FC<ImageUploadModalProps> = ({
  isOpen,
  onClose,
  maxSizeMB = 10,
}) => {
  const { language, products, navigateToProduct, addToCart } = useShop();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchRunIdRef = useRef(0);
  const objectUrlRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ScoredProduct[]>([]);
  const [detectedItem, setDetectedItem] = useState<string | undefined>();
  const [detectedCategory, setDetectedCategory] = useState<string | undefined>();
  const [detectedColor, setDetectedColor] = useState<string | undefined>();
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      warmUpVisualSearchModel();
    } else {
      searchRunIdRef.current += 1;
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      searchRunIdRef.current += 1;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const sampleImages = [
    {
      id: 's1',
      title: 'Baby Dress & Romper',
      titleBn: 'বেবি ড্রেস ও ফ্রক',
      term: 'baby dress',
      img: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=300&q=80',
    },
    {
      id: 's2',
      title: 'Women Wedge Loafers',
      titleBn: 'মহিলাদের ওয়েজ সু',
      term: 'shoe',
      img: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=300&q=80',
    },
    {
      id: 's3',
      title: 'Leather Handbag',
      titleBn: 'লেদার হ্যান্ডব্যাগ',
      term: 'bag',
      img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=300&q=80',
    },
    {
      id: 's4',
      title: 'Smart Earbuds / Audio',
      titleBn: 'স্মার্ট ইয়ারবাডস',
      term: 'headphone',
      img: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&q=80',
    },
  ];

  const executeVisualSearch = async (imageSource: File | string, hint = '') => {
    const runId = ++searchRunIdRef.current;
    setIsSearching(true);
    setHasSearched(false);
    setError(null);
    setDetectedItem(undefined);
    setDetectedCategory(undefined);
    setDetectedColor(undefined);

    try {
      const matchResult = await runLocalVisualProductSearch(imageSource, products, hint);
      if (searchRunIdRef.current !== runId) return;

      setResults(matchResult.results);
      setDetectedItem(matchResult.detectedItem);
      setDetectedCategory(matchResult.detectedCategory);
      setDetectedColor(matchResult.detectedColor);
      setHasSearched(true);
    } catch (err) {
      if (searchRunIdRef.current !== runId) return;
      setResults([]);
      setHasSearched(false);
      setError(
        err instanceof Error
          ? err.message
          : language === 'bn'
          ? 'ছবি বিশ্লেষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Could not analyze image. Please try again.'
      );
    } finally {
      if (searchRunIdRef.current === runId) {
        setIsSearching(false);
      }
    }
  };

  const replacePreviewObjectUrl = (nextUrl: string | null) => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (nextUrl && nextUrl.startsWith('blob:')) {
      objectUrlRef.current = nextUrl;
    }
    setPreviewUrl(nextUrl);
  };

  const validateAndSetFile = (file: File) => {
    setError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(
        language === 'bn'
          ? 'শুধুমাত্র JPG, JPEG, PNG, এবং WEBP ফরম্যাট সমর্থিত।'
          : 'Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP.'
      );
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(
        language === 'bn'
          ? `ছবির সাইজ সর্বোচ্চ ${maxSizeMB}MB হতে পারবে।`
          : `File size exceeds ${maxSizeMB}MB limit.`
      );
      return;
    }
    const nextBlobUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    replacePreviewObjectUrl(nextBlobUrl);
    setIsCameraOpen(false);
    setResults([]);
    void executeVisualSearch(file, file.name);
  };

  const handleSearchProducts = () => {
    if (selectedFile) {
      void executeVisualSearch(selectedFile, selectedFile.name);
    } else if (previewUrl) {
      void executeVisualSearch(previewUrl);
    }
  };

  const handleSampleSearch = (term: string, imgUrl: string) => {
    setSelectedFile(null);
    replacePreviewObjectUrl(imgUrl);
    setIsCameraOpen(false);
    setResults([]);
    void executeVisualSearch(imgUrl, term);
  };

  const handleRemoveImage = () => {
    searchRunIdRef.current += 1;
    setIsSearching(false);
    setSelectedFile(null);
    replacePreviewObjectUrl(null);
    setResults([]);
    setDetectedItem(undefined);
    setDetectedCategory(undefined);
    setDetectedColor(undefined);
    setHasSearched(false);
    setError(null);
  };

  const handleAddToCart = (product: Product) => {
    const singleOrStandardSize =
      product.sizes && product.sizes.length > 1
        ? undefined
        : product.sizes?.[0] || 'Standard';
    const res = addToCart(
      product,
      1,
      singleOrStandardSize,
      hasMultipleColors(product) ? undefined : product.colors?.[0]
    );
    if (res.reason === 'color-required' || res.reason === 'size-required') {
      onClose();
      return;
    }
    if (!res.added) {
      setError(
        res.reason === 'out-of-stock'
          ? language === 'bn'
            ? 'দুঃখিত, এই পণ্যটি বর্তমানে স্টকে নেই।'
            : 'Sorry, this product is currently out of stock.'
          : language === 'bn'
          ? 'এই পণ্যের সর্বোচ্চ স্টক পরিমাণ ইতিমধ্যেই কার্টে রয়েছে।'
          : 'Maximum available stock for this product is already in your cart.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-neutral-800 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between bg-blue-50/60 dark:bg-neutral-950">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-xs">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-neutral-100">
                {language === 'bn' ? 'ছবি দিয়ে পণ্য খুঁজুন' : 'Visual Image Search'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                {language === 'bn'
                  ? 'ছবি আপলোড করুন অথবা ক্যামেরা দিয়ে ছবি তুলে মিল থাকা পণ্য খুঁজুন'
                  : 'Upload a photo or take a picture to find visually similar products'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-neutral-800 text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-neutral-800 border border-rose-200 dark:border-neutral-700 text-xs font-semibold text-rose-700 dark:text-neutral-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isCameraOpen ? (
            <CameraCapture
              onCapture={validateAndSetFile}
              onCancel={() => setIsCameraOpen(false)}
              language={language}
            />
          ) : previewUrl ? (
            <div className="space-y-3">
              <ImagePreview
                previewUrl={previewUrl}
                fileName={selectedFile?.name}
                onRemove={handleRemoveImage}
                onChangeImage={() => fileInputRef.current?.click()}
                language={language}
              />

              <button
                type="button"
                onClick={handleSearchProducts}
                disabled={isSearching}
                className="w-full py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white disabled:bg-blue-400 dark:disabled:bg-neutral-700 text-white dark:text-neutral-950 text-xs font-extrabold uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>
                  {isSearching
                    ? language === 'bn'
                      ? 'মিল থাকা পণ্য খোঁজা হচ্ছে...'
                      : 'Searching Similar Products...'
                    : language === 'bn'
                    ? 'মিল থাকা পণ্য খুঁজুন (Search Products)'
                    : 'Search Products'}
                </span>
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  validateAndSetFile(e.dataTransfer.files[0]);
                }
              }}
              className="border-2 border-dashed border-blue-300 dark:border-neutral-700 hover:border-blue-500 dark:hover:border-neutral-500 rounded-2xl p-6 text-center bg-blue-50/30 dark:bg-neutral-950 hover:bg-blue-50/60 dark:hover:bg-neutral-800/70 transition-all"
            >
              <UploadCloud className="w-10 h-10 text-blue-600 dark:text-neutral-200 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-800 dark:text-neutral-100">
                {language === 'bn'
                  ? 'এখানে ছবি ড্রপ করুন অথবা নিচের অপশন থেকে নির্বাচন করুন'
                  : 'Drag & drop your product photo here, or choose an option below'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-1">
                JPG, JPEG, PNG, WEBP · Max {maxSizeMB}MB
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{language === 'bn' ? 'ডিভাইস থেকে আপলোড' : 'Upload Image'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="px-4 py-2 bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 border border-slate-300 dark:border-neutral-700 font-semibold text-xs rounded-xl shadow-xs cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
                  <span>{language === 'bn' ? 'ছবি তুলুন (ক্যামেরা)' : 'Take Photo'}</span>
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                validateAndSetFile(e.target.files[0]);
                e.target.value = '';
              }
            }}
          />

          {isSearching && <VisualSearchLoading language={language} />}

          {hasSearched && !isSearching && (
            <VisualSearchResults
              results={results}
              detectedItem={detectedItem}
              detectedCategory={detectedCategory}
              detectedColor={detectedColor}
              language={language}
              onViewProduct={(slug) => {
                onClose();
                navigateToProduct(slug);
              }}
              onAddToCart={handleAddToCart}
            />
          )}

          {/* Quick Sample Photos */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-neutral-200 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
              <span>
                {language === 'bn'
                  ? 'অথবা নিচের স্যাম্পল দিয়ে চেষ্টা করুন'
                  : 'Or try searching with these popular examples'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {sampleImages.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSampleSearch(sample.term, sample.img)}
                  disabled={isSearching}
                  className="group p-1.5 rounded-xl border border-slate-200 dark:border-neutral-800 hover:border-blue-400 dark:hover:border-neutral-600 text-left transition-all hover:shadow-xs bg-white dark:bg-neutral-800/70 cursor-pointer"
                >
                  <img
                    src={sample.img}
                    alt={sample.title}
                    className="w-full aspect-square rounded-lg object-cover mb-1.5 group-hover:scale-102 transition-transform"
                  />
                  <p className="text-[10px] font-semibold text-slate-800 dark:text-neutral-200 truncate">
                    {language === 'bn' ? sample.titleBn : sample.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
