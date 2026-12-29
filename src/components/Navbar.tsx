import React, { useState } from "react";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  Shield,
  Package,
  Store,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab }) => {
  const { user, logout } = useAuth();
  const { totalItems, openDrawer } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const navLinks = [
    { id: "home", label: "Home" },
    { id: "shop", label: "Shop" },
    { id: "categories", label: "Categories" },
    { id: "about", label: "About Us" },
    { id: "contact", label: "Contact Us" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentTab("shop", searchQuery.trim());
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const handleNavClick = (tab: string, param?: string) => {
    setCurrentTab(tab, param);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    setCurrentTab("home");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e4e9e4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick("home")}
          className="font-display text-xl font-extrabold tracking-tight text-[#111816] hover:text-[#15803d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          GrovaMart
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52605a]"
        >
          {navLinks.map((link) => {
            const active =
              currentTab === link.id ||
              (link.id === "shop" && currentTab === "product-details");
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "text-[#111816] font-semibold"
                    : "text-[#52605a] hover:text-[#111816]"
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#15803d] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search, Account, and Cart action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#52605a] hover:text-[#111816] hover:bg-[#f7f9f7] transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" strokeWidth={1.75} />
          </button>

          {/* Desktop Account menu */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() =>
                user ? setAccountMenuOpen((v) => !v) : handleNavClick("login")
              }
              aria-label={user ? "Account menu" : "Sign in"}
              className="h-10 px-3 flex items-center gap-2 rounded-lg text-sm font-medium text-[#111816] hover:bg-[#f7f9f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-[#52605a]" strokeWidth={1.75} />
              <span className="hidden lg:inline">
                {user ? user.name.split(" ")[0] : "Sign In"}
              </span>
            </button>

            {user && accountMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setAccountMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#e4e9e4] rounded-xl shadow-lg py-1.5 z-20">
                  <div className="px-4 py-2.5 border-b border-[#e4e9e4]">
                    <p className="text-sm font-semibold text-[#111816] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-[#52605a] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavClick("account")}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#111816] hover:bg-[#f7f9f7] flex items-center gap-2.5 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-[#52605a]" />
                    <span>My Account</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick("orders")}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#111816] hover:bg-[#f7f9f7] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-[#52605a]" />
                    <span>Orders &amp; Tracking</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick("browse")}
                    className="w-full px-4 py-2.5 text-left text-sm text-[#111816] hover:bg-[#f7f9f7] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-[#52605a]" />
                    <span>Campus Exchange</span>
                  </button>
                  {user.isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleNavClick("admin")}
                      className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#15803d] hover:bg-[#ecfdf3] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Admin Dashboard</span>
                    </button>
                  )}
                  <div className="border-t border-[#e4e9e4] mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#b91c1c] hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Primary Action: Cart */}
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart with ${totalItems} items`}
            className="h-10 px-4 bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={2} />
            <span className="tabular-nums">Cart ({totalItems})</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg text-[#111816] hover:bg-[#f7f9f7] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#e4e9e4] bg-white">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2"
          >
            <Search className="w-4 h-4 text-[#52605a] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search snacks, earbuds, power bank, SSD, coffee machine..."
              className="flex-1 py-1.5 text-sm text-[#111816] placeholder:text-[#7c8a84] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2 text-[#52605a] hover:text-[#111816] cursor-pointer"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#e4e9e4] bg-white px-4 py-4 space-y-1">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 pb-3 mb-2 border-b border-[#e4e9e4]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search GrovaMart..."
              className="flex-1 px-3 py-2 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#15803d] text-white text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer"
            >
              Go
            </button>
          </form>
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNavClick(link.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                currentTab === link.id
                  ? "bg-[#ecfdf3] text-[#15803d] font-semibold"
                  : "text-[#111816] hover:bg-[#f7f9f7]"
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNavClick("orders")}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111816] hover:bg-[#f7f9f7] cursor-pointer"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleNavClick("browse")}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#111816] hover:bg-[#f7f9f7] cursor-pointer"
          >
            Campus Exchange
          </button>
          {user?.isAdmin && (
            <button
              type="button"
              onClick={() => handleNavClick("admin")}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#15803d] hover:bg-[#ecfdf3] cursor-pointer"
            >
              Admin Dashboard
            </button>
          )}
          <div className="pt-2 mt-2 border-t border-[#e4e9e4]">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <button
                  type="button"
                  onClick={() => handleNavClick("account")}
                  className="text-sm font-semibold text-[#111816] cursor-pointer"
                >
                  {user.name}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm text-[#b91c1c] font-medium cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNavClick("login")}
                className="w-full py-2.5 bg-[#111816] text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
