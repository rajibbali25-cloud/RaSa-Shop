import React from 'react';
import { Camera } from 'lucide-react';

interface VisualSearchButtonProps {
  onClick: () => void;
  title?: string;
}

export const VisualSearchButton: React.FC<VisualSearchButtonProps> = ({
  onClick,
  title = 'Search by Image',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={title}
      title={title}
      className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-neutral-700 border border-blue-200/90 dark:border-neutral-700 text-slate-600 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-white shadow-2xs transition-all cursor-pointer group shrink-0"
    >
      <Camera className="w-4 h-4 group-hover:scale-110 transition-transform" />
    </button>
  );
};
