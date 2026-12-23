import React from 'react';
import { ShopProvider, useShop } from './context/ShopContext';
import { Header, Footer } from './components/layout';
import { CategorySidebar } from './components/layout/CategorySidebar';
import {
  QuickViewModal,
  CompareModal,
  AuthModal,
  WishlistDrawer,
  SpecialOfferPanel,
  TopCategoryPanel,
  GetAppModal,
} from './components/modals';
import { LiveChatWidget } from './components/common/LiveChatWidget';
import { NotificationToast } from './components/common/NotificationToast';
import { WishlistToast } from './components/common/WishlistToast';
import { ErrorBoundary } from './components/common/ErrorBoundary';

import {
  HomePage,
  ProductListingPage,
  ProductDetailPage,
} from './pages/store';
import {
  CartPage,
  CheckoutPage,
  OrderConfirmationPage,
  OrderTrackingPage,
} from './pages/checkout';
import { CustomerAccountPage } from './pages/customer';
import { AdminDashboard } from './pages/admin';

const AppContent: React.FC = () => {
  const {
    activePage,
    isGetAppOpen,
    closeGetApp,
    isLiveChatOpen,
    openLiveChat,
    closeLiveChat,
  } = useShop();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-800 dark:text-neutral-100 antialiased selection:bg-blue-600 selection:text-white dark:selection:bg-neutral-100 dark:selection:text-neutral-950 transition-colors duration-200">
      {/* Global Header */}
      <Header />

      {/* Main Page Routing */}
      <main className="flex-1">
        {activePage === 'home' && <HomePage />}
        {activePage === 'products' && <ProductListingPage />}
        {activePage === 'product-detail' && <ProductDetailPage />}
        {activePage === 'cart' && <CartPage />}
        {activePage === 'checkout' && <CheckoutPage />}
        {activePage === 'order-confirmed' && <OrderConfirmationPage />}
        {activePage === 'order-tracking' && <OrderTrackingPage />}
        {activePage === 'account' && <CustomerAccountPage />}
        {activePage === 'admin' && <AdminDashboard />}
      </main>

      {/* Global Footer */}
      <Footer />

      {/* Global Modals & Drawers */}
      <WishlistDrawer />
      <SpecialOfferPanel />
      <TopCategoryPanel />
      <QuickViewModal />
      <CompareModal />
      <AuthModal />
      <GetAppModal isOpen={isGetAppOpen} onClose={closeGetApp} />
      <LiveChatWidget isOpen={isLiveChatOpen} onToggle={() => (isLiveChatOpen ? closeLiveChat() : openLiveChat())} />
      <NotificationToast />
      <WishlistToast />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ShopProvider>
        <AppContent />
      </ShopProvider>
    </ErrorBoundary>
  );
}
