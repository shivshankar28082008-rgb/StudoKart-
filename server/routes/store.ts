import { Router, Request, Response } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import multer from "multer";
import {
  db,
  StoreCategoryRow,
  StoreOrderRow,
  StoreProductRow,
  StoreAddressRow,
} from "../db";
import {
  optionalAuth,
  requireAuth,
  requireAdmin,
  AuthenticatedRequest,
} from "../middleware/auth";
import { ORDER_STATUSES, OrderStatus } from "../data/grovaSeed";

const router = Router();

const uploadsDir = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedMimeToExt: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = allowedMimeToExt[file.mimetype] || ".jpg";
      const safeName = `gm_${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeToExt[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error("Only PNG, JPG, and WebP images are allowed."));
    }
  },
});

function isSafeImageUrl(url: string): boolean {
  const clean = url.trim();
  return (
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("/uploads/") ||
    clean.startsWith("data:image/")
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function formatCategory(c: StoreCategoryRow) {
  const productCount = db.data.store_products.filter(
    (p) => p.is_active === 1 && p.category.toLowerCase() === c.name.toLowerCase()
  ).length;
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageKey: c.image_key,
    productCount,
  };
}

function formatProduct(p: StoreProductRow) {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    slug: p.slug,
    category: p.category,
    description: p.description,
    price: p.price,
    stock: p.stock,
    imageKey: p.image_key,
    imageUrl: p.image_url,
    isFeatured: p.is_featured === 1,
    isBestSeller: p.is_best_seller === 1,
    isActive: p.is_active === 1,
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

function formatOrder(o: StoreOrderRow) {
  return {
    id: o.id,
    orderNumber: o.order_number,
    userId: o.user_id,
    customerName: o.customer_name,
    customerEmail: o.customer_email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    pincode: o.pincode,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    status: o.status,
    items: o.items,
    subtotal: o.subtotal,
    deliveryCharge: o.delivery_charge,
    discount: o.discount,
    total: o.total,
    couponCode: o.coupon_code,
    notes: o.notes,
    statusHistory: o.status_history,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
  };
}

function formatAddress(a: StoreAddressRow) {
  return {
    id: a.id,
    userId: a.user_id,
    label: a.label,
    fullName: a.full_name,
    phone: a.phone,
    address: a.address,
    city: a.city,
    pincode: a.pincode,
    isDefault: a.is_default === 1,
    createdAt: a.created_at,
  };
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

// ---------- PUBLIC STORE ROUTES ----------

router.get("/categories", (_req: Request, res: Response) => {
  res.json({
    categories: db.data.store_categories.map(formatCategory),
  });
});

router.get("/products", (req: Request, res: Response) => {
  let list = db.data.store_products.filter((p) => p.is_active === 1);

  const q = String(req.query.q || "").trim().toLowerCase();
  const category = String(req.query.category || "").trim();
  const featured = String(req.query.featured || "");
  const bestSeller = String(req.query.bestSeller || "");
  const inStock = String(req.query.inStock || "");
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  const sort = String(req.query.sort || "default");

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
  if (featured === "true") {
    list = list.filter((p) => p.is_featured === 1);
  }
  if (bestSeller === "true") {
    list = list.filter((p) => p.is_best_seller === 1);
  }
  if (inStock === "true") {
    list = list.filter((p) => p.stock > 0);
  }
  if (!Number.isNaN(minPrice) && req.query.minPrice !== undefined && req.query.minPrice !== "") {
    list = list.filter((p) => p.price >= minPrice);
  }
  if (!Number.isNaN(maxPrice) && req.query.maxPrice !== undefined && req.query.maxPrice !== "") {
    list = list.filter((p) => p.price <= maxPrice);
  }

  if (sort === "price_asc") {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === "price_desc") {
    list.sort((a, b) => b.price - a.price);
  } else if (sort === "name_asc") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "newest") {
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  res.json({
    products: list.map(formatProduct),
    total: list.length,
  });
});

router.get("/products/:idOrSlug", (req: Request, res: Response) => {
  const param = String(req.params.idOrSlug || "").trim();
  const numeric = Number(param);
  const prod = db.data.store_products.find(
    (p) =>
      p.is_active === 1 &&
      ((!Number.isNaN(numeric) && p.id === numeric) || p.slug === param)
  );
  if (!prod) {
    return res.status(404).json({ error: "Product not found." });
  }
  const related = db.data.store_products
    .filter((p) => p.is_active === 1 && p.category === prod.category && p.id !== prod.id)
    .slice(0, 4)
    .map(formatProduct);

  res.json({
    product: formatProduct(prod),
    related,
  });
});

router.post("/cart/quote", (req: Request, res: Response) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  let subtotal = 0;
  for (const item of rawItems) {
    const product = db.data.store_products.find(
      (p) => p.id === Number(item?.productId) && p.is_active === 1
    );
    const qty = Math.max(1, Math.floor(Number(item?.quantity || 0)));
    if (product && qty > 0) {
      subtotal += product.price * qty;
    }
  }
  const pricing = computePricing(subtotal, req.body?.couponCode);
  res.json(pricing);
});

router.post("/newsletter", (req: Request, res: Response) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  const exists = db.data.store_newsletter.some((n) => n.email === email);
  if (exists) {
    return res.json({ message: "You are already subscribed to GrovaMart updates." });
  }
  db.data.store_newsletter.unshift({
    id: db.data.nextIds.store_newsletter++,
    email,
    created_at: new Date().toISOString(),
  });
  db.save();
  res.status(201).json({ message: "Subscribed to GrovaMart offers and new arrivals." });
});

router.post("/contact", (req: Request, res: Response) => {
  const name = String(req.body?.name || "").trim().slice(0, 100);
  const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 160);
  const phone = String(req.body?.phone || "").trim().slice(0, 20);
  const subject = String(req.body?.subject || "General Inquiry").trim().slice(0, 140);
  const message = String(req.body?.message || "").trim().slice(0, 2000);

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    return res.status(400).json({ error: "Please enter your name, valid email, and message." });
  }

  const record = {
    id: db.data.nextIds.store_messages++,
    name,
    email,
    phone,
    subject,
    message,
    status: "new" as const,
    created_at: new Date().toISOString(),
  };
  db.data.store_messages.unshift(record);
  db.save();
  res.status(201).json({ message: "Thank you for contacting GrovaMart. We will reply soon." });
});

// ---------- ORDERS & TRACKING ----------

router.post("/orders", optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  const customerName = String(b.customerName || "").trim().slice(0, 120);
  const phone = String(b.phone || "").replace(/\D/g, "").slice(0, 15);
  const address = String(b.address || "").trim().slice(0, 400);
  const city = String(b.city || "").trim().slice(0, 100);
  const pincode = String(b.pincode || "").replace(/\D/g, "").slice(0, 6);
  const notes = String(b.notes || "").trim().slice(0, 400);
  const paymentMethod: "COD" | "UPI" = b.paymentMethod === "UPI" ? "UPI" : "COD";
  const rawItems = Array.isArray(b.items) ? b.items : [];

  if (customerName.length < 2) {
    return res.status(400).json({ error: "Please enter your full name." });
  }
  if (phone.length < 10) {
    return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  }
  if (address.length < 6) {
    return res.status(400).json({ error: "Please enter your complete delivery address." });
  }
  if (city.length < 2) {
    return res.status(400).json({ error: "Please enter your city." });
  }
  if (pincode.length !== 6) {
    return res.status(400).json({ error: "Please enter a valid 6-digit PIN code." });
  }
  if (rawItems.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }

  // Validate products & stock strictly on server before mutating anything
  const orderItems: StoreOrderRow["items"] = [];
  const stockUpdates: Array<{ product: StoreProductRow; qty: number }> = [];
  let subtotal = 0;

  for (const item of rawItems) {
    const pid = Number(item?.productId);
    const qty = Math.floor(Number(item?.quantity || 0));
    if (Number.isNaN(pid) || qty < 1 || qty > 99) {
      return res.status(400).json({ error: "Invalid product or quantity in cart." });
    }
    const product = db.data.store_products.find((p) => p.id === pid && p.is_active === 1);
    if (!product) {
      return res.status(404).json({ error: "One or more products are no longer available." });
    }
    if (product.stock < qty) {
      return res.status(400).json({
        error: `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      });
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
      imageKey: product.image_key,
      imageUrl: product.image_url,
    });
    stockUpdates.push({ product, qty });
  }

  const pricing = computePricing(subtotal, b.couponCode);
  const now = new Date().toISOString();
  const orderId = db.data.nextIds.store_orders++;
  const orderNumber = `GM-${new Date().getFullYear()}-${orderId}`;

  // Decrement stock now that all items passed validation
  for (const entry of stockUpdates) {
    entry.product.stock = Math.max(0, entry.product.stock - entry.qty);
    entry.product.updated_at = now;
  }

  const initialNote =
    paymentMethod === "UPI"
      ? "Order recorded. Online UPI payment gateway is not configured yet—do not transfer funds automatically; our team will confirm payment details before dispatch."
      : "Order placed with Cash on Delivery. Pay in cash upon delivery.";

  const newOrder: StoreOrderRow = {
    id: orderId,
    order_number: orderNumber,
    user_id: req.user?.id ?? null,
    customer_name: customerName,
    customer_email: req.user?.email || (b.customerEmail ? String(b.customerEmail).trim().slice(0, 160) : undefined),
    phone,
    address,
    city,
    pincode,
    payment_method: paymentMethod,
    payment_status: paymentMethod === "UPI" ? "awaiting_verification" : "cod_pending",
    status: "Order Placed",
    items: orderItems,
    subtotal: pricing.subtotal,
    delivery_charge: pricing.deliveryCharge,
    discount: pricing.discount,
    total: pricing.total,
    coupon_code: pricing.couponCode || undefined,
    notes: notes || undefined,
    status_history: [
      {
        status: "Order Placed",
        timestamp: now,
        note: initialNote,
      },
    ],
    created_at: now,
    updated_at: now,
  };

  db.data.store_orders.unshift(newOrder);
  db.save();

  res.status(201).json({
    order: formatOrder(newOrder),
    message:
      paymentMethod === "UPI"
        ? `Order ${orderNumber} placed. Payment verification is pending because live UPI gateway is not configured yet.`
        : `Order ${orderNumber} placed successfully with Cash on Delivery.`,
  });
});

