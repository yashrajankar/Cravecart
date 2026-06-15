// State
let cart = [];
let products = [];
let activeCategory = "All";
let searchQuery = "";
let currentUser = JSON.parse(localStorage.getItem("cravecartCurrentUser")) || null;

const categoryShortName = {
  Burger: "BG",
  Pizza: "PZ",
  Chicken: "CH",
  Roll: "RL",
  Pasta: "PA",
  Sandwich: "SW",
};

// DOM refs
const productGrid    = document.getElementById("productGrid");
const categoryFilter = document.getElementById("categoryFilter");
const searchInput    = document.getElementById("searchInput");
const noResults      = document.getElementById("noResults");
const cartCount      = document.getElementById("cartCount");
const cartItems      = document.getElementById("cartItems");
const cartEmpty      = document.getElementById("cartEmpty");
const cartFooter     = document.getElementById("cartFooter");   // checkout form
const cartPriceSummary = document.getElementById("cartPriceSummary"); // pinned price+button
const cartTotal      = document.getElementById("cartTotal");
const cartGrandTotal = document.getElementById("cartGrandTotal");
const cartSidebar    = document.getElementById("cartSidebar");
const cartOverlay    = document.getElementById("cartOverlay");
const toast          = document.getElementById("toast");
const scrollTopBtn   = document.getElementById("scrollTop");
const hamburger      = document.getElementById("hamburger");
const mobileMenu     = document.getElementById("mobileMenu");
const modalOverlay   = document.getElementById("modalOverlay");
const authModal      = document.getElementById("authModal");
const authClose      = document.getElementById("authClose");
const loginForm      = document.getElementById("loginForm");
const signupForm     = document.getElementById("signupForm");
const loginMessage   = document.getElementById("loginMessage");
const signupMessage  = document.getElementById("signupMessage");
const checkoutMessage = document.getElementById("checkoutMessage");
const customerName   = document.getElementById("customerName");
const customerPhone  = document.getElementById("customerPhone");
const customerAddress = document.getElementById("customerAddress");
const paymentMethod  = document.getElementById("paymentMethod");
const orderSummary   = document.getElementById("orderSummary");
const userGreeting   = document.getElementById("userGreeting");
const mobileUserGreeting = document.getElementById("mobileUserGreeting");
const logoutBtn      = document.getElementById("logoutBtn");
const mobileLogoutBtn = document.getElementById("mobileLogoutBtn");

//Load products 
async function init() {
  try {
    const res = await fetch("products.json");
    products = await res.json();
    buildCategoryFilter();
    renderProducts();
    updateAuthUI();
  } catch (err) {
    console.error("Couldn't load products.json:", err);
    productGrid.innerHTML =
      '<p style="text-align:center;color:#777;padding:2rem;">Menu could not load. Please run this project using Live Server or any local server.</p>';
  }
}

//Simple login and signup
function getUsers() {
  return JSON.parse(localStorage.getItem("cravecartUsers")) || [];
}

function saveUsers(users) {
  localStorage.setItem("cravecartUsers", JSON.stringify(users));
}

function setAuthMode(mode) {
  document.querySelectorAll(".auth-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.authTab === mode);
  });

  loginForm.classList.toggle("active", mode === "login");
  signupForm.classList.toggle("active", mode === "signup");
  loginMessage.textContent = "";
  signupMessage.textContent = "";
  loginMessage.classList.remove("success");
  signupMessage.classList.remove("success");
}

function openAuth(mode = "login") {
  setAuthMode(mode);
  authModal.classList.add("active");
}

function closeAuth() {
  authModal.classList.remove("active");
}

function updateAuthUI() {
  const loginButtons = document.querySelectorAll('[data-auth-open="login"]');
  const signupButtons = document.querySelectorAll('[data-auth-open="signup"]');
  const logoutButtons = [logoutBtn, mobileLogoutBtn];
  const greetings = [userGreeting, mobileUserGreeting];

  if (currentUser) {
    greetings.forEach(item => item.textContent = `Hi, ${currentUser.name}`);
    loginButtons.forEach(btn => btn.style.display = "none");
    signupButtons.forEach(btn => btn.style.display = "none");
    logoutButtons.forEach(btn => btn.style.display = "inline-block");
  } else {
    greetings.forEach(item => item.textContent = "");
    loginButtons.forEach(btn => btn.style.display = "inline-block");
    signupButtons.forEach(btn => btn.style.display = "inline-block");
    logoutButtons.forEach(btn => btn.style.display = "none");
  }
}

function logout() {
  currentUser = null;
  localStorage.removeItem("cravecartCurrentUser");
  updateAuthUI();
  showToast("Logged out successfully.");
}

