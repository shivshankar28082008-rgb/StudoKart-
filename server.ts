import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import cors from "cors";
import { createServer as createViteServer } from "vite";

import authRoutes from "./server/routes/auth";
import userRoutes from "./server/routes/users";
import productRoutes from "./server/routes/products";
import requestRoutes from "./server/routes/requests";
import chatRoutes from "./server/routes/chats";
import reviewRoutes from "./server/routes/reviews";
import reportRoutes from "./server/routes/reports";
import adminRoutes from "./server/routes/admin";
import favoriteRoutes from "./server/routes/favorites";
import notificationRoutes from "./server/routes/notifications";
import storeRoutes from "./server/routes/store";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // Static uploads directory & safe file access
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Handle image files directly so missing files don't return 200 HTML via Vite SPA fallback
  const uploadRoutes = [
    "/uploads/:filename",
    "/public/uploads/:filename",
    "/StudoKart/uploads/:filename",
    "/StudoKart/public/uploads/:filename",
    "/StudoKart-/uploads/:filename",
    "/StudoKart-/public/uploads/:filename",
  ];

  const mimeTypes: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".gif": "image/gif",
  };

  app.get(uploadRoutes, (req: Request, res: Response) => {
    const safeFilename = path.basename(req.params.filename);
    const filePath = path.join(uploadsDir, safeFilename);

    if (fs.existsSync(filePath)) {
      const ext = path.extname(safeFilename).toLowerCase();
      if (mimeTypes[ext]) {
        res.setHeader("Content-Type", mimeTypes[ext]);
      }
      res.setHeader("Cache-Control", "public, max-age=86400");
      return res.sendFile(filePath);
    }

    // Missing file fallback: return SVG placeholder with 404 status
    const placeholderPath = path.join(process.cwd(), "public", "placeholder.svg");
    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "no-cache");
    if (fs.existsSync(placeholderPath)) {
      return res.status(404).sendFile(placeholderPath);
    }
    return res.status(404).send("<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='#f1f5f9'/></svg>");
  });

  app.use("/uploads", express.static(uploadsDir));
  app.use("/public/uploads", express.static(uploadsDir));
  app.use("/StudoKart/uploads", express.static(uploadsDir));
  app.use("/StudoKart/public/uploads", express.static(uploadsDir));
  app.use("/StudoKart-/uploads", express.static(uploadsDir));
  app.use("/StudoKart-/public/uploads", express.static(uploadsDir));

  // Health check
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({
      status: "ok",
      service: "StudoKart API",
      timestamp: new Date().toISOString(),
    });
  });

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/requests", requestRoutes);
  app.use("/api/chats", chatRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/favorites", favoriteRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/store", storeRoutes);

  // API 404 handler for unmatched /api routes
  app.use("/api/*", (req: Request, res: Response) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  // Global error handler
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error("Server Error:", err);
    res.status(err.status || 500).json({
      error: err.message || "Internal server error occurred.",
    });
  });

  // Vite middleware for dev / static fallback for prod
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudoKart server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
