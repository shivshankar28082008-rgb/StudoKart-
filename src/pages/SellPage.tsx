import React, { useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { PlusCircle, UploadCloud, AlertCircle, CheckCircle2, X } from "lucide-react";

interface SellPageProps {
  setCurrentTab: (tab: string, param?: string) => void;
}

const CATEGORIES = [
  "Books",
  "Electronics",
  "Furniture",
  "Cycles",
  "Hostel Essentials",
  "Clothing",
  "Bags",
  "Kitchen Items",
  "Stationery",
  "Others",
];

const CONDITIONS = [
  "Like New",
  "Excellent",
  "Very Good",
  "Good",
  "Fair",
];

const processImageFile = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDimension = 1280;
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/jpeg", 0.86);
          resolve(compressed);
          return;
        }
        resolve(dataUrl);
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
};

export const SellPage: React.FC<SellPageProps> = ({ setCurrentTab }) => {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Books");
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState("Like New");
  const [location, setLocation] = useState(user?.hostel || user?.campus || "A Block Hostel");
  const [description, setDescription] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [imageDataUrls, setImageDataUrls] = useState<string[]>([]);
  const [fallbackImageUrl, setFallbackImageUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = (Array.from(e.target.files) as File[]).slice(0, 5); // Max 5 images
      setImageFiles(filesArray);

      // Process all images to high-resolution optimized data URLs
      const processedPromises = filesArray.map((file) => processImageFile(file));
      const processedUrls = await Promise.all(processedPromises);
      const validUrls = processedUrls.filter((u) => u && u.length > 0);
      setImagePreviews(validUrls);
      setImageDataUrls(validUrls);
    }
  };

  const removePreview = (index: number) => {
    const updatedFiles = imageFiles.filter((_, i) => i !== index);
    const updatedPreviews = imagePreviews.filter((_, i) => i !== index);
    const updatedDataUrls = imageDataUrls.filter((_, i) => i !== index);
    setImageFiles(updatedFiles);
    setImagePreviews(updatedPreviews);
    setImageDataUrls(updatedDataUrls);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError("Please login to list an item.");
      setCurrentTab("login");
      return;
    }

    if (!name.trim() || !price || !description.trim() || !location.trim()) {
      setError("Please complete all required listing fields.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("category", category);
      formData.append("type", "buy");
      formData.append("price", price);
      formData.append("condition", condition);
      formData.append("location", location.trim());
      formData.append("description", description.trim());

      if (imageDataUrls.length > 0) {
        formData.append("imageDataUrls", JSON.stringify(imageDataUrls));
      }

      if (imageFiles.length > 0) {
        imageFiles.forEach((file) => {
          formData.append("images", file);
        });
      } else if (fallbackImageUrl.trim()) {
        formData.append("imageUrl", fallbackImageUrl.trim());
      }

      await apiRequest("/products", {
        method: "POST",
        body: formData,
        isFormData: true,
      });

      setSuccess(true);
      setTimeout(() => {
        setCurrentTab("profile");
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to publish listing.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
        <PlusCircle className="w-12 h-12 text-[#7752fe] mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">List an Item on StudoKart</h2>
        <p className="text-xs text-slate-500">
          You must be logged into your student account to create a listing.
        </p>
        <div className="flex gap-2 justify-center pt-2">
          <button
            onClick={() => setCurrentTab("login")}
            className="px-4 py-2 bg-[#7752fe] text-white text-xs font-bold rounded-xl"
          >
            Login to Account
          </button>
          <button
            onClick={() => setCurrentTab("register")}
            className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-6">
      {/* Header */}
      <div>
        <span className="text-xs font-black uppercase tracking-wider text-[#7752fe] bg-[#7752fe]/10 px-3 py-1 rounded-full">
          Create Campus Listing
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
          List an Item for Sale
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Reach fellow student buyers across hostels, PGs, and departments. Simple in-person cash/UPI deals.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 text-xs font-semibold rounded-2xl border border-red-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl border border-emerald-200 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Listing published successfully! Redirecting to your active listings...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#e8e3fc] p-6 sm:p-8 shadow-xs space-y-6">
        {/* Item Title */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
            Product Title <span className="text-red-500">*</span>
          </label>
          <input
            id="sell-product-title"
            type="text"
            required
            placeholder="e.g. Casio Scientific Calculator FX-991EX, Hero Cycle, Study Table"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#7752fe]"
          />
        </div>

        {/* Category & Condition */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              id="sell-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Condition <span className="text-red-500">*</span>
            </label>
            <select
              id="sell-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:border-[#7752fe]"
            >
              {CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Price & Hostel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Price (₹) <span className="text-red-500">*</span>
            </label>
            <input
              id="sell-price"
              type="number"
              min="1"
              required
              placeholder="e.g. 450"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#7752fe]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Hostel / PG / Pickup Spot <span className="text-red-500">*</span>
            </label>
            <input
              id="sell-location"
              type="text"
              required
              placeholder="e.g. A Block Hostel, Bharat PG, Near Central Library"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7752fe]"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
            Description &amp; Specifications <span className="text-red-500">*</span>
          </label>
          <textarea
            id="sell-description"
            rows={4}
            required
            placeholder="Describe usage history, included accessories, why it's useful for students..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7752fe] resize-none"
          />
        </div>

        {/* Multiple Images Upload & URL fallback */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Product Photos (Up to 5)
          </label>

          <div className="border-2 border-dashed border-slate-200 hover:border-[#7752fe] rounded-2xl p-6 text-center bg-slate-50/50 transition">
            <UploadCloud className="w-8 h-8 text-[#7752fe] mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">
              Drag &amp; drop images or click to select
            </p>
            <p className="text-[11px] text-slate-400 mt-1">PNG, JPG or WebP up to 10MB each</p>
            <input
              id="sell-images-input"
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="mt-3 block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#7752fe]/10 file:text-[#7752fe] hover:file:bg-[#7752fe]/20 cursor-pointer"
            />
          </div>

          {/* Image Previews */}
          {imagePreviews.length > 0 && (
            <div className="flex items-center gap-3 overflow-x-auto pt-2">
              {imagePreviews.map((preview, i) => (
                <div key={i} className="relative w-20 h-20 rounded-2xl overflow-hidden border border-slate-200 shrink-0">
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePreview(i)}
                    className="absolute top-1 right-1 p-1 bg-slate-900/80 text-white rounded-full hover:bg-red-600 transition"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              Or provide an Image URL (Optional)
            </label>
            <input
              id="sell-image-url"
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={fallbackImageUrl}
              onChange={(e) => setFallbackImageUrl(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#7752fe]"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setCurrentTab("browse")}
            className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="publish-listing-btn"
            type="submit"
            disabled={submitting || success}
            className="px-6 py-3 bg-[#7752fe] hover:bg-[#633eed] disabled:opacity-50 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-[#7752fe]/25 flex items-center gap-2 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{submitting ? "Publishing Listing..." : "Publish on StudoKart"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
