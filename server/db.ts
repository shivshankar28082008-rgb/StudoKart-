import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import {
  INITIAL_STORE_CATEGORIES,
  INITIAL_STORE_PRODUCTS,
  OrderStatus,
} from "./data/grovaSeed";

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  phone?: string;
  bio?: string;
  campus: string;
  hostel: string;
  student_id: string;
  rating: number | null;
  rating_count: number;
  avatar_initials: string;
  is_admin: number;
  is_blocked: number;
  firebase_uid?: string;
  created_at: string;
}

export interface ProductRow {
  id: number;
  seller_id: number;
  name: string;
  category: string;
  type: "buy";
  price: number;
  condition: string;
  location: string;
  description: string;
  image: string;
  images?: string; // JSON array of string image URLs
  status: "active" | "sold" | "removed";
  posted: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRequestRow {
  id: number;
  product_id: number;
  buyer_id: number;
  seller_id: number;
  status: "pending" | "accepted" | "rejected" | "completed" | "cancelled";
  offered_price: number;
  message?: string;
  meetup_location?: string;
  meetup_time?: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewRow {
  id: number;
  request_id?: number;
  product_id: number;
  buyer_id: number;
  seller_id: number;
  rating: number;
  review: string;
  created_at: string;
}

export interface ReportRow {
  id: number;
  reporter_id: number;
  target_type: "product" | "user";
  target_id: number;
  reason: string;
  details?: string;
  status: "pending" | "resolved" | "dismissed";
  resolution_notes?: string;
  created_at: string;
}

export interface ConversationRow {
  id: number;
  product_id: number | null;
  buyer_id: number;
  seller_id: number;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: number;
  conversation_id: number;
  sender_id: number;
  text: string;
  created_at: string;
}

export interface NotificationRow {
  id: number;
  user_id: number;
  text: string;
  link?: string;
  is_read: number;
  created_at: string;
}

export interface FavoriteRow {
  user_id: number;
  product_id: number;
  created_at: string;
}

// --- GrovaMart Store Rows ---
export interface StoreCategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_key: string;
}

export interface StoreProductRow {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  image_key: string;
  image_url?: string;
  is_featured: number;
  is_best_seller: number;
  is_active: number;
  highlights: string[];
  created_at: string;
  updated_at: string;
}

export interface StoreOrderItemRow {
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

export interface StoreOrderRow {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email?: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  payment_method: "COD" | "UPI";
  payment_status: "cod_pending" | "awaiting_verification" | "paid" | "cancelled";
  status: OrderStatus;
  items: StoreOrderItemRow[];
  subtotal: number;
  delivery_charge: number;
  discount: number;
  total: number;
  coupon_code?: string;
  notes?: string;
  status_history: Array<{ status: OrderStatus; timestamp: string; note: string }>;
  created_at: string;
  updated_at: string;
}

export interface StoreAddressRow {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  is_default: number;
  created_at: string;
}

export interface StoreNewsletterRow {
  id: number;
  email: string;
  created_at: string;
}

export interface StoreContactMessageRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: "new" | "replied";
  created_at: string;
}

export interface DatabaseState {
  users: UserRow[];
  products: ProductRow[];
  purchase_requests: PurchaseRequestRow[];
  reviews: ReviewRow[];
  reports: ReportRow[];
  conversations: ConversationRow[];
  messages: MessageRow[];
  notifications: NotificationRow[];
  favorites: FavoriteRow[];
  store_categories: StoreCategoryRow[];
  store_products: StoreProductRow[];
  store_orders: StoreOrderRow[];
  store_addresses: StoreAddressRow[];
  store_newsletter: StoreNewsletterRow[];
  store_messages: StoreContactMessageRow[];
  nextIds: {
    users: number;
    products: number;
    purchase_requests: number;
    reviews: number;
    reports: number;
    conversations: number;
    messages: number;
    notifications: number;
    store_categories: number;
    store_products: number;
    store_orders: number;
    store_addresses: number;
    store_newsletter: number;
    store_messages: number;
  };
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "studokart_db.json");

class StudoKartDB {
  public data: DatabaseState = {
    users: [],
    products: [],
    purchase_requests: [],
    reviews: [],
    reports: [],
    conversations: [],
    messages: [],
    notifications: [],
    favorites: [],
    store_categories: [],
    store_products: [],
    store_orders: [],
    store_addresses: [],
    store_newsletter: [],
    store_messages: [],
    nextIds: {
      users: 1,
      products: 1,
      purchase_requests: 1,
      reviews: 1,
      reports: 1,
      conversations: 1,
      messages: 1,
      notifications: 1,
      store_categories: 1,
      store_products: 1,
      store_orders: 1001,
      store_addresses: 1,
      store_newsletter: 1,
      store_messages: 1,
    },
  };

