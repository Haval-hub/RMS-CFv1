// js/admin.js — Full admin panel logic

const API = {
  login:      () => '/api/auth/login',
  stats:      () => '/api/admin/stats',
  menu:       (id) => id ? `/api/admin/menu/${id}` : '/api/admin/menu',
  categories: (id) => id ? `/api/admin/categories/${id}` : '/api/admin/categories',
  orders:     () => '/api/admin/orders',
  tables:     (id) => id ? `/api/admin/tables/${id}` : '/api/admin/tables',
  upload:     () => '/api/admin/upload',
  orderStatus:(id) => `/api/orders/${id}/status`,
};

// ── Token Management ────────────────────────────────────────────
let token = sessionStorage.getItem('admin_token') || '';

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

async function apiFetch(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { ...authHeaders(), ...(opts.headers || {}) } });
  if (res.status === 401 || res.status === 403) { logout(); throw new Error('Unauthorized'); }
  return res;
}

// ── Toast ───────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast-msg toast-${type}`;
  t.textContent = msg;
  document.getElementById('toastContainer').appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── Login ───────────────────────────────────────────────────────
document.getElementById('loginBtn').addEventListener('click', doLogin);
document.getElementById('loginPassword').addEventListener('keydown', e => e.key === 'Enter' && doLogin());

async function doLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';

  if (!username || !password) { errEl.textContent = 'Enter username and password.'; return; }

  try {
    const res = await fetch(API.login(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = data.error || 'Invalid credentials'; return; }
    token = data.token;
    sessionStorage.setItem('admin_token', token);
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminApp').style.display = 'block';
    document.getElementById('adminUserBadge').textContent = username;
    loadSection('dashboard');
  } catch {
    errEl.textContent = 'Connection error. Is the server running?';
  }
}

// Auto-login if token in session
if (token) {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminApp').style.display = 'block';
}

// ── Logout ──────────────────────────────────────────────────────
function logout() {
  token = '';
  sessionStorage.removeItem('admin_token');
  document.getElementById('adminApp').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
}
document.getElementById('logoutBtn').addEventListener('click', logout);

// ── Sidebar nav ─────────────────────────────────────────────────
document.querySelectorAll('.nav-item[data-section]').forEach(btn => {
  btn.addEventListener('click', () => loadSection(btn.dataset.section));
});
document.getElementById('sidebarToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

const SECTION_TITLES = {
  dashboard:  'Dashboard',
  menu:       'Menu Items',
  categories: 'Categories',
  orders:     'Orders',
  tables:     'Tables',
};

function loadSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item[data-section]').forEach(b => b.classList.remove('active'));
  document.getElementById(`section-${name}`)?.classList.add('active');
  document.querySelector(`.nav-item[data-section="${name}"]`)?.classList.add('active');
  document.getElementById('topbarTitle').textContent = SECTION_TITLES[name] || name;
  document.getElementById('sidebar').classList.remove('open');

  const loaders = { dashboard: loadDashboard, menu: loadMenuItems, categories: loadCategories, orders: loadOrders, tables: loadTables };
  loaders[name]?.();
}

// ── Dashboard ───────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const res = await apiFetch(API.stats());
    const s = await res.json();
    document.getElementById('s-total').textContent   = s.totalOrders;
    document.getElementById('s-pending').textContent = s.pendingOrders;
    document.getElementById('s-revenue').textContent = `${Number(s.revenue).toLocaleString()} IQD`;
    document.getElementById('s-items').textContent   = s.menuItems;

    const res2 = await apiFetch(API.orders() + '?status=');
    const orders = await res2.json();
    const tbody = document.getElementById('recentOrdersTbody');
    tbody.innerHTML = orders.slice(0, 10).map(o => `
      <tr>
        <td>#${o.order_id}</td>
        <td>Table ${o.table_number}</td>
        <td>${statusBadge(o.status)}</td>
        <td>${Number(o.total_amount || 0).toLocaleString()} IQD</td>
        <td>${timeAgo(o.created_at)}</td>
      </tr>`).join('');
  } catch (e) { toast('Failed to load dashboard', 'error'); }
}

// ── Menu Items ──────────────────────────────────────────────────
let categories = [];
let editingMenuId = null;
let uploadedImageUrl = null;

