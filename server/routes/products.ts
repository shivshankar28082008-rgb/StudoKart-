import { Router, Request, Response } from "express";
import { db, ProductRow } from "../db";
import { requireAuth, optionalAuth, AuthenticatedRequest } from "../middleware/auth";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

const uploadDir = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || ".jpg").toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
    const ext = (path.extname(file.originalname) || "").toLowerCase();
    if (allowedExts.includes(ext) || file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, JPEG, PNG, and WEBP image files are allowed."));
    }
  },
});

export function formatProduct(p: ProductRow) {
  const seller = db.data.users.find((u) => u.id === p.seller_id);
  let parsedImages: string[] = [];
  try {
    if (p.images) {
      parsedImages = JSON.parse(p.images);
    }
  } catch (e) {
    parsedImages = [];
  }
  if (!parsedImages.length && p.image) {
    parsedImages = [p.image];
  }

  // Get seller reviews
  const sellerReviews = db.data.reviews.filter((r) => r.seller_id === p.seller_id);
  const calculatedRating = sellerReviews.length > 0
    ? Math.round((sellerReviews.reduce((sum, r) => sum + r.rating, 0) / sellerReviews.length) * 10) / 10
    : (seller?.rating ?? null);

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    type: p.type,
    price: p.price,
    condition: p.condition,
    location: p.location,
    description: p.description,
    image: p.image || parsedImages[0] || "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80",
    images: parsedImages.length ? parsedImages : [p.image],
    status: p.status,
    posted: p.posted,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
    seller: {
      id: seller ? seller.id : p.seller_id,
      name: seller ? seller.name : "Student Seller",
      initials: seller ? seller.avatar_initials : "SS",
      campus: seller ? seller.campus : "Campus",
      hostel: seller ? seller.hostel : "Hostel",
      rating: calculatedRating, // null if 0 reviews
      ratingCount: sellerReviews.length,
      isBlocked: seller ? !!seller.is_blocked : false,
    },
  };
}

// GET /api/products — Browse, search & filter
router.get("/", (req: Request, res: Response) => {
  const {
    q,
    category,
    type,
    priceRange,
    minPrice,
    maxPrice,
    condition,
    location,
    status = "active",
    sellerId,
    sortBy = "newest",
    page = 1,
    pageSize = 24,
  } = req.query;

  let results = db.data.products.filter((p) => {
    // Check if seller is blocked
    const seller = db.data.users.find((u) => u.id === p.seller_id);
    if (seller && seller.is_blocked) return false;

    // Status filter: By default, only active products are returned
    const filterStatus = (status && typeof status === "string" && status.trim()) ? status.trim().toLowerCase() : "active";
    if (filterStatus !== "all") {
      if (p.status !== filterStatus) {
        return false;
      }
    } else if (!sellerId) {
      if (p.status === "removed") return false;
    }

    // Keyword search
    if (q) {
      const query = String(q).toLowerCase().trim();
      const matchName = p.name.toLowerCase().includes(query);
      const matchDesc = p.description.toLowerCase().includes(query);
      const matchCat = p.category.toLowerCase().includes(query);
      const matchLoc = p.location.toLowerCase().includes(query);
      if (!matchName && !matchDesc && !matchCat && !matchLoc) {
        return false;
      }
    }

    // Category filter
    if (category && category !== "all") {
      const cleanCat = String(category).replace(/[^\w\s]/gi, "").trim().toLowerCase();
      const itemCat = p.category.replace(/[^\w\s]/gi, "").trim().toLowerCase();
      if (!itemCat.includes(cleanCat) && !cleanCat.includes(itemCat)) {
        return false;
      }
    }

    // Type filter
    if (type && type !== "all" && p.type !== type) {
      return false;
    }

    // Condition filter
    if (condition && condition !== "all" && p.condition.toLowerCase() !== String(condition).toLowerCase()) {
      return false;
    }

    // Location / Hostel filter
    if (location && location !== "all") {
      const cleanLoc = String(location).toLowerCase().trim();
      if (!p.location.toLowerCase().includes(cleanLoc)) {
        return false;
      }
    }

    // Seller ID filter
    if (sellerId && p.seller_id !== Number(sellerId)) {
      return false;
    }

    // Price range filters
    if (priceRange === "under-500" && p.price >= 500) return false;
    if (priceRange === "500-1000" && (p.price < 500 || p.price > 1000)) return false;
    if (priceRange === "over-1000" && p.price <= 1000) return false;

    if (minPrice && p.price < Number(minPrice)) return false;
    if (maxPrice && p.price > Number(maxPrice)) return false;

    return true;
  });

  // Sorting
  if (sortBy === "price-low") {
    results.sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-high") {
    results.sort((a, b) => b.price - a.price);
  } else {
    results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  const total = results.length;
  const numLimit = Math.min(Number(pageSize) || 24, 100);
  const numPage = Math.max(Number(page) || 1, 1);
  const offset = (numPage - 1) * numLimit;
  const paginated = results.slice(offset, offset + numLimit);

  res.json({
    products: paginated.map(formatProduct),
    pagination: {
      page: numPage,
      pageSize: numLimit,
      total,
      totalPages: Math.ceil(total / numLimit),
    },
  });
});

// GET /api/products/mine/all — current user's listings
router.get("/mine/all", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const myProducts = db.data.products.filter((p) => p.seller_id === userId);

  res.json({
    active: myProducts.filter((p) => p.status === "active").map(formatProduct),
    sold: myProducts.filter((p) => p.status === "sold").map(formatProduct),
    all: myProducts.map(formatProduct),
  });
});

