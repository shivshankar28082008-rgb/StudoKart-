import React, { useEffect, useState } from "react";
import { MapPin, Trash2, Plus, Package, Store, Shield } from "lucide-react";
import { StoreAddress } from "../types";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

interface AccountPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ setCurrentTab }) => {
  const { user, updateProfile, logout } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [campus, setCampus] = useState(user?.campus || "");
  const [hostel, setHostel] = useState(user?.hostel || "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<StoreAddress[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState("Hostel Room");
  const [newFullName, setNewFullName] = useState(user?.name || "");
  const [newPhone, setNewPhone] = useState(user?.phone || "");
  const [newAddress, setNewAddress] = useState("");
  const [newCity, setNewCity] = useState("Phagwara");
  const [newPincode, setNewPincode] = useState("144411");
  const [addrError, setAddrError] = useState<string | null>(null);

  const loadAddresses = () => {
    if (!user) return;
    apiRequest<{ addresses: StoreAddress[] }>("/store/addresses")
      .then((res) => setAddresses(res.addresses || []))
      .catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone || "");
    setCampus(user.campus);
    setHostel(user.hostel);
    setNewFullName(user.name);
    setNewPhone(user.phone || "");
    loadAddresses();
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#111816]">Your GrovaMart Account</h1>
        <p className="text-sm text-[#52605a]">
          Sign in to manage saved delivery addresses, profile details, and order history.
        </p>
        <div className="flex gap-3 justify-center pt-2">
          <button
            type="button"
            onClick={() => setCurrentTab("login")}
            className="px-6 py-2.5 bg-[#15803d] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("register")}
            className="px-6 py-2.5 border border-[#e4e9e4] text-[#111816] text-sm font-semibold rounded-lg cursor-pointer"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await updateProfile({ name, phone, campus, hostel });
      setProfileMsg("Profile updated.");
    } catch (err: any) {
      setProfileMsg(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    try {
      await apiRequest("/store/addresses", {
        method: "POST",
        body: {
          label: newLabel,
          fullName: newFullName,
          phone: newPhone,
          address: newAddress,
          city: newCity,
          pincode: newPincode,
          isDefault: addresses.length === 0,
        },
      });
      setNewAddress("");
      setShowAddForm(false);
      loadAddresses();
    } catch (err: any) {
      setAddrError(err.message || "Could not save address.");
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiRequest(`/store/addresses/${id}`, { method: "DELETE" });
      loadAddresses();
    } catch {
      // Ignore
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e4e9e4] pb-6">
        <div>
          <p className="text-xs font-medium text-[#15803d]">Customer Account</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#111816]">{user.name}</h1>
          <p className="text-sm text-[#52605a]">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCurrentTab("orders")}
            className="px-4 py-2 text-xs font-semibold border border-[#e4e9e4] hover:border-[#15803d] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Package className="w-4 h-4" />
            Orders
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("profile")}
            className="px-4 py-2 text-xs font-semibold border border-[#e4e9e4] hover:border-[#15803d] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Store className="w-4 h-4" />
            Campus Profile
          </button>
          {user.isAdmin && (
            <button
              type="button"
              onClick={() => setCurrentTab("admin")}
              className="px-4 py-2 text-xs font-semibold bg-[#15803d] text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              setCurrentTab("home");
            }}
            className="px-4 py-2 text-xs font-semibold text-[#b91c1c] border border-[#e4e9e4] hover:bg-red-50 rounded-lg cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-white border border-[#e4e9e4] rounded-2xl p-6 space-y-4 h-fit"
        >
          <h2 className="text-lg font-bold text-[#111816]">Profile details</h2>
          <div>
            <label className="block text-xs font-semibold text-[#111816] mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111816] mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e4e9e4] rounded-lg tabular-nums focus:outline-none focus:border-[#15803d]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111816] mb-1">Campus / Area</label>
            <input
              type="text"
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111816] mb-1">Hostel / Locality</label>
            <input
              type="text"
              value={hostel}
              onChange={(e) => setHostel(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
            />
          </div>
          {profileMsg && <p className="text-xs font-medium text-[#15803d]">{profileMsg}</p>}
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-2.5 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>

        {/* Saved Addresses */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#111816]">Saved delivery addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-3.5 py-2 text-xs font-semibold bg-[#ecfdf3] text-[#15803d] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Address
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-[#f7f9f7] border border-[#e4e9e4] rounded-2xl p-5 space-y-3"
            >
              {addrError && <p className="text-xs text-[#b91c1c]">{addrError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label (Hostel / PG / Home)"
                  className="px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm"
                />
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Recipient full name"
                  className="px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm"
                />
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="10-digit phone"
                  className="px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm tabular-nums"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={newPincode}
                  onChange={(e) => setNewPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="PIN Code"
                  className="px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm tabular-nums"
                />
              </div>
              <input
                type="text"
                required
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="Complete hostel room, PG, or street address"
                className="w-full px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm"
              />
              <input
                type="text"
                required
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="City"
                className="w-full px-3 py-2 bg-white border border-[#e4e9e4] rounded-lg text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#15803d] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 bg-white border border-[#e4e9e4] text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[#e4e9e4] bg-white text-center text-sm text-[#52605a]">
              No saved delivery addresses yet. Add one for faster checkout.
            </div>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-white border border-[#e4e9e4] rounded-xl p-5 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#15803d] shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold text-[#15803d]">
                        {addr.label}
                        {addr.isDefault ? " · Default" : ""}
                      </p>
                      <p className="text-sm font-semibold text-[#111816] mt-0.5">
                        {addr.fullName} · <span className="tabular-nums">{addr.phone}</span>
                      </p>
                      <p className="text-sm text-[#52605a] mt-0.5">
                        {addr.address}, {addr.city} – {addr.pincode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="p-2 text-[#52605a] hover:text-[#b91c1c] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
