import {
  INITIAL_STORE_CATEGORIES,
  INITIAL_STORE_PRODUCTS,
} from "../data/grovaSeedData";
import {
  StoreAddress,
  StoreCategory,
  StoreContactMessage,
  StoreNewsletterSubscriber,
  StoreOrder,
  StoreOrderItem,
  StoreProduct,
} from "../types";
import { getActiveDemoUser } from "./demoStore";

const STATIC_STORE_KEY = "grovamart_static_store_v1";

interface StaticStoreState {
  categories: StoreCategory[];
  products: StoreProduct[];
  orders: StoreOrder[];
  addresses: StoreAddress[];
  newsletter: StoreNewsletterSubscriber[];
  messages: StoreContactMessage[];
  nextIds: {
    orders: number;
    addresses: number;
    newsletter: number;
    messages: number;
  };
}

function buildInitialState(): StaticStoreState {
  const now = new Date().toISOString();
  return {
    categories: INITIAL_STORE_CATEGORIES.map((c) => ({ ...c })),
    products: INITIAL_STORE_PRODUCTS.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      slug: p.slug,
      category: p.category,
      description: p.description,
      price: p.price,
      stock: p.stock,
      imageKey: p.imageKey,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isActive: true,
      highlights: [...p.highlights],
      createdAt: now,
      updatedAt: now,
    })),
    orders: [],
    addresses: [],
    newsletter: [],
    messages: [],
    nextIds: {
      orders: 1001,
      addresses: 1,
      newsletter: 1,
      messages: 1,
    },
  };
}

