import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FolderTree,
  Users,
  Mail,
  Shield,
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  AlertTriangle,
} from "lucide-react";
import {
  StoreAdminStats,
  StoreCategory,
  StoreContactMessage,
  StoreNewsletterSubscriber,
  StoreOrder,
  StoreProduct,
  OrderStatus,
  User,
  Product,
  Report,
} from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { resolveStoreProductImage } from "../lib/storeImages";

interface AdminPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

type AdminSection =
  | "overview"
  | "products"
  | "orders"
  | "categories"
  | "customers"
  | "inbox"
  | "campus";

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const IMAGE_PRESETS = [
  { key: "snacks", label: "Snacks & Food" },
  { key: "audio", label: "Audio & Electronics" },
  { key: "gaming", label: "Gaming Setup" },
  { key: "storage", label: "Storage & Combos" },
  { key: "appliances", label: "Home Appliances" },
  { key: "hero", label: "Everyday Essentials" },
];

interface CustomerSummary {
  id: number;
  name: string;
  email: string;
  phone: string;
  campus: string;
  hostel: string;
  isAdmin: boolean;
  isBlocked: boolean;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

interface GuestCustomerSummary {
  name: string;
  phone: string;
  city: string;
  orderCount: number;
  totalSpent: number;
  lastOrder: string;
}

interface ProductFormState {
  id?: number;
  name: string;
  sku: string;
  category: string;
  price: string;
  stock: string;
  description: string;
  highlights: string;
  imageKey: string;
  imageUrl: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isActive: boolean;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: "",
  sku: "",
  category: "Snacks & Food",
  price: "",
  stock: "20",
  description: "",
  highlights: "",
  imageKey: "snacks",
  imageUrl: "",
  isFeatured: false,
  isBestSeller: false,
  isActive: true,
};

export const AdminPage: React.FC<AdminPageProps> = ({
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const [section, setSection] = useState<AdminSection>("overview");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // GrovaMart Store state
  const [storeStats, setStoreStats] = useState<StoreAdminStats | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [guestCustomers, setGuestCustomers] = useState<GuestCustomerSummary[]>([]);
  const [messages, setMessages] = useState<StoreContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<StoreNewsletterSubscriber[]>([]);

  // Search / filters
  const [productQuery, setProductQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("All");
  const [orderNotes, setOrderNotes] = useState<Record<number, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);

  // Product modal / editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<number | null>(null);

  // Category form state
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatImageKey, setNewCatImageKey] = useState("hero");
  const [savingCat, setSavingCat] = useState(false);

  // Campus Exchange (preserved StudoKart moderation)
  const [campusStats, setCampusStats] = useState<any>(null);
  const [campusUsers, setCampusUsers] = useState<User[]>([]);
  const [campusListings, setCampusListings] = useState<Product[]>([]);
  const [campusReports, setCampusReports] = useState<Report[]>([]);
  const [campusSubTab, setCampusSubTab] = useState<"users" | "listings" | "reports">("listings");

  const flash = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [
        stRes,
        prodRes,
        catRes,
        ordRes,
        custRes,
        msgRes,
        newsRes,
        cStats,
        cUsers,
        cListings,
        cReports,
      ] = await Promise.all([
        apiRequest<{ stats: StoreAdminStats }>("/store/admin/stats"),
        apiRequest<{ products: StoreProduct[] }>("/store/admin/products"),
        apiRequest<{ categories: StoreCategory[] }>("/store/admin/categories"),
        apiRequest<{ orders: StoreOrder[] }>("/store/admin/orders"),
        apiRequest<{ customers: CustomerSummary[]; guestCustomers: GuestCustomerSummary[] }>(
          "/store/admin/customers"
        ),
        apiRequest<{ messages: StoreContactMessage[] }>("/store/admin/messages"),
        apiRequest<{ subscribers: StoreNewsletterSubscriber[] }>("/store/admin/newsletter"),
        apiRequest<{ stats: any }>("/admin/stats"),
        apiRequest<{ users: User[] }>("/admin/users"),
        apiRequest<{ listings: Product[] }>("/admin/listings"),
        apiRequest<{ reports: Report[] }>("/admin/reports"),
      ]);

      setStoreStats(stRes.stats);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      setOrders(ordRes.orders || []);
      setCustomers(custRes.customers || []);
      setGuestCustomers(custRes.guestCustomers || []);
      setMessages(msgRes.messages || []);
      setSubscribers(newsRes.subscribers || []);
      setCampusStats(cStats.stats);
      setCampusUsers(cUsers.users || []);
      setCampusListings(cListings.listings || []);
      setCampusReports(cReports.reports || []);
    } catch (err: any) {
      flash("err", err.message || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.isAdmin) {
      loadAll();
    }
  }, [user?.isAdmin]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, productQuery]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === "All") return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const openAddProduct = () => {
    setForm({
      ...EMPTY_PRODUCT_FORM,
      category: categories[0]?.name || "Snacks & Food",
    });
    setImageFile(null);
    setEditorOpen(true);
  };

  const openEditProduct = (p: StoreProduct) => {
    setForm({
      id: p.id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      price: String(p.price),
      stock: String(p.stock),
      description: p.description,
      highlights: (p.highlights || []).join("\n"),
      imageKey: p.imageKey || "hero",
      imageUrl: p.imageUrl || "",
      isFeatured: Boolean(p.isFeatured),
      isBestSeller: Boolean(p.isBestSeller),
      isActive: p.isActive !== false,
    });
    setImageFile(null);
    setEditorOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("sku", form.sku.trim());
      fd.append("category", form.category);
      fd.append("price", form.price);
      fd.append("stock", form.stock);
      fd.append("description", form.description.trim());
      fd.append("highlights", form.highlights);
      fd.append("imageKey", form.imageKey);
      fd.append("isFeatured", form.isFeatured ? "true" : "false");
      fd.append("isBestSeller", form.isBestSeller ? "true" : "false");
      fd.append("isActive", form.isActive ? "true" : "false");
      if (imageFile) {
        fd.append("image", imageFile);
      } else if (form.imageUrl.trim()) {
        fd.append("imageUrl", form.imageUrl.trim());
      }

      if (form.id) {
        await apiRequest(`/store/admin/products/${form.id}`, {
          method: "PATCH",
          body: fd,
          isFormData: true,
        });
        flash("ok", "Product updated successfully.");
      } else {
        await apiRequest("/store/admin/products", {
          method: "POST",
          body: fd,
          isFormData: true,
        });
        flash("ok", "Product added to GrovaMart catalogue.");
      }
      setEditorOpen(false);
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not save product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await apiRequest(`/store/admin/products/${id}`, { method: "DELETE" });
      setConfirmDeleteProdId(null);
      flash("ok", "Product deleted.");
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Failed to delete product.");
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      const note = orderNotes[orderId]?.trim() || "";
      await apiRequest(`/store/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: { status, note },
      });
      setOrderNotes((prev) => ({ ...prev, [orderId]: "" }));
      flash("ok", `Order updated to ${status}.`);
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Failed to update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      await apiRequest("/store/admin/categories", {
        method: "POST",
        body: {
          name: newCatName.trim(),
          description: newCatDesc.trim(),
          imageKey: newCatImageKey,
        },
      });
      setNewCatName("");
      setNewCatDesc("");
      setNewCatImageKey("hero");
      flash("ok", "Category added.");
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not add category.");
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await apiRequest(`/store/admin/categories/${id}`, { method: "DELETE" });
      flash("ok", "Category removed.");
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not remove category.");
    }
  };

  const handleMarkMessage = async (id: number, status: "new" | "replied") => {
    try {
      await apiRequest(`/store/admin/messages/${id}`, {
        method: "PATCH",
        body: { status },
      });
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not update message.");
    }
  };

  // Campus moderation handlers
  const handleToggleBlockCampusUser = async (userId: number, currentBlocked?: boolean) => {
    try {
      await apiRequest(`/admin/users/${userId}/block`, {
        method: "PATCH",
        body: { blocked: !currentBlocked },
      });
      flash("ok", currentBlocked ? "Student unblocked." : "Student blocked.");
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not update student status.");
    }
  };

  const handleDeleteCampusListing = async (productId: number) => {
    try {
      await apiRequest(`/admin/listings/${productId}`, { method: "DELETE" });
      flash("ok", "Campus listing deleted.");
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not delete listing.");
    }
  };

  const handleResolveReport = async (reportId: number, status: "resolved" | "dismissed") => {
    try {
      await apiRequest(`/admin/reports/${reportId}/status`, {
        method: "PATCH",
        body: { status },
      });
      flash("ok", `Report marked ${status}.`);
      await loadAll();
    } catch (err: any) {
      flash("err", err.message || "Could not update report.");
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-2xl border border-[#e4e9e4] text-center space-y-4">
        <Shield className="w-10 h-10 text-[#15803d] mx-auto" strokeWidth={1.6} />
        <h1 className="text-xl font-bold text-[#111816]">Admin Access Required</h1>
        <p className="text-sm text-[#52605a] leading-relaxed">
          Sign in with the store owner Google account to manage GrovaMart products, orders,
          categories, customers, and Campus Exchange moderation.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setCurrentTab("login")}
            className="px-5 py-2.5 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("home")}
            className="px-5 py-2.5 bg-white border border-[#e4e9e4] hover:border-[#15803d] text-[#111816] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: `Products (${products.length})`, icon: Package },
    { id: "orders", label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: "categories", label: `Categories (${categories.length})`, icon: FolderTree },
    { id: "customers", label: `Customers (${customers.length + guestCustomers.length})`, icon: Users },
    { id: "inbox", label: `Inbox & Newsletter`, icon: Mail },
    { id: "campus", label: "Campus Exchange", icon: Shield },
  ];

  return (
    <div className="py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e4e9e4] pb-6">
        <div>
          <p className="text-xs font-medium text-[#15803d] mb-1">Store Management</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111816]">
            GrovaMart Admin Dashboard
          </h1>
          <p className="text-sm text-[#52605a] mt-1">
            Manage catalogue, stock, orders, categories, customers, and campus listings.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openAddProduct}
            className="px-4 py-2.5 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="px-4 py-2.5 bg-white border border-[#e4e9e4] hover:border-[#15803d] text-[#111816] text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border ${
            feedback.type === "ok"
              ? "bg-[#ecfdf3] border-[#bbf7d0] text-[#166534]"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Section Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#e4e9e4]">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3.5 py-2.5 text-sm font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-[#111816] text-white"
                  : "text-[#52605a] hover:bg-[#f7f9f7] hover:text-[#111816]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {section === "overview" && storeStats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Revenue", value: `₹${storeStats.totalRevenue.toLocaleString("en-IN")}`, sub: "Non-cancelled orders" },
              { label: "Total Orders", value: storeStats.totalOrders, sub: "Recorded in database" },
              { label: "Active Products", value: storeStats.activeProducts, sub: `${storeStats.totalProducts} total in catalogue` },
              { label: "Customers", value: storeStats.totalCustomers, sub: `${storeStats.newsletterCount} newsletter subscribers` },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 rounded-xl border border-[#e4e9e4] bg-white">
                <p className="text-xs font-medium text-[#52605a]">{kpi.label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-[#111816] mt-1 tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-xs text-[#52605a] mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-[#e4e9e4] bg-[#f7f9f7]">
              <p className="text-xs text-[#52605a]">Low Stock (1–10)</p>
              <p className="text-xl font-bold text-[#111816] tabular-nums mt-0.5">
                {storeStats.lowStockProducts}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#e4e9e4] bg-[#f7f9f7]">
              <p className="text-xs text-[#52605a]">Out of Stock</p>
              <p className="text-xl font-bold text-[#b91c1c] tabular-nums mt-0.5">
                {storeStats.outOfStockProducts}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#e4e9e4] bg-[#f7f9f7]">
              <p className="text-xs text-[#52605a]">Unread Messages</p>
              <p className="text-xl font-bold text-[#111816] tabular-nums mt-0.5">
                {storeStats.unreadMessages}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#e4e9e4] bg-[#f7f9f7]">
              <p className="text-xs text-[#52605a]">Campus Reports</p>
              <p className="text-xl font-bold text-[#111816] tabular-nums mt-0.5">
                {campusStats?.pendingReports ?? 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl border border-[#e4e9e4] bg-white space-y-4">
              <h2 className="text-base font-bold text-[#111816]">Orders by Status</h2>
              <div className="divide-y divide-[#e4e9e4]">
                {ORDER_STATUS_OPTIONS.map((st) => (
                  <div key={st} className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-[#52605a]">{st}</span>
                    <span className="font-semibold text-[#111816] tabular-nums">
                      {storeStats.ordersByStatus?.[st] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-xl border border-[#e4e9e4] bg-white space-y-4">
              <h2 className="text-base font-bold text-[#111816]">Revenue by Category</h2>
              {storeStats.revenueByCategory.length === 0 ? (
                <p className="text-sm text-[#52605a] py-8 text-center">
                  No orders yet. Sales by category will appear here automatically once real orders are placed.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-[#52605a] border-b border-[#e4e9e4]">
                      <tr>
                        <th className="py-2 font-medium">Category</th>
                        <th className="py-2 font-medium text-right">Units</th>
                        <th className="py-2 font-medium text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e4e9e4]">
                      {storeStats.revenueByCategory.map((row) => (
                        <tr key={row.category}>
                          <td className="py-2.5 text-[#111816]">{row.category}</td>
                          <td className="py-2.5 text-right tabular-nums text-[#52605a]">
                            {row.units}
                          </td>
                          <td className="py-2.5 text-right tabular-nums font-semibold text-[#111816]">
                            ₹{row.revenue.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {section === "products" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="w-4 h-4 text-[#52605a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search by name, SKU, or category..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
            <p className="text-xs text-[#52605a] tabular-nums">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          <div className="border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f9f7] text-xs font-medium text-[#52605a] border-b border-[#e4e9e4]">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5 text-right">Price</th>
                    <th className="p-3.5 text-right">Stock</th>
                    <th className="p-3.5">Flags</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4e9e4]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#f7f9f7]/60">
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveStoreProductImage(p.imageUrl, p.imageKey)}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover bg-[#f7f9f7] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111816] truncate max-w-[220px]">
                              {p.name}
                            </p>
                            <p className="text-xs text-[#52605a]">
                              {p.isActive === false ? "Hidden" : "Visible"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-xs text-[#52605a]">{p.sku}</td>
                      <td className="p-3.5 text-[#52605a] whitespace-nowrap">{p.category}</td>
                      <td className="p-3.5 text-right font-semibold tabular-nums text-[#111816]">
                        ₹{p.price.toLocaleString("en-IN")}
                      </td>
                      <td
                        className={`p-3.5 text-right font-semibold tabular-nums ${
                          p.stock === 0
                            ? "text-[#b91c1c]"
                            : p.stock <= 10
                            ? "text-amber-700"
                            : "text-[#15803d]"
                        }`}
                      >
                        {p.stock}
                      </td>
                      <td className="p-3.5 text-xs text-[#52605a] whitespace-nowrap">
                        {[p.isFeatured ? "Featured" : "", p.isBestSeller ? "Best Seller" : ""]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-2 text-[#52605a] hover:text-[#15803d] hover:bg-[#f7f9f7] rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmDeleteProdId === p.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="px-2.5 py-1 bg-[#b91c1c] text-white text-xs font-medium rounded-md cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(null)}
                                className="px-2 py-1 text-xs text-[#52605a] hover:text-[#111816] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProdId(p.id)}
                              aria-label={`Delete ${p.name}`}
                              className="p-2 text-[#52605a] hover:text-[#b91c1c] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {section === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...ORDER_STATUS_OPTIONS].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  orderStatusFilter === st
                    ? "bg-[#15803d] text-white border-[#15803d]"
                    : "bg-white text-[#52605a] border-[#e4e9e4] hover:border-[#15803d]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center border border-[#e4e9e4] rounded-xl bg-white">
              <ShoppingBag className="w-8 h-8 text-[#98a89a] mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm font-medium text-[#111816]">No orders match this filter.</p>
              <p className="text-xs text-[#52605a] mt-1">
                Real orders placed through Checkout will appear here with full status controls.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-5 rounded-xl border border-[#e4e9e4] bg-white space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#e4e9e4] pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono font-bold text-[#111816]">
                          {order.orderNumber}
                        </span>
                        <span className="text-[#52605a]">·</span>
                        <span className="font-semibold text-[#15803d]">{order.status}</span>
                        <span className="text-[#52605a]">·</span>
                        <span className="text-xs text-[#52605a]">
                          {order.paymentMethod} ({order.paymentStatus.replace(/_/g, " ")})
                        </span>
                      </div>
                      <p className="text-xs text-[#52605a]">
                        {new Date(order.createdAt).toLocaleString("en-IN")} · {order.customerName} ({order.phone})
                      </p>
                      <p className="text-xs text-[#52605a]">
                        {order.address}, {order.city} — {order.pincode}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-lg font-bold text-[#111816] tabular-nums">
                        ₹{order.total.toLocaleString("en-IN")}
                      </p>
                      <p className="text-xs text-[#52605a] tabular-nums">
                        Subtotal ₹{order.subtotal.toLocaleString("en-IN")} · Delivery{" "}
                        {order.deliveryCharge === 0 ? "Free" : `₹${order.deliveryCharge}`}
                        {order.discount > 0 ? ` · Discount −₹${order.discount}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-[#52605a] space-y-1">
                    {order.items.map((item) => (
                      <div key={`${order.id}-${item.productId}`} className="flex justify-between">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span className="tabular-nums text-[#111816]">
                          ₹{item.lineTotal.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#e4e9e4]">
                    <input
                      type="text"
                      value={orderNotes[order.id] || ""}
                      onChange={(e) =>
                        setOrderNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Optional tracking note (e.g., Dispatched via Law Gate hub)"
                      className="flex-1 px-3 py-2 text-xs border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                    />
                    <select
                      value={order.status}
                      disabled={updatingOrderId === order.id}
                      onChange={(e) =>
                        handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className="px-3 py-2 text-xs font-medium bg-white border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d] cursor-pointer"
                    >
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES */}
      {section === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 p-6 rounded-xl border border-[#e4e9e4] bg-white space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-[#111816]">Add Category</h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">Category Name</label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g., Stationery"
                className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">Description</label>
              <textarea
                rows={3}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category summary"
                className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">Cover Image Preset</label>
              <select
                value={newCatImageKey}
                onChange={(e) => setNewCatImageKey(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              >
                {IMAGE_PRESETS.map((preset) => (
                  <option key={preset.key} value={preset.key}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={savingCat}
              className="w-full py-2.5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {savingCat ? "Adding..." : "Create Category"}
            </button>
          </form>

          <div className="lg:col-span-8 border border-[#e4e9e4] rounded-xl bg-white overflow-hidden h-fit">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f7f9f7] text-xs font-medium text-[#52605a] border-b border-[#e4e9e4]">
                <tr>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5 text-right">Products</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4e9e4]">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="p-3.5 font-semibold text-[#111816] whitespace-nowrap">
                      {cat.name}
                    </td>
                    <td className="p-3.5 text-xs text-[#52605a]">{cat.description}</td>
                    <td className="p-3.5 text-right tabular-nums text-[#111816]">
                      {cat.productCount ?? 0}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        aria-label={`Remove ${cat.name}`}
                        className="p-2 text-[#52605a] hover:text-[#b91c1c] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {section === "customers" && (
        <div className="space-y-8">
          <div className="border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e4e9e4] bg-[#f7f9f7]">
              <h2 className="text-sm font-bold text-[#111816]">
                Registered Customers ({customers.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[#52605a] border-b border-[#e4e9e4]">
                  <tr>
                    <th className="p-3.5 font-medium">Name</th>
                    <th className="p-3.5 font-medium">Contact</th>
                    <th className="p-3.5 font-medium">Campus / Hostel</th>
                    <th className="p-3.5 font-medium text-right">Orders</th>
                    <th className="p-3.5 font-medium text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e4e9e4]">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3.5">
                        <p className="font-semibold text-[#111816]">{c.name}</p>
                        <p className="text-xs text-[#52605a]">
                          {c.isAdmin ? "Admin" : c.isBlocked ? "Blocked" : "Customer"}
                        </p>
                      </td>
                      <td className="p-3.5 text-xs text-[#52605a]">
                        <p>{c.email}</p>
                        {c.phone && <p>{c.phone}</p>}
                      </td>
                      <td className="p-3.5 text-xs text-[#52605a]">
                        {c.hostel} · {c.campus}
                      </td>
                      <td className="p-3.5 text-right tabular-nums text-[#111816]">
                        {c.orderCount}
                      </td>
                      <td className="p-3.5 text-right tabular-nums font-semibold text-[#111816]">
                        ₹{c.totalSpent.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e4e9e4] bg-[#f7f9f7]">
              <h2 className="text-sm font-bold text-[#111816]">
                Guest Checkouts ({guestCustomers.length})
              </h2>
            </div>
            {guestCustomers.length === 0 ? (
              <p className="p-8 text-sm text-[#52605a] text-center">No guest orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-[#52605a] border-b border-[#e4e9e4]">
                    <tr>
                      <th className="p-3.5 font-medium">Name</th>
                      <th className="p-3.5 font-medium">Phone</th>
                      <th className="p-3.5 font-medium">City</th>
                      <th className="p-3.5 font-medium text-right">Orders</th>
                      <th className="p-3.5 font-medium text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e9e4]">
                    {guestCustomers.map((g) => (
                      <tr key={g.phone}>
                        <td className="p-3.5 font-semibold text-[#111816]">{g.name}</td>
                        <td className="p-3.5 text-xs text-[#52605a] tabular-nums">{g.phone}</td>
                        <td className="p-3.5 text-xs text-[#52605a]">{g.city}</td>
                        <td className="p-3.5 text-right tabular-nums text-[#111816]">
                          {g.orderCount}
                        </td>
                        <td className="p-3.5 text-right tabular-nums font-semibold text-[#111816]">
                          ₹{g.totalSpent.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* INBOX & NEWSLETTER */}
      {section === "inbox" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e4e9e4] bg-[#f7f9f7]">
              <h2 className="text-sm font-bold text-[#111816]">
                Contact Messages ({messages.length})
              </h2>
            </div>
            {messages.length === 0 ? (
              <p className="p-8 text-sm text-[#52605a] text-center">No customer inquiries yet.</p>
            ) : (
              <div className="divide-y divide-[#e4e9e4]">
                {messages.map((m) => (
                  <div key={m.id} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#111816]">{m.subject}</p>
                        <p className="text-xs text-[#52605a]">
                          {m.name} · {m.email}
                          {m.phone ? ` · ${m.phone}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleMarkMessage(m.id, m.status === "replied" ? "new" : "replied")
                        }
                        className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          m.status === "replied"
                            ? "bg-[#ecfdf3] border-[#bbf7d0] text-[#166534]"
                            : "bg-white border-[#e4e9e4] text-[#111816] hover:border-[#15803d]"
                        }`}
                      >
                        {m.status === "replied" ? "Replied" : "Mark Replied"}
                      </button>
                    </div>
                    <p className="text-sm text-[#111816] leading-relaxed">{m.message}</p>
                    <p className="text-xs text-[#52605a]">
                      {new Date(m.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 border border-[#e4e9e4] rounded-xl bg-white overflow-hidden h-fit">
            <div className="px-5 py-4 border-b border-[#e4e9e4] bg-[#f7f9f7]">
              <h2 className="text-sm font-bold text-[#111816]">
                Newsletter ({subscribers.length})
              </h2>
            </div>
            {subscribers.length === 0 ? (
              <p className="p-8 text-sm text-[#52605a] text-center">No subscribers yet.</p>
            ) : (
              <ul className="divide-y divide-[#e4e9e4] text-sm">
                {subscribers.map((s) => (
                  <li key={s.id} className="px-5 py-3">
                    <p className="text-[#111816] truncate">{s.email}</p>
                    <p className="text-xs text-[#52605a]">
                      {new Date(s.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* PRESERVED CAMPUS EXCHANGE MODERATION */}
      {section === "campus" && (
        <div className="space-y-4">
          {campusStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-[#e4e9e4] bg-white">
                <p className="text-xs text-[#52605a]">Students</p>
                <p className="text-xl font-bold tabular-nums text-[#111816]">
                  {campusStats.totalUsers}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#e4e9e4] bg-white">
                <p className="text-xs text-[#52605a]">Campus Listings</p>
                <p className="text-xl font-bold tabular-nums text-[#111816]">
                  {campusStats.totalProducts}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#e4e9e4] bg-white">
                <p className="text-xs text-[#52605a]">Active Listings</p>
                <p className="text-xl font-bold tabular-nums text-[#15803d]">
                  {campusStats.activeProducts}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#e4e9e4] bg-white">
                <p className="text-xs text-[#52605a]">Pending Reports</p>
                <p className="text-xl font-bold tabular-nums text-[#b91c1c]">
                  {campusStats.pendingReports}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            {(["listings", "users", "reports"] as const).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setCampusSubTab(sub)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border capitalize cursor-pointer ${
                  campusSubTab === sub
                    ? "bg-[#15803d] text-white border-[#15803d]"
                    : "bg-white text-[#52605a] border-[#e4e9e4]"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          {campusSubTab === "listings" && (
            <div className="border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#f7f9f7] text-xs font-medium text-[#52605a] border-b border-[#e4e9e4]">
                    <tr>
                      <th className="p-3.5">Listing</th>
                      <th className="p-3.5">Seller</th>
                      <th className="p-3.5 text-right">Price</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e9e4]">
                    {campusListings.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={resolveImageUrl(p.image)}
                              alt={p.name}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                              }}
                              className="w-10 h-10 rounded-lg object-cover bg-[#f7f9f7]"
                            />
                            <div>
                              <p className="font-semibold text-[#111816]">{p.name}</p>
                              <p className="text-xs text-[#52605a]">
                                {p.category} · {p.condition}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 text-xs text-[#52605a]">{p.seller.name}</td>
                        <td className="p-3.5 text-right tabular-nums font-semibold">₹{p.price}</td>
                        <td className="p-3.5 text-xs uppercase text-[#52605a]">{p.status}</td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(p.id)}
                            aria-label="View listing"
                            className="p-2 text-[#52605a] hover:text-[#15803d] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCampusListing(p.id)}
                            aria-label="Delete listing"
                            className="p-2 text-[#52605a] hover:text-[#b91c1c] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {campusSubTab === "users" && (
            <div className="border border-[#e4e9e4] rounded-xl bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#f7f9f7] text-xs font-medium text-[#52605a] border-b border-[#e4e9e4]">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Hostel</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4e9e4]">
                    {campusUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="p-3.5">
                          <p className="font-semibold text-[#111816]">{u.name}</p>
                          <p className="text-xs text-[#52605a]">{u.email}</p>
                        </td>
                        <td className="p-3.5 text-xs text-[#52605a]">{u.hostel}</td>
                        <td className="p-3.5 text-xs uppercase text-[#52605a]">{u.role}</td>
                        <td className="p-3.5 text-xs font-medium">
                          {u.blocked ? (
                            <span className="text-[#b91c1c]">Blocked</span>
                          ) : (
                            <span className="text-[#15803d]">Active</span>
                          )}
                        </td>
                        <td className="p-3.5 text-right">
                          {!u.isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleToggleBlockCampusUser(u.id, u.blocked)}
                              className="px-3 py-1 text-xs font-medium border border-[#e4e9e4] rounded-lg hover:border-[#15803d] cursor-pointer"
                            >
                              {u.blocked ? "Unblock" : "Block"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {campusSubTab === "reports" && (
            <div className="border border-[#e4e9e4] rounded-xl bg-white divide-y divide-[#e4e9e4]">
              {campusReports.length === 0 ? (
                <p className="p-10 text-sm text-[#52605a] text-center">No campus reports submitted.</p>
              ) : (
                campusReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#111816] flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#b91c1c]" />
                        <span>{rep.reason}</span>
                        <span className="text-xs font-normal text-[#52605a]">
                          · {rep.targetType} #{rep.targetId} · {rep.status}
                        </span>
                      </p>
                      <p className="text-xs text-[#52605a]">
                        {rep.details || "No details provided."}
                      </p>
                    </div>
                    {rep.status === "pending" && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.id, "resolved")}
                          className="px-3 py-1.5 bg-[#15803d] text-white text-xs font-medium rounded-lg cursor-pointer"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.id, "dismissed")}
                          className="px-3 py-1.5 border border-[#e4e9e4] text-xs font-medium rounded-lg cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* PRODUCT ADD / EDIT MODAL */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? "Edit product" : "Add product"}
        >
          <div
            className="absolute inset-0 bg-[#111816]/45"
            onClick={() => setEditorOpen(false)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e4e9e4] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e4e9e4] pb-4">
              <h2 className="text-lg font-bold text-[#111816]">
                {form.id ? "Edit Product" : "Add New Product"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="p-2 text-[#52605a] hover:bg-[#f7f9f7] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52605a] block">Product Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52605a] block">SKU</label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="Auto-generated if blank"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52605a] block">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  {!categories.some((c) => c.name === form.category) && (
                    <option value={form.category}>{form.category}</option>
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#52605a] block">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#52605a] block">Stock *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">Description *</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">
                Highlights (one per line)
              </label>
              <textarea
                rows={2}
                value={form.highlights}
                onChange={(e) => setForm({ ...form, highlights: e.target.value })}
                placeholder="Fast Phagwara delivery&#10;Verified quality"
                className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52605a] block">
                  Upload Product Image (PNG/JPG/WebP, max 5MB)
                </label>
                <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-[#e4e9e4] hover:border-[#15803d] rounded-lg text-xs text-[#52605a] cursor-pointer">
                  <Upload className="w-4 h-4 text-[#15803d]" />
                  <span className="truncate">
                    {imageFile ? imageFile.name : "Choose image file..."}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#52605a] block">
                  Or Default Image Preset
                </label>
                <select
                  value={form.imageKey}
                  onChange={(e) => setForm({ ...form, imageKey: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#52605a] block">
                Or External Image URL (optional)
              </label>
              <input
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1 text-sm text-[#111816]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="accent-[#15803d]"
                />
                <span>Featured Product</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isBestSeller}
                  onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  className="accent-[#15803d]"
                />
                <span>Best Seller</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[#15803d]"
                />
                <span>Visible in Store</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#e4e9e4]">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 text-sm font-medium text-[#52605a] hover:text-[#111816] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-2.5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {savingProduct ? "Saving..." : form.id ? "Save Changes" : "Add Product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
