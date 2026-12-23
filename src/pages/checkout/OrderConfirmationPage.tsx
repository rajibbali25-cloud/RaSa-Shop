import React, { useState } from 'react';
import { CheckCircle, Printer, Truck, ArrowRight, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useShop } from '../../context/ShopContext';
import { formatBDT } from '../../data/bangladeshData';
import { PrintableInvoice } from '../../components/common/PrintableInvoice';
import { t } from '../../data/translations';
import { formatRaSaOrderCode, formatOrderDateTime } from '../../utils';

export const OrderConfirmationPage: React.FC = () => {
  const { language, lastConfirmedOrder, products, setActivePage } = useShop();
  const tr = t[language];
  const [showPrintModal, setShowPrintModal] = useState(false);

  if (!lastConfirmedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800 dark:text-neutral-100">No recent order found</h2>
        <button
          onClick={() => setActivePage('home')}
          className="mt-4 px-6 py-2.5 bg-blue-900 dark:bg-neutral-100 text-white dark:text-neutral-950 rounded-xl text-xs font-semibold"
        >
          Return to Store
        </button>
      </div>
    );
  }

  const order = lastConfirmedOrder;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      {/* 1. Congratulatory Banner */}
      <div className="p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-neutral-800 text-emerald-600 dark:text-neutral-100 flex items-center justify-center mx-auto shadow-inner border border-transparent dark:border-neutral-700">
          <CheckCircle className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs font-bold text-emerald-700 dark:text-neutral-200 bg-emerald-50 dark:bg-neutral-800 px-3 py-1 rounded-full uppercase tracking-wider border border-transparent dark:border-neutral-700">
            Order Placed Successfully
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-neutral-100 mt-2">
            Thank You, {order.customer.name}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-400 mt-1 max-w-md mx-auto">
            Your order <strong className="text-blue-900 dark:text-neutral-100 font-mono">{formatRaSaOrderCode(order.orderNumber)}</strong> has been received and is being prepared for fast dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setShowPrintModal(true)}
            className="py-2.5 px-5 bg-blue-900 hover:bg-blue-800 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Official Invoice</span>
          </button>

          <button
            onClick={() => {
              setActivePage('order-tracking');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="py-2.5 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-100 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <Truck className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
            <span>Live Order Tracking</span>
          </button>

          <button
            onClick={() => {
              setActivePage('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="py-2.5 px-5 bg-white dark:bg-neutral-900 border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 text-xs font-bold rounded-xl transition-all"
          >
            Continue Shopping
          </button>
        </div>
      </div>

      {/* 2. Order Metadata & Shipping Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-blue-600 dark:text-neutral-300" />
            <span>Order Summary</span>
          </h3>

          <div className="space-y-1.5 text-slate-600 dark:text-neutral-400 pt-1">
            <div className="flex justify-between">
              <span>Order ID:</span>
              <strong className="text-slate-900 dark:text-neutral-100 font-mono">{formatRaSaOrderCode(order.orderNumber)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Date Placed:</span>
              <span className="text-slate-800 dark:text-neutral-200 font-medium tabular-nums">
                {formatOrderDateTime(order, 'short').fullText}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Payment Method:</span>
              <strong className="text-blue-900 dark:text-neutral-100">{order.paymentMethod}</strong>
            </div>
            <div className="flex justify-between">
              <span>Payment Status:</span>
              <span className="font-bold text-blue-700 dark:text-neutral-200">{order.paymentStatus}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-neutral-800 font-extrabold text-slate-900 dark:text-neutral-100 text-sm">
              <span>Total Payable:</span>
              <span className="text-blue-600 dark:text-white tabular-nums">{formatBDT(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <Truck className="w-4 h-4 text-blue-900 dark:text-neutral-300" />
            <span>Delivery Destination</span>
          </h3>

          <div className="space-y-1 text-slate-600 dark:text-neutral-400 pt-1 leading-relaxed">
            <p className="font-bold text-slate-900 dark:text-neutral-100">{order.customer.name}</p>
            <p className="font-semibold text-slate-800 dark:text-neutral-200">{order.customer.phone}</p>
            <p>{order.customer.streetAddress}</p>
            <p>
              {order.customer.thana}, {order.customer.district}, {order.customer.division}
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 text-[11px] text-emerald-700 dark:text-neutral-300 font-medium">
              Estimated Delivery: <strong className="dark:text-neutral-100">24 to 48 Hours via {order.courierDetails?.provider}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Items Ordered List */}
      <div className="p-6 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">Items in this Consignment</h3>

        <div className="divide-y divide-slate-100 dark:divide-neutral-800">
          {order.items.map((item, idx) => {
            const matchedProduct = products.find(
              (p) =>
                p.id === item.productId ||
                p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
            );
            const resolvedSku = (item.sku || matchedProduct?.sku || '').replace(/^PBD-/i, '');
            return (
              <div key={idx} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-800 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-neutral-100">{item.name}</h4>
                    {resolvedSku && (
                      <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-neutral-400">
                        {tr.sku}: {resolvedSku}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Quantity: <strong className="text-slate-700 dark:text-neutral-200">{item.quantity}</strong>{' '}
                      {item.size && `· Size: ${item.size} `}
                      {item.color && `· Color: ${item.color}`}
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900 dark:text-neutral-100 tabular-nums">
                  {formatBDT(item.price * item.quantity)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Printable Invoice Modal Trigger */}
      {showPrintModal && (
        <PrintableInvoice order={order} onClose={() => setShowPrintModal(false)} />
      )}
    </div>
  );
};