function clearCheckoutForm() {
  customerName.value = "";
  customerPhone.value = "";
  customerAddress.value = "";
  paymentMethod.value = "";
  checkoutMessage.textContent = "";
}

function getCheckoutDetails() {
  return {
    name: customerName.value.trim(),
    phone: customerPhone.value.trim(),
    address: customerAddress.value.trim(),
    payment: paymentMethod.value,
  };
}

function validateCheckout(details) {
  if (details.name.length < 2) return "Please enter your name.";
  if (!/^\d{10}$/.test(details.phone)) {
    return "Please enter a valid 10 digit phone number.";
  }
  if (details.address.length < 8) return "Please enter a complete address.";
  if (!details.payment) return "Please select a payment method.";
  return "";
}

function escapeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

//Category filter buttons
function buildCategoryFilter() {
  const categories = ["All", ...new Set(products.map(p => p.category))];

  categoryFilter.innerHTML = categories.map(cat =>
    `<button class="filter-btn ${cat === "All" ? "active" : ""}" data-category="${cat}">
      ${cat}
    </button>`
  ).join("");

  categoryFilter.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      categoryFilter.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderProducts();
    });
  });
}

//Render product cards
function renderProducts() {
  const query = searchQuery.toLowerCase().trim();

  const filtered = products.filter(p => {
    const matchCat    = activeCategory === "All" || p.category === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    productGrid.innerHTML = "";
    noResults.style.display = "block";
    return;
  }

  noResults.style.display = "none";

  const fallback = (cat) =>
    `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='140'><rect width='100%' height='100%' fill='%23fff1bf'/><text y='78' x='80' text-anchor='middle' font-size='20' font-family='Arial' fill='%23242424'>${cat}</text></svg>`;

  productGrid.innerHTML = filtered.map(p => `
    <div class="order-card">
      <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.src='${fallback(p.category)}'" />
      <span class="category-tag">${p.category}</span>
      <h4>${p.name}</h4>
      <p class="price">₹${p.price}</p>
      <button class="btn add-to-cart-btn" data-id="${p.id}" aria-label="Add ${p.name} to cart">
        Add <i class="fa-solid fa-plus"></i>
      </button>
    </div>
  `).join("");

  productGrid.querySelectorAll(".add-to-cart-btn").forEach(btn => {
    btn.addEventListener("click", () => addToCart(parseInt(btn.dataset.id)));
  });
}

//Search
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderProducts();
});

//Cart operations
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(item => item.product.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ product, qty: 1 });
  }

  updateCartUI();
  showToast(`${product.name} added to cart.`);
}

function updateCartItemQty(productId, delta) {
  const idx = cart.findIndex(item => item.product.id === productId);
  if (idx === -1) return;

  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);

  updateCartUI();
}

