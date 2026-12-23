import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Send,
  MessageCircle,
  CheckCheck,
  Smile,
  User,
  Bot,
  CheckCircle2,
  ImagePlus,
  X,
  Loader2,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { CustomerChatConversation } from '../../types';
import { readFileAsDataUrl } from '../../utils/fileUpload';

const QUICK_EMOJIS = ['😊', '👍', '❤️', '🙏', '📦', '✅', '🎉', '🚚'];

export const AdminWhatsAppChats: React.FC = () => {
  const {
    chatConversations,
    sendAdminMessage,
    markConversationReadByAdmin,
    totalUnreadChatCount,
    adminSettings,
  } = useShop();

  const websiteLogo = adminSettings.websiteLogo || '';

  const [selectedChatId, setSelectedChatId] = useState<string>(() => {
    return chatConversations[0]?.id || '';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'online'>('all');
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [quickReplySuccess, setQuickReplySuccess] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedChatId, chatConversations]);

  // Mark conversation read on selection
  useEffect(() => {
    if (selectedChatId) {
      markConversationReadByAdmin(selectedChatId);
    }
  }, [selectedChatId]);

  useEffect(() => {
    if (!previewImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage]);

  const activeConversation: CustomerChatConversation | undefined =
    chatConversations.find((c) => c.id === selectedChatId) || chatConversations[0];

  // Filter conversations
  const filteredConversations = chatConversations.filter((conv) => {
    if (filterMode === 'unread' && (!conv.unreadAdminCount || conv.unreadAdminCount === 0)) {
      return false;
    }
    if (filterMode === 'online' && !conv.online) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = conv.customerName.toLowerCase().includes(q);
      const matchMsg = conv.lastMessage.toLowerCase().includes(q);
      return matchName || matchMsg;
    }
    return true;
  });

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
          : 'Could not attach image. Please select a PNG, JPG, WEBP, or GIF under 5MB.'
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

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeConversation || isUploadingImage) return;
    if (!inputText.trim() && !pendingImage) return;

    sendAdminMessage(activeConversation.id, inputText.trim(), pendingImage || undefined);
    setInputText('');
    setPendingImage(null);
    setImageError(null);
    setShowEmojiPicker(false);
  };

  const handleQuickReply = (text: string) => {
    if (!activeConversation) return;
    sendAdminMessage(activeConversation.id, text);
    setQuickReplySuccess(`Sent quick reply to ${activeConversation.customerName}`);
    setTimeout(() => setQuickReplySuccess(null), 2500);
  };

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-3xl border border-slate-200 dark:border-neutral-800 shadow-xl overflow-hidden flex flex-col md:flex-row h-[750px] animate-fadeIn">
      {/* ======================================================== */}
      {/* LEFT SIDEBAR: Conversations List */}
      {/* ======================================================== */}
      <div className="w-full md:w-84 lg:w-96 border-r border-slate-200 dark:border-neutral-800 flex flex-col bg-slate-50/60 dark:bg-neutral-950 shrink-0">
        {/* Header Bar with RaSa Support Profile Pic (Website Logo) */}
        <div className="p-3.5 bg-[#075e54] dark:bg-neutral-950 dark:border-b dark:border-neutral-800 text-white flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-11 h-11 rounded-full bg-white dark:bg-neutral-100 border-2 border-white/90 dark:border-neutral-700 shadow-xs p-1 flex items-center justify-center overflow-hidden">
                {websiteLogo ? (
                  <img
                    src={websiteLogo}
                    alt="RaSa Support Admin"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="font-black text-sm text-[#075e54] dark:text-neutral-950">RS</span>
                )}
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white dark:border-neutral-900 absolute top-0 right-0 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-black text-sm tracking-tight truncate text-white dark:text-neutral-100">
                  RaSa Support (Admin)
                </h3>
                <span className="px-1.5 py-0.5 bg-emerald-400/20 dark:bg-neutral-800 text-emerald-300 dark:text-neutral-300 text-[9px] font-extrabold uppercase rounded-full border border-emerald-400/30 dark:border-neutral-700">
                  Online
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 dark:text-neutral-400 mt-0.5 font-medium truncate">
                Live Customer Messaging
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {totalUnreadChatCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-400 dark:bg-neutral-100 text-emerald-950 dark:text-neutral-950 font-black text-[11px] shadow-xs">
                {totalUnreadChatCount} new
              </span>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-3 bg-white dark:bg-neutral-900 border-b border-slate-200 dark:border-neutral-800 space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-100 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-xl border border-slate-200/80 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#075e54]/20 dark:focus:ring-neutral-500/40 focus:bg-white dark:focus:bg-neutral-800 transition-all font-medium"
            />
          </div>

          {/* Quick Filter Buttons */}
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-[#075e54] dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs'
                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
              }`}
            >
              All ({chatConversations.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unread')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'unread'
                  ? 'bg-emerald-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs'
                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
              }`}
            >
              Unread ({totalUnreadChatCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('online')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'online'
                  ? 'bg-blue-600 dark:bg-neutral-100 text-white dark:text-neutral-950 shadow-2xs'
                  : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-200 dark:hover:bg-neutral-700'
              }`}
            >
              Online
            </button>
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-slate-400 dark:text-neutral-500 space-y-2">
              <MessageCircle className="w-8 h-8 mx-auto text-slate-300 dark:text-neutral-600" />
              <p className="text-xs font-medium">No messages found matching search.</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = activeConversation?.id === conv.id;
              const hasUnread = (conv.unreadAdminCount || 0) > 0;
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isLastFromAdmin = lastMsg?.sender === 'admin';

              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedChatId(conv.id)}
                  className={`p-3.5 flex items-center gap-3 cursor-pointer transition-colors relative ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-neutral-800 border-l-4 border-l-[#075e54] dark:border-l-neutral-100'
                      : 'hover:bg-slate-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  {/* Customer Avatar */}
                  <div className="relative shrink-0">
                    <img
                      src={
                        conv.customerAvatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
                      }
                      alt={conv.customerName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-neutral-700 shadow-2xs"
                    />
                    {conv.online && (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white dark:border-neutral-900 shadow-xs" />
                    )}
                  </div>

                  {/* Info & Last Message */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <h4
                        className={`text-xs truncate ${
                          hasUnread
                            ? 'font-black text-slate-900 dark:text-neutral-100'
                            : 'font-bold text-slate-800 dark:text-neutral-200'
                        }`}
                      >
                        {conv.customerName}
                      </h4>
                      <span
                        className={`text-[10px] shrink-0 font-medium ${
                          hasUnread
                            ? 'text-emerald-700 dark:text-neutral-200 font-bold'
                            : 'text-slate-400 dark:text-neutral-500'
                        }`}
                      >
                        {conv.lastMessageTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-[11px] truncate flex items-center gap-1 ${
                          hasUnread
                            ? 'font-bold text-slate-900 dark:text-neutral-100'
                            : 'text-slate-500 dark:text-neutral-400 font-normal'
                        }`}
                      >
                        {isLastFromAdmin && (
                          <CheckCheck className="w-3.5 h-3.5 text-blue-500 dark:text-neutral-300 shrink-0 inline" />
                        )}
                        <span>{conv.lastMessage || 'Sent an image'}</span>
                      </p>

                      {hasUnread && (
                        <span className="w-5 h-5 rounded-full bg-emerald-600 dark:bg-neutral-100 text-white dark:text-neutral-950 text-[10px] font-black flex items-center justify-center shrink-0 shadow-xs">
                          {conv.unreadAdminCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* RIGHT MAIN PANEL: Active Chat Conversation */}
      {/* ======================================================== */}
      {activeConversation ? (
        <div className="flex-1 flex flex-col bg-[#efeae2]/40 dark:bg-neutral-950 min-w-0 h-full">
          {/* Header Bar */}
          <div className="p-3.5 bg-[#f0f2f5] dark:bg-neutral-900 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={
                    activeConversation.customerAvatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
                  }
                  alt={activeConversation.customerName}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-slate-300 dark:border-neutral-700 shadow-2xs"
                />
                {activeConversation.online && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-neutral-900 shadow-xs" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-neutral-100 truncate">
                    {activeConversation.customerName}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-neutral-400">
                  <span className="text-emerald-700 dark:text-neutral-300 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    online
                  </span>
                  <span>•</span>
                  <span>{activeConversation.ordersCount || 1} Orders</span>
                  <span>•</span>
                  <span className="font-bold text-slate-800 dark:text-neutral-200">
                    Total: {formatBDT(activeConversation.totalSpent || 1250)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Messages Viewport */}
          <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-3 bg-[#efeae2]/60 dark:bg-neutral-950 bg-[radial-gradient(#0000000a_1px,transparent_1px)] dark:bg-[radial-gradient(#ffffff10_1px,transparent_1px)] [background-size:16px_16px]">
            {/* Date divider */}
            <div className="flex justify-center my-2">
              <span className="px-3 py-1 bg-white/80 dark:bg-neutral-900 backdrop-blur-xs text-slate-500 dark:text-neutral-400 text-[10px] font-bold rounded-full shadow-2xs uppercase tracking-wider border border-slate-200/50 dark:border-neutral-800">
                Today · Live Conversation
              </span>
            </div>

            {activeConversation.messages.map((msg, index) => {
              const isAdmin = msg.sender === 'admin';
              const isBot = msg.sender === 'bot';

              return (
                <div
                  key={msg.id || index}
                  className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[70%] p-3 rounded-2xl text-xs relative shadow-xs leading-relaxed ${
                      isAdmin
                        ? 'bg-[#d9fdd3] dark:bg-neutral-100 text-slate-900 dark:text-neutral-950 rounded-tr-xs border border-[#c8ecc2] dark:border-neutral-200'
                        : isBot
                        ? 'bg-blue-50 dark:bg-neutral-800 text-blue-950 dark:text-neutral-100 rounded-tl-xs border border-blue-200 dark:border-neutral-700'
                        : 'bg-white dark:bg-neutral-900 text-slate-900 dark:text-neutral-100 rounded-tl-xs border border-slate-200 dark:border-neutral-800'
                    }`}
                  >
                    {!isAdmin && (
                      <div className="flex items-center gap-1.5 font-extrabold text-[11px] mb-1 text-slate-700 dark:text-neutral-300">
                        {isBot ? (
                          <>
                            <Bot className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-300" />
                            <span className="text-blue-700 dark:text-neutral-200">RaSa Assistant (Bot)</span>
                          </>
                        ) : (
                          <>
                            <User className="w-3 h-3 text-emerald-600 dark:text-neutral-300" />
                            <span className="text-emerald-800 dark:text-neutral-200">{activeConversation.customerName}</span>
                          </>
                        )}
                      </div>
                    )}

                    {isAdmin && (
                      <div className="flex items-center gap-1.5 font-extrabold text-[10px] mb-1.5 pb-1 border-b border-emerald-200/70 dark:border-neutral-300 text-emerald-900 dark:text-neutral-900">
                        <div className="w-6 h-6 rounded-full bg-white border border-emerald-500 dark:border-neutral-400 shadow-2xs p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                          {websiteLogo ? (
                            <img
                              src={websiteLogo}
                              alt="RaSa Support Admin"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="font-black text-[8px] text-emerald-700 dark:text-neutral-950">RS</span>
                          )}
                        </div>
                        <span>RaSa Support (Admin)</span>
                      </div>
                    )}

                    {msg.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewImage(msg.imageUrl!)}
                        className="block w-full mb-1.5 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/5 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        title="Click to view full image"
                      >
                        <img
                          src={msg.imageUrl}
                          alt="Message attachment"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-64 object-cover hover:opacity-95 transition-opacity"
                        />
                      </button>
                    )}

                    {msg.text && (
                      <p className="whitespace-pre-wrap break-words">
                        {msg.text.replace(/\s*Official Helpline:\s*[+\d\s-]+\.?/gi, '').trim()}
                      </p>
                    )}

                    <div
                      className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                        isAdmin ? 'text-slate-500 dark:text-neutral-600' : 'text-slate-400 dark:text-neutral-500'
                      }`}
                    >
                      <span>{msg.time}</span>
                      {isAdmin && (
                        <CheckCheck className="w-3.5 h-3.5 text-blue-600 dark:text-neutral-800 inline" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Reply Canned Messages Bar */}
          <div className="px-4 py-2 bg-slate-50 dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 dark:text-neutral-500 shrink-0">
              ⚡ Quick Reply:
            </span>
            <button
              type="button"
              onClick={() =>
                handleQuickReply('Hello! Your parcel has been dispatched with express tracking. Arriving within 24 hours.')
              }
              className="px-2.5 py-1 bg-white dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-emerald-700 dark:hover:text-white text-[11px] font-bold rounded-lg border border-slate-200 dark:border-neutral-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              🚚 Dispatched update
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickReply('Your order is verified! Cash on Delivery is confirmed. You can inspect upon delivery.')
              }
              className="px-2.5 py-1 bg-white dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-emerald-700 dark:hover:text-white text-[11px] font-bold rounded-lg border border-slate-200 dark:border-neutral-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              💵 COD Confirmed
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickReply('Thank you! Use coupon code FIRST10 on your next purchase for 10% discount.')
              }
              className="px-2.5 py-1 bg-white dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-emerald-700 dark:hover:text-white text-[11px] font-bold rounded-lg border border-slate-200 dark:border-neutral-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              🎁 Coupon Code
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickReply('Please share a clear photo of the item or order receipt so we can assist you faster.')
              }
              className="px-2.5 py-1 bg-white dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 hover:text-emerald-700 dark:hover:text-white text-[11px] font-bold rounded-lg border border-slate-200 dark:border-neutral-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              🖼️ Request Photo
            </button>
          </div>

          {quickReplySuccess && (
            <div className="px-4 py-1.5 bg-emerald-100 dark:bg-neutral-800 text-emerald-800 dark:text-neutral-100 text-xs font-bold flex items-center gap-1.5 dark:border-t dark:border-neutral-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-neutral-200" />
              <span>{quickReplySuccess}</span>
            </div>
          )}

          {/* Replying identity bar */}
          <div className="px-4 py-1.5 bg-[#f0f2f5] dark:bg-neutral-950 border-t border-slate-200/80 dark:border-neutral-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-neutral-500">Replying as:</span>
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-neutral-200">
                <div className="w-5 h-5 rounded-full bg-white dark:bg-neutral-100 border border-emerald-600 dark:border-neutral-700 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {websiteLogo ? (
                    <img
                      src={websiteLogo}
                      alt="RaSa Shop Logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="font-black text-[7px] text-emerald-700 dark:text-neutral-950">RS</span>
                  )}
                </div>
                <span>RaSa Support (Admin)</span>
              </div>
            </div>
          </div>

          {/* Inline Image Upload Error */}
          {imageError && (
            <div className="px-4 py-1.5 bg-red-50 dark:bg-red-950/60 border-t border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-medium flex items-center justify-between gap-2">
              <span className="truncate">{imageError}</span>
              <button
                type="button"
                onClick={() => setImageError(null)}
                className="p-0.5 hover:bg-red-100 dark:hover:bg-red-900 rounded cursor-pointer shrink-0"
                aria-label="Dismiss image error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Pending Image Preview */}
          {pendingImage && (
            <div className="px-4 py-2 bg-white dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={pendingImage}
                  alt="Selected attachment preview"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-neutral-100 truncate">
                    Image ready to send
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 truncate">
                    Add an optional caption below or click send
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-500 dark:text-neutral-400 cursor-pointer shrink-0"
                title="Remove image"
                aria-label="Remove attached image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Emoji Picker Popover */}
          {showEmojiPicker && (
            <div className="px-4 py-2 bg-white dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-1.5">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setInputText((prev) => prev + emoji)}
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-base flex items-center justify-center cursor-pointer transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Bottom Input Box */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-[#f0f2f5] dark:bg-neutral-900 border-t border-slate-200 dark:border-neutral-800 flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageSelect}
              className="hidden"
            />
            <div className="flex items-center gap-1 text-slate-500 dark:text-neutral-400">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  showEmojiPicker
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-neutral-800 dark:text-white'
                    : 'hover:bg-slate-200 dark:hover:bg-neutral-800 text-slate-600 dark:text-neutral-400'
                }`}
                title="Insert Emoji"
                aria-label="Insert Emoji"
              >
                <Smile className="w-5 h-5" />
              </button>
              <button
                type="button"
                disabled={isUploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="p-2 hover:bg-slate-200 dark:hover:bg-neutral-800 rounded-full transition-colors text-slate-600 dark:text-neutral-400 cursor-pointer disabled:opacity-50"
                title="Attach Image"
                aria-label="Attach Image"
              >
                {isUploadingImage ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <ImagePlus className="w-5 h-5" />
                )}
              </button>
            </div>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onPaste={handlePaste}
              placeholder="Type a message or attach an image..."
              className="flex-1 py-2.5 px-4 text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 rounded-2xl border border-slate-300 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-[#075e54]/20 dark:focus:ring-neutral-500/40 focus:border-[#075e54] dark:focus:border-neutral-400 font-medium"
            />

            <button
              type="submit"
              disabled={(!inputText.trim() && !pendingImage) || isUploadingImage}
              className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#008f72] dark:bg-neutral-100 dark:hover:bg-white disabled:opacity-40 text-white dark:text-neutral-950 flex items-center justify-center transition-all cursor-pointer shadow-md shrink-0 active:scale-95"
              title="Send reply to customer"
              aria-label="Send reply to customer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-neutral-500 bg-slate-50 dark:bg-neutral-950">
          <MessageCircle className="w-16 h-16 text-slate-300 dark:text-neutral-700 mb-3" />
          <h3 className="font-extrabold text-base text-slate-800 dark:text-neutral-100">Customer Live Messages</h3>
          <p className="text-xs max-w-sm mt-1 text-slate-500 dark:text-neutral-400">
            Select a customer conversation from the left to start replying in real-time.
          </p>
        </div>
      )}

      {/* Fullscreen Image Lightbox Preview */}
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
    </div>
  );
};
