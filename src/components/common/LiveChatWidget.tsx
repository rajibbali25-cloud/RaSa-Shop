import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Bot, ImagePlus, Loader2 } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { readFileAsDataUrl } from '../../utils/fileUpload';

interface LiveChatWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const LiveChatWidget: React.FC<LiveChatWidgetProps> = ({ isOpen, onToggle }) => {
  const {
    language,
    adminSettings,
    currentUser,
    chatConversations,
    activeCustomerChatId,
    sendCustomerMessage,
  } = useShop();

  const websiteLogo = adminSettings.websiteLogo || '';

  const currentConversation =
    chatConversations.find(
      (c) => (currentUser && c.customerId === currentUser.id) || c.id === activeCustomerChatId
    ) ||
    chatConversations[0] ||
    null;

  const messages = currentConversation?.messages || [];
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!previewImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage]);

  const processImageFile = async (file: File) => {
    setImageError(null);
    setIsUploadingImage(true);
    try {
      const dataUrl = await readFileAsDataUrl(file, {
        maxWidth: 900,
        maxHeight: 900,
        quality: 0.78,
        maxBytes: 75_000,
      });
      setPendingImage(dataUrl);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : language === 'bn'
          ? 'ছবি আপলোড করা যায়নি। অনুগ্রহ করে অন্য ছবি চেষ্টা করুন।'
          : 'Could not attach image. Please try a PNG, JPG, WEBP, or GIF under 5MB.'
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImageFile(file);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          await processImageFile(file);
          break;
        }
      }
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !pendingImage) || isUploadingImage) return;

    const userMsg = inputText.trim();
    const attachedImage = pendingImage || undefined;
    setInputText('');
    setPendingImage(null);
    setImageError(null);

    sendCustomerMessage(userMsg, attachedImage);
  };

  return (
    <>
      {/* 1. Floating Circular Chat Bubble on bottom-right with Admin Profile Picture (Website Logo) */}
      <div className="fixed bottom-5 right-5 z-[60]">
        <button
          type="button"
          onClick={onToggle}
          className="w-14 h-14 rounded-full bg-white dark:bg-neutral-100 text-blue-600 dark:text-neutral-950 shadow-xl shadow-blue-600/30 dark:shadow-black/60 flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer relative border-2 border-blue-600 dark:border-neutral-700 p-0.5 group"
          title="RaSa Support (Admin)"
          aria-label="Toggle customer support chat"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-slate-700 dark:text-neutral-950" />
          ) : (
            <>
              <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                {websiteLogo ? (
                  <img
                    src={websiteLogo}
                    alt="RaSa Support Admin"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain scale-110"
                  />
                ) : (
                  <span className="font-black text-base text-blue-700 dark:text-neutral-950">RS</span>
                )}
              </div>
              <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white dark:border-neutral-900 animate-pulse" />
            </>
          )}
        </button>
      </div>

      {/* 2. Chat Window Popup */}
      {isOpen && (
        <div className="fixed bottom-[5.25rem] left-4 right-4 sm:left-auto sm:right-5 sm:w-[376px] z-[70] bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-neutral-800 overflow-hidden flex flex-col h-[460px] max-h-[calc(100dvh-6.25rem)] animate-in fade-in slide-in-from-bottom-4">
          {/* Header */}
          <div className="shrink-0 px-4 py-3 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-900 dark:border-b dark:border-neutral-800 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full bg-white dark:bg-neutral-100 border-2 border-white/90 dark:border-neutral-700 shadow-sm p-0.5 flex items-center justify-center overflow-hidden">
                  {websiteLogo ? (
                    <img
                      src={websiteLogo}
                      alt="RaSa Support Admin"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain scale-110"
                    />
                  ) : (
                    <span className="font-black text-sm text-blue-700 dark:text-neutral-950">RS</span>
                  )}
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white dark:border-neutral-900 absolute top-0 right-0 animate-pulse" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-black leading-tight tracking-tight text-white dark:text-neutral-100 truncate">
                    {language === 'bn' ? 'রাসা সাপোর্ট (অ্যাডমিন)' : 'RaSa Support (Admin)'}
                  </h4>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/90 dark:bg-neutral-800 dark:border dark:border-neutral-700 text-white dark:text-neutral-200 text-[9px] font-extrabold uppercase shrink-0">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 dark:text-neutral-400 mt-0.5 font-medium truncate">
                  {language === 'bn' ? 'লাইভ সাপোর্ট ও অর্ডার সহায়তা' : 'Live Support & Order Help'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggle}
              className="w-8 h-8 rounded-full hover:bg-white/20 dark:hover:bg-neutral-800 text-white/90 dark:text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Close chat window"
              aria-label="Close chat window"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 min-h-0 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50 dark:bg-neutral-950">
            {messages.map((m, idx) => {
              const isMe = m.sender === 'customer' || (m.sender as string) === 'user';
              const isAdmin = m.sender === 'admin';
              const displayText = m.text
                ? m.text.replace(/\s*Official Helpline:\s*[+\d\s-]+\.?/gi, '').trim()
                : '';
              return (
                <div
                  key={m.id || idx}
                  className={`flex gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && (
                    <div className="relative shrink-0 mt-0.5">
                      {isAdmin ? (
                        <div className="w-8 h-8 rounded-full bg-white dark:bg-neutral-100 border-2 border-blue-400 dark:border-neutral-700 shadow-xs flex items-center justify-center overflow-hidden">
                          {websiteLogo ? (
                            <img
                              src={websiteLogo}
                              alt="RaSa Support Admin"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain scale-110"
                            />
                          ) : (
                            <span className="font-black text-[10px] text-blue-700 dark:text-neutral-950">RS</span>
                          )}
                        </div>
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-neutral-800 text-blue-700 dark:text-neutral-200 flex items-center justify-center">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  )}
                  <div
                    className={`max-w-[78%] p-3 rounded-2xl text-xs leading-relaxed ${
                      isMe
                        ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-tr-xs shadow-xs'
                        : isAdmin
                        ? 'bg-emerald-50 dark:bg-neutral-800 border border-emerald-200 dark:border-neutral-700 text-emerald-950 dark:text-neutral-100 rounded-tl-xs shadow-2xs'
                        : 'bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 text-slate-800 dark:text-neutral-200 rounded-tl-xs shadow-2xs'
                    }`}
                  >
                    {isAdmin && (
                      <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-800 dark:text-neutral-200 mb-1 border-b border-emerald-200/70 dark:border-neutral-700 pb-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-neutral-300" />
                        <span>RaSa Support (Admin)</span>
                      </div>
                    )}

                    {m.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImage(m.imageUrl!)}
                        className="block w-full mb-1.5 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/5 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-blue-400"
                        title="Click to view full image"
                      >
                        <img
                          src={m.imageUrl}
                          alt="Message attachment"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-48 object-cover hover:opacity-95 transition-opacity"
                        />
                      </button>
                    )}

                    {displayText && <p className="whitespace-pre-wrap break-words">{displayText}</p>}

                    <span
                      className={`block text-[9px] mt-1 text-right ${
                        isMe ? 'text-blue-100 dark:text-neutral-600' : 'text-slate-400 dark:text-neutral-500'
                      }`}
                    >
                      {m.time}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Inline Image Upload Error */}
          {imageError && (
            <div className="shrink-0 px-3 py-1.5 bg-red-50 dark:bg-red-950/60 border-t border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-[11px] font-medium flex items-center justify-between gap-2">
              <span className="truncate">{imageError}</span>
              <button
                type="button"
                onClick={() => setImageError(null)}
                className="p-0.5 hover:bg-red-100 dark:hover:bg-red-900 rounded cursor-pointer shrink-0"
                aria-label="Dismiss image error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Pending Image Preview */}
          {pendingImage && (
            <div className="shrink-0 px-3 py-2 bg-slate-50 dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={pendingImage}
                  alt="Selected attachment preview"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-neutral-200 truncate">
                    {language === 'bn' ? 'ছবি সংযুক্ত করা হয়েছে' : 'Image ready to send'}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400 truncate">
                    {language === 'bn' ? 'বার্তা লিখে বা সরাসরি পাঠান' : 'Add a caption or send now'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer shrink-0"
                title="Remove image"
                aria-label="Remove attached image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Input Box */}
          <form
            onSubmit={handleSendMessage}
            className="shrink-0 p-2.5 bg-white dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-600 hover:text-blue-600 dark:text-neutral-300 dark:hover:text-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              title={language === 'bn' ? 'ছবি সংযুক্ত করুন' : 'Attach image'}
              aria-label="Attach image"
            >
              {isUploadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImagePlus className="w-4 h-4" />
              )}
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onPaste={handlePaste}
              placeholder={
                language === 'bn' ? 'আপনার মেসেজ লিখুন বা ছবি যোগ করুন...' : 'Type a message or attach image...'
              }
              className="flex-1 min-w-0 py-2 px-3 text-xs bg-slate-100 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:border dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 dark:focus:ring-neutral-400 font-medium"
            />
            <button
              type="submit"
              disabled={(!inputText.trim() && !pendingImage) || isUploadingImage}
              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white disabled:opacity-40 text-white dark:text-neutral-950 transition-all cursor-pointer shadow-xs shrink-0"
              title="Send message"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* 3. Fullscreen Image Lightbox Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-3xl max-h-[85vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white dark:bg-neutral-900 text-slate-800 dark:text-neutral-100 shadow-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
              aria-label="Close image preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewImage}
              alt="Full size chat attachment"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[82vh] rounded-2xl object-contain shadow-2xl bg-white dark:bg-neutral-900"
            />
          </div>
        </div>
      )}
    </>
  );
};
