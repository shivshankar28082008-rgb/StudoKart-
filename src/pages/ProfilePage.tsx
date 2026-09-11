import React, { useEffect, useState } from "react";
import { User, Product, Review } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { ProductCard } from "../components/ProductCard";
import {
  User as UserIcon,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  Star,
  PlusCircle,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Package,
  Clock,
} from "lucide-react";

interface ProfilePageProps {
  userIdParam?: string;
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  userIdParam,
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user: currentUser, updateProfile } = useAuth();
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [userProducts, setUserProducts] = useState<Product[]>([]);
  const [userReviews, setUserReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"active" | "sold" | "reviews">("active");

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCampus, setEditCampus] = useState("");
  const [editHostel, setEditHostel] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const isOwnProfile = !userIdParam || Number(userIdParam) === currentUser?.id;
  const targetUserId = userIdParam ? Number(userIdParam) : currentUser?.id;

  useEffect(() => {
    if (targetUserId) {
      loadProfileData(targetUserId);
    }
  }, [targetUserId]);

  const loadProfileData = async (uid: number) => {
    setLoading(true);
    try {
      if (isOwnProfile && currentUser) {
        setProfileUser(currentUser);
        setEditName(currentUser.name);
        setEditPhone(currentUser.phone || "");
        setEditCampus(currentUser.campus || "");
        setEditHostel(currentUser.hostel || "");
        setEditBio(currentUser.bio || "");
      } else {
        const udata = await apiRequest<{ user: User }>(`/auth/users/${uid}`);
        setProfileUser(udata.user);
      }

      // Load products for this user (including all statuses)
      const pdata = await apiRequest<{ products: Product[] }>(`/products?sellerId=${uid}&status=all&pageSize=100`);
      setUserProducts(pdata.products || []);

      // Load reviews for this user
      const rdata = await apiRequest<{ reviews: Review[] }>(`/reviews/user/${uid}`);
      setUserReviews(rdata.reviews || []);
    } catch (err) {
      console.error("Failed to load profile data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      await updateProfile({
        name: editName,
        phone: editPhone,
        campus: editCampus,
        hostel: editHostel,
        bio: editBio,
      });
      setIsEditing(false);
      if (targetUserId) loadProfileData(targetUserId);
    } catch (err: any) {
      alert(err.message || "Failed to update profile.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteListing = async (productId: number) => {
    if (!confirm("Are you sure you want to delete this listing permanently?")) return;
    try {
      await apiRequest(`/products/${productId}`, { method: "DELETE" });
      if (targetUserId) loadProfileData(targetUserId);
    } catch (err: any) {
      alert(err.message || "Failed to delete listing.");
    }
  };

  const handleUpdateListingStatus = async (productId: number, status: "active" | "sold") => {
    try {
      await apiRequest(`/products/${productId}/status`, {
        method: "PATCH",
        body: { status },
      });
      if (targetUserId) loadProfileData(targetUserId);
    } catch (err: any) {
      alert(err.message || "Failed to update status.");
    }
  };

  if (!profileUser && !loading) {
    return (
      <div className="py-20 text-center text-slate-400 text-sm">
        Student profile not found.
      </div>
    );
  }

  const activeListings = userProducts.filter((p) => p.status === "active");
  const soldListings = userProducts.filter((p) => p.status === "sold");

  return (
    <div className="space-y-8 py-6 max-w-5xl mx-auto">
      {/* Profile Banner Card */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          {/* Avatar and Basic Details */}
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-3xl bg-linear-to-br from-[#7752fe] to-[#926dff] text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-[#7752fe]/20">
              {profileUser?.initials || "S"}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                  {profileUser?.name}
                </h1>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Student
                </span>
              </div>

              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 font-medium">
                <MapPin className="w-3.5 h-3.5 text-[#7752fe]" />
                <span>
                  {profileUser?.hostel || "Campus Hostel"} • {profileUser?.campus || "Engineering Campus"}
                </span>
              </p>

              <div className="flex items-center gap-4 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {profileUser?.email}
                </span>
                {profileUser?.studentId && (
                  <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-bold text-slate-700">
                    ID: {profileUser.studentId}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Rating Block & Edit Button */}
          <div className="flex flex-col sm:items-end gap-3 w-full sm:w-auto pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            {profileUser?.rating !== null ? (
              <div className="flex items-center gap-2 bg-amber-50 px-3.5 py-1.5 rounded-2xl border border-amber-200">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-black text-sm text-slate-900">
                  {profileUser?.rating.toFixed(1)}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  ({profileUser?.ratingCount || 0} deals rated)
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl font-bold italic">
                No reviews yet
              </span>
            )}

            {isOwnProfile && (
              <div className="flex items-center gap-2">
                <button
                  id="edit-profile-btn"
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
                <button
                  onClick={() => setCurrentTab("sell")}
                  className="px-4 py-2 bg-[#7752fe] hover:bg-[#633eed] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Post Listing</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {profileUser?.bio && (
          <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-600 leading-relaxed italic">
            "{profileUser.bio}"
          </p>
        )}

        {/* Seller Metrics Bar */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-5 pt-4 border-t border-slate-100 text-center">
          <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Active Listings
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#7752fe] mt-0.5 block">
              {activeListings.length}
            </span>
          </div>
          <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Sold Out
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-600 mt-0.5 block">
              {soldListings.length}
            </span>
          </div>
          <div className="p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Verified Deals
            </span>
            <span className="text-xl sm:text-2xl font-black text-amber-500 mt-0.5 block">
              {userReviews.length}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Profile Form Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Edit Student Profile</h2>
            <form onSubmit={handleUpdateProfile} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Campus / College</label>
                <input
                  type="text"
                  value={editCampus}
                  onChange={(e) => setEditCampus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hostel / PG</label>
                <input
                  type="text"
                  value={editHostel}
                  onChange={(e) => setEditHostel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">About Me (Bio)</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 bg-[#7752fe] text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabs for Storefront: Active, Sold, Reviews */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab("active")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer shrink-0 ${
              activeTab === "active"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Active Listings ({activeListings.length})
          </button>
          <button
            onClick={() => setActiveTab("sold")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer shrink-0 ${
              activeTab === "sold"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Sold Out ({soldListings.length})
          </button>
          <button
            onClick={() => setActiveTab("reviews")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer shrink-0 ${
              activeTab === "reviews"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Verified Reviews ({userReviews.length})
          </button>
        </div>

        {/* Tab content */}
        {activeTab === "reviews" ? (
          <div className="space-y-3">
            {userReviews.length > 0 ? (
              userReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-white border border-[#e8e3fc] shadow-xs text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-100 font-bold text-slate-700 flex items-center justify-center text-[10px]">
                        {rev.buyer?.initials || "B"}
                      </div>
                      <strong className="text-slate-900">{rev.buyer?.name}</strong>
                      <span className="text-slate-400">• Verified Buyer</span>
                    </div>
                    <div className="flex items-center text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-slate-700 italic">"{rev.review}"</p>
                  <span className="text-[10px] text-slate-400 block">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                No reviews received yet.
              </div>
            )}
          </div>
        ) : (
          <div>
            {(() => {
              const currentList =
                activeTab === "active"
                  ? activeListings
                  : soldListings;

              if (currentList.length === 0) {
                return (
                  <div className="py-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
                    No {activeTab} listings for this student.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {currentList.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl border border-[#e8e3fc] overflow-hidden shadow-xs flex flex-col justify-between"
                    >
                      <div onClick={() => onSelectProduct(p.id)} className="cursor-pointer">
                        <div className="relative h-40 w-full bg-slate-100 overflow-hidden">
                          <img
                            src={resolveImageUrl(p.image)}
                            alt={p.name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                            }}
                            className="h-full w-full object-cover"
                          />
                          {p.status === "sold" && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-red-600 text-white font-black text-[10px] rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              SOLD
                            </span>
                          )}
                        </div>
                        <div className="p-3.5">
                          <span className="text-[10px] font-bold text-[#7752fe] uppercase">
                            {p.category}
                          </span>
                          <h4 className="text-xs font-black text-slate-900 truncate mt-0.5">
                            {p.name}
                          </h4>
                          <span className="text-sm font-black text-slate-900 mt-1 block">
                            ₹{p.price}
                          </span>
                        </div>
                      </div>

                      {/* Management actions if own profile */}
                      {isOwnProfile && (
                        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                          <div className="flex items-center gap-1">
                            {p.status !== "active" && (
                              <button
                                onClick={() => handleUpdateListingStatus(p.id, "active")}
                                className="px-2 py-1 bg-white text-emerald-700 font-bold text-[11px] rounded border border-emerald-200"
                              >
                                Mark Active
                              </button>
                            )}
                            {p.status !== "sold" && (
                              <button
                                onClick={() => handleUpdateListingStatus(p.id, "sold")}
                                className="px-2 py-1 bg-white text-slate-700 font-bold text-[11px] rounded border border-slate-200"
                              >
                                Mark Sold
                              </button>
                            )}
                          </div>

                          <button
                            onClick={() => handleDeleteListing(p.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                            title="Delete listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
