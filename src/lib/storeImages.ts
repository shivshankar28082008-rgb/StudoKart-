import heroCampusImg from "../assets/images/grovamart_hero_campus_1798567420151.jpg";
import snacksPackImg from "../assets/images/grovamart_snacks_pack_1798567421609.jpg";
import audioTechImg from "../assets/images/grovamart_audio_tech_1798567421173.jpg";
import gamingSetupImg from "../assets/images/grovamart_gaming_setup_1798567421821.jpg";
import homeAppliancesImg from "../assets/images/grovamart_home_appliances_1798567422611.jpg";
import storageComboImg from "../assets/images/grovamart_storage_combo_1798567422290.jpg";

export const STORE_HERO_IMAGE = heroCampusImg;

export const STORE_IMAGE_MAP: Record<string, string> = {
  hero: heroCampusImg,
  snacks: snacksPackImg,
  audio: audioTechImg,
  gaming: gamingSetupImg,
  appliances: homeAppliancesImg,
  storage: storageComboImg,
};

export function resolveStoreProductImage(imageUrl?: string | null, imageKey?: string | null): string {
  if (imageUrl && typeof imageUrl === "string") {
    const clean = imageUrl.trim();
    if (
      clean.startsWith("https://") ||
      clean.startsWith("http://") ||
      clean.startsWith("data:image/") ||
      clean.startsWith("blob:")
    ) {
      return clean;
    }
    if (clean.startsWith("/uploads/") || clean.startsWith("uploads/")) {
      const base = import.meta.env.BASE_URL || "/";
      const normalizedBase = base.endsWith("/") ? base : `${base}/`;
      return `${normalizedBase}${clean.replace(/^\/+/, "")}`;
    }
    if (STORE_IMAGE_MAP[clean]) {
      return STORE_IMAGE_MAP[clean];
    }
  }
  if (imageKey && STORE_IMAGE_MAP[imageKey]) {
    return STORE_IMAGE_MAP[imageKey];
  }
  return heroCampusImg;
}

export function getCategoryImage(slugOrName: string): string {
  const s = slugOrName.toLowerCase();
  if (s.includes("snack") || s.includes("food")) return snacksPackImg;
  if (s.includes("electr") || s.includes("audio")) return audioTechImg;
  if (s.includes("computer") || s.includes("accessor") || s.includes("combo")) return storageComboImg;
  if (s.includes("gam")) return gamingSetupImg;
  if (s.includes("home") || s.includes("appliance")) return homeAppliancesImg;
  if (s.includes("personal") || s.includes("care")) return heroCampusImg;
  return heroCampusImg;
}