router.get("/orders/my", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const list = db.data.store_orders
    .filter((o) => o.user_id === userId)
    .map(formatOrder);
  res.json({ orders: list });
});

router.get("/orders/track/:orderNumber", optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
  const phone = String(req.query.phone || "").replace(/\D/g, "");
  const order = db.data.store_orders.find((o) => o.order_number.toUpperCase() === orderNumber);
  if (!order) {
    return res.status(404).json({ error: "No order found with that Order ID." });
  }

  const isOwner = req.user && (req.user.isAdmin || order.user_id === req.user.id);
  const phoneMatches = phone.length >= 10 && order.phone.endsWith(phone.slice(-10));
  if (!isOwner && !phoneMatches) {
    return res.status(403).json({
      error: "Please enter the mobile number used during checkout to view this order.",
    });
  }

  res.json({ order: formatOrder(order) });
});

// ---------- SAVED ADDRESSES ----------

router.get("/addresses", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const addresses = db.data.store_addresses
    .filter((a) => a.user_id === req.user!.id)
    .map(formatAddress);
  res.json({ addresses });
});

router.post("/addresses", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  const label = String(b.label || "Hostel / Home").trim().slice(0, 60);
  const fullName = String(b.fullName || "").trim().slice(0, 120);
  const phone = String(b.phone || "").replace(/\D/g, "").slice(0, 15);
  const address = String(b.address || "").trim().slice(0, 400);
  const city = String(b.city || "Phagwara").trim().slice(0, 100);
  const pincode = String(b.pincode || "").replace(/\D/g, "").slice(0, 6);
  const isDefault = Boolean(b.isDefault);

  if (!fullName || phone.length < 10 || address.length < 5 || pincode.length !== 6) {
    return res.status(400).json({
      error: "Please provide full name, 10-digit phone, complete address, and 6-digit PIN code.",
    });
  }

  if (isDefault) {
    db.data.store_addresses.forEach((a) => {
      if (a.user_id === req.user!.id) a.is_default = 0;
    });
  }

  const row: StoreAddressRow = {
    id: db.data.nextIds.store_addresses++,
    user_id: req.user!.id,
    label,
    full_name: fullName,
    phone,
    address,
    city,
    pincode,
    is_default: isDefault ? 1 : 0,
    created_at: new Date().toISOString(),
  };

  db.data.store_addresses.unshift(row);
  db.save();
  res.status(201).json({ address: formatAddress(row) });
});