function loadState(): StaticStoreState {
  try {
    const raw = localStorage.getItem(STATIC_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticStoreState>;
      const fallback = buildInitialState();
      const products =
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : fallback.products;
      const categories =
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : fallback.categories;
      return {
        categories,
        products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
        newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        nextIds: {
          orders: parsed.nextIds?.orders ?? 1001,
          addresses: parsed.nextIds?.addresses ?? 1,
          newsletter: parsed.nextIds?.newsletter ?? 1,
          messages: parsed.nextIds?.messages ?? 1,
        },
      };
    }
  } catch {
    // Ignore storage read errors
  }
  const initial = buildInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: StaticStoreState): void {
  try {
    localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function computePricing(subtotal: number, rawCoupon?: string) {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  const deliveryCharge = cleanSubtotal === 0 || cleanSubtotal >= 499 ? 0 : 40;
  const code = String(rawCoupon || "").trim().toUpperCase();
  let discount = 0;
  let appliedCoupon = "";
  let couponMessage = "";

  if (code === "LPU10") {
    if (cleanSubtotal >= 499) {
      discount = Math.min(500, Math.round(cleanSubtotal * 0.1));
      appliedCoupon = "LPU10";
      couponMessage = "10% student discount applied (max ₹500).";
    } else {
      couponMessage = "Add items worth ₹499 or more to use LPU10.";
    }
  } else if (code === "WELCOME50") {
    if (cleanSubtotal >= 999) {
      discount = 50;
      appliedCoupon = "WELCOME50";
      couponMessage = "₹50 welcome discount applied.";
    } else {
      couponMessage = "Add items worth ₹999 or more to use WELCOME50.";
    }
  } else if (code) {
    couponMessage = "Invalid coupon code. Try LPU10 or WELCOME50.";
  }

  const total = Math.max(0, cleanSubtotal + deliveryCharge - discount);
  return {
    subtotal: cleanSubtotal,
    deliveryCharge,
    discount,
    total,
    couponCode: appliedCoupon,
    couponMessage,
  };
}

function getActiveUserKey(): { userId: number | null; email: string } {
  const u = getActiveDemoUser();
  if (!u) return { userId: null, email: "" };
  return {
    userId: typeof u.id === "number" ? u.id : 0,
    email: (u.email || "").toLowerCase(),
  };
}

function withCategoryCounts(state: StaticStoreState): StoreCategory[] {
  return state.categories.map((c) => ({
    ...c,
    productCount: state.products.filter(
      (p) =>
        p.isActive !== false &&
        p.category.toLowerCase() === c.name.toLowerCase()
    ).length,
  }));
}

export function isStaticStoreEligiblePath(path: string): boolean {
  const cleanPath = path.split("?")[0];
  return cleanPath.startsWith("/store/") && !cleanPath.startsWith("/store/admin");
}

export function handleGrovaStaticRequest<T = any>(
  path: string,
  options: { method?: string; body?: any } = {}
): T {
  const method = (options.method || "GET").toUpperCase();
  const [rawCleanPath, rawQuery = ""] = path.split("?");
  const cleanPath = rawCleanPath.replace(/^\/store/, "");
  const query = new URLSearchParams(rawQuery);
  const state = loadState();
  const body = options.body || {};

  // GET /categories
  if (method === "GET" && cleanPath === "/categories") {
    return { categories: withCategoryCounts(state) } as T;
  }

  // GET /products
  if (method === "GET" && cleanPath === "/products") {
    let list = state.products.filter((p) => p.isActive !== false);
    const q = (query.get("q") || "").trim().toLowerCase();
    const category = (query.get("category") || "").trim();
    const featured = query.get("featured") || "";
    const bestSeller = query.get("bestSeller") || "";
    const inStock = query.get("inStock") || "";
    const minPriceRaw = query.get("minPrice");
    const maxPriceRaw = query.get("maxPrice");
    const sort = query.get("sort") || "default";

    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (category && category !== "All") {
      list = list.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (featured === "true") list = list.filter((p) => p.isFeatured);
    if (bestSeller === "true") list = list.filter((p) => p.isBestSeller);
    if (inStock === "true") list = list.filter((p) => p.stock > 0);
    if (minPriceRaw !== null && minPriceRaw !== "" && !Number.isNaN(Number(minPriceRaw))) {
      list = list.filter((p) => p.price >= Number(minPriceRaw));
    }
    if (maxPriceRaw !== null && maxPriceRaw !== "" && !Number.isNaN(Number(maxPriceRaw))) {
      list = list.filter((p) => p.price <= Number(maxPriceRaw));
    }

    if (sort === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (sort === "name_asc") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { products: list, total: list.length } as T;
  }

  // GET /products/:idOrSlug
  const prodMatch = cleanPath.match(/^\/products\/([^/]+)$/);
  if (method === "GET" && prodMatch) {
    const param = decodeURIComponent(prodMatch[1]).trim();
    const numeric = Number(param);
    const prod = state.products.find(
      (p) =>
        p.isActive !== false &&
        ((!Number.isNaN(numeric) && p.id === numeric) || p.slug === param)
    );
    if (!prod) {
      throw new Error("Product not found.");
    }
    const related = state.products
      .filter((p) => p.isActive !== false && p.category === prod.category && p.id !== prod.id)
      .slice(0, 4);
    return { product: prod, related } as T;
  }

  // POST /cart/quote
  if (method === "POST" && cleanPath === "/cart/quote") {
    const rawItems = Array.isArray(body.items) ? body.items : [];
    let subtotal = 0;
    for (const item of rawItems) {
      const product = state.products.find(
        (p) => p.id === Number(item?.productId) && p.isActive !== false
      );
      const qty = Math.max(1, Math.floor(Number(item?.quantity || 0)));
      if (product && qty > 0) subtotal += product.price * qty;
    }
    return computePricing(subtotal, body.couponCode) as T;
  }

  // POST /newsletter
  if (method === "POST" && cleanPath === "/newsletter") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      throw new Error("Please enter a valid email address.");
    }
    if (state.newsletter.some((n) => n.email === email)) {
      return { message: "You are already subscribed to GrovaMart updates." } as T;
    }
    state.newsletter.unshift({
      id: state.nextIds.newsletter++,
      email,
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    return { message: "Subscribed to GrovaMart offers and new arrivals." } as T;
  }

  // POST /contact
  if (method === "POST" && cleanPath === "/contact") {
    const name = String(body.name || "").trim().slice(0, 100);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone || "").trim().slice(0, 20);
    const subject = String(body.subject || "General Inquiry").trim().slice(0, 140);
    const message = String(body.message || "").trim().slice(0, 2000);
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      throw new Error("Please enter your name, valid email, and message.");
    }
    state.messages.unshift({
      id: state.nextIds.messages++,
      name,
      email,
      phone,
      subject,
      message,
      status: "new",
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    return { message: "Thank you for contacting GrovaMart. Your message was saved." } as T;
  }

  // POST /orders
  if (method === "POST" && cleanPath === "/orders") {
    const customerName = String(body.customerName || "").trim().slice(0, 120);
    const phone = String(body.phone || "").replace(/\D/g, "").slice(0, 15);
    const address = String(body.address || "").trim().slice(0, 400);
    const city = String(body.city || "").trim().slice(0, 100);
    const pincode = String(body.pincode || "").replace(/\D/g, "").slice(0, 6);
    const notes = String(body.notes || "").trim().slice(0, 400);
    const paymentMethod: "COD" | "UPI" = body.paymentMethod === "UPI" ? "UPI" : "COD";
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) throw new Error("Please enter your full name.");
    if (phone.length < 10) throw new Error("Please enter a valid 10-digit mobile number.");
    if (address.length < 6) throw new Error("Please enter your complete delivery address.");
    if (city.length < 2) throw new Error("Please enter your city.");
    if (pincode.length !== 6) throw new Error("Please enter a valid 6-digit PIN code.");
    if (rawItems.length === 0) throw new Error("Your cart is empty.");

    const orderItems: StoreOrderItem[] = [];
    const stockUpdates: Array<{ product: StoreProduct; qty: number }> = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const pid = Number(item?.productId);
      const qty = Math.floor(Number(item?.quantity || 0));
      if (Number.isNaN(pid) || qty < 1 || qty > 99) {
        throw new Error("Invalid product or quantity in cart.");
      }
      const product = state.products.find((p) => p.id === pid && p.isActive !== false);
      if (!product) {
        throw new Error("One or more products are no longer available.");
      }
      if (product.stock < qty) {
        throw new Error(
          `Only ${product.stock} unit(s) of "${product.name}" available in stock.`
        );
      }
      const lineTotal = product.price * qty;
      subtotal += lineTotal;
      orderItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        category: product.category,
        price: product.price,
        quantity: qty,
        lineTotal,
        imageKey: product.imageKey,
        imageUrl: product.imageUrl,
      });
      stockUpdates.push({ product, qty });
    }

    const pricing = computePricing(subtotal, body.couponCode);
    const now = new Date().toISOString();
    const orderId = state.nextIds.orders++;
    const orderNumber = `GM-${new Date().getFullYear()}-${orderId}`;
    const activeUser = getActiveUserKey();

    for (const entry of stockUpdates) {
      entry.product.stock = Math.max(0, entry.product.stock - entry.qty);
      entry.product.updatedAt = now;
    }

    const initialNote =
      paymentMethod === "UPI"
        ? "Order saved in browser preview mode. Live UPI payment gateway is not connected yet—do not transfer funds automatically."
        : "Order saved in browser preview mode with Cash on Delivery.";

    const newOrder: StoreOrder = {
      id: orderId,
      orderNumber,
      userId: activeUser.userId,
      customerName,
      customerEmail: activeUser.email || undefined,
      phone,
      address,
      city,
      pincode,
      paymentMethod,
      paymentStatus: paymentMethod === "UPI" ? "awaiting_verification" : "cod_pending",
      status: "Order Placed",
      items: orderItems,
      subtotal: pricing.subtotal,
      deliveryCharge: pricing.deliveryCharge,
      discount: pricing.discount,
      total: pricing.total,
      couponCode: pricing.couponCode || undefined,
      notes: notes || undefined,
      statusHistory: [
        {
          status: "Order Placed",
          timestamp: now,
          note: initialNote,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    state.orders.unshift(newOrder);
    saveState(state);

    return {
      order: newOrder,
      message:
        paymentMethod === "UPI"
          ? `Order ${orderNumber} saved. Payment verification is pending because live UPI gateway is not configured yet.`
          : `Order ${orderNumber} saved with Cash on Delivery.`,
    } as T;
  }

  // GET /orders/my
  if (method === "GET" && cleanPath === "/orders/my") {
    const activeUser = getActiveUserKey();
    if (activeUser.userId === null && !activeUser.email) {
      return { orders: [] } as T;
    }
    const mine = state.orders.filter(
      (o) =>
        (activeUser.email && o.customerEmail?.toLowerCase() === activeUser.email) ||
        (activeUser.userId !== null && activeUser.userId > 0 && o.userId === activeUser.userId)
    );
    return { orders: mine } as T;
  }

  // GET /orders/track/:orderNumber
  const trackMatch = cleanPath.match(/^\/orders\/track\/([^/]+)$/);
  if (method === "GET" && trackMatch) {
    const orderNumber = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
    const phone = (query.get("phone") || "").replace(/\D/g, "");
    const order = state.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!order) {
      throw new Error("No order found with that Order ID.");
    }
    const activeUser = getActiveUserKey();
    const isOwner =
      (activeUser.email && order.customerEmail?.toLowerCase() === activeUser.email) ||
      (activeUser.userId !== null && activeUser.userId > 0 && order.userId === activeUser.userId);
    const phoneMatches = phone.length >= 10 && order.phone.endsWith(phone.slice(-10));
    if (!isOwner && !phoneMatches) {
      throw new Error("Please enter the mobile number used during checkout to view this order.");
    }
    return { order } as T;
  }

  // GET /addresses
  if (method === "GET" && cleanPath === "/addresses") {
    const activeUser = getActiveUserKey();
    const list = state.addresses.filter((a) => a.userId === (activeUser.userId ?? -1));
    return { addresses: list } as T;
  }

  // POST /addresses
  if (method === "POST" && cleanPath === "/addresses") {
    const activeUser = getActiveUserKey();
    if (activeUser.userId === null) {
      throw new Error("Please sign in to save delivery addresses.");
    }
    const label = String(body.label || "Hostel / Home").trim().slice(0, 60);
    const fullName = String(body.fullName || "").trim().slice(0, 120);
    const phone = String(body.phone || "").replace(/\D/g, "").slice(0, 15);
    const address = String(body.address || "").trim().slice(0, 400);
    const city = String(body.city || "Phagwara").trim().slice(0, 100);
    const pincode = String(body.pincode || "").replace(/\D/g, "").slice(0, 6);
    const isDefault = Boolean(body.isDefault);

    if (!fullName || phone.length < 10 || address.length < 5 || pincode.length !== 6) {
      throw new Error("Please provide full name, 10-digit phone, complete address, and 6-digit PIN code.");
    }

    if (isDefault) {
      state.addresses.forEach((a) => {
        if (a.userId === activeUser.userId) a.isDefault = false;
      });
    }

    const row: StoreAddress = {
      id: state.nextIds.addresses++,
      userId: activeUser.userId,
      label,
      fullName,
      phone,
      address,
      city,
      pincode,
      isDefault,
      createdAt: new Date().toISOString(),
    };
    state.addresses.unshift(row);
    saveState(state);
    return { address: row } as T;
  }

  // DELETE /addresses/:id
  const addrDelMatch = cleanPath.match(/^\/addresses\/(\d+)$/);
  if (method === "DELETE" && addrDelMatch) {
    const id = Number(addrDelMatch[1]);
    const activeUser = getActiveUserKey();
    const idx = state.addresses.findIndex(
      (a) => a.id === id && a.userId === (activeUser.userId ?? -1)
    );
    if (idx === -1) throw new Error("Address not found.");
    state.addresses.splice(idx, 1);
    saveState(state);
    return { success: true } as T;
  }

  throw new Error("Endpoint unavailable in static GitHub Pages mode.");
}
