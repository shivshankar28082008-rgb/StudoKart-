import React, { useEffect, useState } from "react";
import { Product } from "../types";
import { apiRequest } from "../services/api";
import { ProductCard } from "../components/ProductCard";
import { BuyRequestModal } from "../components/BuyRequestModal";
import { Search, PlusCircle, ArrowRight, ShieldCheck, MessageSquare, Handshake } from "lucide-react";

interface HomePageProps {
  onSelectProduct: (id: number) => void;
  setCurrentTab: (tab: string, param?: string) => void;
}

const CATEGORIES = [
  { name: "Books", icon: "📚" },
  { name: "Electronics", icon: "🔌" },
  { name: "Furniture", icon: "🪑" },
  { name: "Cycles", icon: "🚲" },
  { name: "Hostel Essentials", icon: "🏠" },
  { name: "Clothing", icon: "👕" },
  { name: "Bags", icon: "🎒" },
  { name: "Kitchen Items", icon: "🍳" },
  { name: "Stationery", icon: "📝" },
  { name: "Others", icon: "📦" },
];

export const HomePage: React.FC<HomePageProps> = ({
  onSelectProduct,
  setCurrentTab,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProductForBuy, setSelectedProductForBuy] = useState<Product | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await apiRequest<{ products: Product[] }>("/products?pageSize=12&status=active");
      setProducts((data.products || []).filter((p) => p.status === "active"));
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setCurrentTab("browse", searchQuery.trim());
    } else {
      setCurrentTab("browse");
    }
  };

  const activeProducts = products.filter((p) => p.status === "active");
  const recentProducts = activeProducts.slice(0, 4);
  const popularProducts = [...activeProducts].sort((a, b) => b.price - a.price).slice(0, 4);

  return (
    <div className="space-y-16 py-6">
      {/* Hero Section */}
      <section className="relative rounded-3xl bg-linear-to-br from-[#7752fe]/10 via-[#faf8ff] to-white border border-[#e8e3fc] p-6 sm:p-10 lg:p-14 overflow-hidden shadow-xs">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#7752fe]/10 text-[#7752fe] text-xs font-black tracking-wide uppercase mb-6">
            ✨ Built for College Students
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight mb-4">
            Buy &amp; Sell Within Your <span className="text-[#7752fe]">Campus</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
            StudoKart brings college students together to trade textbooks, calculators, furniture, cycles, hostel essentials, and gadgets safely in-person. No expensive commissions, no middlemen.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-lg shadow-[#7752fe]/5 mb-6">
            <Search className="w-5 h-5 text-slate-400 ml-2 shrink-0" />
            <input
              id="hero-search-input"
              type="text"
              placeholder="Search books, cycles, tables, kettles, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              id="hero-search-submit-btn"
              type="submit"
              className="px-5 py-2.5 bg-[#7752fe] hover:bg-[#633eed] text-white font-bold text-xs rounded-xl shadow-md shadow-[#7752fe]/20 transition cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Quick Action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              id="hero-browse-btn"
              onClick={() => setCurrentTab("browse")}
              className="px-5 py-3 bg-[#7752fe] hover:bg-[#633eed] text-white font-bold text-sm rounded-xl shadow-md shadow-[#7752fe]/25 flex items-center gap-2 transition cursor-pointer"
            >
              <span>Explore Marketplace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              id="hero-sell-btn"
              onClick={() => setCurrentTab("sell")}
              className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl border border-slate-200 shadow-xs flex items-center gap-2 transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#7752fe]" />
              <span>List an Item</span>
            </button>
          </div>
        </div>

        {/* Hero Visual Stack */}
        <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 w-80">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-5 border border-slate-200 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold text-slate-900">Campus Marketplace</span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>

            {recentProducts.length > 0 ? (
              <div className="space-y-2">
                {recentProducts.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectProduct(item.id)}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-[#faf8ff] border border-slate-100 transition cursor-pointer"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-[#7752fe]/10 text-[#7752fe] flex items-center justify-center text-base font-bold shrink-0">
                        📦
                      </div>
                    )}
                    <div className="text-xs min-w-0 flex-1">
                      <strong className="block text-slate-800 truncate font-bold">{item.name}</strong>
                      <span className="text-[#7752fe] font-bold">₹{item.price.toLocaleString()}</span>
                      {item.location && <span className="text-slate-400 text-[11px]"> • {item.location}</span>}
                    </div>
                  </div>
                ))}
                <div className="text-[11px] text-slate-500 text-center font-medium pt-1">
                  ✨ Verified Student-to-Student Deals
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-1 text-center">
                <div className="p-3 rounded-xl bg-[#7752fe]/5 border border-[#7752fe]/15 text-left space-y-1.5">
                  <div className="text-xs font-bold text-[#7752fe] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#7752fe]" />
                    <span>100% Student Verified</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Direct peer-to-peer exchanges inside host campus &amp; hostels. Zero commissions, zero middlemen.
                  </p>
                </div>
                <button
                  onClick={() => setCurrentTab("sell")}
                  className="w-full py-2 bg-[#7752fe] hover:bg-[#633eed] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                >
                  Post First Campus Listing
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold text-[#7752fe] uppercase tracking-wider">
              Explore by Need
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Browse Categories
            </h2>
          </div>
          <button
            onClick={() => setCurrentTab("browse")}
            className="text-xs font-bold text-[#7752fe] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              id={`cat-card-${cat.name}`}
              onClick={() => setCurrentTab("browse", `cat:${cat.name}`)}
              className="p-4 bg-white hover:bg-[#faf8ff] rounded-2xl border border-[#e8e3fc] hover:border-[#7752fe]/40 shadow-xs hover:shadow-md transition text-center flex flex-col items-center justify-center gap-2 group cursor-pointer"
            >
              <span className="text-3xl group-hover:scale-110 transition-transform">
                {cat.icon}
              </span>
              <span className="font-bold text-xs sm:text-sm text-slate-800 group-hover:text-[#7752fe] transition">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Listed Section */}
      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
              Fresh Deals
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Recently Listed
            </h2>
          </div>
          <button
            onClick={() => setCurrentTab("browse")}
            className="text-xs font-bold text-[#7752fe] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>See more</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm">Loading recent campus deals...</div>
        ) : recentProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onSelect={onSelectProduct}
                onRequestBuy={setSelectedProductForBuy}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
            <p className="font-medium text-slate-700">No active listings posted yet.</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Got textbooks, notes, electronics, or hostel essentials you no longer need? List them for campus batchmates!
            </p>
            <button
              onClick={() => setCurrentTab("sell")}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>List an Item</span>
            </button>
          </div>
        )}
      </section>

      {/* Popular Items Section */}
      <section>
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
              Trending
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Popular on Campus
            </h2>
          </div>
          <button
            onClick={() => setCurrentTab("browse")}
            className="text-xs font-bold text-[#7752fe] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Explore all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm">Loading popular deals...</div>
        ) : popularProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onSelect={onSelectProduct}
                onRequestBuy={setSelectedProductForBuy}
              />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm space-y-3">
            <p className="font-medium text-slate-700">Marketplace is ready for campus listings.</p>
            <button
              onClick={() => setCurrentTab("sell")}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Post a Deal</span>
            </button>
          </div>
        )}
      </section>

      {/* How StudoKart Works */}
      <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-bold text-[#926dff] uppercase tracking-wider">
            Safe &amp; Frictionless
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
            How StudoKart Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            No shipping fees, no waiting. Simple 3-step peer exchange right on your campus.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#7752fe]/20 text-[#926dff] flex items-center justify-center font-black text-lg">
              1
            </div>
            <h3 className="font-bold text-base text-white">Find or List an Item</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Browse textbooks, calculators, furniture or hostel gear posted by fellow students in your hostel/campus.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-black text-lg">
              2
            </div>
            <h3 className="font-bold text-base text-white">Send Buy Request &amp; Chat</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Send a request with your proposed offer. When accepted, chat inside StudoKart to fix a meetup spot.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-lg">
              3
            </div>
            <h3 className="font-bold text-base text-white">Meetup &amp; Pay via UPI/Cash</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Inspect the item in person at the library or canteen, pay via UPI/Cash, and leave a verified review.
            </p>
          </div>
        </div>
      </section>

      {/* Buy Request Modal */}
      {selectedProductForBuy && (
        <BuyRequestModal
          product={selectedProductForBuy}
          isOpen={!!selectedProductForBuy}
          onClose={() => setSelectedProductForBuy(null)}
          onSuccess={() => {
            setCurrentTab("purchases");
          }}
        />
      )}
    </div>
  );
};