router.delete("/addresses/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.data.store_addresses.findIndex(
    (a) => a.id === id && a.user_id === req.user!.id
  );
  if (idx === -1) {
    return res.status(404).json({ error: "Address not found." });
  }
  db.data.store_addresses.splice(idx, 1);
  db.save();
  res.json({ success: true });
});

// ---------- ADMIN ROUTES (requireAdmin) ----------

router.get("/admin/stats", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const products = db.data.store_products;
  const orders = db.data.store_orders;
  const activeOrders = orders.filter((o) => o.status !== "Cancelled");

  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const ordersByStatus: Record<string, number> = {};
  for (const s of ORDER_STATUSES) {
    ordersByStatus[s] = orders.filter((o) => o.status === s).length;
  }

  const catTotals = new Map<string, { revenue: number; units: number }>();
  for (const order of activeOrders) {
    for (const item of order.items) {
      const prev = catTotals.get(item.category) || { revenue: 0, units: 0 };
      prev.revenue += item.lineTotal;
      prev.units += item.quantity;
      catTotals.set(item.category, prev);
    }
  }

  const revenueByCategory = Array.from(catTotals.entries())
    .map(([category, v]) => ({ category, revenue: v.revenue, units: v.units }))
    .sort((a, b) => b.revenue - a.revenue);

  const uniqueGuestPhones = new Set(
    orders.filter((o) => o.user_id === null).map((o) => o.phone)
  );
  const totalCustomers = db.data.users.length + uniqueGuestPhones.size;

  res.json({
    stats: {
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.is_active === 1).length,
      lowStockProducts: products.filter((p) => p.is_active === 1 && p.stock > 0 && p.stock <= 10).length,
      outOfStockProducts: products.filter((p) => p.is_active === 1 && p.stock === 0).length,
      totalOrders: orders.length,
      totalRevenue,
      totalCustomers,
      ordersByStatus,
      revenueByCategory,
      newsletterCount: db.data.store_newsletter.length,
      unreadMessages: db.data.store_messages.filter((m) => m.status === "new").length,
    },
  });
});

