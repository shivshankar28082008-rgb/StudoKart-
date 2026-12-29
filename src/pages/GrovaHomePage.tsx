import React, { useEffect, useState } from "react";
import { ArrowRight, Truck, ShieldCheck, IndianRupee, Clock } from "lucide-react";
import { StoreCategory, StoreProduct } from "../types";
import { apiRequest } from "../services/api";
import { useCart } from "../context/CartContext";
import { GrovaProductCard } from "../components/GrovaProductCard";
import { STORE_HERO_IMAGE, getCategoryImage } from "../lib/storeImages";

interface GrovaHomePageProps {
  onSelectProduct: (product: StoreProduct) => void;
  onBuyNow: (product: StoreProduct, quantity: number) => void;
  setCurrentTab: (tab: string, param?: string) => void;
}

export const GrovaHomePage: React.FC<GrovaHomePageProps> = ({
  onSelectProduct,
  onBuyNow,
  setCurrentTab,
}) => {
  const { applyCoupon, openDrawer } = useCart();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const loadStore = async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodRes, catRes] = await Promise.all([
          apiRequest<{ products: StoreProduct[] }>("/store/products"),
          apiRequest<{ categories: StoreCategory[] }>("/store/categories"),
        ]);
        if (!active) return;
        setProducts(prodRes.products || []);
        setCategories(catRes.categories || []);
      } catch (err: any) {
        if (!active) return;
        setError(err.message || "Unable to load GrovaMart catalogue right now.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadStore();
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 6);
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 6);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    setNewsletterStatus(null);
    try {
      const res = await apiRequest<{ message: string }>("/store/newsletter", {
        method: "POST",
        body: { email: newsletterEmail.trim() },
      });
      setNewsletterStatus(res.message);
      setNewsletterEmail("");
    } catch (err: any) {
      setNewsletterStatus(err.message || "Could not subscribe. Please try again.");
    } finally {
      setNewsletterBusy(false);
    }
  };

  return (
    <div className="space-y-20 py-4">
      {/* 1. Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pt-2">
        <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
          <div className="text-xs font-medium text-[#15803d] tracking-wide">
            LPU Campus &amp; Phagwara, Punjab
          </div>
          <h1
            className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#111816] leading-[1.08]"
            style={{ textWrap: "balance" }}
          >
            Everything You Need, All in One Place.
          </h1>
          <p className="text-base text-[#52605a] leading-relaxed max-w-md">
            Your Everyday Needs, Delivered Smarter. Order late-night snacks, daily tech,
            gaming setups, and home appliances built for students, hostels, PGs, and families.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setCurrentTab("shop")}
              className="px-6 py-3 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab("categories")}
              className="px-6 py-3 bg-white hover:bg-[#f7f9f7] text-[#111816] border border-[#e4e9e4] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Explore Products
            </button>
          </div>
          <div className="pt-2 flex items-center gap-3 text-xs text-[#52605a]">
            <span>Free delivery above ₹499</span>
            <span aria-hidden="true">·</span>
            <span>Code LPU10 for 10% off</span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-[#f7f9f7] border border-[#e4e9e4]">
            <img
              src={STORE_HERO_IMAGE}
              alt="GrovaMart everyday student essentials including smartwatch, wireless earbuds, power bank, coffee mug, and snacks"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Benefits Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#e4e9e4] py-8">
        {[
          {
            icon: Truck,
            title: "Phagwara & Hostel Delivery",
            desc: "Fast doorstep delivery across LPU gates, PGs, and nearby areas.",
          },
          {
            icon: IndianRupee,
            title: "Transparent INR Pricing",
            desc: "Everyday snacks from ₹5 and verified value bundles without hidden fees.",
          },
          {
            icon: ShieldCheck,
            title: "Cash on Delivery & UPI",
            desc: "Pay easily in cash on delivery or coordinate verified UPI payment.",
          },
          {
            icon: Clock,
            title: "Live Order Tracking",
            desc: "Follow every update from Order Placed to Delivered using your Order ID.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="space-y-1.5">
            <Icon className="w-5 h-5 text-[#15803d]" strokeWidth={1.75} />
            <h3 className="text-sm font-semibold text-[#111816]">{title}</h3>
            <p className="text-sm text-[#52605a] leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* 2. Featured Products */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#15803d] mb-1">Curated selection</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111816]">
              Featured Products
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab("shop")}
            className="text-sm font-semibold text-[#15803d] hover:text-[#166534] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>View all {products.length} products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-96 rounded-xl bg-[#f7f9f7] border border-[#e4e9e4] animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center rounded-xl border border-[#e4e9e4] bg-[#f7f9f7]">
            <p className="text-sm text-[#b91c1c] font-medium">{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <GrovaProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Popular Categories */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#15803d] mb-1">Browse by aisle</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111816]">
              Popular Categories
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab("categories")}
            className="text-sm font-semibold text-[#15803d] hover:text-[#166534] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>All categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {categories.slice(0, 7).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCurrentTab("shop", `cat:${cat.name}`)}
              className="group text-left rounded-xl overflow-hidden border border-[#e4e9e4] bg-white hover:border-[#15803d] transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#f7f9f7]">
                <img
                  src={getCategoryImage(cat.name)}
                  alt={cat.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-[#111816] group-hover:text-[#15803d] transition-colors truncate">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#52605a] mt-0.5 tabular-nums">
                  {cat.productCount ?? 0} products
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Special Offer Banner */}
      <section className="rounded-2xl bg-[#111816] text-white px-6 py-10 sm:px-12 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="space-y-3 max-w-xl">
          <p className="text-xs font-medium text-[#86efac]">Student &amp; Hostel Offer</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ textWrap: "balance" }}>
            Save 10% on orders above ₹499 with code LPU10.
          </h2>
          <p className="text-sm text-white/75 leading-relaxed">
            Pair snacks, earbuds, power banks, or room appliances and enjoy free local delivery
            across Phagwara. Maximum discount ₹500 per order.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              applyCoupon("LPU10");
              openDrawer();
            }}
            className="px-6 py-3 bg-[#15803d] hover:bg-[#16a34a] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Apply LPU10
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("shop", "cat:Premium Combos")}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            View Combos
          </button>
        </div>
      </section>

      {/* 4. Best-Selling Products */}
      {!loading && bestSellers.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#15803d] mb-1">Everyday favourites</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111816]">
                Best-Selling Products
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCurrentTab("shop")}
              className="text-sm font-semibold text-[#15803d] hover:text-[#166534] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>Shop full catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bestSellers.map((product) => (
              <GrovaProductCard
                key={product.id}
                product={product}
                onSelect={onSelectProduct}
                onBuyNow={onBuyNow}
              />
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="border border-[#e4e9e4] rounded-2xl bg-[#f7f9f7] px-6 py-10 sm:px-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-md space-y-1.5">
          <h2 className="text-xl font-bold text-[#111816]">
            Stay updated on GrovaMart drops
          </h2>
          <p className="text-sm text-[#52605a]">
            Get notified when new hostel combos, study tech, and Phagwara offers go live.
          </p>
        </div>
        <form onSubmit={handleNewsletter} className="w-full max-w-md space-y-2">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-2.5 bg-white border border-[#e4e9e4] rounded-lg text-sm focus:outline-none focus:border-[#15803d]"
            />
            <button
              type="submit"
              disabled={newsletterBusy}
              className="px-6 py-2.5 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {newsletterBusy ? "Subscribing..." : "Subscribe"}
            </button>
          </div>
          {newsletterStatus && (
            <p className="text-xs font-medium text-[#15803d]">{newsletterStatus}</p>
          )}
        </form>
      </section>
    </div>
  );
};
