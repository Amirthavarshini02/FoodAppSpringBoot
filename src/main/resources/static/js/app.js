// Stores full menu, filtered menu, cart items, active category, and search query
let allFoods = [];
let foodMenu = [];
let cart = {}; // { foodItemId: { item, quantity } }
let activeCategory = "";
let searchQuery = "";

const CATEGORY_META = {
    "": { tint: "bg-tint-all", img: "/images/hero-platter.jpg", label: "All" },
    "Pizza": { tint: "bg-tint-pizza", img: "/images/margherita-pizza.jpg" },
    "Burgers": { tint: "bg-tint-burgers", img: "/images/cheeseburger.jpg" },
    "Asian": { tint: "bg-tint-asian", img: "/images/asian-bowl.jpg" },
    "Pasta": { tint: "bg-tint-pasta", img: "/images/pasta.jpg" },
    "Salads": { tint: "bg-tint-salads", img: "/images/salad.jpg" },
    "Desserts": { tint: "bg-tint-desserts", img: "/images/dessert.jpg" },
    "Drinks": { tint: "bg-tint-drinks", img: "/images/mango-smoothie.jpg" },
    "Grilled": { tint: "bg-tint-grilled", img: "/images/hero-platter.jpg" }
};

document.addEventListener("DOMContentLoaded", () => {
    updateAuthUI();
    loadFoods();
});

// ========================
// CURRENCY & IMAGE HELPERS
// ========================

