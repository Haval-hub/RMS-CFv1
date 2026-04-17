// js/cart.js
let cart = [];

function getTableId() {
  return window._tableId || new URLSearchParams(window.location.search).get('table') || 1;
}

// ── Add / Remove / Quantity ────────────────────────────────────
function addToCart(item) {
  const existing = cart.find(i => i.item_id === item.item_id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...item, quantity: 1 });
  }
  renderCart();
  showToast(I18n.t.order.added, 'success');
}

function removeFromCart(itemId) {
  cart = cart.filter(i => i.item_id !== itemId);
  renderCart();
  showToast(I18n.t.order.removed);
}

function updateQuantity(itemId, delta) {
  const item = cart.find(i => i.item_id === itemId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    removeFromCart(itemId);
  } else {
    renderCart();
  }
}

// ── Render cart sidebar ────────────────────────────────────────
function renderCart() {
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const count = cart.reduce((s, i) => s + i.quantity, 0);

  // Update counters
  ['cartCount', 'cartCountMobile'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = count;
  });

  // Total
  const totalEl = document.getElementById('cartTotal');
  if (totalEl) totalEl.textContent = `${total.toLocaleString()} IQD`;

  // Items list
  const container = document.getElementById('cartItems');
  if (!container) return;

  if (!cart.length) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>${I18n.t.cart.empty}</p>
      </div>`;
    return;
  }

  const removeLabel = I18n.t.cart.remove;
  container.innerHTML = cart.map(item => {
    const name = I18n.localise(item, 'name') || item.name;
    const imgTag = item.image_url
      ? `<img src="${item.image_url}" alt="${name}" class="cart-item-img">`
      : `<div class="cart-item-img" style="background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:1.4rem;">🍽️</div>`;
    return `
      <div class="cart-item">
        ${imgTag}
        <div class="cart-item-info">
          <div class="cart-item-name">${name}</div>
          <div class="cart-item-price">${(item.price * item.quantity).toLocaleString()} IQD</div>
          <div class="cart-qty-controls">
            <button class="qty-btn" onclick="updateQuantity(${item.item_id}, -1)">−</button>
            <span class="qty-num">${item.quantity}</span>
            <button class="qty-btn" onclick="updateQuantity(${item.item_id}, 1)">+</button>
            <button class="cart-remove" onclick="removeFromCart(${item.item_id})">${removeLabel}</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

// ── Sidebar open / close ───────────────────────────────────────
function openCart() {
  document.getElementById('cartSidebar')?.classList.add('open');
  document.getElementById('cartOverlay')?.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeCartFn() {
  document.getElementById('cartSidebar')?.classList.remove('open');
  document.getElementById('cartOverlay')?.classList.add('hidden');
  document.body.style.overflow = '';
}

// ── Place order ────────────────────────────────────────────────
async function placeOrder() {
  if (!cart.length) return;
  const tableId      = getTableId();
  const specialEl    = document.getElementById('special_requests');
  const special_requests = specialEl?.value?.trim() || null;

  const payload = {
    table_id: Number(tableId),
    items: cart.map(i => ({ item_id: i.item_id, quantity: i.quantity })),
    special_requests,
  };

  const btn = document.getElementById('placeOrder');
  if (btn) { btn.disabled = true; btn.textContent = '...'; }

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed');

    cart = [];
    renderCart();
    closeCartFn();
    if (specialEl) specialEl.value = '';
    showSuccessModal();
  } catch (err) {
    showToast(I18n.t.order.error, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = I18n.t.cart.placeOrder; }
  }
}

// ── Event wiring ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('cartBtn')?.addEventListener('click', openCart);
  document.getElementById('cartBtnMobile')?.addEventListener('click', openCart);
  document.getElementById('closeCart')?.addEventListener('click', closeCartFn);
  document.getElementById('cartOverlay')?.addEventListener('click', closeCartFn);
  document.getElementById('placeOrder')?.addEventListener('click', placeOrder);
  renderCart();
});

document.addEventListener('langchange', () => {
  renderCart();
  const btn = document.getElementById('placeOrder');
  if (btn) btn.textContent = I18n.t.cart.placeOrder;
});
