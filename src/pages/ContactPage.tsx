import React, { useState } from "react";
import { Mail, Phone, MapPin, Clock, CheckCircle2 } from "lucide-react";
import { apiRequest } from "../services/api";

export const ContactPage: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Order Support");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await apiRequest<{ message: string }>("/store/contact", {
        method: "POST",
        body: { name, email, phone, subject, message },
      });
      setSuccess(res.message);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (err: any) {
      setError(err.message || "Could not send message. Please check all fields.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-10 space-y-12 max-w-5xl mx-auto">
      <div className="space-y-2 border-b border-[#e4e9e4] pb-6">
        <p className="text-xs font-medium text-[#15803d]">Support &amp; Enquiries</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111816]">
          Contact GrovaMart
        </h1>
        <p className="text-sm text-[#52605a] max-w-xl">
          Questions about bulk hostel orders, deliveries around LPU Phagwara, or product
          availability? Send us a message directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          {[
            {
              icon: MapPin,
              label: "Dispatch Hub",
              value: "Near LPU Main Gate, Law Gate Road, Phagwara, Punjab 144411",
            },
            {
              icon: Mail,
              label: "Email",
              value: "support@grovamart.in",
            },
            {
              icon: Phone,
              label: "Phone / WhatsApp",
              value: "+91 98765 00000",
            },
            {
              icon: Clock,
              label: "Support Hours",
              value: "Monday – Sunday, 9:00 AM to 10:00 PM IST",
            },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#ecfdf3] text-[#15803d] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-xs font-medium text-[#52605a]">{label}</p>
                <p className="text-sm font-semibold text-[#111816] mt-0.5">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#e4e9e4] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          {success && (
            <div className="p-4 rounded-lg bg-[#ecfdf3] text-[#15803d] text-sm font-medium flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{success}</span>
            </div>
          )}
          {error && (
            <div className="p-4 rounded-lg bg-red-50 text-[#b91c1c] text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111816] mb-1.5">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg bg-white focus:outline-none focus:border-[#15803d]"
              >
                <option value="Order Support">Order Support</option>
                <option value="Bulk Hostel Order">Bulk Hostel Order</option>
                <option value="Product Availability">Product Availability</option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111816] mb-1.5">
              Message *
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#e4e9e4] rounded-lg focus:outline-none focus:border-[#15803d] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-7 py-3 bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
};
