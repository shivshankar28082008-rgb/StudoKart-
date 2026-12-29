import React from "react";
import { Truck, ShieldCheck, IndianRupee, MapPin } from "lucide-react";

interface AboutPageProps {
  setCurrentTab?: (tab: string, param?: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ setCurrentTab }) => {
  return (
    <div className="max-w-4xl mx-auto py-12 space-y-14">
      <div className="space-y-4">
        <p className="text-xs font-medium text-[#15803d]">About GrovaMart</p>
        <h1
          className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111816]"
          style={{ textWrap: "balance" }}
        >
          GrovaMart — Shop Smart. Live Better.
        </h1>
        <p className="text-base text-[#52605a] leading-relaxed max-w-2xl">
          GrovaMart is an everyday e-commerce store built for Lovely Professional University
          (LPU) students, hostel residents, PG accommodations, and nearby families in Phagwara,
          Punjab. From pocket-friendly ₹5 snacks to electronics, gaming gear, and home
          appliances, we keep everyday shopping simple and dependable.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#e4e9e4] pt-10">
        {[
          {
            icon: MapPin,
            title: "Focused on Phagwara & LPU",
            desc: "Local dispatch near Law Gate allows practical delivery schedules tailored to hostel timings and residential areas.",
          },
          {
            icon: IndianRupee,
            title: "Honest INR Pricing",
            desc: "Clear product pricing with zero hidden platform markups. Free delivery kicks in automatically on orders above ₹499.",
          },
          {
            icon: Truck,
            title: "Order Tracking at Every Step",
            desc: "Every order receives a unique Order ID so you can track it from Order Placed through Out for Delivery and Delivered.",
          },
          {
            icon: ShieldCheck,
            title: "Straightforward Payments",
            desc: "Choose Cash on Delivery or UPI verification. We do not simulate fake payment confirmations before a gateway is configured.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="p-6 rounded-xl border border-[#e4e9e4] bg-white space-y-2.5">
            <Icon className="w-5 h-5 text-[#15803d]" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[#111816]">{title}</h2>
            <p className="text-sm text-[#52605a] leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      {setCurrentTab && (
        <div className="p-8 rounded-2xl bg-[#f7f9f7] border border-[#e4e9e4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[#111816]">Looking for campus peer-to-peer listings?</h3>
            <p className="text-sm text-[#52605a]">
              Existing StudoKart student buy/sell listings remain available inside Campus Exchange.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab("browse")}
              className="px-5 py-2.5 bg-white border border-[#e4e9e4] hover:border-[#15803d] text-sm font-semibold text-[#111816] rounded-lg whitespace-nowrap cursor-pointer"
            >
              Campus Exchange
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab("shop")}
              className="px-5 py-2.5 bg-[#15803d] hover:bg-[#166534] text-sm font-semibold text-white rounded-lg whitespace-nowrap cursor-pointer"
            >
              Shop GrovaMart
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