function formatINR(amount) {
    return `\u20B9${Number(amount).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function getFoodImage(item) {
    if (item && item.imageUrl) {
        return item.imageUrl;
    }
    const meta = CATEGORY_META[item?.category] || CATEGORY_META[""];
    return meta.img;
}

// ========================
// AUTHENTICATION HELPERS
// ========================

function getAuth() {
    const raw = localStorage.getItem("foodapp_auth");
    return raw ? JSON.parse(raw) : null;
}

function saveAuth(authData) {
    localStorage.setItem("foodapp_auth", JSON.stringify(authData));
    updateAuthUI();
}

function logout() {
    localStorage.removeItem("foodapp_auth");
    cart = {};
    renderCart();
    updateAuthUI();
    showSection("menu");
    showAlert("You have been logged out.", "info");
}

function updateAuthUI() {
    const auth = getAuth();
    const userBadge = document.getElementById("user-badge");
    const loginBtn = document.getElementById("login-open-btn");
    const avatarBtn = document.getElementById("avatar-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const drawerLoginBtn = document.getElementById("drawer-login-btn");
    const drawerUserCard = document.getElementById("drawer-user-card");
    const navOrdersBtn = document.getElementById("nav-orders-btn");
    const navAdminBtn = document.getElementById("nav-admin-btn");
    const drawerOrdersBtn = document.getElementById("drawer-orders-btn");
    const drawerAdminBtn = document.getElementById("drawer-admin-btn");
    const loginHint = document.getElementById("login-hint");

    if (auth && auth.token) {
        userBadge.textContent = `${auth.name} (${auth.role})`;
        userBadge.classList.remove("d-none");
        loginBtn.classList.add("d-none");
        avatarBtn.classList.remove("d-none");
        logoutBtn.classList.remove("d-none");
        drawerLoginBtn.classList.add("d-none");
        drawerUserCard.classList.remove("d-none");
        document.getElementById("drawer-user-name").textContent = auth.name;
        document.getElementById("drawer-user-email").textContent = auth.email;
        document.getElementById("drawer-user-role").textContent = auth.role;

        navOrdersBtn.classList.remove("d-none");
        drawerOrdersBtn.classList.remove("d-none");
        loginHint.classList.add("d-none");

        const isAdmin = auth.role === "ADMIN";
        navAdminBtn.classList.toggle("d-none", !isAdmin);
        drawerAdminBtn.classList.toggle("d-none", !isAdmin);
    } else {
        userBadge.classList.add("d-none");
        loginBtn.classList.remove("d-none");
        avatarBtn.classList.add("d-none");
        logoutBtn.classList.add("d-none");
        drawerLoginBtn.classList.remove("d-none");
        drawerUserCard.classList.add("d-none");

        navOrdersBtn.classList.add("d-none");
        navAdminBtn.classList.add("d-none");
        drawerOrdersBtn.classList.add("d-none");
        drawerAdminBtn.classList.add("d-none");
        loginHint.classList.remove("d-none");
    }

    renderCart();
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
        const data = await apiFetch("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });
        saveAuth(data);
        closeAuthModal();
        showAlert(`Welcome back, ${data.name}!`, "success");
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    try {
        const data = await apiFetch("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password })
        });
        saveAuth(data);
        closeAuthModal();
        showAlert(`Account created! Welcome, ${data.name}.`, "success");
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

function closeAuthModal() {
    const modalEl = document.getElementById("authModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
}

// ========================
// NAVIGATION
// ========================

function showSection(section) {
    document.getElementById("menu-section").classList.add("d-none");
    document.getElementById("orders-section").classList.add("d-none");
    document.getElementById("admin-section").classList.add("d-none");

    document.getElementById("nav-menu-btn").classList.remove("active");
    document.getElementById("nav-orders-btn").classList.remove("active");
    document.getElementById("nav-admin-btn").classList.remove("active");

    if (section === "menu") {
        document.getElementById("menu-section").classList.remove("d-none");
        document.getElementById("nav-menu-btn").classList.add("active");
        loadFoods(activeCategory);
    } else if (section === "orders") {
        document.getElementById("orders-section").classList.remove("d-none");
        document.getElementById("nav-orders-btn").classList.add("active");
        loadMyOrders();
    } else if (section === "admin") {
        document.getElementById("admin-section").classList.remove("d-none");
        document.getElementById("nav-admin-btn").classList.add("active");
        loadFoods();
        loadAllOrders();
    }
}

// ========================
// FOOD MENU, SEARCH & CART
// ========================

async function loadFoods(category = "") {
    activeCategory = category;
    try {
        // Load full menu for category counts & featured row, and filter via API when category is chosen
        allFoods = await apiFetch("/api/foods");
        foodMenu = category
            ? await apiFetch(`/api/foods?category=${encodeURIComponent(category)}`)
            : allFoods;

        renderFeaturedRow();
        renderCategories();
        renderFoodMenu();
        renderAdminFoodTable();
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

function filterCategory(category) {
    loadFoods(category);
}

function handleSearch(query) {
    searchQuery = query.trim().toLowerCase();
    renderFoodMenu();
}

function renderFeaturedRow() {
    const container = document.getElementById("featured-row");
    if (!container || allFoods.length === 0) return;

    const primary = allFoods.find(f => f.name.toLowerCase().includes("platter")) || allFoods[0];
    const secondary = allFoods.find(f => f.name.toLowerCase().includes("butter chicken")) || allFoods[Math.min(1, allFoods.length - 1)];

    container.innerHTML = [primary, secondary].map((item, idx) => `
        <div class="hero-banner-card" onclick="addToCart(${item.id})">
            <img src="${escapeHtml(getFoodImage(item))}" alt="${escapeHtml(item.name)}">
            <div class="hero-banner-overlay">
                <span class="hero-badge">${idx === 0 ? "Chef's Special" : "Trending Now"}</span>
                <div class="d-flex justify-content-between align-items-end gap-2">
                    <div>
                        <h3 class="h5 fw-bold mb-0">${escapeHtml(item.name)}</h3>
                        <small class="text-white-50">${escapeHtml(item.category)}</small>
                    </div>
                    <span class="badge bg-white text-dark rounded-pill px-3 py-2 fw-bold">
                        ${formatINR(item.price)} &bull; + Add
                    </span>
                </div>
            </div>
        </div>
    `).join("");
}

function renderCategories() {
    const container = document.getElementById("category-filters");
    if (!container) return;

    // Count items per category from allFoods
    const counts = {};
    allFoods.forEach(item => {
        counts[item.category] = (counts[item.category] || 0) + 1;
    });

    const categories = ["", ...Object.keys(counts)];

    container.innerHTML = categories.map(cat => {
        const meta = CATEGORY_META[cat] || { tint: "bg-tint-grilled", img: "/images/hero-platter.jpg" };
        const label = cat === "" ? "All" : cat;
        const count = cat === "" ? allFoods.length : counts[cat];
        const isActive = activeCategory === cat;

        return `
            <button type="button" class="category-card ${isActive ? "active" : ""}" onclick="filterCategory('${escapeJs(cat)}')">
                <div class="category-thumb-wrap ${meta.tint}">
                    <img src="${escapeHtml(meta.img)}" alt="${escapeHtml(label)}">
                </div>
                <div class="category-info">
                    <div class="category-name">${escapeHtml(label)}</div>
                    <div class="category-count">${count} dish${count === 1 ? "" : "es"}</div>
                </div>
            </button>
        `;
    }).join("");
}

function renderFoodMenu() {
    const container = document.getElementById("food-list");
    const titleEl = document.getElementById("menu-section-title");
    const countEl = document.getElementById("menu-count-label");

    const filtered = foodMenu.filter(item => {
        if (!searchQuery) return true;
        return (
            item.name.toLowerCase().includes(searchQuery) ||
            item.category.toLowerCase().includes(searchQuery) ||
            (item.description && item.description.toLowerCase().includes(searchQuery))
        );
    });

    titleEl.textContent = activeCategory ? `${activeCategory} Dishes` : "Popular Dishes";
    countEl.textContent = `${filtered.length} available`;

    if (filtered.length === 0) {
        container.innerHTML = `<div class="col-12"><p class="text-muted">No matching dishes found.</p></div>`;
        return;
    }

    container.innerHTML = filtered.map(item => `
        <div class="col-sm-6">
            <div class="dish-card">
                <div class="dish-img-wrap">
                    <img src="${escapeHtml(getFoodImage(item))}" alt="${escapeHtml(item.name)}">
                    <span class="dish-category-tag">${escapeHtml(item.category)}</span>
                </div>
                <div class="dish-body">
                    <h5 class="dish-title">${escapeHtml(item.name)}</h5>
                    <p class="dish-desc">${escapeHtml(item.description || "")}</p>
                    <div class="d-flex justify-content-between align-items-center mt-auto">
                        <span class="dish-price">${formatINR(item.price)}</span>
                        <div class="d-flex align-items-center gap-2">
                            <input type="number" id="qty-${item.id}" class="form-control form-control-sm text-center rounded-pill" style="width: 58px;" value="1" min="1" max="50">
                            <button class="btn btn-add-dish" onclick="addToCart(${item.id})">+ Add</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join("");
}