router.get("/admin/products", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ products: db.data.store_products.map(formatProduct) });
});

router.post(
  "/admin/products",
  requireAdmin,
  upload.single("image"),
  (req: AuthenticatedRequest, res: Response) => {
    const b = req.body || {};
    const name = String(b.name || "").trim().slice(0, 140);
    const category = String(b.category || "Others").trim().slice(0, 80);
    const description = String(b.description || "").trim().slice(0, 2000);
    const price = Number(b.price);
    const stock = Math.max(0, Math.floor(Number(b.stock ?? 0)));
    const sku =
      String(b.sku || "").trim().toUpperCase().slice(0, 40) ||
      `GM-${Date.now().toString().slice(-5)}`;
    const imageKey = String(b.imageKey || "hero").trim().slice(0, 40);
    const isFeatured = b.isFeatured === true || b.isFeatured === "true" || b.isFeatured === "1";
    const isBestSeller =
      b.isBestSeller === true || b.isBestSeller === "true" || b.isBestSeller === "1";

    if (!name || description.length < 3 || Number.isNaN(price) || price <= 0) {
      return res.status(400).json({
        error: "Product name, description, and a valid positive INR price are required.",
      });
    }

    let imageUrl: string | undefined;
    if (req.file) {
      imageUrl = `/uploads/${path.basename(req.file.filename)}`;
    } else if (typeof b.imageUrl === "string" && b.imageUrl.trim()) {
      if (!isSafeImageUrl(b.imageUrl)) {
        return res.status(400).json({ error: "Invalid image URL format." });
      }
      imageUrl = b.imageUrl.trim().slice(0, 150000);
    }

    let highlights: string[] = [];
    if (typeof b.highlights === "string" && b.highlights.trim()) {
      highlights = b.highlights
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6);
    } else if (Array.isArray(b.highlights)) {
      highlights = b.highlights.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 6);
    }

    const now = new Date().toISOString();
    const id = db.data.nextIds.store_products++;
    const newProd: StoreProductRow = {
      id,
      sku,
      name,
      slug: `${slugify(name) || "product"}-${id}`,
      category,
      description,
      price: Math.round(price),
      stock,
      image_key: imageKey,
      image_url: imageUrl,
      is_featured: isFeatured ? 1 : 0,
      is_best_seller: isBestSeller ? 1 : 0,
      is_active: 1,
      highlights,
      created_at: now,
      updated_at: now,
    };

    db.data.store_products.unshift(newProd);
    db.save();
    res.status(201).json({ product: formatProduct(newProd), message: "Product added to catalogue." });
  }
);

