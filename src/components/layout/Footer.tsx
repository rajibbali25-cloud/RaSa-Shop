import React from 'react';
import { Phone, Mail, MapPin, CreditCard, Wallet, Globe } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { SocialMediaLink, PaymentMethodConfig } from '../../types';
import { sanitizeAppUrl } from '../../utils';

export const Footer: React.FC = () => {
  const { language, activePage, navigateToHome, openGetApp, adminSettings } = useShop();
  const email = adminSettings.footerEmail || 'rasashop@gmail.com';
  const phone = adminSettings.footerPhone || '+8801400433260';
  const address =
    language === 'bn'
      ? adminSettings.footerAddressBn || 'সেন্ট্রাল রোড, ধানমন্ডি, ঢাকা-১২০৫'
      : adminSettings.footerAddressEn || 'Central Road, Dhanmondi, Dhaka-1205';
  const mobileAppUrl = sanitizeAppUrl(adminSettings.mobileAppUrl);

  const activeSocials = (adminSettings.socialMediaLinks || []).filter((s) => s.isActive !== false);
  const activePayments = (adminSettings.paymentMethods || []).filter((p) => p.isActive !== false);

  const renderSocialIcon = (item: SocialMediaLink) => {
    switch (item.platform) {
      case 'facebook':
        return (
          <div className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Facebook'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
            </svg>
          </div>
        );
      case 'youtube':
        return (
          <div className="w-10 h-10 rounded-full bg-[#FF0000] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'YouTube'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M21.58 7.19c-.23-.86-.91-1.54-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42c-.86.23-1.54.91-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.91 1.54 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42c.86-.23 1.54-.91 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z" />
            </svg>
          </div>
        );
      case 'linkedin':
        return (
          <div className="w-10 h-10 rounded-full bg-[#0A66C2] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'LinkedIn'}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
              <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
            </svg>
          </div>
        );
      case 'instagram':
        return (
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Instagram'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
            </svg>
          </div>
        );
      case 'messenger':
        return (
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#0084FF] to-[#A033FF] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Messenger'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12 2C6.477 2 2 6.145 2 11.259c0 2.913 1.454 5.512 3.726 7.21V22l3.405-1.869c.909.252 1.871.388 2.869.388 5.523 0 10-4.145 10-9.259C22 6.145 17.523 2 12 2zm1.064 12.463l-2.546-2.716-4.97 2.716 5.467-5.803 2.61 2.716 4.906-2.716-5.467 5.803z" />
            </svg>
          </div>
        );
      case 'whatsapp':
        return (
          <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'WhatsApp'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.344-.313.516-.156.172-.328.391-.469.516-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.25.219-.313.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.797-.172 1.5z" />
            </svg>
          </div>
        );
      case 'telegram':
        return (
          <div className="w-10 h-10 rounded-full bg-[#26A5E4] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Telegram'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
            </svg>
          </div>
        );
      case 'twitter':
        return (
          <div className="w-10 h-10 rounded-full bg-[#1DA1F2] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Twitter'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z" />
            </svg>
          </div>
        );
      case 'tiktok':
        return (
          <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'TikTok'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.27 6.27 0 0 0 1.88-4.49V8.71a8.21 8.21 0 0 0 4.89 1.63v-3.65h-1z" />
            </svg>
          </div>
        );
      case 'pinterest':
        return (
          <div className="w-10 h-10 rounded-full bg-[#E60023] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Pinterest'}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
              <path d="M12 0a12 12 0 0 0-4.37 23.18c-.06-.99-.1-2.52.02-3.6l.73-3.11s-.19-.37-.19-.92c0-.86.5-1.5 1.13-1.5.53 0 .79.4.79.88 0 .54-.34 1.34-.52 2.08-.15.62.31 1.13.92 1.13 1.1 0 1.95-1.16 1.95-2.84 0-1.48-1.07-2.52-2.59-2.52-1.76 0-2.8 1.32-2.8 2.68 0 .53.2.1.47 1.43.05.06.06.12.04.18l-.18.72c-.03.11-.1.15-.22.1-1.03-.48-1.67-1.98-1.67-3.18 0-2.59 1.88-4.97 5.43-4.97 2.85 0 5.07 2.03 5.07 4.75 0 2.83-1.78 5.11-4.26 5.11-.83 0-1.62-.43-1.89-.94l-.51 1.96c-.19.71-.7 1.6-1.04 2.15A11.97 11.97 0 0 0 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0z" />
            </svg>
          </div>
        );
      case 'discord':
        return (
          <div className="w-10 h-10 rounded-full bg-[#5865F2] flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Discord'}>
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shadow-xs hover:scale-105 transition-transform" title={item.label || 'Social Link'}>
            <Globe className="w-5 h-5 text-white" />
          </div>
        );
    }
  };

  const renderPaymentMethodCard = (method: PaymentMethodConfig) => {
    if (method.logoUrl) {
      return (
        <div key={method.id} className="bg-white dark:bg-neutral-900 dark:border dark:border-neutral-800 rounded-md px-2.5 py-1 shadow-xs flex items-center justify-center w-28 h-10 overflow-hidden" title={method.name}>
          <img
            src={method.logoUrl}
            alt={method.name}
            className="h-7 w-auto object-contain"
          />
        </div>
      );
    }

    if (method.type === 'cod' || method.badgeText) {
      return (
        <div key={method.id} className="bg-white dark:bg-neutral-900 dark:border dark:border-neutral-800 rounded-md px-3 py-1.5 shadow-xs flex items-center justify-center w-28 h-10" title={method.name}>
          <span className="text-[10px] font-extrabold leading-tight text-center text-emerald-700 dark:text-neutral-200 tracking-tight">
            {method.badgeText || (
              <>
                CASH ON<br />DELIVERY
              </>
            )}
          </span>
        </div>
      );
    }

    return (
      <div key={method.id} className="bg-white dark:bg-neutral-900 dark:border dark:border-neutral-800 rounded-md px-2.5 py-1 shadow-xs flex items-center justify-center gap-1.5 w-28 h-10 overflow-hidden" title={method.name}>
        {method.type === 'card' ? (
          <CreditCard className="w-4 h-4 text-blue-700 dark:text-neutral-200 shrink-0" />
        ) : (
          <Wallet className="w-4 h-4 text-purple-700 dark:text-neutral-200 shrink-0" />
        )}
        <span className="text-[10px] font-extrabold text-slate-800 dark:text-neutral-100 truncate leading-tight">
          {method.name}
        </span>
      </div>
    );
  };

  const hasFixedLeftSidebar =
    activePage === 'home' ||
    activePage === 'products' ||
    activePage === 'product-detail' ||
    activePage === 'admin';

  return (
    <footer
      className={`bg-blue-600 dark:bg-neutral-950 text-white dark:text-neutral-200 mt-16 border-t border-blue-500 dark:border-neutral-800 transition-colors ${
        hasFixedLeftSidebar ? 'md:pl-56 lg:pl-60' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 items-start">
          {/* Column 1: Website Logo + Email, Phone, Address (White Icons & White Text) */}
          <div className="space-y-4">
            {adminSettings.footerLogo ? (
              <button
                type="button"
                onClick={navigateToHome}
                className="cursor-pointer focus:outline-none inline-block hover:scale-102 transition-transform"
                title="RaSa Shop - Go to Home"
              >
                <img
                  src={adminSettings.footerLogo}
                  alt={adminSettings.footerLogoText || 'RaSa Shop'}
                  className="h-16 sm:h-[72px] w-auto object-contain"
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={navigateToHome}
                className="cursor-pointer focus:outline-none inline-flex items-center gap-2 bg-white/10 dark:bg-neutral-900 hover:bg-white/20 dark:hover:bg-neutral-800 border border-white/30 dark:border-neutral-700 px-3 py-2 rounded-xl transition-colors"
                title="RaSa Shop - Go to Home"
              >
                <span className="font-black text-lg text-white dark:text-neutral-100 tracking-tight">
                  {adminSettings.footerLogoText || 'RaSa Shop'}
                </span>
              </button>
            )}

            <div className="space-y-3 text-xs text-white dark:text-neutral-200">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full border border-white/60 dark:border-neutral-700 dark:bg-neutral-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-white dark:text-neutral-300" />
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wide text-white dark:text-neutral-100">
                    {language === 'bn' ? 'ইমেইল:' : 'EMAIL:'}
                  </p>
                  <a
                    href={`mailto:${email}`}
                    className="text-white/95 dark:text-neutral-400 hover:underline dark:hover:text-neutral-200"
                  >
                    {email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full border border-white/60 dark:border-neutral-700 dark:bg-neutral-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-white dark:text-neutral-300" />
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wide text-white dark:text-neutral-100">
                    {language === 'bn' ? 'ফোন' : 'PHONE'}
                  </p>
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    className="text-white/95 dark:text-neutral-400 hover:underline dark:hover:text-neutral-200 tabular-nums"
                  >
                    {phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full border border-white/60 dark:border-neutral-700 dark:bg-neutral-900 flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-white dark:text-neutral-300" />
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wide text-white dark:text-neutral-100">
                    {language === 'bn' ? 'ঠিকানা' : 'ADDRESS'}
                  </p>
                  <p className="text-white/95 dark:text-neutral-400">{address}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: SOCIAL LINKS (Dynamic from Admin) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white dark:text-neutral-100">
              {language === 'bn' ? 'সোশ্যাল লিংকস' : 'SOCIAL LINKS'}
            </h3>
            {activeSocials.length > 0 ? (
              <div className="grid grid-cols-4 gap-2.5 max-w-[200px]">
                {activeSocials.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label || item.platform}
                    className="block"
                  >
                    {renderSocialIcon(item)}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/70 dark:text-neutral-500 italic">
                {language === 'bn' ? 'কোন সোশ্যাল লিংক যোগ করা হয়নি' : 'No social links configured'}
              </p>
            )}
          </div>

          {/* Column 3: PAYMENT METHODS (Dynamic from Admin) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white dark:text-neutral-100">
              {language === 'bn' ? 'পেমেন্ট মেথড' : 'PAYMENT METHODS'}
            </h3>
            {activePayments.length > 0 ? (
              <div className="flex flex-col gap-2.5 items-start">
                {activePayments.map((method) => renderPaymentMethodCard(method))}
              </div>
            ) : (
              <p className="text-xs text-white/70 dark:text-neutral-500 italic">
                {language === 'bn' ? 'কোন পেমেন্ট মেথড সক্রিয় নেই' : 'No payment methods configured'}
              </p>
            )}
          </div>

          {/* Column 4: MOBILE APPS (Google Play Badge) */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white dark:text-neutral-100">
              {language === 'bn' ? 'মোবাইল অ্যাপস' : 'MOBILE APPS'}
            </h3>
            {mobileAppUrl ? (
              <a
                href={mobileAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-black dark:bg-neutral-900 hover:bg-neutral-900 dark:hover:bg-neutral-800 text-white rounded-lg px-3.5 py-2 inline-flex items-center gap-2.5 border border-white/20 dark:border-neutral-700 shadow-sm cursor-pointer transition-transform hover:scale-[1.02]"
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
                  <polygon points="3,2 14,12 3,22" fill="#00D2FF" />
                  <polygon points="3,2 18,9 14,12" fill="#00F076" />
                  <polygon points="3,22 14,12 18,15" fill="#FF3A44" />
                  <polygon points="14,12 18,9 21,12 18,15" fill="#FFC900" />
                </svg>
                <div className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-white/80 dark:text-neutral-400">
                    GET IT ON
                  </span>
                  <span className="block text-sm font-semibold text-white dark:text-neutral-100">
                    Google Play
                  </span>
                </div>
              </a>
            ) : (
              <button
                type="button"
                onClick={openGetApp}
                className="bg-black dark:bg-neutral-900 hover:bg-neutral-900 dark:hover:bg-neutral-800 text-white rounded-lg px-3.5 py-2 flex items-center gap-2.5 border border-white/20 dark:border-neutral-700 shadow-sm cursor-pointer transition-transform hover:scale-[1.02]"
              >
                <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
                  <polygon points="3,2 14,12 3,22" fill="#00D2FF" />
                  <polygon points="3,2 18,9 14,12" fill="#00F076" />
                  <polygon points="3,22 14,12 18,15" fill="#FF3A44" />
                  <polygon points="14,12 18,9 21,12 18,15" fill="#FFC900" />
                </svg>
                <div className="text-left leading-tight">
                  <span className="block text-[9px] uppercase tracking-wider text-white/80 dark:text-neutral-400">
                    GET IT ON
                  </span>
                  <span className="block text-sm font-semibold text-white dark:text-neutral-100">
                    Google Play
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
