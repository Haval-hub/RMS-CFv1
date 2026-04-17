// js/menu.js
let menuItems = [];
let activeCategory = 'all';

async function fetchMenu() {
  try {
    const res = await fetch('/api/menu');
    menuItems = await res.json();
    renderCategories();
    renderMenu(menuItems);
  } catch (err) {
    document.getElementById('menuItems').innerHTML =
      `<p style="grid-column:1/-1;text-align:center;color:#e63946;padding:40px 0">Failed to load menu. Please refresh.</p>`;
  }
}

function getCatName(item) {
  return I18n.localise(item, 'category_name') || item.category_name;
}

function renderCategories() {
  const cats = [...new Map(menuItems.map(i => [i.category_id, i])).values()];
  const container = document.getElementById('categories');

  const allLabel = I18n.t.menu.all;
  container.innerHTML = `
    <button class="cat-btn ${activeCategory === 'all' ? 'active' : ''}"
      onclick="filterMenu('all')">${allLabel}</button>
    ${cats.map(c => `
      <button class="cat-btn ${activeCategory === String(c.category_id) ? 'active' : ''}"
        onclick="filterMenu('${c.category_id}')">
        ${getCatName(c)}
      </button>`).join('')}
  `;
}

function filterMenu(catId) {
  activeCategory = String(catId);
  const filtered = catId === 'all'
    ? menuItems
    : menuItems.filter(i => String(i.category_id) === catId);
  renderCategories();
  renderMenu(filtered);
}

function renderMenu(items) {
  const container = document.getElementById('menuItems');
  if (!items.length) {
    container.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:40px 0">No items found.</p>`;
    return;
  }

  const addLabel    = I18n.t.menu.addToCart;
  const allergLabel = I18n.t.menu.allergens;

  container.innerHTML = items.map(item => {
    const name   = I18n.localise(item, 'name')        || item.name;
    const desc   = I18n.localise(item, 'description') || item.description || '';
    const imgTag = item.image_url
      ? `<img src="${item.image_url}" alt="${name}" class="menu-card-img" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
      : '';
    const placeholder = `<div class="menu-card-img-placeholder" ${item.image_url ? 'style="display:none"' : ''}>🍽️</div>`;
    const allergens = Array.isArray(item.allergens) && item.allergens.length
      ? `<p class="menu-card-allergens">⚠️ ${allergLabel}: ${item.allergens.join(', ')}</p>`
      : '';
    const itemJson = JSON.stringify(item).replace(/"/g, '&quot;');

    return `
      <div class="menu-card">
        ${imgTag}${placeholder}
        <div class="menu-card-body">
          <div class="menu-card-header">
            <span class="menu-card-name">${name}</span>
            <span class="menu-card-price">${Number(item.price).toLocaleString()} IQD</span>
          </div>
          ${desc ? `<p class="menu-card-desc">${desc}</p>` : ''}
          ${allergens}
          <button class="btn-add" onclick="addToCart(${itemJson})">${addLabel}</button>
        </div>
      </div>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', fetchMenu);
document.addEventListener('langchange', () => {
  renderCategories();
  const filtered = activeCategory === 'all'
    ? menuItems
    : menuItems.filter(i => String(i.category_id) === activeCategory);
  renderMenu(filtered);
});