  constructor() {
    this.init();
  }

  private init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(raw);
        let modified = false;

        // Clean out fake demo products (IDs 1-12 or matching demo names)
        const demoProductNames = new Set([
          "Casio FX-991EX ClassWiz Scientific Calculator",
          "Higher Engineering Mathematics (B.S. Grewal 44th Edition)",
          "Wooden Study Desk with Bookshelf Compartment",
          "Hero Sprint 26T Mountain Bicycle with Front Basket & Lock",
          "Prestige 1.5L Stainless Steel Electric Kettle",
          "Heavy Winter Hooded Fleece Jacket (Size M)",
          "Wipro Re-chargeable LED Desk Lamp with Pen Stand",
          "Let Us C + Data Structures & Algorithms with C++",
          "High-Back Ergonomic Mesh Office Chair with Lumbar Support",
          "Wildcraft 35L Water Resistant Laptop College Backpack",
          "Rotring Professional Engineering Drawing Instrument Box",
          "Pigeon Non-Stick Induction Compatible Frying Pan & Spatula",
        ]);

        if (Array.isArray(this.data.products)) {
          const removedProductIds = new Set<number>();
          this.data.products = this.data.products.filter((p: any) => {
            if (p.id >= 1 && p.id <= 12 && (demoProductNames.has(p.name) || p.seller_id <= 13)) {
              removedProductIds.add(p.id);
              modified = true;
              return false;
            }
            if (demoProductNames.has(p.name)) {
              removedProductIds.add(p.id);
              modified = true;
              return false;
            }
            if (p.type !== "buy") {
              p.type = "buy";
              modified = true;
            }
            if (p.status === "rented") {
              p.status = "active";
              modified = true;
            }
            return true;
          });

          if (removedProductIds.size > 0) {
            if (Array.isArray(this.data.purchase_requests)) {
              this.data.purchase_requests = this.data.purchase_requests.filter(
                (r: any) => !removedProductIds.has(r.product_id)
              );
            }
            if (Array.isArray(this.data.reviews)) {
              this.data.reviews = this.data.reviews.filter(
                (r: any) => !removedProductIds.has(r.product_id)
              );
            }
            if (Array.isArray(this.data.reports)) {
              this.data.reports = this.data.reports.filter(
                (r: any) => !removedProductIds.has(r.product_id)
              );
            }
            if (Array.isArray(this.data.favorites)) {
              this.data.favorites = this.data.favorites.filter(
                (f: any) => !removedProductIds.has(f.product_id)
              );
            }
            if (Array.isArray(this.data.conversations)) {
              const removedConvIds = new Set<number>();
              this.data.conversations = this.data.conversations.filter((c: any) => {
                if (removedProductIds.has(c.product_id)) {
                  removedConvIds.add(c.id);
                  return false;
                }
                return true;
              });
              if (Array.isArray(this.data.messages)) {
                this.data.messages = this.data.messages.filter(
                  (m: any) => !removedConvIds.has(m.conversation_id)
                );
              }
            }
          }
        }

