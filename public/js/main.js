// js/main.js — Navbar, i18n, scroll-to-top, table detection
document.addEventListener('DOMContentLoaded', () => {

  // ── Table ID from URL ──────────────────────────────────────────
  const params  = new URLSearchParams(window.location.search);
  const tableId = params.get('table') || null;
  if (tableId) {
    const badge = document.getElementById('tableIndicator');
    if (badge) {
      badge.textContent = `${I18n.t.cart.table} ${tableId}`;
      badge.classList.remove('hidden');
    }
    window._tableId = tableId;
  }

  // ── Language switcher ──────────────────────────────────────────
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      I18n.set(btn.dataset.lang);
      applyTranslations();
    });
    if (btn.dataset.lang === I18n.current) btn.classList.add('active');
  });

  // ── Apply translations to DOM ─────────────────────────────────
  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const val = key.split('.').reduce((o, k) => o?.[k], I18n.t);
      if (val) el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      const val = key.split('.').reduce((o, k) => o?.[k], I18n.t);
      if (val) el.placeholder = val;
    });
    // hours text (has newlines)
    const hoursEl = document.getElementById('hoursText');
    if (hoursEl) hoursEl.textContent = I18n.t.contact?.hoursVal?.split('\n')[0] || '';
    // sync active lang buttons
    document.querySelectorAll('.lang-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === I18n.current);
    });
    // update tableIndicator with new lang
    if (tableId) {
      const badge = document.getElementById('tableIndicator');
      if (badge) badge.textContent = `${I18n.t.cart.table} ${tableId}`;
    }
  }

  applyTranslations();
  document.addEventListener('langchange', applyTranslations);

  // ── Navbar scroll effect ──────────────────────────────────────
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar?.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });

  // ── Hamburger toggle ──────────────────────────────────────────
  const toggle  = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  toggle?.addEventListener('click', () => mobileMenu?.classList.toggle('hidden'));

  // Close mobile menu on link click
  document.querySelectorAll('.mobile-link').forEach(a => {
    a.addEventListener('click', () => mobileMenu?.classList.add('hidden'));
  });

  // ── Scroll-to-top button ──────────────────────────────────────
  const topBtn = document.createElement('button');
  topBtn.innerHTML = '↑';
  topBtn.className = 'scroll-top';
  topBtn.setAttribute('aria-label', 'Scroll to top');
  document.body.appendChild(topBtn);
  window.addEventListener('scroll', () => topBtn.classList.toggle('visible', window.scrollY > 400), { passive: true });
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // ── Contact form (no-op, just prevents default) ───────────────
  document.getElementById('contactForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast(I18n.t.contact?.send || 'Message sent!', 'success');
  });
});

// ── Global toast helper ────────────────────────────────────────
function showToast(message, type = 'default') {
  const toast = document.createElement('div');
  toast.className = `toast${type === 'success' ? ' success' : type === 'error' ? ' error' : ''}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}

// ── Success modal (order placed) ──────────────────────────────
function showSuccessModal() {
  const modal = document.getElementById('successModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  setTimeout(() => {
    modal.classList.add('hidden');
  }, 3000);
}