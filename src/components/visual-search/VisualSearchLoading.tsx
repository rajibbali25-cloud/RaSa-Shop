import React from 'react';
import { Search } from 'lucide-react';

interface VisualSearchLoadingProps {
  language: 'en' | 'bn';
}

export const VisualSearchLoading: React.FC<VisualSearchLoadingProps> = ({
  language,
}) => {
  return (
    <div className="p-4 bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-2xl flex items-center justify-center gap-2.5 text-xs font-bold text-blue-700 dark:text-neutral-200 animate-pulse">
      <Search className="w-4 h-4 animate-spin shrink-0" />
      <span>
        {language === 'bn'
          ? 'AI দিয়ে ছবি বিশ্লেষণ ও মিল থাকা পণ্য খোঁজা হচ্ছে...'
          : 'Analyzing image with AI & matching visual embeddings...'}
      </span>
    </div>
  );
};