async function loadMenuItems() {
  try {
    const [mRes, cRes] = await Promise.all([apiFetch(API.menu()), apiFetch(API.categories())]);
    const items = await mRes.json();
    categories  = await cRes.json();
    const tbody = document.getElementById('menuTableBody');
    tbody.innerHTML = items.map(i => `
      <tr>
        <td>${i.image_url ? `<img src="${i.image_url}" class="tbl-img" alt="">` : '<div style="width:40px;height:40px;background:#f1f5f9;border-radius:8px;display:flex;align-items:center;justify-content:center">🍽️</div>'}</td>
        <td>
          <strong>${i.name}</strong>
          ${i.name_sorani ? `<div style="font-size:.75rem;color:#94a3b8;direction:rtl">${i.name_sorani}</div>` : ''}
        </td>
        <td>${i.category_name || '—'}</td>
        <td>${Number(i.price).toLocaleString()} IQD</td>
        <td>
          <label class="toggle">
            <input type="checkbox" ${i.is_available ? 'checked' : ''} onchange="toggleAvailability(${i.item_id}, this.checked)">
            <span class="toggle-slider"></span>
          </label>
        </td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-blue btn-sm btn-icon" title="Edit" onclick="openMenuModal(${i.item_id})">✏️</button>
            <button class="btn btn-red btn-sm btn-icon" title="Disable" onclick="deleteMenuItem(${i.item_id})">🗑</button>
          </div>
        </td>
      </tr>`).join('');
  } catch { toast('Failed to load menu', 'error'); }
}

async function toggleAvailability(id, available) {
  try {
    await apiFetch(API.menu(id), { method: 'PUT', body: JSON.stringify({ is_available: available }) });
    toast(available ? 'Item enabled' : 'Item disabled');
  } catch { toast('Failed to update', 'error'); }
}

async function deleteMenuItem(id) {
  if (!confirm('Disable this menu item?')) return;
  try {
    await apiFetch(API.menu(id), { method: 'DELETE' });
    toast('Item disabled');
    loadMenuItems();
  } catch { toast('Failed', 'error'); }
}

function openMenuModal(id = null) {
  editingMenuId = id;
  uploadedImageUrl = null;
  const modal = document.getElementById('menuModal');
  document.getElementById('menuModalTitle').textContent = id ? 'Edit Menu Item' : 'Add Menu Item';
  document.getElementById('menuItemId').value  = id || '';
  document.getElementById('mName').value        = '';
  document.getElementById('mNameSorani').value  = '';
  document.getElementById('mNameBahdini').value = '';
  document.getElementById('mDesc').value        = '';
  document.getElementById('mDescSorani').value  = '';
  document.getElementById('mDescBahdini').value = '';
  document.getElementById('mPrice').value       = '';
  document.getElementById('mAllergens').value   = '';
  document.getElementById('mImageUrl').value    = '';
  document.getElementById('imgPreview').classList.add('hidden');
  document.getElementById('imgUploadPlaceholder').style.display = '';

  // Populate categories
  const sel = document.getElementById('mCategory');
  sel.innerHTML = categories.map(c => `<option value="${c.category_id}">${c.name}</option>`).join('');

  if (id) {
    apiFetch(API.menu()).then(r => r.json()).then(items => {
      const item = items.find(i => i.item_id === id);
      if (!item) return;
      document.getElementById('mName').value        = item.name || '';
      document.getElementById('mNameSorani').value  = item.name_sorani || '';
      document.getElementById('mNameBahdini').value = item.name_bahdini || '';
      document.getElementById('mDesc').value        = item.description || '';
      document.getElementById('mDescSorani').value  = item.description_sorani || '';
      document.getElementById('mDescBahdini').value = item.description_bahdini || '';
      document.getElementById('mPrice').value       = item.price || '';
      document.getElementById('mAllergens').value   = Array.isArray(item.allergens) ? item.allergens.join(', ') : '';
      document.getElementById('mImageUrl').value    = item.image_url || '';
      document.getElementById('mCategory').value    = item.category_id || '';
      if (item.image_url) {
        const img = document.getElementById('imgPreview');
        img.src = item.image_url; img.classList.remove('hidden');
        document.getElementById('imgUploadPlaceholder').style.display = 'none';
      }
    });
  }
  modal.classList.remove('hidden');
}

