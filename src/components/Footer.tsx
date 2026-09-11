import React from "react";
import { Shield, Sparkles, MapPin, Heart } from "lucide-react";

interface FooterProps {
  setCurrentTab: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentTab }) => {
  return (
    <footer className="bg-white border-t border-[#e8e3fc] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <img
                src="https://i.ibb.co/SXRW910S/Chat-GPT-Image-Sep-2-2026-12-54-40-AM.png"
                alt="StudoKart Logo"
                className="w-8 h-8 object-cover rounded-xl shadow-md border border-[#e8e3fc]"
              />
              <span className="text-xl font-black tracking-tight text-slate-900">
                Studo<span className="text-[#7752fe]">Kart</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your safe, trusted campus marketplace. Buy and sell hostel essentials, books, cycles, and electronics directly with fellow students.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-[#7752fe]" />
              <span>Campus & Hostel Community Exchange</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Marketplace
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 font-medium">
              <li>
                <button onClick={() => setCurrentTab("browse")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Browse All Deals
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("sell")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Sell an Item
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("purchases")} className="hover:text-[#7752fe] transition cursor-pointer">
                  My Purchases & Requests
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("favorites")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Saved Favorites
                </button>
              </li>
            </ul>
          </div>

          {/* Student Trust */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Campus Safety
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 font-medium">
              <li className="flex items-start gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Meet in public campus areas (Library, Canteen, Hostels).</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7752fe] shrink-0 mt-0.5" />
                <span>Inspect items in person before completing UPI / Cash payment.</span>
              </li>
              <li>
                <button onClick={() => setCurrentTab("about")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Community Guidelines & About
                </button>
              </li>
            </ul>
          </div>

          {/* Account & Support */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Account & Support
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 font-medium">
              <li>
                <button onClick={() => setCurrentTab("profile")} className="hover:text-[#7752fe] transition cursor-pointer">
                  My Profile
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("chat")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Messages & Meetups
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("notifications")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Alerts & Updates
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentTab("about")} className="hover:text-[#7752fe] transition cursor-pointer">
                  Report Suspicious User/Product
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div>
            © 2026 StudoKart. Crafted for smart college life.
          </div>
          <div className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <span>for student communities</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
