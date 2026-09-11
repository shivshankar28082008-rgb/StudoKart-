import React, { useState } from "react";
import { PurchaseRequest } from "../types";
import { apiRequest } from "../services/api";
import { X, Check, MapPin, Clock, MessageSquare, AlertCircle } from "lucide-react";

interface MeetupDetailsModalProps {
  request: PurchaseRequest;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const MeetupDetailsModal: React.FC<MeetupDetailsModalProps> = ({
  request,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [meetupLocation, setMeetupLocation] = useState(
    request.meetupLocation || "Central Library Entrance"
  );
  const [meetupTime, setMeetupTime] = useState(request.meetupTime || "Today at 5:30 PM");
  const [sellerNote, setSellerNote] = useState("Sounds good! Looking forward to meeting.");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiRequest(`/requests/${request.id}/accept`, {
        method: "PATCH",
        body: {
          meetupLocation,
          meetupTime,
          sellerNote,
        },
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to accept request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4">
          <span className="text-xs font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            Confirm Campus Meetup
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            Accept Request from {request.buyer?.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Set or confirm the campus handoff spot and timing.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAccept} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#7752fe]" /> Campus Meetup Location
            </label>
            <input
              id="confirm-meetup-location"
              type="text"
              required
              value={meetupLocation}
              onChange={(e) => setMeetupLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe]"
              placeholder="e.g. Central Library, Main Canteen, B Block Gate"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#7752fe]" /> Confirmed Time
            </label>
            <input
              id="confirm-meetup-time"
              type="text"
              required
              value={meetupTime}
              onChange={(e) => setMeetupTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe]"
              placeholder="e.g. Today at 5:30 PM"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-[#7752fe]" /> Quick Note to Buyer
            </label>
            <textarea
              id="confirm-seller-note"
              rows={2}
              value={sellerNote}
              onChange={(e) => setSellerNote(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-accept-btn"
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{submitting ? "Accepting..." : "Confirm & Accept Request"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
