import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { StoreCategory } from "../types";
import { apiRequest } from "../services/api";
import { getCategoryImage } from "../lib/storeImages";

interface CategoriesPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ setCurrentTab }) => {
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ categories: StoreCategory[] }>("/store/categories")
      .then((res) => {
        if (active) setCategories(res.categories || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="py-8 space-y-10">
      <div className="border-b border-[#e4e9e4] pb-6">
        <p className="text-xs font-medium text-[#15803d] mb-1">Store Directory</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#111816]">
          Shop by Category
        </h1>
        <p className="text-sm text-[#52605a] mt-1 max-w-xl">
          From ₹5 hostel snacks to tech upgrades and home appliances, explore all curated
          GrovaMart aisles.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 rounded-xl bg-[#f7f9f7] border border-[#e4e9e4] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCurrentTab("shop", `cat:${cat.name}`)}
              className="group text-left bg-white border border-[#e4e9e4] rounded-xl overflow-hidden hover:border-[#15803d] transition-colors flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#f7f9f7]">
                <img
                  src={getCategoryImage(cat.name)}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#111816] group-hover:text-[#15803d] transition-colors">
                    {cat.name}
                  </h2>
                  <span className="text-xs text-[#52605a] tabular-nums whitespace-nowrap">
                    {cat.productCount ?? 0} items
                  </span>
                </div>
                <p className="text-sm text-[#52605a] mt-1.5 leading-relaxed flex-1">
                  {cat.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803d]">
                  Browse aisle <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
