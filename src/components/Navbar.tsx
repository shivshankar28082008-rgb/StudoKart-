import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ShoppingBag,
  Search,
  Heart,
  MessageSquare,
  Bell,
  User,
  PlusCircle,
  ShieldCheck,
  Package,
  Inbox,
  LogOut,
  Menu,
  X,
} from "lucide-react";

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab }) => {
  const { user, logout, unreadNotifications, favoritesCount } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItem = (tabKey: string, label: string, icon: React.ReactNode, badge?: number) => {
    const isActive = currentTab === tabKey;
    return (
      <button
        id={`nav-${tabKey}`}
        onClick={() => {
          setCurrentTab(tabKey);
          setMobileMenuOpen(false);
        }}
        className={`relative inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
          isActive
            ? "bg-[#7752fe]/10 text-[#7752fe] font-bold"
            : "text-slate-700 hover:text-[#7752fe] hover:bg-[#7752fe]/5"
        }`}
      >
        {icon}
        <span>{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-[#7752fe] rounded-full">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e8e3fc] shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              id="brand-logo-btn"
              onClick={() => setCurrentTab("home")}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              <img
                src="https://i.ibb.co/SXRW910S/Chat-GPT-Image-Sep-2-2026-12-54-40-AM.png"
                alt="StudoKart Logo"
                className="w-9 h-9 object-cover rounded-xl shadow-md border border-[#e8e3fc] group-hover:scale-105 transition"
              />
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-slate-900 leading-none">
                  Studo<span className="text-[#7752fe]">Kart</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-500 tracking-wide uppercase mt-0.5">
                  Campus Marketplace
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItem("home", "Home", <ShoppingBag className="w-4 h-4" />)}
            {navItem("browse", "Browse Deals", <Search className="w-4 h-4" />)}
            {navItem("sell", "Sell Item", <PlusCircle className="w-4 h-4 text-[#7752fe]" />)}
            {user && (
              <>
                {navItem("purchases", "My Purchases", <Package className="w-4 h-4" />)}
                {navItem("requests", "Incoming Requests", <Inbox className="w-4 h-4" />)}
                {navItem("chat", "Chat", <MessageSquare className="w-4 h-4" />)}
                {navItem("favorites", "Favorites", <Heart className="w-4 h-4" />, favoritesCount)}
                {navItem("notifications", "Alerts", <Bell className="w-4 h-4" />, unreadNotifications)}
                {user.isAdmin && navItem("admin", "Admin", <ShieldCheck className="w-4 h-4 text-amber-600" />)}
              </>
            )}
          </nav>

          {/* User Profile / Auth Actions */}
          <div className="hidden sm:flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  id="profile-nav-btn"
                  onClick={() => setCurrentTab("profile")}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                    currentTab === "profile"
                      ? "border-[#7752fe] bg-[#7752fe]/5"
                      : "border-slate-200 hover:border-[#7752fe]/40 bg-slate-50"
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-linear-to-br from-[#7752fe]/20 to-[#7752fe]/40 text-[#7752fe] font-bold text-xs flex items-center justify-center">
                    {user.avatarInitials || "U"}
                  </div>
                  <div className="text-left hidden md:block">
                    <div className="text-xs font-bold text-slate-800 leading-tight">
                      {user.name.split(" ")[0]}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium leading-none">
                      {user.hostel || "Campus"}
                    </div>
                  </div>
                </button>
                <button
                  id="logout-btn"
                  onClick={logout}
                  title="Log out"
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="nav-login-btn"
                  onClick={() => setCurrentTab("login")}
                  className="px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:text-[#7752fe] rounded-xl hover:bg-slate-100 transition cursor-pointer"
                >
                  Login
                </button>
                <button
                  id="nav-register-btn"
                  onClick={() => setCurrentTab("register")}
                  className="px-4 py-1.5 text-sm font-bold text-white bg-[#7752fe] hover:bg-[#633eed] rounded-xl shadow-sm shadow-[#7752fe]/25 transition cursor-pointer"
                >
                  Join StudoKart
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 hover:text-[#7752fe] rounded-xl hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1 shadow-lg">
          <button
            onClick={() => {
              setCurrentTab("home");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" /> Home
          </button>
          <button
            onClick={() => {
              setCurrentTab("browse");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
          >
            <Search className="w-4 h-4" /> Browse Listings
          </button>
          <button
            onClick={() => {
              setCurrentTab("sell");
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-[#7752fe] bg-[#7752fe]/10 flex items-center gap-2"
          >
            <PlusCircle className="w-4 h-4" /> List Item for Sale
          </button>

          {user ? (
            <>
              <div className="border-t border-slate-100 my-2 pt-2 text-xs font-bold text-slate-400 uppercase tracking-wider px-3">
                My Marketplace
              </div>
              <button
                onClick={() => {
                  setCurrentTab("purchases");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
              >
                <Package className="w-4 h-4" /> My Purchases (Sent Requests)
              </button>
              <button
                onClick={() => {
                  setCurrentTab("requests");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
              >
                <Inbox className="w-4 h-4" /> Incoming Requests
              </button>
              <button
                onClick={() => {
                  setCurrentTab("chat");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" /> Chat Messages
              </button>
              <button
                onClick={() => {
                  setCurrentTab("favorites");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Heart className="w-4 h-4" /> Saved Favorites
                </span>
                {favoritesCount > 0 && (
                  <span className="px-2 py-0.5 text-xs bg-slate-100 rounded-full font-bold">
                    {favoritesCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  setCurrentTab("notifications");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Bell className="w-4 h-4" /> Notifications
                </span>
                {unreadNotifications > 0 && (
                  <span className="px-2 py-0.5 text-xs bg-[#7752fe] text-white rounded-full font-bold">
                    {unreadNotifications}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  setCurrentTab("profile");
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
              >
                <User className="w-4 h-4" /> My Profile & Listings
              </button>
              {user.isAdmin && (
                <button
                  onClick={() => {
                    setCurrentTab("admin");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-amber-700 bg-amber-50 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" /> Admin Dashboard
                </button>
              )}
              <div className="pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Logout ({user.name})
                </button>
              </div>
            </>
          ) : (
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                onClick={() => {
                  setCurrentTab("login");
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2 text-center text-sm font-semibold text-slate-700 bg-slate-100 rounded-xl"
              >
                Login
              </button>
              <button
                onClick={() => {
                  setCurrentTab("register");
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2 text-center text-sm font-bold text-white bg-[#7752fe] rounded-xl"
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
