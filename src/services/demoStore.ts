import {
  User,
  Product,
  PurchaseRequest,
  Conversation,
  Message,
  NotificationItem,
  Review,
} from "../types";

const STORAGE_KEY = "studokart_demo_marketplace_v1";

interface DemoFavorite {
  userId: number;
  productId: number;
}

interface DemoReport {
  id: number;
  reporterId: number;
  targetType: "product" | "user";
  targetId: number;
  reason: string;
  details: string;
  status: "pending" | "resolved" | "dismissed";
  createdAt: string;
}

interface DemoProductRecord {
  id: number;
  sellerId: number;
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
}

interface DemoRequestRecord {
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
}

interface DemoReviewRecord {
  id: number;
  requestId?: number;
  productId: number;
  buyerId: number;
  sellerId: number;
  rating: number;
  review: string;
  createdAt: string;
}

interface DemoConversationRecord {
  id: number;
  productId: number | null;
  buyerId: number;
  sellerId: number;
  createdAt: string;
  updatedAt: string;
}

interface DemoMessageRecord {
  id: number;
  conversationId: number;
  senderId: number;
  text: string;
  createdAt: string;
}

interface DemoNotificationRecord {
  id: number;
  userId: number;
  text: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

interface DemoStoreState {
  users: User[];
  products: DemoProductRecord[];
  requests: DemoRequestRecord[];
  reviews: DemoReviewRecord[];
  reports: DemoReport[];
  conversations: DemoConversationRecord[];
  messages: DemoMessageRecord[];
  notifications: DemoNotificationRecord[];
  favorites: DemoFavorite[];
  nextIds: {
    products: number;
    requests: number;
    reviews: number;
    reports: number;
    conversations: number;
    messages: number;
    notifications: number;
  };
}

const DEFAULT_FALLBACK_IMG =
  "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80";

let activeDemoUser: User | null = null;

export function setActiveDemoUser(user: User | null) {
  activeDemoUser = user;
  if (user) {
    const state = loadState();
    const existingIdx = state.users.findIndex((u) => u.id === user.id);
    if (existingIdx === -1) {
      state.users.push({ ...user });
    } else {
      state.users[existingIdx] = { ...state.users[existingIdx], ...user };
    }
    saveState(state);
  }
}

export function getActiveDemoUser(): User | null {
  return activeDemoUser;
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/")
  );
}

function createInitialState(): DemoStoreState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  return {
    users: [
      {
        id: 2,
        name: "Aarav Sharma",
        email: "aarav@student.edu",
        phone: "",
        bio: "",
        campus: "Bharatiya Institute of Technology",
        hostel: "A Block Hostel",
        studentId: "BIT2023001",
        rating: null,
        ratingCount: 0,
        initials: "AS",
        avatarInitials: "AS",
        isAdmin: false,
        isBlocked: false,
        createdAt: now,
      },
      {
        id: 3,
        name: "Rahul M.",
        email: "rahul@student.edu",
        phone: "",
        bio: "",
        campus: "Bharatiya Institute of Technology",
        hostel: "A Block Hostel",
        studentId: "BIT2023002",
        rating: null,
        ratingCount: 0,
        initials: "RM",
        avatarInitials: "RM",
        isAdmin: false,
        isBlocked: false,
        createdAt: now,
      },
      {
        id: 4,
        name: "Priya Patel",
        email: "priya@student.edu",
        phone: "",
        bio: "",
        campus: "Bharatiya Institute of Technology",
        hostel: "B Block Hostel",
        studentId: "BIT2023003",
        rating: null,
        ratingCount: 0,
        initials: "PP",
        avatarInitials: "PP",
        isAdmin: false,
        isBlocked: false,
        createdAt: now,
      },
    ],
    products: [
      {
        id: 101,
        sellerId: 4,
        name: "Casio FX-991EX Scientific Calculator",
        category: "Electronics",
        type: "buy",
        price: 550,
        condition: "Like New",
        location: "B Block Hostel",
        description: "Original Casio ClassWiz calculator with cover. Used for 1 semester, perfect working condition.",
        image: "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=1000&q=80",
        images: ["https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=1000&q=80"],
        status: "active",
        posted: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 102,
        sellerId: 3,
        name: "Engineering Mathematics Reference Book",
        category: "Books",
        type: "buy",
        price: 320,
        condition: "Very Good",
        location: "Central Library",
        description: "Clean pages with minimal pencil notes. Great for 1st & 2nd semester exams.",
        image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1000&q=80",
        images: ["https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1000&q=80"],
        status: "active",
        posted: today,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 103,
        sellerId: 2,
        name: "Rechargeable LED Study Desk Lamp",
        category: "Hostel Essentials",
        type: "buy",
        price: 420,
        condition: "Good",
        location: "A Block Hostel",
        description: "3 brightness modes with USB charging cable included. Ideal for late-night exam prep.",
        image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80",
        images: ["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80"],
        status: "active",
        posted: today,
        createdAt: now,
        updatedAt: now,
      },
    ],
    requests: [],
    reviews: [],
    reports: [],
    conversations: [],
    messages: [],
    notifications: [],
    favorites: [],
    nextIds: {
      products: 104,
      requests: 1,
      reviews: 1,
      reports: 1,
      conversations: 1,
      messages: 1,
      notifications: 1,
    },
  };
}