function addToCart(foodId) {
    const food = allFoods.find(f => f.id === foodId) || foodMenu.find(f => f.id === foodId);
    if (!food) return;

    const qtyInput = document.getElementById(`qty-${foodId}`);
    const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : "1", 10) || 1);

    if (cart[foodId]) {
        cart[foodId].quantity += qty;
    } else {
        cart[foodId] = { item: food, quantity: qty };
    }

    renderCart();
}

function removeFromCart(foodId) {
    delete cart[foodId];
    renderCart();
}

function renderCart() {
    const cartItemsEl = document.getElementById("cart-items");
    const cartCountEl = document.getElementById("cart-count");
    const cartTotalEl = document.getElementById("cart-total");
    const placeOrderBtn = document.getElementById("place-order-btn");

    const entries = Object.values(cart);
    const totalCount = entries.reduce((sum, entry) => sum + entry.quantity, 0);
    const totalAmount = entries.reduce((sum, entry) => sum + Number(entry.item.price) * entry.quantity, 0);

    cartCountEl.textContent = `${totalCount} item${totalCount === 1 ? "" : "s"}`;
    cartTotalEl.textContent = formatINR(totalAmount);

    const auth = getAuth();
    placeOrderBtn.disabled = entries.length === 0 || !auth;

    if (entries.length === 0) {
        cartItemsEl.innerHTML = `<p class="text-muted small mb-0">Your cart is empty. Tap + Add on any dish.</p>`;
        return;
    }

    cartItemsEl.innerHTML = entries.map(({ item, quantity }) => `
        <div class="d-flex justify-content-between align-items-center mb-2 small">
            <div class="d-flex align-items-center gap-2">
                <img src="${escapeHtml(getFoodImage(item))}" alt="${escapeHtml(item.name)}" class="admin-food-thumb">
                <div>
                    <div class="fw-semibold">${escapeHtml(item.name)}</div>
                    <div class="text-muted">${quantity} &times; ${formatINR(item.price)}</div>
                </div>
            </div>
            <div class="d-flex align-items-center gap-2">
                <span class="fw-bold">${formatINR(Number(item.price) * quantity)}</span>
                <button class="btn btn-sm btn-outline-danger rounded-circle py-0 px-2" onclick="removeFromCart(${item.id})">&times;</button>
            </div>
        </div>
    `).join("");
}