function updateCartUI() {
  const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
  cartCount.textContent = totalItems;

  if (cart.length === 0) {
    cartEmpty.style.display = "flex";
    cartFooter.style.display = "none";
    cartPriceSummary.style.display = "none";
    // Remove any rendered cart items but keep cartEmpty and checkout form in place
    Array.from(cartItems.children).forEach(child => {
      if (child !== cartEmpty && child !== cartFooter) child.remove();
    });
    return;
  }

  cartEmpty.style.display = "none";
  cartFooter.style.display = "flex";
  cartPriceSummary.style.display = "flex";

  const subtotal   = cart.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const grandTotal = subtotal + 30;

  cartTotal.textContent      = `₹${subtotal}`;
  cartGrandTotal.textContent = `₹${grandTotal}`;

  // Remove only previously rendered cart-item rows (preserve cartEmpty + cartFooter)
  Array.from(cartItems.querySelectorAll(".cart-item")).forEach(el => el.remove());

  // Build item elements and insert before the checkout form
  const itemsHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">${categoryShortName[item.product.category] || "FD"}</div>
      <div class="cart-item-info">
        <h5>${item.product.name}</h5>
        <span class="cart-item-price">₹${item.product.price * item.qty}</span>
      </div>
      <div class="cart-item-controls">
        <button class="qty-btn" data-id="${item.product.id}" data-delta="-1" aria-label="Decrease">−</button>
        <span class="qty-value">${item.qty}</span>
        <button class="qty-btn" data-id="${item.product.id}" data-delta="1" aria-label="Increase">+</button>
      </div>
    </div>
  `).join("");

  const temp = document.createElement("div");
  temp.innerHTML = itemsHTML;
  // Insert items before the checkout form (cartFooter) so order is: items → form
  while (temp.firstChild) {
    cartItems.insertBefore(temp.firstChild, cartFooter);
  }

  cartItems.querySelectorAll(".qty-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      updateCartItemQty(parseInt(btn.dataset.id), parseInt(btn.dataset.delta));
    });
  });
}

//Cart sidebar open/close
function openCart() {
  if (currentUser && !customerName.value) {
    customerName.value = currentUser.name;
  }

  cartSidebar.classList.add("active");
  cartOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCart() {
  cartSidebar.classList.remove("active");
  cartOverlay.classList.remove("active");
  document.body.style.overflow = "";
}

document.getElementById("cartToggle").addEventListener("click", openCart);
document.getElementById("cartClose").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

//Place order
document.getElementById("placeOrderBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("Please add at least one item first.");
    return;
  }

  if (!currentUser) {
    closeCart();
    openAuth("login");
    showToast("Please login before confirming order.");
    return;
  }

  const details = getCheckoutDetails();
  const checkoutError = validateCheckout(details);
  if (checkoutError) {
    checkoutMessage.textContent = checkoutError;
    return;
  }

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const grandTotal = subtotal + 30;
  const orderId = "CC" + Date.now().toString().slice(-5);

  orderSummary.innerHTML = `
    Thank you, <strong>${escapeText(details.name)}</strong>.<br>
    Order ID: <strong>${orderId}</strong><br>
    Items: <strong>${totalItems}</strong><br>
    Total: <strong>₹${grandTotal}</strong><br>
    Payment: <strong>${escapeText(details.payment)}</strong><br>
    Delivery to: <strong>${escapeText(details.address)}</strong>
  `;

  cart = [];
  updateCartUI();
  clearCheckoutForm();
  closeCart();
  modalOverlay.classList.add("active");
});

document.querySelectorAll("[data-auth-open]").forEach(btn => {
  btn.addEventListener("click", () => {
    openAuth(btn.dataset.authOpen);
    mobileMenu.classList.remove("active");
    hamburger.classList.remove("active");
  });
});

document.querySelectorAll(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authTab));
});

authClose.addEventListener("click", closeAuth);
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) closeAuth();
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value.trim();
  const users = getUsers();

  signupMessage.classList.remove("success");

  if (name.length < 2) {
    signupMessage.textContent = "Please enter your name.";
    return;
  }
  if (!email.includes("@") || !email.includes(".")) {
    signupMessage.textContent = "Please enter a valid email.";
    return;
  }
  if (password.length < 4) {
    signupMessage.textContent = "Password must be at least 4 characters.";
    return;
  }
  if (users.some(user => user.email === email)) {
    signupMessage.textContent = "This email is already registered.";
    return;
  }

  const newUser = { name, email, password };
  users.push(newUser);
  saveUsers(users);
  currentUser = { name, email };
  localStorage.setItem("cravecartCurrentUser", JSON.stringify(currentUser));
  signupForm.reset();
  updateAuthUI();
  closeAuth();
  showToast("Account created successfully.");
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value.trim();
  const users = getUsers();
  const user = users.find(item => item.email === email && item.password === password);

  loginMessage.classList.remove("success");

  if (!email || !password) {
    loginMessage.textContent = "Please enter email and password.";
    return;
  }
  if (!user) {
    loginMessage.textContent = "Email or password is incorrect.";
    return;
  }

  currentUser = { name: user.name, email: user.email };
  localStorage.setItem("cravecartCurrentUser", JSON.stringify(currentUser));
  // Pre-fill checkout name if cart form is empty
  if (!customerName.value) customerName.value = user.name;
  loginForm.reset();
  updateAuthUI();
  closeAuth();
  showToast("Logged in successfully.");
});

logoutBtn.addEventListener("click", logout);
mobileLogoutBtn.addEventListener("click", () => {
  logout();
  mobileMenu.classList.remove("active");
  hamburger.classList.remove("active");
});

document.getElementById("modalClose").addEventListener("click", () => {
  modalOverlay.classList.remove("active");
});

//Mobile menu
hamburger.addEventListener("click", (e) => {
  e.preventDefault();
  mobileMenu.classList.toggle("active");
  hamburger.classList.toggle("active");
});

mobileMenu.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mobileMenu.classList.remove("active");
    hamburger.classList.remove("active");
  });
});

//Toast
let toastTimer;
function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

//Scroll to top
window.addEventListener("scroll", () => {
  scrollTopBtn.classList.toggle("visible", window.scrollY > 400);
});

scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

//Escape key closes everything
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCart();
    closeAuth();
    mobileMenu.classList.remove("active");
    modalOverlay.classList.remove("active");
  }
});

init();