import React, { useEffect, useState, useMemo } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { StoreCategory, StoreProduct } from "../types";
import { apiRequest } from "../services/api";
import { GrovaProductCard } from "../components/GrovaProductCard";

interface ShopPageProps {
  initialParam?: string;
  onSelectProduct: (product: StoreProduct) => void;
  onBuyNow: (product: StoreProduct, quantity: number) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  initialParam = "",
  onSelectProduct,
  onBuyNow,
}) => {
  const initialCategory = initialParam.startsWith("cat:")
    ? initialParam.slice(4)
    : "All";
  const initialQuery = initialParam.startsWith("cat:") ? "" : initialParam;

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState("default");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>("");

  useEffect(() => {
    if (initialParam.startsWith("cat:")) {
      setActiveCategory(initialParam.slice(4));
      setSearch("");
    } else {
      setSearch(initialParam);
      if (initialParam === "") setActiveCategory("All");
    }
  }, [initialParam]);

  useEffect(() => {
    let active = true;
    const load = async () => {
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
        setError(err.message || "Failed to load products.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    let list = [...products];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }
    if (activeCategory !== "All") {
      list = list.filter(
        (p) => p.category.toLowerCase() === activeCategory.toLowerCase()
      );
    }
    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }
    const maxP = Number(maxPrice);
    if (maxPrice !== "" && !Number.isNaN(maxP) && maxP > 0) {
      list = list.filter((p) => p.price <= maxP);
    }
    if (sortBy === "price_asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === "name_asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, search, activeCategory, inStockOnly, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearch("");
    setActiveCategory("All");
    setSortBy("default");
    setInStockOnly(false);
    setMaxPrice("");
  };

  return (
    <div className="py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e4e9e4] pb-6">
        <div>
          <p className="text-xs font-medium text-[#15803d] mb-1">GrovaMart Catalogue</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#111816]">
            {activeCategory === "All" ? "All Products" : activeCategory}
          </h1>
          <p className="text-sm text-[#52605a] mt-1 tabular-nums">
            Showing {filtered.length} of {products.length} items
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#52605a] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52605a] hover:text-[#111816] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory("All")}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeCategory === "All"
              ? "bg-[#15803d] text-white"
              : "bg-[#f7f9f7] text-[#52605a] hover:text-[#111816] border border-[#e4e9e4]"
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.name)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeCategory.toLowerCase() === cat.name.toLowerCase()
                ? "bg-[#15803d] text-white"
                : "bg-[#f7f9f7] text-[#52605a] hover:text-[#111816] border border-[#e4e9e4]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Secondary Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[#f7f9f7] border border-[#e4e9e4]">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#111816]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#52605a]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </span>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#15803d] w-4 h-4 rounded"
            />
            <span>In stock only</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[#52605a]">Max ₹</span>
            <input
              type="number"
              min="5"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="w-24 px-2.5 py-1.5 bg-white border border-[#e4e9e4] rounded-lg text-xs tabular-nums focus:outline-none focus:border-[#15803d]"
            />
          </div>
          {(search || activeCategory !== "All" || inStockOnly || maxPrice || sortBy !== "default") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#15803d] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort products"
          className="px-3 py-1.5 bg-white border border-[#e4e9e4] rounded-lg text-xs font-medium text-[#111816] focus:outline-none focus:border-[#15803d]"
        >
          <option value="default">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-96 rounded-xl bg-[#f7f9f7] border border-[#e4e9e4] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="p-10 text-center rounded-xl border border-[#e4e9e4] bg-[#f7f9f7] space-y-2">
          <p className="text-sm font-medium text-[#b91c1c]">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-14 text-center rounded-xl border border-[#e4e9e4] bg-[#f7f9f7] space-y-3">
          <h3 className="text-lg font-semibold text-[#111816]">No matching products found</h3>
          <p className="text-sm text-[#52605a]">
            Try clearing your filters or searching with a different keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-5 py-2.5 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <GrovaProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
              onBuyNow={onBuyNow}
            />
          ))}
        </div>
      )}
    </div>
  );
};