function loadState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStoreState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.products)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors and initialize fresh state
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: DemoStoreState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // If localStorage quota is full (e.g., many large photos), silently keep session usable
    console.warn("Demo storage quota reached; please remove older listings to free space.");
  }
}

function formatProduct(state: DemoStoreState, p: DemoProductRecord): Product {
  const seller = state.users.find((u) => u.id === p.sellerId) || state.users[0];
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    type: "buy",
    price: p.price,
    condition: p.condition,
    location: p.location,
    description: p.description,
    image: p.image || DEFAULT_FALLBACK_IMG,
    images: p.images && p.images.length > 0 ? p.images : [p.image || DEFAULT_FALLBACK_IMG],
    status: p.status,
    posted: p.posted,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    seller: {
      id: seller.id,
      name: seller.name,
      initials: seller.avatarInitials || seller.initials || "ST",
      campus: seller.campus,
      hostel: seller.hostel,
      rating: seller.rating,
      ratingCount: seller.ratingCount,
      isBlocked: seller.isBlocked,
    },
  };
}

function formatRequest(state: DemoStoreState, r: DemoRequestRecord): PurchaseRequest {
  const prod = state.products.find((p) => p.id === r.productId);
  const buyer = state.users.find((u) => u.id === r.buyerId);
  const seller = state.users.find((u) => u.id === r.sellerId);
  const rev = state.reviews.find((rv) => rv.requestId === r.id);

  return {
    id: r.id,
    productId: r.productId,
    buyerId: r.buyerId,
    sellerId: r.sellerId,
    status: r.status,
    offeredPrice: r.offeredPrice,
    message: r.message,
    meetupLocation: r.meetupLocation,
    meetupTime: r.meetupTime,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    product: prod ? formatProduct(state, prod) : null,
    buyer: buyer
      ? {
          id: buyer.id,
          name: buyer.name,
          campus: buyer.campus,
          hostel: buyer.hostel,
          rating: buyer.rating,
          avatarInitials: buyer.avatarInitials || "ST",
        }
      : null,
    seller: seller
      ? {
          id: seller.id,
          name: seller.name,
          campus: seller.campus,
          hostel: seller.hostel,
          rating: seller.rating,
          avatarInitials: seller.avatarInitials || "ST",
        }
      : null,
    hasReview: Boolean(rev),
    review: rev
      ? {
          rating: rev.rating,
          review: rev.review,
          createdAt: rev.createdAt,
        }
      : null,
  };
}

function formatNotification(n: DemoNotificationRecord): NotificationItem {
  return {
    id: n.id,
    text: n.text,
    link: n.link,
    isRead: n.isRead,
    time: "Just now",
    createdAt: n.createdAt,
  };
}

function formatReviewsForSeller(state: DemoStoreState, sellerId: number): Review[] {
  return state.reviews
    .filter((rv) => rv.sellerId === sellerId)
    .map((rv) => {
      const buyer = state.users.find((u) => u.id === rv.buyerId);
      const product = state.products.find((p) => p.id === rv.productId);
      return {
        id: rv.id,
        rating: rv.rating,
        review: rv.review,
        createdAt: rv.createdAt,
        buyerName: buyer?.name,
        buyerInitials: buyer?.avatarInitials,
        buyer: buyer
          ? {
              id: buyer.id,
              name: buyer.name,
              initials: buyer.avatarInitials,
              avatarInitials: buyer.avatarInitials,
              campus: buyer.campus,
            }
          : null,
        product: product ? { id: product.id, name: product.name } : null,
      };
    });
}

