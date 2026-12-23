export type Language = 'en' | 'bn';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod = 'COD' | 'bKash' | 'Nagad' | 'Rocket' | 'Card' | string;

export interface ProductColor {
  name: string;
  nameBn: string;
  hex: string;
  image?: string;
  sizes?: string[];
  stock?: number;
}

export interface ProductSpecification {
  label: string;
  labelBn: string;
  value: string;
  valueBn: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  userName: string;
  city: string;
  rating: number;
  date: string;
  comment: string;
  verifiedBuyer: boolean;
  photos?: string[];
  helpfulCount?: number;
}

export interface Product {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  description: string;
  descriptionBn: string;
  regularPrice: number;
  discountPrice: number;
  discountPercentage: number;
  rating: number;
  reviewsCount: number;
  stock: number;
  sku: string;
  brand: string;
  category: string;
  categoryBn: string;
  subcategory: string;
  subcategoryBn: string;
  images: string[];
  videos?: string[];
  specifications: ProductSpecification[];
  sizes?: string[];
  sizeVariants?: {
    size: string;
    price: number;
    regularPrice?: number;
    stock?: number;
  }[];
  colors?: ProductColor[];
  inStock: boolean;
  isActive?: boolean;
  isFlashSale?: boolean;
  flashSaleEnds?: string;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isRecommended?: boolean;
  warranty?: string;
  warrantyBn?: string;
  sourceOrigin?: string; // e.g. "Direct Factory Import / ShenZhen"
  weightKg?: number;
  soldCount?: number;
  soldPercentage?: number;
  isSpecialOffer?: boolean;
  specialOfferBadge?: string;
  specialOfferBadgeBn?: string;
}

export interface Subcategory {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  iconUrl?: string;
  isActive?: boolean;
  sortOrder?: number;
  productCount: number;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  image: string;
  iconName: string;
  iconUrl?: string;
  isActive?: boolean;
  sortOrder?: number;
  productCount: number;
  subcategories: Subcategory[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize?: string;
  selectedColor?: ProductColor;
  sourceLocation?: string;
  sourceLocationBn?: string;
  sourceSectionId?: string;
}

export interface ProductClickLocation {
  productId: string;
  productName: string;
  productNameBn: string;
  slug: string;
  location: string;
  locationBn: string;
  sectionId?: string;
  timestamp: number;
}

export interface ProductNavigationOrigin {
  page: string;
  categorySlug: string | null;
  subcategorySlug?: string | null;
  scrollY: number;
  fromMenu?: boolean;
  menuItemKey?: string;
  fromTopCategory?: boolean;
  fromTopCategoryPanel?: boolean;
  fromSpecialOfferPanel?: boolean;
  topCategoryId?: string;
  elementId?: string;
  sectionId?: string;
  productCardId?: string;
  productSlug: string;
  productId?: string;
}

export interface Address {
  id: string;
  title: string;
  name: string;
  phone: string;
  division: string;
  district: string;
  thana: string;
  streetAddress: string;
  isDefault: boolean;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  division: string;
  district: string;
  thana: string;
  streetAddress: string;
  orderNotes?: string;
}

export interface OrderItem {
  productId: string;
  sku?: string;
  name: string;
  nameBn: string;
  price: number;
  regularPrice: number;
  quantity: number;
  size?: string;
  color?: string;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  date: string;
  status: OrderStatus;
  customer: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Pending Verification' | 'Due on Delivery';
  transactionId?: string;
  courierDetails?: {
    provider: string; // e.g., 'Pathao Courier', 'Steadfast', 'RedX'
    trackingCode: string;
    estimatedDelivery: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number; // percentage or fixed BDT
  minOrder: number;
  maxDiscount?: number;
  expiryDate: string;
  active: boolean;
  description: string;
  descriptionBn: string;
}

export interface DistrictInfo {
  name: string;
  nameBn: string;
  division: string;
  deliveryZone: 'inside_dhaka' | 'outside_dhaka';
  thanas: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  division?: string;
  district?: string;
  thana?: string;
  address?: string;
  photo?: string;
  role: 'customer' | 'admin';
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
  savedAddresses: Address[];
  wishlist?: string[];
  wishlistAddedAt?: Record<string, string>;
}

export interface OrderNotification {
  id: string;
  userId?: string;
  type?: 'order' | 'price-drop';
  orderId: string;
  orderNumber: string;
  productId?: string;
  productSlug?: string;
  oldStatus?: OrderStatus;
  newStatus: OrderStatus;
  oldPrice?: number;
  newPrice?: number;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PriceDropAlertSubscription {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  productNameBn: string;
  productImage: string;
  subscribedPrice: number;
  targetPrice?: number;
  contact?: string;
  createdAt: string;
}

export interface TopCategoryProduct {
  id: string;
  name: string;
  nameBn: string;
  price: number;
  sku?: string;
  categorySlug: string;
  imageUrl: string;
  badge?: string;
  isActive?: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  nameBn: string;
  type: 'cod' | 'mobile_banking' | 'card' | 'bank' | 'other';
  logoUrl?: string;
  accountNumber?: string;
  instructions?: string;
  instructionsBn?: string;
  badgeText?: string;
  isActive: boolean;
  isCustom?: boolean;
}

export type SocialPlatform =
  | 'facebook'
  | 'youtube'
  | 'linkedin'
  | 'instagram'
  | 'messenger'
  | 'whatsapp'
  | 'telegram'
  | 'twitter'
  | 'tiktok'
  | 'pinterest'
  | 'discord'
  | 'reddit'
  | 'threads'
  | 'other';

export interface SocialMediaLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  isActive: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'admin' | 'bot';
  senderName: string;
  text: string;
  imageUrl?: string;
  time: string;
  timestamp: string;
  readByAdmin?: boolean;
  readByCustomer?: boolean;
}

export interface CustomerChatConversation {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAvatar?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadAdminCount: number;
  unreadCustomerCount: number;
  online?: boolean;
  messages: ChatMessage[];
  ordersCount?: number;
  totalSpent?: number;
}


