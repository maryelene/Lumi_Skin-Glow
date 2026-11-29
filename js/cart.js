import { STORE_CONFIG } from "./config.js";
import { postStoreAction } from "./api.js";

const CART_KEY = "lumi_skin_glow_cart_v1";

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function addToCart(product) {
  const cart = getCart();
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image: product.image,
      qty: 1
    });
  }
  saveCart(cart);
  renderCartDrawer();
  showToast(`Added ${product.name} to bag`);
}

export function updateItemQty(id, delta) {
  let cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== id);
  }
  saveCart(cart);
  renderCartDrawer();
}

export function updateCartBadge() {
  const badge = document.getElementById("cart-count");
  if (!badge) return;
  const totalQty = getCart().reduce((sum, i) => sum + i.qty, 0);
  badge.textContent = totalQty;
}

export function renderCartDrawer() {
  const listEl = document.getElementById("cart-items-list");
  const totalEl = document.getElementById("cart-total-amount");
  if (!listEl || !totalEl) return;

  const cart = getCart();
  if (!cart.length) {
    listEl.innerHTML = `<p>Your beauty bag is currently empty.</p>`;
    totalEl.textContent = "₱0.00";
    return;
  }

  let total = 0;
  listEl.innerHTML = cart.map(item => {
    total += item.price * item.qty;
    return `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="flex-1">
          <strong>${item.name}</strong>
          <div>₱${item.price.toLocaleString()}</div>
          <div class="qty-controls">
            <button class="qty-btn" data-qty-id="${item.id}" data-delta="-1">-</button>
            <span>${item.qty}</span>
            <button class="qty-btn" data-qty-id="${item.id}" data-delta="1">+</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  totalEl.textContent = `₱${total.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

  listEl.querySelectorAll(".qty-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      updateItemQty(btn.dataset.qtyId, Number(btn.dataset.delta));
    });
  });
}

export function initCartUI() {
  updateCartBadge();
  renderCartDrawer();

  const openBtn = document.getElementById("open-cart-btn");
  const closeBtn = document.getElementById("close-cart-btn");
  const backdrop = document.getElementById("cart-backdrop");
  const drawer = document.getElementById("cart-drawer");
  const checkoutOpenBtn = document.getElementById("open-gcash-modal-btn");
  const gcashModal = document.getElementById("gcash-modal");
  const closeGcashBtn = document.getElementById("close-gcash-modal");
  const gcashForm = document.getElementById("gcash-checkout-form");

  const toggleDrawer = (show) => {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle("open", show);
    backdrop.classList.toggle("open", show);
  };

  openBtn?.addEventListener("click", () => toggleDrawer(true));
  closeBtn?.addEventListener("click", () => toggleDrawer(false));
  backdrop?.addEventListener("click", () => toggleDrawer(false));

  checkoutOpenBtn?.addEventListener("click", () => {
    const cart = getCart();
    if (!cart.length) {
      showToast("Add items to your bag first!");
      return;
    }
    toggleDrawer(false);
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const modalTotal = document.getElementById("gcash-payable-amount");
    if (modalTotal) modalTotal.textContent = `₱${total.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;
    gcashModal?.classList.add("open");
  });

  closeGcashBtn?.addEventListener("click", () => gcashModal?.classList.remove("open"));

  gcashForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = gcashForm.querySelector("button[type='submit']");
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing GCash Checkout...";

    const cart = getCart();
    const totalAmount = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const customerName = document.getElementById("chk-name").value.trim();
    const email = document.getElementById("chk-email").value.trim();
    const phone = document.getElementById("chk-phone").value.trim();
    const address = document.getElementById("chk-address").value.trim();
    const gcashRef = document.getElementById("chk-ref").value.trim();

    try {
      const payRes = await fetch(STORE_CONFIG.apiCheckoutEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          customerName,
          email,
          phone,
          origin: window.location.origin
        })
      });
      const payData = await payRes.json();

      const orderRes = await postStoreAction({
        action: "create_order",
        customerName,
        email,
        phone,
        address,
        items: cart,
        totalAmount,
        gcashRef: gcashRef || payData.sessionId || "GCASH-EXPRESS",
        status: payData.mode === "paymongo" ? "Awaiting PayMongo GCash" : "Pending GCash Verification"
      });

      saveCart([]);
      renderCartDrawer();
      gcashModal?.classList.remove("open");

      if (payData.mode === "paymongo" && payData.checkoutUrl) {
        window.location.href = payData.checkoutUrl;
        return;
      }

      const refCode = orderRes.order?.orderId || "LSG-CONFIRMED";
      alert(`Order Placed Successfully!\nOrder ID: ${refCode}\nGCash Recipient: ${STORE_CONFIG.gcashAccountName} (${STORE_CONFIG.gcashNumber})\nKeep your GCash reference handy for fast dispatch.`);
    } catch (err) {
      showToast("Checkout error: " + err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Confirm & Pay via GCash";
    }
  });
}

export function showToast(message) {
  let toast = document.getElementById("global-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "global-toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}
