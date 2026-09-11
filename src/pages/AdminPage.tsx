import React, { useEffect, useState } from "react";
import { User, Product, Report } from "../types";
import { apiRequest, resolveImageUrl, DEFAULT_PRODUCT_FALLBACK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  ShieldAlert,
  Users,
  Package,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Ban,
  Unlock,
  Eye,
  Check,
  X,
  ExternalLink,
} from "lucide-react";

interface AdminPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
  onSelectProduct: (id: number) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  setCurrentTab,
  onSelectProduct,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "listings" | "reports">("overview");
  const [stats, setStats] = useState<any>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [listingsList, setListingsList] = useState<Product[]>([]);
  const [reportsList, setReportsList] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    }
  }, [user]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [sData, uData, lData, rData] = await Promise.all([
        apiRequest<{ stats: any }>("/admin/stats"),
        apiRequest<{ users: User[] }>("/admin/users"),
        apiRequest<{ listings: Product[] }>("/admin/listings"),
        apiRequest<{ reports: Report[] }>("/admin/reports"),
      ]);

      setStats(sData.stats);
      setUsersList(uData.users || []);
      setListingsList(lData.listings || []);
      setReportsList(rData.reports || []);
    } catch (err) {
      console.error("Admin data load failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlockUser = async (userId: number, currentBlocked?: boolean) => {
    const action = currentBlocked ? "unblock" : "block";
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;

    try {
      await apiRequest(`/admin/users/${userId}/block`, {
        method: "PATCH",
        body: { blocked: !currentBlocked },
      });
      loadAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteListing = async (productId: number) => {
    if (!confirm("Are you sure you want to delete this listing permanently?")) return;
    try {
      await apiRequest(`/admin/listings/${productId}`, { method: "DELETE" });
      loadAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleResolveReport = async (reportId: number, status: "resolved" | "dismissed") => {
    try {
      await apiRequest(`/admin/reports/${reportId}/status`, {
        method: "PATCH",
        body: { status },
      });
      loadAdminData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (!user?.isAdmin) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-red-200 text-center space-y-4 shadow-sm">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-xs text-slate-500">
          You need an Administrator account to view campus moderation and marketplace controls.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-200">
            Admin &amp; Campus Moderation Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            StudoKart Management Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage student accounts, verify listings, inspect reported items, and monitor campus transactions.
          </p>
        </div>

        <button
          onClick={loadAdminData}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
        >
          Refresh Live Data
        </button>
      </div>

      {/* Overview Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-[#e8e3fc] shadow-xs">
            <span className="text-xs font-bold text-slate-500 block">Total Students</span>
            <strong className="text-2xl font-black text-slate-900 mt-1 block">
              {stats.totalUsers}
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#e8e3fc] shadow-xs">
            <span className="text-xs font-bold text-slate-500 block">Total Listings</span>
            <strong className="text-2xl font-black text-slate-900 mt-1 block">
              {stats.totalProducts}
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#e8e3fc] shadow-xs">
            <span className="text-xs font-bold text-emerald-600 block">Active Listings</span>
            <strong className="text-2xl font-black text-emerald-600 mt-1 block">
              {stats.activeProducts}
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-[#e8e3fc] shadow-xs">
            <span className="text-xs font-bold text-[#7752fe] block">Completed Deals</span>
            <strong className="text-2xl font-black text-[#7752fe] mt-1 block">
              {stats.completedDeals}
            </strong>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-red-100 shadow-xs col-span-2 sm:col-span-1">
            <span className="text-xs font-bold text-red-600 block">Pending Reports</span>
            <strong className="text-2xl font-black text-red-600 mt-1 block">
              {stats.pendingReports}
            </strong>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer ${
              activeTab === "overview"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Overview &amp; Alerts
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer ${
              activeTab === "users"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Student Users ({usersList.length})
          </button>
          <button
            onClick={() => setActiveTab("listings")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer ${
              activeTab === "listings"
                ? "bg-[#7752fe] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            All Listings ({listingsList.length})
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 rounded-xl font-bold transition cursor-pointer ${
              activeTab === "reports"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            Suspicious Reports ({reportsList.filter((r) => r.status === "pending").length})
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Recent Reports alert */}
            <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span>Pending Campus Safety Reports</span>
                </h3>
                <button
                  onClick={() => setActiveTab("reports")}
                  className="text-xs font-bold text-[#7752fe] hover:underline"
                >
                  View all
                </button>
              </div>

              {reportsList.filter((r) => r.status === "pending").length > 0 ? (
                <div className="space-y-2">
                  {reportsList
                    .filter((r) => r.status === "pending")
                    .slice(0, 3)
                    .map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3 bg-red-50/60 rounded-xl border border-red-200 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-red-700">{rep.reason}</strong>
                          <span className="text-[10px] text-slate-500">{rep.targetType}</span>
                        </div>
                        <p className="text-slate-600 truncate">{rep.details || "No details provided"}</p>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic py-6 text-center">
                  No active reports right now. Campus listings look clean!
                </p>
              )}
            </div>

            {/* Quick Admin Actions */}
            <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 space-y-4 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#7752fe]" />
                <span>Administrative Controls</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                As a campus administrator, you have permission to deactivate fraudulent listings, block abusive students, and monitor transactions.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <button
                  onClick={() => setActiveTab("users")}
                  className="p-3 bg-slate-50 hover:bg-[#7752fe]/10 rounded-xl border border-slate-200 font-bold text-slate-800 text-center transition cursor-pointer"
                >
                  Manage Users
                </button>
                <button
                  onClick={() => setActiveTab("listings")}
                  className="p-3 bg-slate-50 hover:bg-[#7752fe]/10 rounded-xl border border-slate-200 font-bold text-slate-800 text-center transition cursor-pointer"
                >
                  Moderate Listings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Users */}
        {activeTab === "users" && (
          <div className="bg-white rounded-3xl border border-[#e8e3fc] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-[#faf8ff]">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Registered College Students
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Hostel &amp; Campus</th>
                    <th className="p-3.5">Rating</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-[#7752fe] text-white font-bold text-[10px] flex items-center justify-center">
                            {u.initials || "U"}
                          </div>
                          <div>
                            <strong className="text-slate-900 block">{u.name}</strong>
                            <span className="text-[10px] text-slate-400">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {u.hostel || "Campus Hostel"} • {u.campus || "Main Campus"}
                      </td>
                      <td className="p-3.5">
                        {u.rating !== null ? (
                          <span className="font-bold text-slate-800">{u.rating.toFixed(1)} ★</span>
                        ) : (
                          <span className="text-slate-400 italic">No ratings</span>
                        )}
                      </td>
                      <td className="p-3.5 font-bold uppercase text-[10px] text-slate-700">
                        {u.role}
                      </td>
                      <td className="p-3.5">
                        {u.blocked ? (
                          <span className="px-2 py-0.5 bg-red-100 text-red-700 font-bold text-[10px] rounded-full">
                            Blocked
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 font-bold text-[10px] rounded-full">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        {u.role !== "admin" && (
                          <button
                            onClick={() => handleToggleBlockUser(u.id, u.blocked)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                              u.blocked
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-red-50 text-red-700 hover:bg-red-100"
                            }`}
                          >
                            {u.blocked ? "Unblock" : "Block User"}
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

        {/* Tab 3: Listings */}
        {activeTab === "listings" && (
          <div className="bg-white rounded-3xl border border-[#e8e3fc] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-[#faf8ff]">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                All Marketplace Listings
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Listing</th>
                    <th className="p-3.5">Seller</th>
                    <th className="p-3.5">Type &amp; Price</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listingsList.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={resolveImageUrl(p.image)}
                            alt={p.name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                            }}
                            className="w-10 h-10 rounded-xl object-cover"
                          />
                          <div>
                            <strong className="text-slate-900 block truncate max-w-[200px]">
                              {p.name}
                            </strong>
                            <span className="text-[10px] text-[#7752fe] font-bold">
                              {p.category} • {p.condition}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-600 font-medium">
                        {p.seller.name} ({p.seller.hostel || "Campus"})
                      </td>
                      <td className="p-3.5">
                        <span className="font-black text-slate-900">₹{p.price}</span>
                        <span className="text-[10px] text-slate-400 block uppercase">
                          {p.type}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            p.status === "active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onSelectProduct(p.id)}
                            className="p-1.5 text-slate-500 hover:text-[#7752fe] hover:bg-slate-100 rounded-lg"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteListing(p.id)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: Reports */}
        {activeTab === "reports" && (
          <div className="bg-white rounded-3xl border border-[#e8e3fc] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-[#faf8ff]">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Flagged Content &amp; User Reports
              </h3>
            </div>
            {reportsList.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {reportsList.map((rep) => (
                  <div key={rep.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-red-100 text-red-800">
                          {rep.reason}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          Target: {rep.targetType.toUpperCase()} #{rep.targetId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rep.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Details: {rep.details || "No written explanation provided."}
                      </p>
                      <span className="text-[10px] text-slate-400 block">
                        Reported by Student #{rep.reporterId} on{" "}
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {rep.status === "pending" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleResolveReport(rep.id, "resolved")}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                        >
                          Resolve &amp; Take Action
                        </button>
                        <button
                          onClick={() => handleResolveReport(rep.id, "dismissed")}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center text-slate-400 text-xs">
                No reports submitted.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
