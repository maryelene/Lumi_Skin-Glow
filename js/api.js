import { STORE_CONFIG } from "./config.js";

export async function fetchPublicStoreData() {
  try {
    const res = await fetch(`${STORE_CONFIG.apiStoreEndpoint}?action=public`);
    const json = await res.json();
    if (json.success && json.data) {
      return json.data;
    }
  } catch (err) {
    console.warn("Loaded local catalog fallback:", err.message);
  }
  return {
    products: STORE_CONFIG.fallbackProducts,
    reviews: [
      { name: "Clarisse M.", product: "Sea Makeup Acne Blur Loose Setting Powder", rating: 5, comment: "Zero flashback and keeps my T-zone matte even in humid weather!", date: "2026-11-12" },
      { name: "Andrea D.", product: "Luxe Organix Cica Rescue 5-Step Regimen", rating: 5, comment: "Calmed my redness in one week. The 30% Cica serum is a holy grail.", date: "2026-11-18" },
      { name: "Janelle R.", product: "Vice Cosmetics One & Done Creamy Blush Stick", rating: 5, comment: "Shade Flutter melts like butter over foundation without lifting it!", date: "2026-11-24" }
    ]
  };
}

export async function postStoreAction(payload) {
  const res = await fetch(STORE_CONFIG.apiStoreEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function fetchAdminData(pin) {
  const res = await fetch(`${STORE_CONFIG.apiStoreEndpoint}?action=admin&pin=${encodeURIComponent(pin)}`);
  return res.json();
}