// ========================
// CUSTOMER ORDERS
// ========================

async function placeOrder() {
    const entries = Object.values(cart);
    if (entries.length === 0) return;

    const payload = {
        items: entries.map(e => ({
            foodItemId: e.item.id,
            quantity: e.quantity
        }))
    };

    try {
        const order = await apiFetch("/api/orders", {
            method: "POST",
            body: JSON.stringify(payload)
        });
        cart = {};
        renderCart();
        showAlert(`Order #${order.id} placed successfully! Total: ${formatINR(order.totalAmount)}`, "success");
        showSection("orders");
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function loadMyOrders() {
    const container = document.getElementById("my-orders-list");
    try {
        const orders = await apiFetch("/api/orders/my");
        if (orders.length === 0) {
            container.innerHTML = `<div class="col-12"><p class="text-muted">You have not placed any orders yet.</p></div>`;
            return;
        }

        container.innerHTML = orders.map(order => `
            <div class="col-md-6">
                <div class="app-surface-card p-3">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="fw-bold">Order #${order.id}</span>
                        ${statusBadge(order.status)}
                    </div>
                    <div class="text-muted small mb-2">${formatDate(order.orderDate)}</div>
                    <ul class="list-group list-group-flush mb-3">
                        ${order.items.map(i => `
                            <li class="list-group-item px-0 d-flex justify-content-between small">
                                <span>${escapeHtml(i.foodName)} &times; ${i.quantity}</span>
                                <span>${formatINR(i.subtotal)}</span>
                            </li>
                        `).join("")}
                    </ul>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="fw-bold">Total: ${formatINR(order.totalAmount)}</span>
                        ${order.status === "PENDING"
                            ? `<button class="btn btn-outline-danger btn-sm rounded-pill px-3" onclick="cancelOrder(${order.id})">Cancel Order</button>`
                            : ""}
                    </div>
                </div>
            </div>
        `).join("");
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function cancelOrder(orderId) {
    try {
        await apiFetch(`/api/orders/${orderId}/cancel`, { method: "PUT" });
        showAlert(`Order #${orderId} cancelled.`, "info");
        loadMyOrders();
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

// ========================
// ADMIN OPERATIONS
// ========================

function renderAdminFoodTable() {
    const tbody = document.getElementById("admin-food-table");
    if (!tbody) return;

    tbody.innerHTML = allFoods.map(item => `
        <tr>
            <td>
                <div class="d-flex align-items-center gap-2">
                    <img src="${escapeHtml(getFoodImage(item))}" alt="${escapeHtml(item.name)}" class="admin-food-thumb">
                    <span class="fw-semibold">${escapeHtml(item.name)}</span>
                </div>
            </td>
            <td>${escapeHtml(item.category)}</td>
            <td class="fw-semibold">${formatINR(item.price)}</td>
            <td class="text-end">
                <button class="btn btn-outline-primary btn-sm rounded-pill me-1" onclick="editFoodItem(${item.id})">Edit</button>
                <button class="btn btn-outline-danger btn-sm rounded-pill" onclick="deleteFoodItem(${item.id})">Delete</button>
            </td>
        </tr>
    `).join("");
}

function editFoodItem(id) {
    const item = allFoods.find(f => f.id === id);
    if (!item) return;

    document.getElementById("food-id").value = item.id;
    document.getElementById("food-name").value = item.name;
    document.getElementById("food-category").value = item.category;
    document.getElementById("food-price").value = item.price;
    document.getElementById("food-image-url").value = item.imageUrl || "";
    document.getElementById("food-description").value = item.description || "";

    document.getElementById("food-form-title").textContent = `Edit Food Item #${item.id}`;
    document.getElementById("cancel-edit-btn").classList.remove("d-none");
}

function resetFoodForm() {
    document.getElementById("food-form").reset();
    document.getElementById("food-id").value = "";
    document.getElementById("food-form-title").textContent = "Add New Food Item";
    document.getElementById("cancel-edit-btn").classList.add("d-none");
}

async function saveFoodItem(event) {
    event.preventDefault();
    const id = document.getElementById("food-id").value;
    const payload = {
        name: document.getElementById("food-name").value.trim(),
        category: document.getElementById("food-category").value.trim(),
        price: parseFloat(document.getElementById("food-price").value),
        imageUrl: document.getElementById("food-image-url").value.trim(),
        description: document.getElementById("food-description").value.trim()
    };

    try {
        if (id) {
            await apiFetch(`/api/foods/${id}`, {
                method: "PUT",
                body: JSON.stringify(payload)
            });
            showAlert("Food item updated successfully!", "success");
        } else {
            await apiFetch("/api/foods", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            showAlert("Food item added successfully!", "success");
        }
        resetFoodForm();
        loadFoods(activeCategory);
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function deleteFoodItem(id) {
    try {
        await apiFetch(`/api/foods/${id}`, { method: "DELETE" });
        showAlert("Food item deleted.", "info");
        loadFoods(activeCategory);
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function loadAllOrders() {
    const tbody = document.getElementById("admin-orders-table");
    try {
        const orders = await apiFetch("/api/orders");
        if (orders.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-3">No orders found.</td></tr>`;
            return;
        }

        tbody.innerHTML = orders.map(order => `
            <tr>
                <td class="fw-bold">#${order.id}</td>
                <td>
                    <div>${escapeHtml(order.customerName)}</div>
                    <div class="small text-muted">${escapeHtml(order.customerEmail)}</div>
                </td>
                <td class="small">
                    ${order.items.map(i => `${escapeHtml(i.foodName)} &times; ${i.quantity}`).join("<br>")}
                </td>
                <td class="fw-bold">${formatINR(order.totalAmount)}</td>
                <td class="small">${formatDate(order.orderDate)}</td>
                <td>${statusBadge(order.status)}</td>
                <td>
                    ${order.status === "CANCELLED"
                        ? `<span class="text-muted small">Cancelled</span>`
                        : `<div class="btn-group btn-group-sm">
                               <button class="btn btn-outline-warning" onclick="updateOrderStatus(${order.id}, 'PENDING')">Pending</button>
                               <button class="btn btn-outline-info" onclick="updateOrderStatus(${order.id}, 'PREPARING')">Preparing</button>
                               <button class="btn btn-outline-success" onclick="updateOrderStatus(${order.id}, 'DELIVERED')">Delivered</button>
                           </div>`}
                </td>
            </tr>
        `).join("");
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

async function updateOrderStatus(orderId, status) {
    try {
        await apiFetch(`/api/orders/${orderId}/status?status=${encodeURIComponent(status)}`, {
            method: "PUT"
        });
        showAlert(`Order #${orderId} status updated to ${status}.`, "success");
        loadAllOrders();
    } catch (err) {
        showAlert(err.message, "danger");
    }
}

// ========================
// UTILITIES
// ========================

async function apiFetch(url, options = {}) {
    const auth = getAuth();
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (auth && auth.token) {
        headers["Authorization"] = `Bearer ${auth.token}`;
    }

    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (data.details) {
            const firstDetail = Object.values(data.details)[0];
            throw new Error(firstDetail || data.error || "Request failed");
        }
        throw new Error(data.error || `Request failed (${response.status})`);
    }
    return data;
}

function statusBadge(status) {
    const colors = {
        PENDING: "bg-warning text-dark",
        PREPARING: "bg-info text-dark",
        DELIVERED: "bg-success",
        CANCELLED: "bg-secondary"
    };
    return `<span class="badge rounded-pill ${colors[status] || "bg-dark"}">${escapeHtml(status)}</span>`;
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
}

function showAlert(message, type = "info") {
    const box = document.getElementById("alert-box");
    const msg = document.getElementById("alert-message");
    box.className = `alert alert-${type} alert-dismissible fade show rounded-4 shadow-sm`;
    msg.textContent = message;
}

function hideAlert() {
    document.getElementById("alert-box").classList.add("d-none");
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeJs(text) {
    return String(text).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