function recalculateSellerRating(state: DemoStoreState, sellerId: number) {
  const seller = state.users.find((u) => u.id === sellerId);
  if (!seller) return;
  const sellerReviews = state.reviews.filter((r) => r.sellerId === sellerId);
  if (sellerReviews.length === 0) {
    seller.rating = null;
    seller.ratingCount = 0;
  } else {
    const sum = sellerReviews.reduce((acc, r) => acc + r.rating, 0);
    seller.rating = Math.round((sum / sellerReviews.length) * 10) / 10;
    seller.ratingCount = sellerReviews.length;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function requireDemoUser(): User {
  if (!activeDemoUser) {
    throw new Error("Please log in to continue.");
  }
  return activeDemoUser;
}

export async function handleDemoApiRequest<T = any>(
  rawPath: string,
  options: {
    method?: string;
    body?: any;
    isFormData?: boolean;
  } = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const [pathname, queryStr = ""] = rawPath.split("?");
  const params = new URLSearchParams(queryStr);
  const state = loadState();
  const currentUser = activeDemoUser;

  // --- PRODUCTS ---
  if (pathname === "/products" && method === "GET") {
    let list = [...state.products];
    const status = params.get("status") || "active";
    const sellerId = params.get("sellerId");
    const category = params.get("category");
    const condition = params.get("condition");
    const q = (params.get("q") || params.get("search") || "").trim().toLowerCase();
    const minPrice = params.get("minPrice");
    const maxPrice = params.get("maxPrice");
    const sort = params.get("sort") || "newest";

    if (status && status !== "all") {
      list = list.filter((p) => p.status === status);
    } else {
      list = list.filter((p) => p.status !== "removed");
    }
    if (sellerId) {
      list = list.filter((p) => p.sellerId === Number(sellerId));
    }
    if (category && category !== "All") {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (condition && condition !== "All") {
      list = list.filter((p) => p.condition.toLowerCase() === condition.toLowerCase());
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
      );
    }
    if (minPrice) {
      list = list.filter((p) => p.price >= Number(minPrice));
    }
    if (maxPrice) {
      list = list.filter((p) => p.price <= Number(maxPrice));
    }

    if (sort === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const formatted = list.map((p) => formatProduct(state, p));
    return { products: formatted, total: formatted.length } as T;
  }

  if (pathname === "/products/mine/all" && method === "GET") {
    const me = requireDemoUser();
    const list = state.products
      .filter((p) => p.sellerId === me.id && p.status !== "removed")
      .map((p) => formatProduct(state, p));
    return { products: list } as T;
  }

  if (pathname === "/products" && method === "POST") {
    const me = requireDemoUser();
    let name = "";
    let category = "Others";
    let price = 0;
    let condition = "Good";
    let location = me.hostel || me.campus || "Campus";
    let description = "";
    let images: string[] = [];

    if (options.isFormData && options.body instanceof FormData) {
      const fd = options.body;
      name = String(fd.get("name") || "").trim();
      category = String(fd.get("category") || "Others").trim();
      price = Number(fd.get("price") || 0);
      condition = String(fd.get("condition") || "Good").trim();
      location = String(fd.get("location") || location).trim();
      description = String(fd.get("description") || "").trim();

      const dataUrlsRaw = fd.get("imageDataUrls");
      if (typeof dataUrlsRaw === "string" && dataUrlsRaw.trim()) {
        try {
          const parsed = JSON.parse(dataUrlsRaw);
          if (Array.isArray(parsed)) {
            images = parsed.filter((u) => typeof u === "string" && isSafeImageUrl(u));
          }
        } catch {
          if (isSafeImageUrl(dataUrlsRaw)) images = [dataUrlsRaw];
        }
      }

      if (images.length === 0) {
        const files = fd.getAll("images");
        for (const f of files) {
          if (f instanceof File && f.size > 0) {
            const url = await readFileAsDataUrl(f);
            if (url && isSafeImageUrl(url)) images.push(url);
          }
        }
      }

      const fallbackUrl = fd.get("imageUrl");
      if (images.length === 0 && typeof fallbackUrl === "string" && isSafeImageUrl(fallbackUrl)) {
        images = [fallbackUrl.trim()];
      }
    } else {
      const b = options.body || {};
      name = String(b.name || "").trim();
      category = String(b.category || "Others").trim();
      price = Number(b.price || 0);
      condition = String(b.condition || "Good").trim();
      location = String(b.location || location).trim();
      description = String(b.description || "").trim();
      if (Array.isArray(b.images)) {
        images = b.images.filter((u: unknown) => typeof u === "string" && isSafeImageUrl(u));
      } else if (typeof b.imageUrl === "string" && isSafeImageUrl(b.imageUrl)) {
        images = [b.imageUrl.trim()];
      }
    }

    if (!name || !price || price <= 0 || !description || !location) {
      throw new Error("Please complete all required listing fields with a valid price.");
    }

    if (images.length === 0) {
      images = [DEFAULT_FALLBACK_IMG];
    }

    const now = new Date().toISOString();
    const newProduct: DemoProductRecord = {
      id: state.nextIds.products++,
      sellerId: me.id,
      name,
      category,
      type: "buy",
      price,
      condition,
      location,
      description,
      image: images[0],
      images,
      status: "active",
      posted: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
    };

    state.products.unshift(newProduct);
    saveState(state);

    return {
      product: formatProduct(state, newProduct),
      message: "Product listed successfully on StudoKart!",
    } as T;
  }

  const productStatusMatch = pathname.match(/^\/products\/(\d+)\/status$/);
  if (productStatusMatch && method === "PATCH") {
    const me = requireDemoUser();
    const pid = Number(productStatusMatch[1]);
    const prod = state.products.find((p) => p.id === pid);
    if (!prod) throw new Error("Product not found.");
    if (prod.sellerId !== me.id) throw new Error("Only the seller can update this listing.");
    const nextStatus = options.body?.status;
    if (nextStatus === "active" || nextStatus === "sold" || nextStatus === "removed") {
      prod.status = nextStatus;
      prod.updatedAt = new Date().toISOString();
      saveState(state);
    }
    return { product: formatProduct(state, prod) } as T;
  }

  const productIdMatch = pathname.match(/^\/products\/(\d+)$/);
  if (productIdMatch) {
    const pid = Number(productIdMatch[1]);
    const prod = state.products.find((p) => p.id === pid && p.status !== "removed");
    if (method === "GET") {
      if (!prod) throw new Error("Product not found.");
      return {
        product: formatProduct(state, prod),
        sellerReviews: formatReviewsForSeller(state, prod.sellerId),
      } as T;
    }
    if (method === "PATCH") {
      const me = requireDemoUser();
      if (!prod) throw new Error("Product not found.");
      if (prod.sellerId !== me.id) throw new Error("Only the seller can edit this listing.");
      const b = options.body || {};
      if (b.status === "active" || b.status === "sold" || b.status === "removed") {
        prod.status = b.status;
      }
      if (b.name) prod.name = String(b.name).trim();
      if (b.price) prod.price = Number(b.price);
      prod.updatedAt = new Date().toISOString();
      saveState(state);
      return { product: formatProduct(state, prod) } as T;
    }
    if (method === "DELETE") {
      const me = requireDemoUser();
      if (!prod) throw new Error("Product not found.");
      if (prod.sellerId !== me.id) throw new Error("Only the seller can delete this listing.");
      state.products = state.products.filter((p) => p.id !== pid);
      saveState(state);
      return { message: "Listing deleted successfully." } as T;
    }
  }

  // --- PURCHASE REQUESTS ---
  if (pathname === "/requests/purchases" && method === "GET") {
    const me = requireDemoUser();
    const list = state.requests
      .filter((r) => r.buyerId === me.id)
      .map((r) => formatRequest(state, r));
    return { purchases: list } as T;
  }

  if ((pathname === "/requests/seller" || pathname === "/requests/incoming") && method === "GET") {
    const me = requireDemoUser();
    const list = state.requests
      .filter((r) => r.sellerId === me.id)
      .map((r) => formatRequest(state, r));
    return { requests: list } as T;
  }

  if (pathname === "/requests" && method === "POST") {
    const me = requireDemoUser();
    const b = options.body || {};
    const product = state.products.find((p) => p.id === Number(b.productId));
    if (!product) throw new Error("Product not found or has been removed.");
    if (product.sellerId === me.id) {
      throw new Error("You cannot send a purchase request for your own product.");
    }
    if (product.status === "sold" || product.status === "removed") {
      throw new Error("This item has already been sold.");
    }

    const dup = state.requests.find(
      (r) =>
        r.productId === product.id &&
        r.buyerId === me.id &&
        (r.status === "pending" || r.status === "accepted")
    );
    if (dup) {
      throw new Error(`You already have an active ${dup.status} request for this item. Check My Purchases.`);
    }

    const now = new Date().toISOString();
    const newReq: DemoRequestRecord = {
      id: state.nextIds.requests++,
      productId: product.id,
      buyerId: me.id,
      sellerId: product.sellerId,
      status: "pending",
      offeredPrice: Number(b.offeredPrice) > 0 ? Number(b.offeredPrice) : product.price,
      message: String(b.message || "").trim(),
      meetupLocation: String(b.meetupLocation || "").trim(),
      meetupTime: String(b.meetupTime || "").trim(),
      createdAt: now,
      updatedAt: now,
    };
    state.requests.unshift(newReq);

    state.notifications.unshift({
      id: state.nextIds.notifications++,
      userId: product.sellerId,
      text: `${me.name} sent a Buy Request for "${product.name}".`,
      link: "requests",
      isRead: false,
      createdAt: now,
    });

    let conv = state.conversations.find(
      (c) => c.buyerId === me.id && c.sellerId === product.sellerId && c.productId === product.id
    );
    if (!conv) {
      conv = {
        id: state.nextIds.conversations++,
        productId: product.id,
        buyerId: me.id,
        sellerId: product.sellerId,
        createdAt: now,
        updatedAt: now,
      };
      state.conversations.unshift(conv);
    }
    if (newReq.message) {
      state.messages.push({
        id: state.nextIds.messages++,
        conversationId: conv.id,
        senderId: me.id,
        text: `[Buy Request Sent] ${newReq.message} (Meetup: ${newReq.meetupLocation || "On Campus"}, Time: ${newReq.meetupTime || "Flexible"})`,
        createdAt: now,
      });
    }

    saveState(state);
    return {
      request: formatRequest(state, newReq),
      message: "Buy Request sent successfully to the seller!",
    } as T;
  }

  const reqActionMatch = pathname.match(/^\/requests\/(\d+)\/(accept|reject|complete|cancel)$/);
  if (reqActionMatch && method === "PATCH") {
    const me = requireDemoUser();
    const reqId = Number(reqActionMatch[1]);
    const action = reqActionMatch[2];
    const r = state.requests.find((item) => item.id === reqId);
    if (!r) throw new Error("Purchase request not found.");

    const now = new Date().toISOString();
    const prod = state.products.find((p) => p.id === r.productId);

    if (action === "accept") {
      if (r.sellerId !== me.id) throw new Error("Only the seller can accept this request.");
      r.status = "accepted";
      r.meetupLocation = String(options.body?.meetupLocation || r.meetupLocation || "On Campus").trim();
      r.meetupTime = String(options.body?.meetupTime || r.meetupTime || "Flexible").trim();
      state.notifications.unshift({
        id: state.nextIds.notifications++,
        userId: r.buyerId,
        text: `${me.name} accepted your Buy Request for "${prod?.name || "item"}".`,
        link: "purchases",
        isRead: false,
        createdAt: now,
      });
    } else if (action === "reject") {
      if (r.sellerId !== me.id) throw new Error("Only the seller can reject this request.");
      r.status = "rejected";
      state.notifications.unshift({
        id: state.nextIds.notifications++,
        userId: r.buyerId,
        text: `${me.name} declined your Buy Request for "${prod?.name || "item"}".`,
        link: "purchases",
        isRead: false,
        createdAt: now,
      });
    } else if (action === "cancel") {
      if (r.buyerId !== me.id) throw new Error("Only the buyer can cancel this request.");
      r.status = "cancelled";
    } else if (action === "complete") {
      if (r.buyerId !== me.id && r.sellerId !== me.id) {
        throw new Error("Only deal participants can mark this deal completed.");
      }
      r.status = "completed";
      if (prod) {
        prod.status = "sold";
        prod.updatedAt = now;
      }
      state.notifications.unshift({
        id: state.nextIds.notifications++,
        userId: r.buyerId === me.id ? r.sellerId : r.buyerId,
        text: `Deal completed for "${prod?.name || "item"}"!`,
        link: r.buyerId === me.id ? "requests" : "purchases",
        isRead: false,
        createdAt: now,
      });
    }

    r.updatedAt = now;
    saveState(state);
    return { request: formatRequest(state, r), message: `Request ${action}ed successfully.` } as T;
  }

  // --- FAVORITES ---
  if (pathname === "/favorites" && method === "GET") {
    if (!currentUser) return { favorites: [], favoriteIds: [] } as T;
    const favIds = state.favorites
      .filter((f) => f.userId === currentUser.id)
      .map((f) => f.productId);
    const favProducts = state.products
      .filter((p) => favIds.includes(p.id) && p.status !== "removed")
      .map((p) => formatProduct(state, p));
    return { favorites: favProducts, favoriteIds: favIds } as T;
  }

  const favMatch = pathname.match(/^\/favorites\/(\d+)$/);
  if (favMatch) {
    const me = requireDemoUser();
    const pid = Number(favMatch[1]);
    if (method === "POST") {
      if (!state.favorites.some((f) => f.userId === me.id && f.productId === pid)) {
        state.favorites.push({ userId: me.id, productId: pid });
        saveState(state);
      }
      return { success: true } as T;
    }
    if (method === "DELETE") {
      state.favorites = state.favorites.filter((f) => !(f.userId === me.id && f.productId === pid));
      saveState(state);
      return { success: true } as T;
    }
  }

  // --- NOTIFICATIONS ---
  if (pathname === "/notifications" && method === "GET") {
    if (!currentUser) return { notifications: [], unreadCount: 0 } as T;
    const list = state.notifications
      .filter((n) => n.userId === currentUser.id)
      .map(formatNotification);
    return {
      notifications: list,
      unreadCount: list.filter((n) => !n.isRead).length,
    } as T;
  }

  if (pathname === "/notifications/read-all" && method === "PATCH") {
    const me = requireDemoUser();
    state.notifications.forEach((n) => {
      if (n.userId === me.id) n.isRead = true;
    });
    saveState(state);
    return { success: true } as T;
  }

  const notifReadMatch = pathname.match(/^\/notifications\/(\d+)\/read$/);
  if (notifReadMatch && method === "PATCH") {
    const me = requireDemoUser();
    const nid = Number(notifReadMatch[1]);
    const item = state.notifications.find((n) => n.id === nid && n.userId === me.id);
    if (item) {
      item.isRead = true;
      saveState(state);
    }
    return { success: true } as T;
  }

  const notifDelMatch = pathname.match(/^\/notifications\/(\d+)$/);
  if (notifDelMatch && method === "DELETE") {
    const me = requireDemoUser();
    const nid = Number(notifDelMatch[1]);
    state.notifications = state.notifications.filter((n) => !(n.id === nid && n.userId === me.id));
    saveState(state);
    return { success: true } as T;
  }

  // --- CHATS ---
  if (pathname === "/chats" && method === "GET") {
    const me = requireDemoUser();
    const convs: Conversation[] = state.conversations
      .filter((c) => c.buyerId === me.id || c.sellerId === me.id)
      .map((c) => {
        const otherId = c.buyerId === me.id ? c.sellerId : c.buyerId;
        const other = state.users.find((u) => u.id === otherId) || state.users[0];
        const prod = c.productId ? state.products.find((p) => p.id === c.productId) : null;
        const msgs = state.messages.filter((m) => m.conversationId === c.id);
        const last = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        const pr = state.requests.find(
          (r) => r.productId === c.productId && r.buyerId === c.buyerId && r.sellerId === c.sellerId
        );
        return {
          id: c.id,
          with: {
            id: other.id,
            name: other.name,
            initials: other.avatarInitials || "ST",
            campus: other.campus,
            rating: other.rating,
          },
          product: prod ? formatProduct(state, prod) : null,
          purchaseRequest: pr
            ? {
                id: pr.id,
                status: pr.status,
                meetupLocation: pr.meetupLocation,
                meetupTime: pr.meetupTime,
              }
            : null,
          lastMessage: last
            ? {
                text: last.text,
                createdAt: last.createdAt,
                mine: last.senderId === me.id,
              }
            : null,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        };
      });
    return { conversations: convs } as T;
  }

  if (pathname === "/chats" && method === "POST") {
    const me = requireDemoUser();
    const sellerId = Number(options.body?.sellerId);
    const productId = options.body?.productId ? Number(options.body.productId) : null;
    let conv = state.conversations.find(
      (c) =>
        ((c.buyerId === me.id && c.sellerId === sellerId) ||
          (c.sellerId === me.id && c.buyerId === sellerId)) &&
        c.productId === productId
    );
    if (!conv) {
      const now = new Date().toISOString();
      conv = {
        id: state.nextIds.conversations++,
        productId,
        buyerId: me.id,
        sellerId,
        createdAt: now,
        updatedAt: now,
      };
      state.conversations.unshift(conv);
      saveState(state);
    }
    return { conversation: { id: conv.id } } as T;
  }

  const chatMsgMatch = pathname.match(/^\/chats\/(\d+)\/messages$/);
  if (chatMsgMatch) {
    const me = requireDemoUser();
    const cid = Number(chatMsgMatch[1]);
    const conv = state.conversations.find((c) => c.id === cid);
    if (!conv) throw new Error("Conversation not found.");

    if (method === "GET") {
      const msgs: Message[] = state.messages
        .filter((m) => m.conversationId === cid)
        .map((m) => ({
          id: m.id,
          text: m.text,
          senderId: m.senderId,
          mine: m.senderId === me.id,
          createdAt: m.createdAt,
        }));
      return { messages: msgs } as T;
    }
    if (method === "POST") {
      const text = String(options.body?.text || "").trim();
      if (!text) throw new Error("Message cannot be empty.");
      const now = new Date().toISOString();
      const newMsg: DemoMessageRecord = {
        id: state.nextIds.messages++,
        conversationId: cid,
        senderId: me.id,
        text,
        createdAt: now,
      };
      state.messages.push(newMsg);
      conv.updatedAt = now;
      saveState(state);
      return {
        message: {
          id: newMsg.id,
          text: newMsg.text,
          senderId: newMsg.senderId,
          mine: true,
          createdAt: newMsg.createdAt,
        },
      } as T;
    }
  }

  // --- REVIEWS ---
  const revUserMatch = pathname.match(/^\/reviews\/user\/(\d+)$/);
  if (revUserMatch && method === "GET") {
    const uid = Number(revUserMatch[1]);
    return { reviews: formatReviewsForSeller(state, uid) } as T;
  }

  if (pathname === "/reviews" && method === "POST") {
    const me = requireDemoUser();
    const b = options.body || {};
    const requestId = b.requestId ? Number(b.requestId) : undefined;
    const productId = Number(b.productId);
    const sellerId = Number(b.sellerId);
    const rating = Math.min(5, Math.max(1, Number(b.rating || 5)));
    const reviewText = String(b.review || "").trim();
    const newRev: DemoReviewRecord = {
      id: state.nextIds.reviews++,
      requestId,
      productId,
      buyerId: me.id,
      sellerId,
      rating,
      review: reviewText,
      createdAt: new Date().toISOString(),
    };
    state.reviews.unshift(newRev);
    recalculateSellerRating(state, sellerId);
    saveState(state);
    return { review: newRev, message: "Thank you for leaving a review!" } as T;
  }

  // --- REPORTS ---
  if (pathname === "/reports" && method === "POST") {
    const me = requireDemoUser();
    const b = options.body || {};
    const report: DemoReport = {
      id: state.nextIds.reports++,
      reporterId: me.id,
      targetType: b.targetType === "user" ? "user" : "product",
      targetId: Number(b.targetId || 0),
      reason: String(b.reason || "Other"),
      details: String(b.details || ""),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    state.reports.unshift(report);
    saveState(state);
    return { report, message: "Report submitted successfully." } as T;
  }

  // --- USERS ---
  if (pathname === "/users/me" && method === "PATCH") {
    const me = requireDemoUser();
    const user = state.users.find((u) => u.id === me.id) || me;
    const b = options.body || {};
    if (b.name && String(b.name).trim()) user.name = String(b.name).trim();
    if (b.campus && String(b.campus).trim()) user.campus = String(b.campus).trim();
    if (b.hostel && String(b.hostel).trim()) user.hostel = String(b.hostel).trim();
    if (b.phone !== undefined) user.phone = String(b.phone).trim();
    if (b.bio !== undefined) user.bio = String(b.bio).trim();
    activeDemoUser = user;
    saveState(state);
    return { user, message: "Profile updated successfully." } as T;
  }

  const userProfileMatch = pathname.match(/^\/auth\/users\/(\d+)$/);
  if (userProfileMatch && method === "GET") {
    const uid = Number(userProfileMatch[1]);
    const user = state.users.find((u) => u.id === uid);
    if (!user) throw new Error("User not found.");
    return { user } as T;
  }

  throw new Error(`Endpoint unavailable in demo preview mode: ${method} ${pathname}`);
}
