export function initAIAssistant() {
  const fab = document.getElementById("ai-fab");
  const win = document.getElementById("ai-window");
  const closeBtn = document.getElementById("ai-close");
  const form = document.getElementById("ai-form");
  const input = document.getElementById("ai-input");
  const messages = document.getElementById("ai-messages");

  if (!fab || !win) return;

  fab.addEventListener("click", () => win.classList.toggle("open"));
  closeBtn?.addEventListener("click", () => win.classList.remove("open"));

  document.querySelectorAll(".ai-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      handleUserPrompt(chip.textContent);
    });
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    handleUserPrompt(text);
  });

  function appendMessage(text, sender) {
    const div = document.createElement("div");
    div.className = `ai-msg ${sender}`;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  function handleUserPrompt(query) {
    appendMessage(query, "user");
    const q = query.toLowerCase();
    let reply = "I can help you build a skincare routine, pick makeup shades, or pay with GCash! Ask me about oily skin, dry skin, lip tints, foundations, or shipping.";

    if (q.includes("oily") || q.includes("acne") || q.includes("redness") || q.includes("sensitive")) {
      reply = "For oily or acne-prone skin, use the Luxe Organix Cica Rescue 5-Step Regimen (Low pH Cleanser + 30% Centella Serum) and set your base with Sea Makeup Acne Blur Loose Setting Powder (₱269)!";
    } else if (q.includes("dry") || q.includes("moistur") || q.includes("hydrate")) {
      reply = "For weightless hydration, apply Luxe Organix Aloe Vera 99.85% Soothing Gel (₱149) before sunscreen, and wear Focallure Juicy Hydrating Lip Tint (₱179) for soft, glossy lips.";
    } else if (q.includes("lip") || q.includes("tint") || q.includes("blush")) {
      reply = "For a soft blurred matte finish, choose Focallure Velvet Matte Pro-Blur Lip Tint (₱189). For glass-skin shine, try Focallure Mirror Glossy Lip Tint (₱199) with Vice Cosmetics Creamy Blush Stick (₱245)!";
    } else if (q.includes("foundation") || q.includes("concealer") || q.includes("base")) {
      reply = "Spot-conceal with O.TWO.O High-Coverage Liquid Concealer (₱219) and apply bareMinerals BAREPRO 24HR Matte Foundation (₱1,450) for breathable full coverage.";
    } else if (q.includes("gcash") || q.includes("pay") || q.includes("shipping")) {
      reply = "Select your items, open your Bag, and tap Proceed to GCash Checkout. You can pay via PayMongo GCash or send directly to 0917-555-8899 and enter your reference number!";
    }

    setTimeout(() => appendMessage(reply, "bot"), 350);
  }
}
