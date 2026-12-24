import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { UserPlus, AlertCircle } from "lucide-react";

interface RegisterPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const RegisterPage: React.FC<RegisterPageProps> = ({ setCurrentTab }) => {
  const { register, loginWithGoogle } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [studentId, setStudentId] = useState("");
  const [campus, setCampus] = useState("Main Engineering Campus");
  const [hostel, setHostel] = useState("A Block Hostel");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      await loginWithGoogle();
      setCurrentTab("browse");
    } catch (err: any) {
      setError(err.message || "Google sign-in failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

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

  const isBusy = loading || googleLoading;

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
        <button
          id="register-google-btn"
          type="button"
          onClick={handleGoogleSignUp}
          disabled={isBusy}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 shadow-xs flex items-center justify-center gap-2.5 transition cursor-pointer"
        >
          <GoogleIcon />
          <span>{googleLoading ? "Connecting Google..." : "Continue with Google"}</span>
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            or register with email
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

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
            disabled={isBusy}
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
