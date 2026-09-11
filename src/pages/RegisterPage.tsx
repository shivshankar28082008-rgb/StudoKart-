import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { UserPlus, AlertCircle } from "lucide-react";

interface RegisterPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ setCurrentTab }) => {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [studentId, setStudentId] = useState("");
  const [campus, setCampus] = useState("Main Engineering Campus");
  const [hostel, setHostel] = useState("A Block Hostel");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password;
    const trimmedStudentId = studentId.trim();
    const trimmedPhone = phone.trim();
    const trimmedCampus = campus.trim();
    const trimmedHostel = hostel.trim();

    if (
      !trimmedName ||
      !trimmedEmail ||
      !trimmedPassword ||
      !trimmedStudentId ||
      !trimmedPhone ||
      !trimmedCampus ||
      !trimmedHostel
    ) {
      setError("All registration fields are required.");
      return;
    }

    if (trimmedEmail.length < 5 || !trimmedEmail.includes("@")) {
      setError("Please enter a valid student email address.");
      return;
    }

    if (trimmedPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register({
        fullName: trimmedName,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
        phone: trimmedPhone,
        studentId: trimmedStudentId,
        campus: trimmedCampus,
        hostel: trimmedHostel,
      });
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Failed to register student account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto my-12 py-6 space-y-6">
      <div className="text-center">
        <img
          src="https://i.ibb.co/SXRW910S/Chat-GPT-Image-Sep-2-2026-12-54-40-AM.png"
          alt="StudoKart Logo"
          className="w-14 h-14 object-cover rounded-2xl mx-auto shadow-lg shadow-[#7752fe]/25 mb-3 border border-[#e8e3fc]"
        />
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Create Student Account
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Join StudoKart to buy and sell textbooks and hostel essentials with classmates.
        </p>
      </div>

      {error && (
        <div
          id="register-error-alert"
          className="p-3.5 bg-red-50 text-red-700 text-xs font-semibold rounded-2xl border border-red-200 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              id="register-name-input"
              type="text"
              required
              placeholder="e.g. Rohan Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                College Email <span className="text-red-500">*</span>
              </label>
              <input
                id="register-email-input"
                type="email"
                required
                placeholder="rohan@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <input
                id="register-password-input"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Student / Roll ID <span className="text-red-500">*</span>
              </label>
              <input
                id="register-studentid-input"
                type="text"
                required
                placeholder="e.g. 21BCE1045"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Phone Number (WhatsApp/UPI) <span className="text-red-500">*</span>
              </label>
              <input
                id="register-phone-input"
                type="tel"
                required
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Campus / College <span className="text-red-500">*</span>
              </label>
              <input
                id="register-campus-input"
                type="text"
                required
                placeholder="e.g. Main Engineering Campus"
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Hostel / PG <span className="text-red-500">*</span>
              </label>
              <input
                id="register-hostel-input"
                type="text"
                required
                placeholder="e.g. A Block Hostel"
                value={hostel}
                onChange={(e) => setHostel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-[#7752fe]"
              />
            </div>
          </div>

          <button
            id="register-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white font-black rounded-xl shadow-md shadow-[#7752fe]/25 flex items-center justify-center gap-2 transition cursor-pointer mt-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? "Creating Account..." : "Register as Verified Student"}</span>
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-slate-500">
            Already have an account?{" "}
            <button
              id="register-to-login-btn"
              onClick={() => setCurrentTab("login")}
              className="font-bold text-[#7752fe] hover:underline cursor-pointer"
            >
              Login here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
