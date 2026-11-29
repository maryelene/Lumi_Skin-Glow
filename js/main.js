import { fetchPublicStoreData, postStoreAction, fetchAdminData } from "./api.js";
import { addToCart, initCartUI, showToast } from "./cart.js";
import { initAIAssistant } from "./ai-assistant.js";

document.addEventListener("DOMContentLoaded", async () => {
  const menuBtn = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  menuBtn?.addEventListener("click", () => navLinks?.classList.toggle("open"));

  initCartUI();
  initAIAssistant();

  const page = document.body.dataset.page;
  if (page === "home") await initHomePage();
  if (page === "products") await initProductsPage();
  if (page === "contact") initContactPage();
  if (page === "admin") initAdminPage();
});

function createProductCardHTML(p) {
  return `
    <article class="product-card">
      <div class="product-img-wrap">
        <span class="badge-cat">${p.category}</span>
        <span class="badge-stock">${p.stock} in stock</span>
        <img src="${p.image}" alt="${p.name}" loading="lazy">
      </div>
      <div class="product-body">
        <span class="product-sub">${p.sub} • ${p.shades || "Standard"}</span>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
        <div class="product-footer">
          <span class="product-price">₱${Number(p.price).toLocaleString()}</span>
          <button class="btn btn-primary btn-sm add-bag-btn" data-id="${p.id}">+ Add to Bag</button>
        </div>
      </div>
    </article>
  `;
}

function bindAddButtons(container, products) {
  container.querySelectorAll(".add-bag-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const prod = products.find(item => item.id === btn.dataset.id);
      if (prod) addToCart(prod);
    });
  });
}

async function initHomePage() {
  const data = await fetchPublicStoreData();
  const featuredGrid = document.getElementById("featured-products-grid");
  const reviewsGrid = document.getElementById("reviews-grid");
  const reviewSelect = document.getElementById("rev-product");
  const reviewForm = document.getElementById("review-form");

  if (featuredGrid) {
    const featured = data.products.slice(0, 4);
    featuredGrid.innerHTML = featured.map(createProductCardHTML).join("");
    bindAddButtons(featuredGrid, data.products);
  }

  if (reviewSelect) {
    reviewSelect.innerHTML = data.products
      .map(p => `<option value="${p.name}">${p.name}</option>`)
      .join("");
  }

  const renderReviews = (reviews) => {
    if (!reviewsGrid) return;
    reviewsGrid.innerHTML = reviews.slice(0, 6).map(r => `
      <div class="card-box">
        <div class="star-rating">${"★".repeat(r.rating)}</div>
        <p class="mb-1">"${r.comment}"</p>
        <strong>${r.name}</strong>
        <div class="review-meta">Verified Buyer • ${r.product}</div>
      </div>
    `).join("");
  };

  renderReviews(data.reviews);

  reviewForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("rev-name").value.trim();
    const product = reviewSelect.value;
    const rating = document.getElementById("rev-rating").value;
    const comment = document.getElementById("rev-comment").value.trim();

    const res = await postStoreAction({ action: "add_review", name, product, rating, comment });
    if (res.success) {
      data.reviews.unshift(res.review);
      renderReviews(data.reviews);
      reviewForm.reset();
      showToast("Thank you! Your review is now live.");
    }
  });
}

async function initProductsPage() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("payment") === "success") {
    showToast("GCash Payment Confirmed! Thank you for shopping at Lumi Skin Glow.");
  }

  const data = await fetchPublicStoreData();
  const grid = document.getElementById("catalog-grid");
  const searchInput = document.getElementById("product-search");
  const pills = document.querySelectorAll(".filter-pill");

  let activeFilter = "All";
  let searchTerm = "";

  const renderCatalog = () => {
    const filtered = data.products.filter(p => {
      const matchesCat = activeFilter === "All" || p.category === activeFilter || p.sub === activeFilter;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm) || p.desc.toLowerCase().includes(searchTerm);
      return matchesCat && matchesSearch;
    });

    if (!filtered.length) {
      grid.innerHTML = `<p>No beauty products matched your filter.</p>`;
      return;
    }

    grid.innerHTML = filtered.map(createProductCardHTML).join("");
    bindAddButtons(grid, data.products);
  };

  pills.forEach(pill => {
    pill.addEventListener("click", () => {
      pills.forEach(b => b.classList.remove("active"));
      pill.classList.add("active");
      activeFilter = pill.dataset.filter;
      renderCatalog();
    });
  });

  searchInput?.addEventListener("input", (e) => {
    searchTerm = e.target.value.toLowerCase().trim();
    renderCatalog();
  });

  renderCatalog();
}

