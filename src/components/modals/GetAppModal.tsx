import React, { useState } from 'react';
import { Download, X, Smartphone, CheckCircle, Apple, ShieldCheck } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { sanitizeAppUrl } from '../../utils';

interface GetAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GetAppModal: React.FC<GetAppModalProps> = ({ isOpen, onClose }) => {
  const { language, adminSettings } = useShop();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-neutral-800 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between bg-gradient-to-r from-blue-50 to-sky-50 dark:from-neutral-950 dark:to-neutral-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 flex items-center justify-center shadow-sm">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-neutral-100">
                {language === 'bn' ? 'রাসা শপ মোবাইল অ্যাপ' : 'RaSa Shop Mobile App'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                {language === 'bn' ? 'স্মার্টফোনে আরও দ্রুত শপিং অভিজ্ঞতা' : 'Shop faster with exclusive mobile discounts'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-neutral-800 text-slate-400 dark:text-neutral-400 hover:text-slate-700 dark:hover:text-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 text-center space-y-5">
          {/* QR Code Container */}
          <div className="p-4 bg-slate-50 dark:bg-neutral-950 rounded-2xl border border-slate-200 dark:border-neutral-800 inline-block shadow-2xs">
            <svg
              className="w-40 h-40 mx-auto text-slate-900 dark:text-neutral-100"
              viewBox="0 0 100 100"
              fill="currentColor"
            >
              <rect x="5" y="5" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="4" />
              <rect x="12" y="12" width="11" height="11" />
              <rect x="70" y="5" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="4" />
              <rect x="77" y="12" width="11" height="11" />
              <rect x="5" y="70" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="4" />
              <rect x="12" y="77" width="11" height="11" />
              <rect x="38" y="12" width="6" height="6" />
              <rect x="48" y="12" width="6" height="6" />
              <rect x="58" y="12" width="6" height="6" />
              <rect x="38" y="24" width="6" height="6" />
              <rect x="48" y="24" width="6" height="6" />
              <rect x="38" y="38" width="8" height="8" fill="#E11D48" />
              <rect x="52" y="38" width="8" height="8" fill="#E11D48" />
              <rect x="44" y="50" width="12" height="12" fill="#E11D48" />
              <rect x="12" y="42" width="6" height="6" />
              <rect x="22" y="42" width="6" height="6" />
              <rect x="72" y="42" width="6" height="6" />
              <rect x="82" y="42" width="6" height="6" />
              <rect x="38" y="70" width="6" height="6" />
              <rect x="48" y="70" width="6" height="6" />
              <rect x="58" y="70" width="6" height="6" />
              <rect x="72" y="70" width="6" height="6" />
              <rect x="82" y="70" width="6" height="6" />
              <rect x="72" y="82" width="6" height="6" />
              <rect x="82" y="82" width="6" height="6" />
            </svg>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mt-2">
              {language === 'bn' ? 'ক্যামেরা দিয়ে স্ক্যান করে ইনস্টল করুন' : 'Scan QR code with phone camera to install'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-4 text-xs text-slate-600 dark:text-neutral-400 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-neutral-200" />
              <span>Safe & Verified App</span>
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-rose-600 dark:text-neutral-200" />
              <span>Mobile Web Ready</span>
            </span>
          </div>

          {statusMessage && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 text-xs font-medium text-emerald-800 dark:text-neutral-200">
              {statusMessage}
            </div>
          )}

          {/* Download Buttons */}
          <div className="space-y-2.5 pt-2">
            <a
              href={sanitizeAppUrl(adminSettings.getAppUrl) || sanitizeAppUrl(adminSettings.mobileAppUrl) || '#download-android'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setStatusMessage(
                  language === 'bn'
                    ? 'মোবাইল অ্যাপ ডাউনলোড পেজ খোলা হয়েছে।'
                    : 'Opening RaSa Shop mobile app download page.'
                );
              }}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{language === 'bn' ? 'অ্যান্ড্রয়েড অ্যাপ ডাউনলোড' : 'Get Android App'}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setStatusMessage(
                  language === 'bn'
                    ? 'আপনার ব্রাউজার মেনু থেকে "Add to Home Screen" ব্যবহার করে PWA ইনস্টল করুন।'
                    : 'Use your browser menu "Add to Home Screen" / "Install App" to install RaSa Shop.'
                );
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:border dark:border-neutral-700 text-slate-800 dark:text-neutral-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Apple className="w-4 h-4 text-slate-700 dark:text-neutral-200" />
              <span>{language === 'bn' ? 'iOS ও ওয়েব PWA ইনস্টল করুন' : 'Install PWA for iOS & Desktop'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
