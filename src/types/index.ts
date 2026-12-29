export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  campus: string;
  hostel: string;
  studentId: string;
  rating: number | null;
  ratingCount: number;
  initials?: string;
  avatarInitials: string;
  isAdmin: boolean;
  isBlocked: boolean;
  createdAt: string;
}

export interface SellerInfo {
  id: number;
  name: string;
  initials: string;
  campus: string;
  hostel: string;
  rating: number | null;
  ratingCount: number;
  isBlocked?: boolean;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  type: "buy";
  price: number;
  condition: string;
  location: string;
  description: string;
  image: string;
  images: string[];
  status: "active" | "sold" | "removed";
  posted: string;
  createdAt: string;
  updatedAt: string;
  seller: SellerInfo;
}

export interface PurchaseRequest {
  id: number;
  productId: number;
  buyerId: number;
  sellerId: number;
  status: "pending" | "accepted" | "rejected" | "completed" | "cancelled";
  offeredPrice: number;
  message: string;
  meetupLocation: string;
  meetupTime: string;
  createdAt: string;
  updatedAt: string;
  product: Product | null;
  buyer: {
    id: number;
    name: string;
    campus: string;
    hostel: string;
    rating: number | null;
    avatarInitials: string;
  } | null;
  seller: {
    id: number;
    name: string;
    campus: string;
    hostel: string;
    rating: number | null;
    avatarInitials: string;
  } | null;
  hasReview?: boolean;
  review?: {
    rating: number;
    review: string;
    createdAt: string;
  } | null;
}

export interface Review {
  id: number;
  rating: number;
  review: string;
  createdAt: string;
  buyerName?: string;
  buyerInitials?: string;
  buyer?: {
    id: number;
    name: string;
    initials?: string;
    avatarInitials: string;
    campus: string;
  } | null;
  product?: {
    id: number;
    name: string;
  } | null;
}

export interface Report {
  id: number;
  reporterId: number;
  reporterName: string;
  targetType: "product" | "user";
  targetId: number;
  targetDetails?: any;
  reason: string;
  details?: string;
  status: "pending" | "resolved" | "dismissed";
  resolutionNotes?: string;
  createdAt: string;
}

export interface Conversation {
  id: number;
  with: {
    id: number;
    name: string;
    initials: string;
    campus: string;
    rating: number | null;
  };
  product: Product | null;
  purchaseRequest?: {
    id: number;
    status: string;
    meetupLocation?: string;
    meetupTime?: string;
  } | null;
  lastMessage: {
    text: string;
    createdAt: string;
    mine: boolean;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: number;
  text: string;
  senderId: number;
  mine: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  text: string;
  link: string;
  isRead: boolean;
  time: string;
  createdAt: string;
}

// --- GrovaMart E-Commerce Types ---
export interface StoreCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageKey: string;
  productCount?: number;
}

export interface StoreProduct {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  imageKey: string;
  imageUrl?: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  highlights: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  category: string;
  imageKey: string;
  imageUrl?: string;
  slug: string;
}

export type OrderStatus =
  | "Order Placed"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export interface StoreOrderItem {
  productId: number;
  sku: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  lineTotal: number;
  imageKey: string;
  imageUrl?: string;
}

export interface StoreOrderStatusEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface StoreOrder {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail?: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  paymentMethod: "COD" | "UPI";
  paymentStatus: "cod_pending" | "awaiting_verification" | "paid" | "cancelled";
  status: OrderStatus;
  items: StoreOrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  couponCode?: string;
  notes?: string;
  statusHistory: StoreOrderStatusEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreAddress {
  id: number;
  userId: number;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface StoreNewsletterSubscriber {
  id: number;
  email: string;
  createdAt: string;
}

export interface StoreContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: "new" | "replied";
  createdAt: string;
}

export interface StoreAdminStats {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  ordersByStatus: Record<string, number>;
  revenueByCategory: Array<{ category: string; revenue: number; units: number }>;
  newsletterCount: number;
  unreadMessages: number;
}