router.patch(
  "/admin/products/:id",
  requireAdmin,
  upload.single("image"),
  (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const prod = db.data.store_products.find((p) => p.id === id);
    if (!prod) {
      return res.status(404).json({ error: "Product not found." });
    }
    const b = req.body || {};
    if (b.name !== undefined && String(b.name).trim()) {
      prod.name = String(b.name).trim().slice(0, 140);
    }
    if (b.category !== undefined && String(b.category).trim()) {
      prod.category = String(b.category).trim().slice(0, 80);
    }
    if (b.description !== undefined && String(b.description).trim()) {
      prod.description = String(b.description).trim().slice(0, 2000);
    }
    if (b.price !== undefined) {
      const price = Number(b.price);
      if (Number.isNaN(price) || price <= 0) {
        return res.status(400).json({ error: "Price must be a positive number." });
      }
      prod.price = Math.round(price);
    }
    if (b.stock !== undefined) {
      const stock = Math.floor(Number(b.stock));
      if (Number.isNaN(stock) || stock < 0) {
        return res.status(400).json({ error: "Stock cannot be negative." });
      }
      prod.stock = stock;
    }
    if (b.sku !== undefined && String(b.sku).trim()) {
      prod.sku = String(b.sku).trim().toUpperCase().slice(0, 40);
    }
    if (b.imageKey !== undefined && String(b.imageKey).trim()) {
      prod.image_key = String(b.imageKey).trim().slice(0, 40);
    }
    if (req.file) {
      prod.image_url = `/uploads/${path.basename(req.file.filename)}`;
    } else if (typeof b.imageUrl === "string" && b.imageUrl.trim()) {
      if (!isSafeImageUrl(b.imageUrl)) {
        return res.status(400).json({ error: "Invalid image URL format." });
      }
      prod.image_url = b.imageUrl.trim().slice(0, 150000);
    }
    if (b.isFeatured !== undefined) {
      prod.is_featured =
        b.isFeatured === true || b.isFeatured === "true" || b.isFeatured === "1" ? 1 : 0;
    }
    if (b.isBestSeller !== undefined) {
      prod.is_best_seller =
        b.isBestSeller === true || b.isBestSeller === "true" || b.isBestSeller === "1" ? 1 : 0;
    }
    if (b.isActive !== undefined) {
      prod.is_active =
        b.isActive === true || b.isActive === "true" || b.isActive === "1" ? 1 : 0;
    }
    if (b.highlights !== undefined) {
      if (typeof b.highlights === "string") {
        prod.highlights = b.highlights
          .split(/\r?\n|,/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 6);
      } else if (Array.isArray(b.highlights)) {
        prod.highlights = b.highlights.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 6);
      }
    }
    prod.updated_at = new Date().toISOString();
    db.save();
    res.json({ product: formatProduct(prod), message: "Product updated." });
  }
);

router.delete("/admin/products/:id", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.data.store_products.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Product not found." });
  }
  db.data.store_products.splice(idx, 1);
  db.save();
  res.json({ message: "Product deleted from catalogue." });
});

router.get("/admin/categories", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ categories: db.data.store_categories.map(formatCategory) });
});