function initContactPage() {
  const form = document.getElementById("contact-form");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type='submit']");
    btn.disabled = true;
    const res = await postStoreAction({
      action: "add_inquiry",
      name: document.getElementById("cnt-name").value.trim(),
      email: document.getElementById("cnt-email").value.trim(),
      subject: document.getElementById("cnt-subject").value.trim(),
      message: document.getElementById("cnt-message").value.trim()
    });
    btn.disabled = false;
    if (res.success) {
      form.reset();
      showToast("Inquiry sent! Our beauty concierge will email you shortly.");
    } else {
      showToast("Failed to send message. Please try again.");
    }
  });
}

function initAdminPage() {
  const loginForm = document.getElementById("admin-login-form");
  const dashboard = document.getElementById("admin-dashboard");
  let currentPin = "";

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    currentPin = document.getElementById("admin-pin").value.trim();
    const res = await fetchAdminData(currentPin);
    if (!res.success) {
      showToast("Invalid Admin PIN");
      return;
    }
    loginForm.classList.add("is-hidden");
    dashboard.classList.remove("is-hidden");
    renderAdminDashboard(res.data, currentPin);
  });
}

function renderAdminDashboard(db, pin) {
  const ordersWrap = document.getElementById("admin-orders-list");
  const inquiriesWrap = document.getElementById("admin-inquiries-list");
  const stockWrap = document.getElementById("admin-stock-list");

  ordersWrap.innerHTML = db.orders.length
    ? db.orders.map(o => `
      <div class="card-box mb-1">
        <strong>${o.orderId}</strong> • ${o.customerName} (${o.phone})<br>
        <small>${o.address}</small><br>
        <div>Total: <strong>₱${Number(o.totalAmount).toLocaleString()}</strong> | GCash Ref: <code>${o.gcashRef}</code></div>
        <div class="mt-1">
          <select data-order-id="${o.orderId}" class="order-status-select">
            ${["Pending GCash Verification", "Paid via GCash", "Shipped", "Delivered", "Cancelled"]
              .map(st => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </div>
      </div>
    `).join("")
    : "<p>No orders yet.</p>";

  ordersWrap.querySelectorAll(".order-status-select").forEach(sel => {
    sel.addEventListener("change", async () => {
      await postStoreAction({ action: "update_order_status", pin, orderId: sel.dataset.orderId, status: sel.value });
      showToast(`Order ${sel.dataset.orderId} updated to ${sel.value}`);
    });
  });

  inquiriesWrap.innerHTML = db.inquiries.length
    ? db.inquiries.map(i => `
      <div class="card-box mb-1">
        <strong>${i.subject}</strong> — ${i.name} (${i.email})
        <p>${i.message}</p>
      </div>
    `).join("")
    : "<p>No customer messages yet.</p>";

  stockWrap.innerHTML = db.products.map(p => `
    <div class="admin-stock-row">
      <span>${p.name}</span>
      <div>
        <input type="number" min="0" value="${p.stock}" id="stk-${p.id}" class="stock-input">
        <button class="btn btn-primary btn-sm save-stk-btn" data-pid="${p.id}">Save</button>
      </div>
    </div>
  `).join("");

  stockWrap.querySelectorAll(".save-stk-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const stock = document.getElementById(`stk-${btn.dataset.pid}`).value;
      await postStoreAction({ action: "update_stock", pin, productId: btn.dataset.pid, stock });
      showToast("Stock updated in Google Drive JSON!");
    });
  });
}
