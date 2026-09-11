import React from "react";
import { ShieldCheck, Sparkles, MapPin, IndianRupee, MessageSquare, AlertTriangle } from "lucide-react";

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto py-6 space-y-10">
      {/* Hero */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-3 py-1 rounded-full">
          About StudoKart
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Safe, Trusted Campus Marketplace for Students
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          StudoKart was founded to eliminate the high costs and logistical friction of buying and selling college essentials.
        </p>
      </div>

      {/* Core Rules Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-3xl bg-white border border-[#e8e3fc] shadow-xs space-y-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">1. Safe Campus Meetups</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Always meet in well-lit public campus locations (Library entrance, Main Canteen, Student Center, or Hostel Gates).
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e8e3fc] shadow-xs space-y-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#7752fe]/10 text-[#7752fe] flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">2. Pay On Inspection</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            No upfront deposits! Inspect the condition of the textbook, cycle, or electronic gadget in person, then pay directly via UPI (GPay/PhonePe/Paytm) or Cash.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#e8e3fc] shadow-xs space-y-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">3. Verified Reviews</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Leave honest reviews and ratings after each completed deal to build trusted reputations among fellow batchmates.
          </p>
        </div>
      </div>

      {/* FAQs */}
      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs space-y-6">
        <h2 className="text-lg font-black text-slate-900">Frequently Asked Questions</h2>

        <div className="space-y-4 divide-y divide-slate-100 text-xs">
          <div className="pt-3 first:pt-0 space-y-1">
            <strong className="text-slate-900 block text-sm">How do I buy an item on StudoKart?</strong>
            <p className="text-slate-600 leading-relaxed">
              Browse listings, send a Buy Request with your proposed offer, and chat with the seller to coordinate a convenient campus meetup location. Inspect the item before making your UPI/Cash payment.
            </p>
          </div>

          <div className="pt-3 space-y-1">
            <strong className="text-slate-900 block text-sm">Are there any platform transaction fees or commissions?</strong>
            <p className="text-slate-600 leading-relaxed">
              No! StudoKart is 100% free for students. Payments happen directly between buyer and seller outside the app via Cash or UPI.
            </p>
          </div>

          <div className="pt-3 space-y-1">
            <strong className="text-slate-900 block text-sm">What should I do if a listing looks suspicious or fake?</strong>
            <p className="text-slate-600 leading-relaxed">
              Click the "Report" button on the product details page or user profile. Our campus student moderators will review and take down suspicious listings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
