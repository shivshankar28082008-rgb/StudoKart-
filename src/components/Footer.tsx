import React from "react";
import { Mail, Phone, MapPin } from "lucide-react";

interface FooterProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentTab }) => {
  return (
    <footer className="bg-[#f7f9f7] border-t border-[#e4e9e4] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-3">
            <h3 className="text-lg font-extrabold tracking-tight text-[#111816]">
              GrovaMart
            </h3>
            <p className="text-sm text-[#52605a] leading-relaxed">
              Your Everyday Needs, Delivered Smarter. Serving LPU students, hostel residents,
              PGs, and families across Phagwara, Punjab.
            </p>
            <p className="text-xs font-medium text-[#15803d]">
              GrovaMart — Shop Smart. Live Better.
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h4 className="text-sm font-semibold text-[#111816] mb-3">Shop</h4>
            <ul className="space-y-2 text-sm text-[#52605a]">
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("shop")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("categories")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  Popular Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("shop", "Combo")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  Premium Combos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("browse")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  Campus Exchange
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h4 className="text-sm font-semibold text-[#111816] mb-3">Customer Care</h4>
            <ul className="space-y-2 text-sm text-[#52605a]">
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("orders")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("account")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  My Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("about")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  About GrovaMart
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setCurrentTab("contact")}
                  className="hover:text-[#111816] transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#111816]">Contact Phagwara Hub</h4>
            <div className="space-y-2.5 text-sm text-[#52605a]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                <span>Near LPU Main Gate, Law Gate Road, Phagwara, Punjab 144411</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#15803d] shrink-0" />
                <span>support@grovamart.in</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#15803d] shrink-0" />
                <span className="tabular-nums">+91 98765 00000</span>
              </p>
            </div>
            <div className="flex items-center gap-4 pt-1 text-xs font-medium text-[#52605a]">
              <button
                type="button"
                onClick={() => setCurrentTab("contact")}
                className="hover:text-[#15803d] transition-colors cursor-pointer"
              >
                Instagram
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setCurrentTab("contact")}
                className="hover:text-[#15803d] transition-colors cursor-pointer"
              >
                YouTube
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setCurrentTab("contact")}
                className="hover:text-[#15803d] transition-colors cursor-pointer"
              >
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#e4e9e4] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#52605a]">
          <p>© {new Date().getFullYear()} GrovaMart Phagwara. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Free delivery on orders above ₹499</span>
            <span aria-hidden="true">·</span>
            <span>COD &amp; UPI supported</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
