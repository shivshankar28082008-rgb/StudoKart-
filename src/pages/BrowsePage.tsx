import React, { useState, useEffect } from "react";
import { Product } from "../types";
import { apiRequest } from "../services/api";
import { ProductCard } from "../components/ProductCard";
import { BuyRequestModal } from "../components/BuyRequestModal";
import { Search, Filter, RotateCcw, SlidersHorizontal } from "lucide-react";

interface BrowsePageProps {
  initialQuery?: string;
  onSelectProduct: (id: number) => void;
  setCurrentTab: (tab: string, param?: string) => void;
}

const CATEGORIES = [
  "All categories",
  "Books",
  "Electronics",
  "Furniture",
  "Cycles",
  "Hostel Essentials",
  "Clothing",
  "Bags",
  "Kitchen Items",
  "Stationery",
  "Others",
];

const LOCATIONS = [
  "All locations",
  "A Block Hostel",
  "B Block Hostel",
  "Bharat PG",
  "Silver Oak Hostel",
  "Campus South PG",
  "NRI Hostel",
  "Green Valley PG",
  "Riverside Hostel",
  "Mohan Residence PG",
  "Pearl Hostel",
  "Crown PG",
];

export const BrowsePage: React.FC<BrowsePageProps> = ({
  initialQuery = "",
  onSelectProduct,
  setCurrentTab,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(
    initialQuery.startsWith("cat:") ? "" : initialQuery
  );
  const [selectedCategory, setSelectedCategory] = useState(
    initialQuery.startsWith("cat:") ? initialQuery.replace("cat:", "") : "All categories"
  );
  const [priceFilter, setPriceFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedProductForBuy, setSelectedProductForBuy] = useState<Product | null>(null);

  useEffect(() => {
    fetchFilteredProducts();
  }, [searchQuery, selectedCategory, priceFilter, conditionFilter, locationFilter, sortBy]);

  const fetchFilteredProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (selectedCategory !== "All categories") params.set("category", selectedCategory);
      params.set("type", "buy");
      if (priceFilter !== "all") params.set("priceRange", priceFilter);
      if (conditionFilter !== "all") params.set("condition", conditionFilter);
      if (locationFilter !== "All locations") params.set("location", locationFilter);
      params.set("sortBy", sortBy);
      params.set("status", "active");
      params.set("pageSize", "40");

      const data = await apiRequest<{ products: Product[] }>(`/products?${params.toString()}`);
      setProducts((data.products || []).filter((p) => p.status === "active"));
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All categories");
    setPriceFilter("all");
    setConditionFilter("all");
    setLocationFilter("All locations");
    setSortBy("newest");
  };

  return (
    <div className="space-y-6 py-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Browse Campus Marketplace
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Explore items available for buy and sell around your campus, hostels, and PGs.
        </p>
      </div>

      {/* Filter Panel */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-5 shadow-xs space-y-4">
        {/* Search & Reset */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="browse-search-input"
              type="text"
              placeholder="Search by title, keywords, textbook name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#7752fe]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              id="sort-by-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              <option value="newest">Sort: Recently Added</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>

            <button
              id="reset-filters-btn"
              onClick={handleResetFilters}
              title="Reset all filters"
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-[#7752fe] hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Filter Dropdowns Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* Category */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Category</label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-medium text-slate-700 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Price Range</label>
            <select
              id="price-filter"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-medium text-slate-700 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              <option value="all">Any Price</option>
              <option value="under-500">Under ₹500</option>
              <option value="500-1000">₹500 to ₹1,000</option>
              <option value="over-1000">Above ₹1,000</option>
            </select>
          </div>

          {/* Condition */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Condition</label>
            <select
              id="condition-filter"
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-medium text-slate-700 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              <option value="all">Any Condition</option>
              <option value="Like New">Like New</option>
              <option value="Excellent">Excellent</option>
              <option value="Very Good">Very Good</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>

          {/* Hostel / Location */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Hostel / PG</label>
            <select
              id="location-filter"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-medium text-slate-700 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-600 font-semibold px-1">
        <span>
          Showing <strong>{products.length}</strong> campus listings
        </span>
        {(searchQuery || selectedCategory !== "All categories" || priceFilter !== "all" || conditionFilter !== "all" || locationFilter !== "All locations") && (
          <span className="text-[#7752fe]">Filtered results</span>
        )}
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Loading listings...
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelect={onSelectProduct}
              onRequestBuy={setSelectedProductForBuy}
            />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center text-2xl">
            🔍
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">No matching products found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try clearing filters or searching with a different term like "books", "table", "cycle", or "kettle".
            </p>
          </div>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl shadow-xs"
          >
            Reset Filters
          </button>
        </div>
      )}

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