router.post("/admin/categories", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const name = String(req.body?.name || "").trim().slice(0, 80);
  const description = String(req.body?.description || "").trim().slice(0, 300);
  const imageKey = String(req.body?.imageKey || "hero").trim().slice(0, 40);
  if (!name) {
    return res.status(400).json({ error: "Category name is required." });
  }
  if (db.data.store_categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ error: "A category with this name already exists." });
  }
  const cat: StoreCategoryRow = {
    id: db.data.nextIds.store_categories++,
    name,
    slug: slugify(name),
    description: description || `${name} products on GrovaMart.`,
    image_key: imageKey,
  };
  db.data.store_categories.push(cat);
  db.save();
  res.status(201).json({ category: formatCategory(cat) });
});

router.delete("/admin/categories/:id", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const idx = db.data.store_categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Category not found." });
  }
  db.data.store_categories.splice(idx, 1);
  db.save();
  res.json({ message: "Category removed." });
});

router.get("/admin/orders", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ orders: db.data.store_orders.map(formatOrder) });
});

router.patch("/admin/orders/:id/status", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const order = db.data.store_orders.find((o) => o.id === id);
  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }
  const nextStatus = String(req.body?.status || "") as OrderStatus;
  const note = String(req.body?.note || "").trim().slice(0, 240);
  if (!ORDER_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: "Invalid order status." });
  }

  const prevStatus = order.status;
  const now = new Date().toISOString();

  // Restore inventory if cancelling an active order
  if (nextStatus === "Cancelled" && prevStatus !== "Cancelled") {
    for (const item of order.items) {
      const prod = db.data.store_products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock += item.quantity;
        prod.updated_at = now;
      }
    }
    order.payment_status = "cancelled";
  }
  if (nextStatus === "Delivered" && order.payment_method === "COD") {
    order.payment_status = "paid";
  }

  order.status = nextStatus;
  order.updated_at = now;
  order.status_history.push({
    status: nextStatus,
    timestamp: now,
    note: note || `Order status updated to ${nextStatus}.`,
  });
  db.save();
  res.json({ order: formatOrder(order), message: `Order updated to ${nextStatus}.` });
});

router.get("/admin/customers", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const customers = db.data.users.map((u) => {
    const userOrders = db.data.store_orders.filter((o) => o.user_id === u.id);
    const totalSpent = userOrders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + o.total, 0);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || "",
      campus: u.campus,
      hostel: u.hostel,
      isAdmin: !!u.is_admin,
      isBlocked: !!u.is_blocked,
      orderCount: userOrders.length,
      totalSpent,
      createdAt: u.created_at,
    };
  });

  // Also include guest checkouts so admin sees real customer contact details
  const guestMap = new Map<string, { name: string; phone: string; city: string; orderCount: number; totalSpent: number; lastOrder: string }>();
  for (const o of db.data.store_orders) {
    if (o.user_id === null) {
      const prev = guestMap.get(o.phone) || {
        name: o.customer_name,
        phone: o.phone,
        city: o.city,
        orderCount: 0,
        totalSpent: 0,
        lastOrder: o.created_at,
      };
      prev.orderCount += 1;
      if (o.status !== "Cancelled") prev.totalSpent += o.total;
      if (o.created_at > prev.lastOrder) prev.lastOrder = o.created_at;
      guestMap.set(o.phone, prev);
    }
  }

  res.json({
    customers,
    guestCustomers: Array.from(guestMap.values()),
  });
});

router.get("/admin/messages", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({
    messages: db.data.store_messages.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone,
      subject: m.subject,
      message: m.message,
      status: m.status,
      createdAt: m.created_at,
    })),
  });
});

router.patch("/admin/messages/:id", requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const msg = db.data.store_messages.find((m) => m.id === id);
  if (!msg) return res.status(404).json({ error: "Message not found." });
  msg.status = req.body?.status === "replied" ? "replied" : "new";
  db.save();
  res.json({ success: true });
});

router.get("/admin/newsletter", requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({
    subscribers: db.data.store_newsletter.map((n) => ({
      id: n.id,
      email: n.email,
      createdAt: n.created_at,
    })),
  });
});

export default router;
