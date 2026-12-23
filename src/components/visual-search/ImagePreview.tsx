import React from 'react';
import { Trash2, RefreshCw } from 'lucide-react';

interface ImagePreviewProps {
  previewUrl: string;
  fileName?: string;
  onRemove: () => void;
  onChangeImage: () => void;
  language: 'en' | 'bn';
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({
  previewUrl,
  fileName,
  onRemove,
  onChangeImage,
  language,
}) => {
  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-950 flex flex-col sm:flex-row items-center gap-4">
      <img
        src={previewUrl}
        alt={fileName || 'Uploaded product'}
        className="w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-neutral-800 shadow-xs shrink-0"
      />
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <p className="text-xs font-bold text-slate-800 dark:text-neutral-100 truncate">
          {fileName || (language === 'bn' ? 'নির্বাচিত ছবি' : 'Selected Image')}
        </p>
        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
          {language === 'bn'
            ? 'পণ্য খুঁজতে "Search Products" বাটনে ক্লিক করুন'
            : 'Click "Search Products" to find visually similar items'}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={onChangeImage}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-neutral-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'পরিবর্তন করুন' : 'Change Image'}</span>
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-neutral-800 hover:bg-rose-100 dark:hover:bg-neutral-700 border border-rose-200 dark:border-neutral-700 text-xs font-semibold text-rose-700 dark:text-neutral-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'মুছে ফেলুন' : 'Remove'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
