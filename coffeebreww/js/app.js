/**
 * CoffeeBreww — Interactive App Controller
 * Created for Auriel Saturlah (NIM 241011700417)
 */
(function () {
  'use strict';

  const { MENU_ITEMS, PARTNERS, INITIAL_HISTORY } = window.CoffeeBrewwData;
  const STORAGE_KEY = 'coffeebreww_state_v1';

  const state = {
    activeView: 'menu',
    activeCategory: 'Coffee',
    searchQuery: '',
    sortBy: 'featured',
    maxPrice: 60000,
    orderMode: 'Delivery', // Delivery | Dine in | Take away
    promoCode: 'COFFEEBREWW',
    discountAmount: 10000,
    neonConnected: false,
    neonDbName: '',
    profile: {
      name: 'Auriel Saturlah',
      nim: '241011700417',
      address: 'Jl. Kampus Raya No. 17, Tangerang Selatan',
      note: 'Less sugar, extra ice',
    },
    // Per-card temporary UI state: { size: 'Small'|'Large', qty: number }
    cardSelection: {},
    // Cart items: [{ id, name, size, qty, unitPrice, image }]
    cart: [
      {
        id: 'cb-cappuccino',
        name: 'Cappuccino',
        size: 'Small',
        qty: 1,
        unitPrice: 25000,
        image: 'assets/images/cappuccino.jpg',
      },
      {
        id: 'cb-latte',
        name: 'Coffee Latte',
        size: 'Small',
        qty: 1,
        unitPrice: 27000,
        image: 'assets/images/latte.jpg',
      },
      {
        id: 'cb-v60',
        name: 'V60 Pour Over',
        size: 'Small',
        qty: 1,
        unitPrice: 32000,
        image: 'assets/images/v60.jpg',
      },
    ],
    history: JSON.parse(JSON.stringify(INITIAL_HISTORY)),
    donateAmount: 25000,
  };

  function formatIDR(val) {
    return `Rp ${Math.round(Number(val) || 0).toLocaleString('id-ID')}`;
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          orderMode: state.orderMode,
          promoCode: state.promoCode,
          discountAmount: state.discountAmount,
          profile: state.profile,
          cart: state.cart,
          history: state.history,
        })
      );
    } catch (e) {
      // Ignore storage failures
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.orderMode) state.orderMode = saved.orderMode;
      if (saved.promoCode !== undefined) state.promoCode = saved.promoCode;
      if (saved.discountAmount !== undefined) state.discountAmount = saved.discountAmount;
      if (saved.profile) Object.assign(state.profile, saved.profile);
      if (Array.isArray(saved.cart)) state.cart = saved.cart;
      if (Array.isArray(saved.history)) state.history = saved.history;
    } catch (e) {
      // Fallback to defaults
    }
  }

  function showToast(msg) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function getCardState(itemId) {
    if (!state.cardSelection[itemId]) {
      state.cardSelection[itemId] = { size: 'Small', qty: 1 };
    }
    return state.cardSelection[itemId];
  }

  function getUnitPrice(item, size) {
    return size === 'Large' ? item.price + item.largeAddon : item.price;
  }

  /* ==================== RENDER: MENU CARDS ==================== */
  function buildProductCardsHTML(items) {
    if (items.length === 0) {
      return `
        <div class="order-row-card" style="grid-column:1/-1;text-align:center;padding:34px">
          <strong>Menu tidak ditemukan</strong>
          <p class="sub-muted">Coba ubah kata kunci pencarian atau reset filter harga.</p>
        </div>
      `;
    }

    return items
      .map((item) => {
        const sel = getCardState(item.id);
        const displayPrice = getUnitPrice(item, sel.size);
        return `
          <article class="product-card" data-id="${item.id}">
            <div class="product-img-wrap">
              <img src="${item.image}" alt="${item.name}" loading="lazy" />
              <span class="product-badge">${item.badge}</span>
            </div>
            <div class="product-title-row">
              <h3 class="product-title">${item.name}</h3>
              <span class="product-price">${formatIDR(displayPrice)}</span>
            </div>
            <p class="product-desc">${item.description}</p>
            <div class="size-section">
              <span class="size-label">Size</span>
              <div class="size-pills">
                <button type="button" class="size-pill ${sel.size === 'Small' ? 'active' : ''}" data-size="Small">Small</button>
                <button type="button" class="size-pill ${sel.size === 'Large' ? 'active' : ''}" data-size="Large">Large</button>
              </div>
            </div>
            <div class="product-actions">
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-step="-1" aria-label="Kurangi jumlah">&minus;</button>
                <span class="qty-val">${sel.qty}</span>
                <button type="button" class="qty-btn" data-step="1" aria-label="Tambah jumlah">+</button>
              </div>
              <button type="button" class="btn-add-cart">Add to Cart</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function attachCardHandlers(container) {
    container.querySelectorAll('.product-card').forEach((card) => {
      const id = card.getAttribute('data-id');
      const item = MENU_ITEMS.find((m) => m.id === id);
      if (!item) return;

      card.querySelectorAll('.size-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sel = getCardState(id);
          sel.size = btn.getAttribute('data-size');
          renderMenuAndHome();
        });
      });

      card.querySelectorAll('.qty-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sel = getCardState(id);
          const delta = Number(btn.getAttribute('data-step'));
          sel.qty = Math.max(1, Math.min(20, sel.qty + delta));
          renderMenuAndHome();
        });
      });

      card.querySelector('.btn-add-cart').addEventListener('click', () => {
        const sel = getCardState(id);
        addToCart(item, sel.size, sel.qty);
        sel.qty = 1;
        renderMenuAndHome();
      });
    });
  }

  function getFilteredMenuItems() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = MENU_ITEMS.filter((item) => {
      if (state.activeCategory !== 'All' && item.category !== state.activeCategory) return false;
      if (item.price > state.maxPrice) return false;
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description} ${item.badge}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sortBy === 'name-asc') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }

  function renderMenuAndHome() {
    const headingMap = {
      Coffee: 'Coffee menu',
      'Non Coffee': 'Non Coffee menu',
      Food: 'Food menu',
      Snack: 'Snack menu',
      Dessert: 'Dessert menu',
      All: 'All CoffeeBreww menu',
    };
    document.getElementById('menuHeadingTitle').textContent =
      headingMap[state.activeCategory] || 'Coffee menu';

    const menuGrid = document.getElementById('menuGrid');
    menuGrid.innerHTML = buildProductCardsHTML(getFilteredMenuItems());
    attachCardHandlers(menuGrid);

    const homeGrid = document.getElementById('homeFeaturedGrid');
    homeGrid.innerHTML = buildProductCardsHTML(MENU_ITEMS.slice(0, 3));
    attachCardHandlers(homeGrid);
  }

  /* ==================== CART LOGIC ==================== */
  function addToCart(item, size, qty) {
    const unitPrice = getUnitPrice(item, size);
    const existing = state.cart.find((c) => c.id === item.id && c.size === size);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id: item.id,
        name: item.name,
        size,
        qty,
        unitPrice,
        image: item.image,
      });
    }
    saveState();
    renderCart();
    renderOrdersView();
    showToast(`${qty}x ${item.name} (${size}) ditambahkan ke Cart!`);
  }

  function updateCartItemQty(index, delta) {
    const target = state.cart[index];
    if (!target) return;
    target.qty += delta;
    if (target.qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveState();
    renderCart();
    renderOrdersView();
  }

  function computeCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const deliveryFee = state.cart.length > 0 && state.orderMode === 'Delivery' ? 5000 : 0;
    const rawDiscount = state.cart.length > 0 ? state.discountAmount : 0;
    const appliedDiscount = Math.min(subtotal, rawDiscount);
    const grandTotal = Math.max(0, subtotal + deliveryFee - appliedDiscount);
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    return { subtotal, deliveryFee, appliedDiscount, grandTotal, totalCount };
  }

  function renderCart() {
    const totals = computeCartTotals();
    document.getElementById('sidebarCartBadge').textContent = totals.totalCount;
    document.getElementById('mobileCartCount').textContent = totals.totalCount;

    document.querySelectorAll('#orderModeTabs .mode-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.getAttribute('data-mode') === state.orderMode);
    });

    const listEl = document.getElementById('cartItemsList');
    if (state.cart.length === 0) {
      listEl.innerHTML = `
        <div class="cart-empty">
          Keranjang masih kosong.<br/>Pilih kopi atau snack favoritmu dari Menu!
        </div>
      `;
    } else {
      listEl.innerHTML = state.cart
        .map(
          (item, idx) => `
          <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" />
            <div class="cart-item-info">
              <strong>${item.name} (${item.size[0]})</strong>
              <span>${formatIDR(item.unitPrice)}</span>
            </div>
            <div class="qty-stepper">
              <button type="button" class="qty-btn cart-step" data-idx="${idx}" data-delta="-1">&minus;</button>
              <span class="qty-val">${item.qty}</span>
              <button type="button" class="qty-btn cart-step" data-idx="${idx}" data-delta="1">+</button>
            </div>
          </div>
        `
        )
        .join('');

      listEl.querySelectorAll('.cart-step').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateCartItemQty(Number(btn.getAttribute('data-idx')), Number(btn.getAttribute('data-delta')));
        });
      });
    }

    document.getElementById('promoInput').value = state.promoCode;
    document.getElementById('cartSubtotal').textContent = formatIDR(totals.subtotal);
    const feeRow = document.getElementById('deliveryFeeRow');
    feeRow.classList.toggle('hidden', state.orderMode !== 'Delivery');
    document.getElementById('cartDeliveryFee').textContent = formatIDR(totals.deliveryFee);
    document.getElementById('cartDiscount').textContent = `-${formatIDR(totals.appliedDiscount)}`;
    document.getElementById('cartGrandTotal').textContent = formatIDR(totals.grandTotal);
  }

  /* ==================== SECONDARY VIEWS ==================== */
  function renderOrdersView() {
    const container = document.getElementById('ordersListPanel');
    const banner = document.getElementById('activeOrderBanner');

    if (state.history.length > 0) {
      const latest = state.history[0];
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div>
          <strong>Pesanan Terakhir: #${latest.orderId} (${latest.mode})</strong>
          <div class="sub-muted">${latest.date} &bull; ${formatIDR(latest.grandTotal)} &bull; ${latest.status}</div>
        </div>
        <button class="btn-mocha" id="bannerGoHistoryBtn">Detail Riwayat</button>
      `;
      banner.querySelector('#bannerGoHistoryBtn').addEventListener('click', () => switchView('history'));
    } else {
      banner.classList.add('hidden');
    }

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="order-row-card" style="text-align:center;padding:30px">
          <strong>Belum ada item di keranjang saat ini</strong>
          <p class="sub-muted">Silakan tambahkan menu dari halaman Menu.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = state.cart
      .map(
        (item, idx) => `
        <div class="order-row-card" style="display:flex;align-items:center;gap:14px">
          <img src="${item.image}" alt="${item.name}" style="width:62px;height:62px;border-radius:14px;object-fit:cover" />
          <div style="flex:1;min-width:0">
            <strong style="font-size:15px">${item.name}</strong>
            <div class="sub-muted">Ukuran: ${item.size} &bull; ${formatIDR(item.unitPrice)} / cup</div>
          </div>
          <div class="qty-stepper">
            <button type="button" class="qty-btn ord-step" data-idx="${idx}" data-delta="-1">&minus;</button>
            <span class="qty-val">${item.qty}</span>
            <button type="button" class="qty-btn ord-step" data-idx="${idx}" data-delta="1">+</button>
          </div>
          <strong style="min-width:95px;text-align:right">${formatIDR(item.unitPrice * item.qty)}</strong>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('.ord-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateCartItemQty(Number(btn.getAttribute('data-idx')), Number(btn.getAttribute('data-delta')));
      });
    });
  }

  function renderHistoryView() {
    const container = document.getElementById('historyList');
    if (state.history.length === 0) {
      container.innerHTML = '<div class="history-card">Belum ada riwayat pesanan.</div>';
      return;
    }

    container.innerHTML = state.history
      .map(
        (ord) => `
        <div class="history-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
            <div>
              <strong style="font-size:15px">Order #${ord.orderId}</strong>
              <span class="sub-muted" style="margin-left:8px">${ord.date} &bull; ${ord.mode}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              ${ord.savedToNeon ? '<span class="partner-tag" style="margin:0;background:#DCFCE7;color:#15803D">Neon DB</span>' : ''}
              <span class="partner-tag" style="margin:0">${ord.status}</span>
            </div>
          </div>
          <div class="sub-muted" style="margin-bottom:10px">
            Pemesan: <strong>${ord.customerName}</strong> (NIM ${ord.customerNim})
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:13px;margin-bottom:10px">
            ${ord.items
              .map(
                (it) =>
                  `<div style="display:flex;justify-content:space-between"><span>${it.qty}x ${it.name} (${it.size})</span><span>${formatIDR(it.unitPrice * it.qty)}</span></div>`
              )
              .join('')}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-warm);padding-top:10px">
            <strong>Total Dibayar: ${formatIDR(ord.grandTotal)}</strong>
            <button class="btn-peach-sm reorder-btn" data-id="${ord.orderId}" style="padding:7px 14px">Pesan Lagi</button>
          </div>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('.reorder-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ord = state.history.find((o) => o.orderId === btn.getAttribute('data-id'));
        if (!ord) return;
        for (const it of ord.items) {
          const menuMatch = MENU_ITEMS.find((m) => m.name === it.name);
          if (menuMatch) addToCart(menuMatch, it.size, it.qty);
        }
        switchView('menu');
      });
    });
  }

  function renderPartnersView() {
    document.getElementById('partnersGrid').innerHTML = PARTNERS.map(
      (p) => `
      <div class="partner-card">
        <span class="partner-tag">${p.tag}</span>
        <h3 style="margin:0 0 6px;font-size:16px">${p.name}</h3>
        <p class="sub-muted" style="margin:0;font-size:13px">${p.desc}</p>
      </div>
    `
    ).join('');
  }

  function renderProfileSync() {
    const initials = state.profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');

    document.querySelectorAll('.student-avatar, .profile-dot').forEach((el) => {
      el.textContent = initials || 'AS';
    });
    document.querySelector('.student-meta strong').textContent = state.profile.name;
    document.querySelector('.student-meta span').textContent = `NIM ${state.profile.nim}`;
    document.querySelector('.profile-text strong').textContent = state.profile.name;
    document.querySelector('.profile-text small').textContent = state.profile.nim;

    document.getElementById('settingName').value = state.profile.name;
    document.getElementById('settingNim').value = state.profile.nim;
    document.getElementById('settingAddress').value = state.profile.address;
    document.getElementById('settingNote').value = state.profile.note;
  }

  /* ==================== NAVIGATION & MODALS ==================== */
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  }

  function openModal(id) {
    document.getElementById('modalBackdrop').classList.remove('hidden');
    document.querySelectorAll('.modal-card').forEach((m) => m.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
  }

  function closeModals() {
    document.getElementById('modalBackdrop').classList.add('hidden');
    document.querySelectorAll('.modal-card').forEach((m) => m.classList.add('hidden'));
  }

  function applyPromoCode(codeRaw) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!code) {
      state.promoCode = '';
      state.discountAmount = 0;
      saveState();
      renderCart();
      showToast('Kode promo dihapus.');
      return;
    }
    if (code === 'COFFEEBREWW' || code === 'MAHASISWA' || code === 'AURIEL') {
      state.promoCode = code;
      state.discountAmount = 10000;
      saveState();
      renderCart();
      showToast(`Promo ${code} diterapkan! Hemat Rp 10.000.`);
    } else {
      showToast('Kode promo tidak valid. Coba: COFFEEBREWW');
    }
  }

  /* ==================== NEON POSTGRESQL API SYNC ==================== */
  function updateDbStatusUI() {
    const pill = document.getElementById('dbStatusPill');
    const txt = document.getElementById('dbStatusText');
    const badge = document.getElementById('settingsDbBadge');
    if (!pill || !txt) return;

    if (state.neonConnected) {
      pill.classList.remove('offline');
      pill.classList.add('online');
      txt.textContent = state.neonDbName ? `Neon: ${state.neonDbName}` : 'Neon DB: Connected';
      if (badge) {
        badge.textContent = 'Terhubung ke Neon';
        badge.style.background = '#DCFCE7';
        badge.style.color = '#15803D';
      }
    } else {
      pill.classList.remove('online');
      pill.classList.add('offline');
      txt.textContent = 'Neon DB: Setup';
      if (badge) {
        badge.textContent = 'Belum Terhubung';
        badge.style.background = 'var(--peach)';
        badge.style.color = 'var(--mocha)';
      }
    }
  }

  async function checkNeonHealth() {
    if (window.location.protocol === 'file:') {
      state.neonConnected = false;
      updateDbStatusUI();
      return;
    }
    try {
      const res = await fetch('/api/health');
      if (!res.ok) throw new Error('Health failed');
      const data = await res.json();
      state.neonConnected = Boolean(data.connected);
      state.neonDbName = data.database || '';
      updateDbStatusUI();
      if (state.neonConnected) {
        await fetchNeonOrders();
      }
    } catch (err) {
      state.neonConnected = false;
      updateDbStatusUI();
    }
  }

  async function fetchNeonOrders() {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok && Array.isArray(data.orders) && data.orders.length > 0) {
        state.history = data.orders.map((o) => ({
          orderId: o.order_code,
          date: o.created_label || '',
          mode: o.order_mode,
          customerName: o.customer_name,
          customerNim: o.customer_nim,
          items: Array.isArray(o.items) ? o.items : [],
          subtotal: Number(o.subtotal) || 0,
          deliveryFee: Number(o.delivery_fee) || 0,
          discount: Number(o.discount) || 0,
          grandTotal: Number(o.grand_total) || 0,
          status: o.status || 'Preparing',
          savedToNeon: true,
        }));
        saveState();
        renderOrdersView();
        renderHistoryView();
      }
    } catch (err) {
      // Keep local state if network error
    }
  }

  async function placeOrder() {
    if (state.cart.length === 0) {
      showToast('Keranjang masih kosong! Pilih menu terlebih dahulu.');
      return;
    }

    const totals = computeCartTotals();
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const orderId = `CB-${Math.floor(2500 + Math.random() * 7000)}`;

    const newOrder = {
      orderId,
      date: timestamp,
      mode: state.orderMode,
      customerName: state.profile.name,
      customerNim: state.profile.nim,
      address: state.profile.address,
      notes: state.profile.note,
      promoCode: state.promoCode,
      items: state.cart.map((c) => ({ ...c })),
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      discount: totals.appliedDiscount,
      grandTotal: totals.grandTotal,
      status: 'Preparing',
      savedToNeon: false,
    };

    const btn = document.getElementById('placeOrderBtn');
    btn.disabled = true;
    btn.textContent = 'Memproses pesanan...';

    if (state.neonConnected) {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newOrder),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          newOrder.savedToNeon = true;
          if (data.order && data.order.created_label) {
            newOrder.date = data.order.created_label;
          }
          showToast(`Order #${orderId} berhasil masuk ke Neon PostgreSQL!`);
        } else {
          showToast(`Gagal simpan ke Neon (${data.error || 'Error'}), tersimpan lokal.`);
        }
      } catch (err) {
        showToast('Koneksi ke Neon gagal, pesanan tersimpan lokal.');
      }
    } else {
      showToast('Pesanan disimpan lokal. Atur Neon DATABASE_URL di Settings untuk simpan ke database.');
    }

    btn.disabled = false;
    btn.textContent = 'Place an order';

    state.history.unshift(newOrder);
    state.cart = [];
    saveState();

    renderCart();
    renderOrdersView();
    renderHistoryView();

    document.getElementById('receiptOrderId').textContent = `Order #${orderId} • ${newOrder.mode}`;
    document.getElementById('receiptBody').innerHTML = `
      <div><strong>Pemesan:</strong> ${newOrder.customerName} (NIM ${newOrder.customerNim})</div>
      <div><strong>Metode:</strong> ${newOrder.mode} &bull; <strong>Waktu:</strong> ${newOrder.date}</div>
      <div><strong>Database:</strong> ${
        newOrder.savedToNeon
          ? '<span style="color:#15803D;font-weight:700">Tersimpan di Neon PostgreSQL</span>'
          : '<span style="color:#B45309;font-weight:700">Penyimpanan Lokal Browser</span>'
      }</div>
      <div style="border-top:1px dashed var(--border-warm);padding-top:6px;margin-top:4px">
        ${newOrder.items
          .map(
            (i) =>
              `<div style="display:flex;justify-content:space-between"><span>${i.qty}x ${i.name} (${i.size})</span><span>${formatIDR(i.unitPrice * i.qty)}</span></div>`
          )
          .join('')}
      </div>
      <div style="border-top:1px dashed var(--border-warm);padding-top:6px;margin-top:4px;display:flex;justify-content:space-between">
        <strong>Grand Total</strong>
        <strong>${formatIDR(newOrder.grandTotal)}</strong>
      </div>
    `;
    openModal('receiptModal');
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents() {
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    document.querySelectorAll('[data-go-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-go-view')));
    });

    document.getElementById('openSidebarBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebarBackdrop').classList.add('open');
    });
    document.getElementById('closeSidebarBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('open');
    });
    document.getElementById('sidebarBackdrop').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.remove('open');
    });

    // Category tabs
    document.querySelectorAll('#categoryTabs .cat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.activeCategory = pill.getAttribute('data-category');
        document.querySelectorAll('#categoryTabs .cat-pill').forEach((p) => p.classList.toggle('active', p === pill));
        renderMenuAndHome();
      });
    });

    // Search
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearchBtn');
    searchInput.addEventListener('input', () => {
      state.searchQuery = searchInput.value;
      clearSearch.classList.toggle('hidden', !state.searchQuery);
      if (state.activeView !== 'menu') switchView('menu');
      renderMenuAndHome();
    });
    clearSearch.addEventListener('click', () => {
      state.searchQuery = '';
      searchInput.value = '';
      clearSearch.classList.add('hidden');
      renderMenuAndHome();
    });

    // Filter popover
    const filterBtn = document.getElementById('filterToggleBtn');
    const filterPop = document.getElementById('filterPopover');
    filterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      filterPop.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!filterPop.contains(e.target) && e.target !== filterBtn) {
        filterPop.classList.add('hidden');
      }
    });
    document.getElementById('sortSelect').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderMenuAndHome();
    });
    document.getElementById('maxPriceSlider').addEventListener('input', (e) => {
      state.maxPrice = Number(e.target.value);
      document.getElementById('maxPriceLabel').textContent = formatIDR(state.maxPrice);
      renderMenuAndHome();
    });
    document.getElementById('resetFilterBtn').addEventListener('click', () => {
      state.sortBy = 'featured';
      state.maxPrice = 60000;
      document.getElementById('sortSelect').value = 'featured';
      document.getElementById('maxPriceSlider').value = 60000;
      document.getElementById('maxPriceLabel').textContent = formatIDR(60000);
      renderMenuAndHome();
    });

    // Order Mode tabs
    document.querySelectorAll('#orderModeTabs .mode-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.orderMode = tab.getAttribute('data-mode');
        saveState();
        renderCart();
      });
    });

    // Cart controls
    document.getElementById('clearCartBtn').addEventListener('click', () => {
      state.cart = [];
      saveState();
      renderCart();
      renderOrdersView();
      showToast('Keranjang dikosongkan.');
    });
    document.getElementById('applyPromoBtn').addEventListener('click', () => {
      applyPromoCode(document.getElementById('promoInput').value);
    });
    document.getElementById('heroApplyPromoBtn').addEventListener('click', () => {
      applyPromoCode('COFFEEBREWW');
      switchView('menu');
    });
    document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);
    document.getElementById('mobileCartBtn').addEventListener('click', () => {
      document.getElementById('cartSummaryPanel').scrollIntoView({ behavior: 'smooth' });
    });

    // Header profile, DB pill & Settings
    document.getElementById('dbStatusPill').addEventListener('click', () => switchView('settings'));
    document.getElementById('headerProfileBtn').addEventListener('click', () => switchView('settings'));
    document.getElementById('neonConfigForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const databaseUrl = document.getElementById('neonUrlInput').value.trim();
      if (!databaseUrl) return;
      try {
        showToast('Menghubungkan & membuat tabel di Neon PostgreSQL...');
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ databaseUrl }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          document.getElementById('neonUrlInput').value = '';
          await checkNeonHealth();
          showToast(data.message || 'Berhasil terhubung ke Neon!');
        } else {
          showToast(`Gagal menghubungkan: ${data.error || 'Periksa Connection String'}`);
        }
      } catch (err) {
        showToast('Jalankan server lokal (serve.ps1) untuk menghubungkan Neon DB.');
      }
    });
    document.getElementById('btnInitNeonTables').addEventListener('click', async () => {
      try {
        const res = await fetch('/api/init-db', { method: 'POST' });
        const data = await res.json();
        if (res.ok && data.ok) {
          await checkNeonHealth();
          showToast(data.message);
        } else {
          showToast(data.error || 'DATABASE_URL belum diatur.');
        }
      } catch (err) {
        showToast('Server API lokal tidak terjangkau.');
      }
    });
    document.getElementById('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.profile.name = document.getElementById('settingName').value.trim() || 'Auriel Saturlah';
      state.profile.nim = document.getElementById('settingNim').value.trim() || '241011700417';
      state.profile.address = document.getElementById('settingAddress').value.trim();
      state.profile.note = document.getElementById('settingNote').value.trim();
      saveState();
      renderProfileSync();
      showToast('Profil CoffeeBreww berhasil diperbarui!');
    });
    document.getElementById('btnResetDemo').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    });

    // Modals
    document.querySelectorAll('.close-modal').forEach((b) => b.addEventListener('click', closeModals));
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') closeModals();
    });
    document.getElementById('btnGoHistory').addEventListener('click', () => {
      closeModals();
      switchView('history');
    });

    // Donate & Logout
    document.getElementById('btnDonate').addEventListener('click', () => openModal('donateModal'));
    document.querySelectorAll('.donate-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.donateAmount = Number(chip.getAttribute('data-amt'));
        document.querySelectorAll('.donate-chip').forEach((c) => c.classList.toggle('active', c === chip));
      });
    });
    document.getElementById('confirmDonateBtn').addEventListener('click', async () => {
      closeModals();
      if (state.neonConnected) {
        try {
          await fetch('/api/donations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: state.profile.name,
              nim: state.profile.nim,
              amount: state.donateAmount,
            }),
          });
          showToast(`Terima kasih! Donasi ${formatIDR(state.donateAmount)} tercatat di Neon DB.`);
          return;
        } catch (err) {
          // Fall through to local toast
        }
      }
      showToast(`Terima kasih! Donasi ${formatIDR(state.donateAmount)} ke shelter tercatat.`);
    });
    document.getElementById('btnLogout').addEventListener('click', () => {
      showToast(`Sampai jumpa lagi, ${state.profile.name} (${state.profile.nim})!`);
    });
  }

  function init() {
    loadState();
    bindEvents();
    renderProfileSync();
    renderMenuAndHome();
    renderCart();
    renderOrdersView();
    renderHistoryView();
    renderPartnersView();
    checkNeonHealth();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