function closeMenuModal() {
  document.getElementById('menuModal').classList.add('hidden');
}

function handleImageSelect(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = document.getElementById('imgPreview');
    img.src = e.target.result;
    img.classList.remove('hidden');
    document.getElementById('imgUploadPlaceholder').style.display = 'none';
  };
  reader.readAsDataURL(file);
}

async function saveMenuItem() {
  const name = document.getElementById('mName').value.trim();
  const price = document.getElementById('mPrice').value;
  const catId = document.getElementById('mCategory').value;
  if (!name || !price || !catId) { toast('Name, price, and category required', 'error'); return; }

  const btn = document.getElementById('saveMenuBtn');
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    let imageUrl = document.getElementById('mImageUrl').value.trim() || null;

    // Upload file if selected
    const fileInput = document.getElementById('mImageFile');
    if (fileInput.files[0]) {
      const form = new FormData();
      form.append('image', fileInput.files[0]);
      const upRes = await fetch(API.upload(), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const upData = await upRes.json();
      if (upRes.ok) imageUrl = upData.url;
    }

    const payload = {
      name,
      name_sorani:         document.getElementById('mNameSorani').value.trim() || null,
      name_bahdini:        document.getElementById('mNameBahdini').value.trim() || null,
      description:         document.getElementById('mDesc').value.trim() || null,
      description_sorani:  document.getElementById('mDescSorani').value.trim() || null,
      description_bahdini: document.getElementById('mDescBahdini').value.trim() || null,
      price:      Number(price),
      category_id: Number(catId),
      image_url:  imageUrl,
      allergens:  document.getElementById('mAllergens').value.split(',').map(s => s.trim()).filter(Boolean),
    };

    const method = editingMenuId ? 'PUT' : 'POST';
    const url    = editingMenuId ? API.menu(editingMenuId) : API.menu();
    const res    = await apiFetch(url, { method, body: JSON.stringify(payload) });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
    toast(editingMenuId ? 'Item updated' : 'Item created');
    closeMenuModal();
    loadMenuItems();
  } catch (err) {
    toast(err.message || 'Save failed', 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Item';
  }
}

// ── Categories ──────────────────────────────────────────────────
let editingCatId = null;

async function loadCategories() {
  try {
    const res = await apiFetch(API.categories());
    const cats = await res.json();
    categories = cats;
    const tbody = document.getElementById('catTableBody');
    tbody.innerHTML = cats.map(c => `
      <tr>
        <td>${c.category_id}</td>
        <td>${c.name}</td>
        <td style="direction:rtl">${c.name_sorani || '—'}</td>
        <td>${c.name_bahdini || '—'}</td>
        <td>${c.display_order}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-blue btn-sm btn-icon" onclick="openCatModal(${c.category_id})">✏️</button>
            <button class="btn btn-red btn-sm btn-icon" onclick="deleteCategory(${c.category_id})">🗑</button>
          </div>
        </td>
      </tr>`).join('');
  } catch { toast('Failed to load categories', 'error'); }
}

function openCatModal(id = null) {
  editingCatId = id;
  document.getElementById('catModalTitle').textContent = id ? 'Edit Category' : 'Add Category';
  document.getElementById('catId').value       = id || '';
  document.getElementById('cName').value        = '';
  document.getElementById('cNameSorani').value  = '';
  document.getElementById('cNameBahdini').value = '';
  document.getElementById('cOrder').value       = '0';

  if (id) {
    const cat = categories.find(c => c.category_id === id);
    if (cat) {
      document.getElementById('cName').value        = cat.name || '';
      document.getElementById('cNameSorani').value  = cat.name_sorani || '';
      document.getElementById('cNameBahdini').value = cat.name_bahdini || '';
      document.getElementById('cOrder').value       = cat.display_order || 0;
    }
  }
  document.getElementById('catModal').classList.remove('hidden');
}

function closeCatModal() {
  document.getElementById('catModal').classList.add('hidden');
}

async function saveCategory() {
  const name = document.getElementById('cName').value.trim();
  if (!name) { toast('Name required', 'error'); return; }
  const payload = {
    name,
    name_sorani:  document.getElementById('cNameSorani').value.trim() || null,
    name_bahdini: document.getElementById('cNameBahdini').value.trim() || null,
    display_order: Number(document.getElementById('cOrder').value) || 0,
  };
  try {
    const method = editingCatId ? 'PUT' : 'POST';
    const url    = editingCatId ? API.categories(editingCatId) : API.categories();
    const res    = await apiFetch(url, { method, body: JSON.stringify(payload) });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
    toast(editingCatId ? 'Category updated' : 'Category created');
    closeCatModal();
    loadCategories();
  } catch (err) { toast(err.message || 'Save failed', 'error'); }
}

async function deleteCategory(id) {
  if (!confirm('Delete this category? All items must be disabled first.')) return;
  try {
    const res = await apiFetch(API.categories(id), { method: 'DELETE' });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
    toast('Category deleted');
    loadCategories();
  } catch (err) { toast(err.message || 'Failed', 'error'); }
}

// ── Orders ──────────────────────────────────────────────────────
async function loadOrders() {
  const status = document.getElementById('orderFilter').value;
  const url = status ? `${API.orders()}?status=${status}` : API.orders();
  try {
    const res = await apiFetch(url);
    const orders = await res.json();
    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = orders.map(o => `
      <tr>
        <td>#${o.order_id}</td>
        <td>Table ${o.table_number}</td>
        <td>${statusBadge(o.status)}</td>
        <td>${Number(o.total_amount || 0).toLocaleString()} IQD</td>
        <td style="max-width:120px;font-size:.78rem;color:#94a3b8">${o.special_requests || '—'}</td>
        <td>${timeAgo(o.created_at)}</td>
        <td>
          <select class="order-status-select" onchange="updateOrderStatus(${o.order_id}, this.value)">
            ${['pending','preparing','ready','delivered','cancelled'].map(s =>
              `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </td>
      </tr>`).join('');
  } catch { toast('Failed to load orders', 'error'); }
}

async function updateOrderStatus(id, status) {
  try {
    const res = await apiFetch(API.orderStatus(id), {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error();
    toast(`Order #${id} → ${status}`);
  } catch { toast('Failed to update status', 'error'); }
}

// ── Tables ──────────────────────────────────────────────────────
async function loadTables() {
  try {
    const res = await apiFetch(API.tables());
    const tables = await res.json();
    const tbody = document.getElementById('tablesTableBody');
    tbody.innerHTML = tables.map(t => {
      const qrUrl = `${window.location.origin}/?table=${t.table_number}`;
      return `
        <tr>
          <td>${t.table_id}</td>
          <td>Table ${t.table_number}</td>
          <td style="font-size:.75rem;color:#94a3b8">${t.qr_code_url}</td>
          <td>
            <a href="${qrUrl}" target="_blank" class="btn btn-ghost btn-sm">🔗 Open Link</a>
          </td>
          <td>
            <button class="btn btn-red btn-sm btn-icon" onclick="deleteTable(${t.table_id})">🗑</button>
          </td>
        </tr>`;
    }).join('');
  } catch { toast('Failed to load tables', 'error'); }
}

function openTableModal()  { document.getElementById('tableModal').classList.remove('hidden'); }
function closeTableModal() { document.getElementById('tableModal').classList.add('hidden'); }

async function saveTable() {
  const num = Number(document.getElementById('tNumber').value);
  if (!num || num < 1) { toast('Enter a valid table number', 'error'); return; }
  try {
    const res = await apiFetch(API.tables(), { method: 'POST', body: JSON.stringify({ table_number: num }) });
    if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
    toast('Table added');
    closeTableModal();
    loadTables();
  } catch (err) { toast(err.message || 'Failed', 'error'); }
}

async function deleteTable(id) {
  if (!confirm('Delete this table?')) return;
  try {
    await apiFetch(API.tables(id), { method: 'DELETE' });
    toast('Table deleted');
    loadTables();
  } catch { toast('Failed', 'error'); }
}

// ── Helpers ─────────────────────────────────────────────────────
const STATUS_COLORS = {
  pending:   'badge-yellow',
  preparing: 'badge-blue',
  ready:     'badge-green',
  delivered: 'badge-gray',
  cancelled: 'badge-red',
};
function statusBadge(s) {
  return `<span class="badge ${STATUS_COLORS[s] || 'badge-gray'}">${s}</span>`;
}

function timeAgo(iso) {
  if (!iso) return '—';
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

// Load dashboard if already logged in
if (token) loadSection('dashboard');
