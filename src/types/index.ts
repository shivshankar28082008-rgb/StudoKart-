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
