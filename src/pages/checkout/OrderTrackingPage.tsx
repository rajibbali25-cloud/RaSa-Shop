import React, { useState } from 'react';
import {
  Search,
  Truck,
  CheckCircle,
  Clock,
  Package,
  MapPin,
  Printer,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { PrintableInvoice } from '../../components/common/PrintableInvoice';
import { OrderStatus, Order } from '../../types';
import { t } from '../../data/translations';
import { formatRaSaOrderCode, formatOrderDateTime } from '../../utils';

const ORDER_STAGES: { status: OrderStatus; label: string; labelBn: string; desc: string }[] = [
  { status: 'Pending', label: 'Pending Verification', labelBn: 'অপেক্ষমাণ', desc: 'Order received, pending payment or phone verification.' },
  { status: 'Confirmed', label: 'Order Confirmed', labelBn: 'কনফার্মড', desc: 'Order confirmed by operations team and allocated in warehouse.' },
  { status: 'Processing', label: 'Processing & QC', labelBn: 'প্রসেসিং হচ্ছে', desc: 'Item inspected, barcoded, and packed in tamper-proof bag.' },
  { status: 'Shipped', label: 'Handed to Courier', labelBn: 'শিপমেন্টে পাঠানো হয়েছে', desc: 'Dispatched via courier hub with airway bill consignment.' },
  { status: 'Out for Delivery', label: 'Out for Delivery', labelBn: 'ডেলিভারির জন্য বের হয়েছে', desc: 'Local delivery rider is en route to your specified address.' },
  { status: 'Delivered', label: 'Successfully Delivered', labelBn: 'ডেলিভার্ড', desc: 'Parcel safely received and verified by customer.' },
];

export const OrderTrackingPage: React.FC = () => {
  const { language, orders, products, findOrderForTracking, currentUser, setIsAuthModalOpen } = useShop();
  const tr = t[language];

  const [orderQuery, setOrderQuery] = useState(() =>
    orders[0] ? formatRaSaOrderCode(orders[0].orderNumber) : ''
  );
  const [phoneQuery, setPhoneQuery] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(() => {
    return orders[0] || null;
  });
  const [searchError, setSearchError] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    if (!currentUser) {
      setIsAuthModalOpen(true);
      setSearchError('Please sign in to view and track your orders securely.');
      return;
    }
    if (!orderQuery.trim() && !phoneQuery.trim()) {
      setSearchError('Please enter your Order ID or phone number.');
      return;
    }
    const found = findOrderForTracking(orderQuery, phoneQuery);
    if (found) {
      setTrackedOrder(found);
    } else {
      setTrackedOrder(null);
      setSearchError(
        'No order found matching your search in your account. Please check your Order ID or mobile number.'
      );
    }
  };

  // Stage index
  const currentStageIndex = trackedOrder
    ? ORDER_STAGES.findIndex((s) => s.status === trackedOrder.status)
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      {/* Search Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 p-2 rounded-2xl bg-blue-50 dark:bg-neutral-900 border border-transparent dark:border-neutral-800 text-blue-600 dark:text-neutral-200 mb-2">
          <Truck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-neutral-100 tracking-tight">
          {tr.trackYourOrder}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
          {tr.trackSubtitle}
        </p>
      </div>

      {!currentUser && (
        <div className="p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-600 dark:text-neutral-300">
            <strong className="text-slate-900 dark:text-neutral-100 block mb-0.5">
              Sign in required for order privacy
            </strong>
            Customer orders are protected and accessible only to the account owner.
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl shrink-0 cursor-pointer"
          >
            Sign In to Track
          </button>
        </div>
      )}

      {/* Tracking Input Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm">
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 mb-1">
              {tr.orderId} (e.g. #RaSa-102)
            </label>
            <input
              type="text"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              placeholder="e.g. #RaSa-102"
              className="w-full py-2.5 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300 font-mono font-bold"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-bold text-slate-700 dark:text-neutral-300 mb-1">
              Mobile Phone Number
            </label>
            <input
              type="tel"
              value={phoneQuery}
              onChange={(e) => setPhoneQuery(e.target.value)}
              placeholder="e.g. 01712345678"
              className="w-full py-2.5 px-3 text-xs bg-slate-50 dark:bg-neutral-800 text-slate-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 border border-slate-300 dark:border-neutral-700 rounded-xl focus:outline-none focus:border-blue-900 dark:focus:border-neutral-300"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{tr.trackBtn}</span>
            </button>
          </div>
        </form>

        {searchError && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 dark:bg-neutral-800 border border-red-200 dark:border-neutral-700 text-red-700 dark:text-neutral-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Tracking Result View */}
      {trackedOrder && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-extrabold text-lg text-slate-900 dark:text-neutral-100 font-mono">
                  Order ID: {formatRaSaOrderCode(trackedOrder.orderNumber)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-neutral-100 text-blue-900 dark:text-neutral-950">
                  {trackedOrder.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-neutral-400 tabular-nums">
                Placed on {formatOrderDateTime(trackedOrder, 'short').fullText} · Payment:{' '}
                <strong className="text-slate-800 dark:text-neutral-200">{trackedOrder.paymentMethod}</strong> (
                {trackedOrder.paymentStatus})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPrintModal(true)}
                className="py-2 px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Invoice</span>
              </button>
            </div>
          </div>

          {/* Fulfillment Progress Timeline */}
          <div className="p-6 md:p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">{tr.orderStatusTimeline}</h3>

            <div className="relative">
              {/* Stepper Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {ORDER_STAGES.map((stage, idx) => {
                  const isDone = currentStageIndex >= idx;
                  const isCurrent = currentStageIndex === idx;

                  return (
                    <div key={stage.status} className="flex flex-col items-center text-center space-y-2">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-colors shadow-sm ${
                          isDone
                            ? 'bg-blue-900 text-white dark:bg-neutral-100 dark:text-neutral-950'
                            : 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 border border-slate-200 dark:border-neutral-700'
                        } ${isCurrent ? 'ring-4 ring-blue-500/30 dark:ring-neutral-500/30 bg-blue-600 text-white dark:bg-white dark:text-neutral-950' : ''}`}
                      >
                        {isDone ? <CheckCircle className="w-5 h-5" /> : idx + 1}
                      </div>

                      <span
                        className={`text-xs font-bold ${
                          isCurrent
                            ? 'text-blue-600 dark:text-white'
                            : isDone
                            ? 'text-slate-900 dark:text-neutral-200'
                            : 'text-slate-400 dark:text-neutral-500'
                        }`}
                      >
                        {language === 'bn' ? stage.labelBn : stage.label}
                      </span>

                      <p className="text-[10px] text-slate-400 dark:text-neutral-500 line-clamp-2 max-w-[120px] leading-tight">
                        {stage.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Courier Tracking Dispatch Card */}
            <div className="mt-6 p-4 rounded-2xl bg-slate-50 dark:bg-neutral-800/80 border border-slate-200 dark:border-neutral-700 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 dark:text-neutral-400 block mb-0.5">{tr.courierPartner}:</span>
                <strong className="text-slate-900 dark:text-neutral-100 font-bold">
                  {trackedOrder.courierDetails?.provider || 'Pathao Courier BD'}
                </strong>
              </div>

              <div>
                <span className="text-slate-500 dark:text-neutral-400 block mb-0.5">{tr.courierTrackingCode}:</span>
                <strong className="text-blue-900 dark:text-neutral-100 font-mono font-bold">
                  {trackedOrder.courierDetails?.trackingCode || 'PTH-BD-849201'}
                </strong>
              </div>

              <div>
                <span className="text-slate-500 dark:text-neutral-400 block mb-0.5">{tr.estimatedDelivery}:</span>
                <strong className="text-emerald-700 dark:text-neutral-100 font-bold">
                  {trackedOrder.courierDetails?.estimatedDelivery || 'In 24-48 Hours'}
                </strong>
              </div>
            </div>
          </div>

          {/* Delivery & Items Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-3 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-orange-600 dark:text-neutral-200" />
                <span>Delivery Address</span>
              </h4>
              <div className="space-y-1 text-slate-600 dark:text-neutral-400">
                <p className="font-bold text-slate-900 dark:text-neutral-100">{trackedOrder.customer.name}</p>
                <p className="font-semibold text-slate-800 dark:text-neutral-200">{trackedOrder.customer.phone}</p>
                <p>{trackedOrder.customer.streetAddress}</p>
                <p>
                  {trackedOrder.customer.thana}, {trackedOrder.customer.district},{' '}
                  {trackedOrder.customer.division}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-3 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-blue-900 dark:text-neutral-200" />
                <span>Package Contents</span>
              </h4>
              <div className="space-y-2">
                {trackedOrder.items.map((item, idx) => {
                  const matchedProduct = products.find(
                    (p) =>
                      p.id === item.productId ||
                      p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
                  );
                  const resolvedSku = (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
                  return (
                    <div key={idx} className="flex justify-between items-center gap-2">
                      <div className="min-w-0">
                        <span className="text-slate-700 dark:text-neutral-200 font-medium line-clamp-1 max-w-[200px] block">
                          {item.name} × {item.quantity}
                        </span>
                        {resolvedSku && (
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                            {tr.sku}: {resolvedSku}
                          </span>
                        )}
                      </div>
                      <strong className="text-slate-900 dark:text-neutral-100 tabular-nums shrink-0">
                        {formatBDT(item.price * item.quantity)}
                      </strong>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 flex justify-between font-extrabold text-blue-950 dark:text-neutral-100">
                  <span>Grand Total:</span>
                  <span className="text-orange-600 dark:text-white tabular-nums">
                    {formatBDT(trackedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPrintModal && trackedOrder && (
        <PrintableInvoice order={trackedOrder} onClose={() => setShowPrintModal(false)} />
      )}
    </div>
  );
};
