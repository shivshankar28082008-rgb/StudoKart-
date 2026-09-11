import React, { useEffect, useState } from "react";
import { Product } from "../types";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { ProductCard } from "../components/ProductCard";
import { BuyRequestModal } from "../components/BuyRequestModal";
import { Heart, ArrowRight } from "lucide-react";

interface FavoritesPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user, favoritesCount } = useAuth();
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProductForBuy, setSelectedProductForBuy] = useState<Product | null>(null);

  useEffect(() => {
    loadFavorites();
  }, [favoritesCount]);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ favorites: Product[] }>("/favorites");
      setFavoriteProducts(data.favorites || []);
    } catch (err) {
      console.error("Failed to load favorites:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <Heart className="w-12 h-12 text-red-500 mx-auto fill-red-500/20" />
        <h2 className="text-xl font-bold text-slate-900">Saved Favorites</h2>
        <p className="text-xs text-slate-500">Please log in to see your saved items.</p>
        <button
          onClick={() => setCurrentTab("login")}
          className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto">
      <div>
        <span className="text-xs font-black uppercase tracking-wider text-red-600 bg-red-50 px-3 py-1 rounded-full">
          Saved Wishlist
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
          Your Favorite Campus Listings ({favoriteProducts.length})
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Keep track of textbooks, calculators, furniture, and hostel gear you are interested in.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading favorites...</div>
      ) : favoriteProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {favoriteProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelect={onSelectProduct}
              onRequestBuy={setSelectedProductForBuy}
            />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-4 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 mx-auto flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">No saved items yet</h3>
            <p className="text-xs text-slate-500 mt-1">
              Click the heart icon on any listing to save it here for later.
            </p>
          </div>
          <button
            onClick={() => setCurrentTab("browse")}
            className="px-5 py-2.5 bg-[#7752fe] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 mx-auto cursor-pointer"
          >
            <span>Explore Campus Deals</span>
            <ArrowRight className="w-3.5 h-3.5" />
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