// GET /api/products/:id — single product details
router.get("/:id", (req: Request, res: Response) => {
  const product = db.data.products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    return res.status(404).json({ error: "Product listing not found." });
  }

  // Also include seller's recent reviews for transparency
  const reviews = db.data.reviews
    .filter((r) => r.seller_id === product.seller_id)
    .map((r) => {
      const buyer = db.data.users.find((u) => u.id === r.buyer_id);
      return {
        id: r.id,
        rating: r.rating,
        review: r.review,
        buyerName: buyer ? buyer.name : "Student Buyer",
        buyerInitials: buyer ? buyer.avatar_initials : "SB",
        createdAt: r.created_at,
      };
    });

  res.json({
    product: formatProduct(product),
    sellerReviews: reviews,
  });
});

// POST /api/products — create product listing
router.post(
  "/",
  requireAuth,
  upload.array("images", 5),
  (req: AuthenticatedRequest, res: Response) => {
    const { name, category, price, condition, location, description, imageUrl, imageUrls, image } = req.body;

    const trimmedName = String(name || "").trim();
    const trimmedCategory = String(category || "Others").trim();
    const trimmedCondition = String(condition || "Like New").trim();
    const trimmedLocation = String(location || req.userData?.hostel || req.userData?.campus || "Campus Hostel").trim();
    const trimmedDescription = String(description || "").trim();
    const numPrice = Number(price);

    if (!trimmedName || !trimmedDescription || !trimmedLocation || isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ error: "Please fill in all mandatory product listing fields with a valid price." });
    }

    // Collect images
    const uploadedFiles = req.files as Express.Multer.File[] | undefined;
    let finalImages: string[] = [];

    // 1. Check if client sent pre-processed/compressed data URLs
    if (req.body.imageDataUrls) {
      try {
        const parsed = typeof req.body.imageDataUrls === "string"
          ? JSON.parse(req.body.imageDataUrls)
          : req.body.imageDataUrls;
        if (Array.isArray(parsed) && parsed.length > 0) {
          finalImages = parsed.filter(
            (u: any) => typeof u === "string" && (u.startsWith("data:image/") || u.startsWith("http"))
          );
        }
      } catch (e) {
        if (typeof req.body.imageDataUrls === "string" && req.body.imageDataUrls.startsWith("data:image/")) {
          finalImages = [req.body.imageDataUrls];
        }
      }
    }

    // 2. If uploaded files exist and not already captured via imageDataUrls
    if (finalImages.length === 0 && uploadedFiles && uploadedFiles.length > 0) {
      finalImages = uploadedFiles.map((f) => {
        try {
          if (fs.existsSync(f.path)) {
            const fileBuffer = fs.readFileSync(f.path);
            // Convert up to 4MB to Data URL for durable self-contained storage
            if (fileBuffer.length <= 4 * 1024 * 1024) {
              const ext = (path.extname(f.originalname || f.filename) || "").toLowerCase();
              const mime = f.mimetype || (ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg");
              return `data:${mime};base64,${fileBuffer.toString("base64")}`;
            }
          }
        } catch (err) {
          console.error("Error reading uploaded file to data URL:", err);
        }
        return `/uploads/${f.filename}`;
      });
    } else if (finalImages.length === 0 && imageUrls) {
      try {
        finalImages = typeof imageUrls === "string" ? JSON.parse(imageUrls) : imageUrls;
      } catch (e) {
        finalImages = [String(imageUrls)];
      }
    } else if (finalImages.length === 0 && imageUrl) {
      finalImages = [String(imageUrl).trim()];
    } else if (finalImages.length === 0 && image) {
      finalImages = [String(image).trim()];
    }

    if (finalImages.length === 0) {
      // Default placeholder based on category
      finalImages = ["https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80"];
    }

    const now = new Date().toISOString();
    const newProduct: ProductRow = {
      id: db.data.nextIds.products++,
      seller_id: req.user!.id,
      name: trimmedName,
      category: trimmedCategory,
      type: "buy",
      price: numPrice,
      condition: trimmedCondition,
      location: trimmedLocation,
      description: trimmedDescription,
      image: finalImages[0],
      images: JSON.stringify(finalImages),
      status: "active",
      posted: new Date().toISOString().split("T")[0],
      created_at: now,
      updated_at: now,
    };

    db.data.products.unshift(newProduct);
    db.save();

    res.status(201).json({
      product: formatProduct(newProduct),
      message: "Product listed successfully on StudoKart!",
    });
  }
);