        // Clean out fake ratings from users
        if (Array.isArray(this.data.users)) {
          this.data.users.forEach((u: any) => {
            const userReviews = Array.isArray(this.data.reviews)
              ? this.data.reviews.filter((r: any) => r.seller_id === u.id)
              : [];
            if (userReviews.length === 0) {
              if (u.rating !== null || u.rating_count !== 0) {
                u.rating = null;
                u.rating_count = 0;
                modified = true;
              }
            } else {
              const avg = Math.round((userReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / userReviews.length) * 10) / 10;
              if (u.rating !== avg || u.rating_count !== userReviews.length) {
                u.rating = avg;
                u.rating_count = userReviews.length;
                modified = true;
              }
            }
          });
        }

        if (this.ensureGrovaMartSeeded()) {
          modified = true;
        }

        if (modified) {
          this.save();
        }
        return;
      } catch (err) {
        console.error("Failed to load existing database file, re-seeding default data:", err);
      }
    }

    this.seed();
    this.save();
  }

  public save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error("Error saving database file:", err);
    }
  }

  public seed() {
    const passwordHash = bcrypt.hashSync("password123", 10);

    const initialUsers: Array<Omit<UserRow, "id" | "created_at">> = [
      {
        name: "Admin Moderator",
        email: "admin@studokart.edu",
        password_hash: passwordHash,
        campus: "Campus Administration",
        hostel: "Admin Block",
        student_id: "ADMIN-001",
        rating: null,
        rating_count: 0,
        avatar_initials: "AD",
        is_admin: 1,
        is_blocked: 0,
      },
      {
        name: "Aarav Sharma",
        email: "aarav@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "A Block Hostel",
        student_id: "BIT2023001",
        rating: null,
        rating_count: 0,
        avatar_initials: "AS",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Rahul M.",
        email: "rahul@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "A Block Hostel",
        student_id: "BIT2023002",
        rating: null,
        rating_count: 0,
        avatar_initials: "RM",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Priya Patel",
        email: "priya@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "B Block Hostel",
        student_id: "BIT2023003",
        rating: null,
        rating_count: 0,
        avatar_initials: "PP",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Ananya S.",
        email: "ananya@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Bharat PG",
        student_id: "BIT2023004",
        rating: null,
        rating_count: 0,
        avatar_initials: "AS",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Karan P.",
        email: "karan@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Silver Oak Hostel",
        student_id: "BIT2023005",
        rating: null,
        rating_count: 0,
        avatar_initials: "KP",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Ishita R.",
        email: "ishita@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Campus South PG",
        student_id: "BIT2023006",
        rating: null,
        rating_count: 0,
        avatar_initials: "IR",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Mehul T.",
        email: "mehul@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "NRI Hostel",
        student_id: "BIT2023007",
        rating: null,
        rating_count: 0,
        avatar_initials: "MT",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Divya C.",
        email: "divya@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Green Valley PG",
        student_id: "BIT2023008",
        rating: null,
        rating_count: 0,
        avatar_initials: "DC",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Aditi J.",
        email: "aditi@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Riverside Hostel",
        student_id: "BIT2023009",
        rating: null,
        rating_count: 0,
        avatar_initials: "AJ",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Rohit V.",
        email: "rohit@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Crown PG",
        student_id: "BIT2023010",
        rating: null,
        rating_count: 0,
        avatar_initials: "RV",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Neha K.",
        email: "neha@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Mohan Residence PG",
        student_id: "BIT2023011",
        rating: null,
        rating_count: 0,
        avatar_initials: "NK",
        is_admin: 0,
        is_blocked: 0,
      },
      {
        name: "Vikas N.",
        email: "vikas@student.edu",
        password_hash: passwordHash,
        campus: "Bharatiya Institute of Technology",
        hostel: "Pearl Hostel",
        student_id: "BIT2023012",
        rating: null,
        rating_count: 0,
        avatar_initials: "VN",
        is_admin: 0,
        is_blocked: 0,
      },
    ];

    const now = new Date().toISOString();
    this.data.users = initialUsers.map((u, i) => ({
      ...u,
      id: i + 1,
      created_at: now,
    }));
    this.data.nextIds.users = this.data.users.length + 1;

    // StudoKart is a real campus marketplace. No fake/demo products seeded.
    this.data.products = [];
    this.data.nextIds.products = 1;

    this.data.purchase_requests = [];
    this.data.nextIds.purchase_requests = 1;

    this.data.reviews = [];
    this.data.nextIds.reviews = 1;

    this.data.reports = [];
    this.data.nextIds.reports = 1;

    this.data.favorites = [];

    this.data.conversations = [];
    this.data.nextIds.conversations = 1;

    this.data.messages = [];
    this.data.nextIds.messages = 1;

    this.data.notifications = [];
    this.data.nextIds.notifications = 1;

    this.ensureGrovaMartSeeded();
  }

  public ensureGrovaMartSeeded(): boolean {
    let changed = false;
    const now = new Date().toISOString();

    if (!this.data.nextIds) {
      this.data.nextIds = {
        users: this.data.users.length + 1,
        products: 1,
        purchase_requests: 1,
        reviews: 1,
        reports: 1,
        conversations: 1,
        messages: 1,
        notifications: 1,
        store_categories: 1,
        store_products: 1,
        store_orders: 1001,
        store_addresses: 1,
        store_newsletter: 1,
        store_messages: 1,
      };
      changed = true;
    }

    if (!Array.isArray(this.data.store_categories) || this.data.store_categories.length === 0) {
      this.data.store_categories = INITIAL_STORE_CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        image_key: c.imageKey,
      }));
      this.data.nextIds.store_categories = INITIAL_STORE_CATEGORIES.length + 1;
      changed = true;
    }

    if (!Array.isArray(this.data.store_products) || this.data.store_products.length === 0) {
      this.data.store_products = INITIAL_STORE_PRODUCTS.map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        category: p.category,
        description: p.description,
        price: p.price,
        stock: p.stock,
        image_key: p.imageKey,
        is_featured: p.isFeatured ? 1 : 0,
        is_best_seller: p.isBestSeller ? 1 : 0,
        is_active: 1,
        highlights: p.highlights,
        created_at: now,
        updated_at: now,
      }));
      this.data.nextIds.store_products = INITIAL_STORE_PRODUCTS.length + 1;
      changed = true;
    }

    if (!Array.isArray(this.data.store_orders)) {
      this.data.store_orders = [];
      this.data.nextIds.store_orders = 1001;
      changed = true;
    } else if (!this.data.nextIds.store_orders || this.data.nextIds.store_orders < 1001) {
      const maxId = this.data.store_orders.reduce((m, o) => Math.max(m, o.id || 0), 1000);
      this.data.nextIds.store_orders = maxId + 1;
      changed = true;
    }

    if (!Array.isArray(this.data.store_addresses)) {
      this.data.store_addresses = [];
      this.data.nextIds.store_addresses = 1;
      changed = true;
    }

    if (!Array.isArray(this.data.store_newsletter)) {
      this.data.store_newsletter = [];
      this.data.nextIds.store_newsletter = 1;
      changed = true;
    }

    if (!Array.isArray(this.data.store_messages)) {
      this.data.store_messages = [];
      this.data.nextIds.store_messages = 1;
      changed = true;
    }

    return changed;
  }

  // Recalculates real seller rating from reviews
  public recalculateSellerRating(sellerId: number) {
    const sellerReviews = this.data.reviews.filter((r) => r.seller_id === sellerId);
    const user = this.data.users.find((u) => u.id === sellerId);
    if (!user) return;

    if (sellerReviews.length === 0) {
      user.rating = null;
      user.rating_count = 0;
    } else {
      const sum = sellerReviews.reduce((acc, curr) => acc + curr.rating, 0);
      user.rating = Math.round((sum / sellerReviews.length) * 10) / 10;
      user.rating_count = sellerReviews.length;
    }
    this.save();
  }
}

export const db = new StudoKartDB();