// PATCH /api/products/:id or /api/products/:id/status — update product listing (owner or admin)
router.patch(["/:id", "/:id/status"], requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const product = db.data.products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    return res.status(404).json({ error: "Listing not found." });
  }

  if (product.seller_id !== req.user!.id && !req.user!.isAdmin) {
    return res.status(403).json({ error: "You can only modify your own listings." });
  }

  const { name, category, price, condition, location, description, status, image, images } = req.body;

  if (name !== undefined) product.name = String(name).trim();
  if (category !== undefined) product.category = String(category).trim();
  product.type = "buy";
  if (price !== undefined) product.price = Number(price);
  if (condition !== undefined) product.condition = String(condition).trim();
  if (location !== undefined) product.location = String(location).trim();
  if (description !== undefined) product.description = String(description).trim();
  if (status !== undefined && ["active", "sold", "removed"].includes(status)) {
    product.status = status as "active" | "sold" | "removed";
    if (status === "sold") {
      // Auto-cancel any open pending requests for this product
      const pendingReqs = db.data.purchase_requests.filter(
        (r) => r.product_id === product.id && r.status === "pending"
      );
      for (const pr of pendingReqs) {
        pr.status = "cancelled";
        pr.updated_at = new Date().toISOString();
      }
    }
  }
  if (image !== undefined) product.image = String(image);
  if (images !== undefined) product.images = typeof images === "string" ? images : JSON.stringify(images);

  product.updated_at = new Date().toISOString();
  db.save();

  res.json({
    product: formatProduct(product),
    message: "Listing updated successfully.",
  });
});

// DELETE /api/products/:id — delete listing (owner or admin)
router.delete("/:id", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const index = db.data.products.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ error: "Listing not found." });
  }

  const product = db.data.products[index];
  if (product.seller_id !== req.user!.id && !req.user!.isAdmin) {
    return res.status(403).json({ error: "You can only delete your own listings." });
  }

  db.data.products.splice(index, 1);
  db.save();

  res.json({ success: true, message: "Listing deleted successfully." });
});

export default router;
