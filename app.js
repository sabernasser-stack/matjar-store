/* Matjar — store front demo
   Plain JavaScript: state in localStorage, hash routing, no dependencies. */

const STORAGE_BASE = 'matjar.v1';
const storageKey = () => Auth.dataKey(STORAGE_BASE);
const SHIPPING_FLAT = 6.5;
const FREE_SHIPPING_AT = 75;

const PRODUCTS = [
  { id: 'mug-terra', name: 'Terra Stone Mug', category: 'Kitchen', price: 18, oldPrice: 24, rating: 4.6,
    blurb: 'Hand-glazed stoneware mug, 350 ml. Keeps coffee warm a little longer than it should.',
    specs: { Material: 'Stoneware', Volume: '350 ml', Care: 'Dishwasher safe' } },
  { id: 'lamp-halo', name: 'Halo Desk Lamp', category: 'Lighting', price: 64, rating: 4.4,
    blurb: 'Warm dimmable light in a slim arm that folds flat. Three brightness steps, USB-C powered.',
    specs: { Power: 'USB-C, 5 W', Height: '38 cm', Finish: 'Powder-coated steel' } },
  { id: 'bag-canvas', name: 'Field Canvas Tote', category: 'Bags', price: 39, rating: 4.8,
    blurb: 'Waxed canvas tote with a reinforced base and one inside pocket. Carries a laptop and a market run.',
    specs: { Material: 'Waxed canvas', Capacity: '18 L', Strap: 'Adjustable webbing' } },
  { id: 'headphones-drift', name: 'Drift Headphones', category: 'Audio', price: 129, oldPrice: 159, rating: 4.5,
    blurb: 'Closed-back over-ear headphones with a flat, honest sound and 30 hours of battery.',
    specs: { Driver: '40 mm', Battery: '30 h', Weight: '245 g' } },
  { id: 'bottle-steel', name: 'Steel Day Bottle', category: 'Kitchen', price: 26, rating: 4.3,
    blurb: 'Double-walled bottle, 600 ml, with a lid that opens one-handed. Cold for 24 hours.',
    specs: { Material: '18/8 stainless', Volume: '600 ml', Lid: 'Leak-proof' } },
  { id: 'notebook-grid', name: 'Grid Notebook A5', category: 'Stationery', price: 12, rating: 4.7,
    blurb: '96 pages of 5 mm grid on cream paper, stitched flat so it opens without a fight.',
    specs: { Size: 'A5', Pages: '96', Binding: 'Section stitched' } },
  { id: 'watch-slate', name: 'Slate Field Watch', category: 'Wearables', price: 149, rating: 4.2,
    blurb: 'Quartz movement, 38 mm brushed case, canvas strap. Water resistant to 50 m.',
    specs: { Case: '38 mm steel', Movement: 'Quartz', Water: '5 ATM' } },
  { id: 'tray-oak', name: 'Oak Catch Tray', category: 'Home', price: 32, rating: 4.1,
    blurb: 'Solid oak tray for keys, coins and the small things that wander. 22 cm across.',
    specs: { Material: 'Solid oak', Width: '22 cm', Finish: 'Hard wax oil' } },
  { id: 'speaker-pebble', name: 'Pebble Speaker', category: 'Audio', price: 89, rating: 4.0,
    blurb: 'A small room speaker with a wide sound and a single dial. Bluetooth 5.3, 12 hour battery.',
    specs: { Bluetooth: '5.3', Battery: '12 h', Output: '10 W' } },
  { id: 'keys-organizer', name: 'Brass Key Ring', category: 'Wearables', price: 15, rating: 4.6,
    blurb: 'Solid brass ring with a quick-release clip. Ages into a dull gold with use.',
    specs: { Material: 'Solid brass', Diameter: '3 cm', Weight: '18 g' } },
  { id: 'pen-fineliner', name: 'Fineliner Set', category: 'Stationery', price: 9, rating: 4.4,
    blurb: 'Four fineliners, 0.4 mm, water-based ink that does not bleed through thin paper.',
    specs: { Tip: '0.4 mm', Colours: '4', Ink: 'Water-based' } },
  { id: 'cushion-linen', name: 'Linen Cushion', category: 'Home', price: 42, rating: 4.2,
    blurb: 'Washed linen cover, 45 cm, with a feather insert. Gets softer with every wash.',
    specs: { Size: '45 × 45 cm', Cover: 'Washed linen', Insert: 'Feather' } },
  { id: 'charger-puck', name: 'Puck Wireless Charger', category: 'Audio', price: 34, rating: 3.9,
    blurb: '15 W magnetic charging puck with a braided cable. Sits flat, stays put.',
    specs: { Output: '15 W', Cable: '1.5 m braided', Input: 'USB-C' } },
  { id: 'backpack-roam', name: 'Roam Daypack', category: 'Bags', price: 78, oldPrice: 95, rating: 4.5,
    blurb: '16 litre daypack with a padded laptop sleeve and a roll top that keeps rain out.',
    specs: { Volume: '16 L', Laptop: 'Up to 14"', Material: 'Recycled ripstop' } },
  { id: 'candle-cedar', name: 'Cedar Candle', category: 'Home', price: 22, rating: 4.3,
    blurb: 'Soy wax candle with cedar and a little smoke. Burns clean for about 40 hours.',
    specs: { Wax: 'Soy', Burn: '40 h', Scent: 'Cedar, smoke' } }
];

const CATEGORIES = ['All', ...new Set(PRODUCTS.map(p => p.category))];

const state = {
  cart: [],
  orders: [],
  filter: { q: '', category: 'All', sort: 'featured' }
};

const el = id => document.getElementById(id);
const money = n => '$' + n.toFixed(2);
const findProduct = id => PRODUCTS.find(p => p.id === id);
const imageFor = p => 'img/products/' + p.id + '.jpg';

/* ---------- Product photography ---------- */

/* One local photo per product in img/products/, 4:3 and under 120 KB each.
   Sources and licences are listed in CREDITS.md. */

/* ---------- Persistence ---------- */

function load() {
  state.cart = [];
  state.orders = [];
  seedIfNew();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || '{}');
    if (Array.isArray(saved.cart)) state.cart = saved.cart.filter(l => findProduct(l.id));
    if (Array.isArray(saved.orders)) state.orders = saved.orders;
  } catch (err) {
    console.warn('Could not read saved state', err);
  }
}

function save() {
  localStorage.setItem(storageKey(), JSON.stringify({ cart: state.cart, orders: state.orders }));
}

/* ---------- Demo history for the seeded accounts ---------- */

function seededRandom(seed) {
  let h = 2166136261;
  const text = String(seed);
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}

const SEED_ADDRESSES = [
  { street: '12 El Geish Street', city: 'Beni Suef', postcode: '62511' },
  { street: '48 Road 9, Maadi', city: 'Cairo', postcode: '11742' },
  { street: '7 Sidi Gaber Street', city: 'Alexandria', postcode: '21311' },
  { street: '3 El Nasr Street', city: 'Al Fayyum', postcode: '63511' },
  { street: '22 El Haram Street', city: 'Giza', postcode: '12556' },
  { street: '15 El Gomhoria Street', city: 'Mansoura', postcode: '35511' }
];

function seedOrdersFor(account) {
  const rand = seededRandom(account.id);
  const index = Math.max(0, Auth.demoAccounts().findIndex(u => u.id === account.id));
  const address = SEED_ADDRESSES[index % SEED_ADDRESSES.length];
  const count = 3 + Math.floor(rand() * 3);
  const orders = [];
  for (let i = 0; i < count; i++) {
    const daysBack = 3 + Math.floor(rand() * 150);
    const placedAt = new Date(Date.now() - daysBack * 86400000 - Math.floor(rand() * 8) * 3600000);
    const items = [];
    const lineCount = 1 + Math.floor(rand() * 2);
    for (let j = 0; j < lineCount; j++) {
      const product = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
      if (items.some(line => line.id === product.id)) continue;
      items.push({ id: product.id, name: product.name, price: product.price, qty: 1 + Math.floor(rand() * 2) });
    }
    const sub = items.reduce((sum, line) => sum + line.price * line.qty, 0);
    const ship = sub >= FREE_SHIPPING_AT ? 0 : SHIPPING_FLAT;
    orders.push({
      number: 'MJ-' + placedAt.getFullYear() + '-' + String(1000 + index * 10 + i + 1),
      placedAt: placedAt.toISOString(),
      customer: {
        name: account.name, email: account.email,
        phone: '+20 10 ' + String(10000000 + Math.floor(rand() * 89999999)).slice(0, 8),
        address: address.street, city: address.city, postcode: address.postcode,
        notes: '', payment: rand() > 0.5 ? 'Cash on delivery' : 'Card on delivery'
      },
      items: items, subtotal: sub, shipping: ship, total: sub + ship
    });
  }
  orders.sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  return orders;
}

function seedIfNew() {
  const account = Auth.current();
  if (!account || account.id.indexOf('demo-') !== 0) return;
  const key = storageKey();
  if (localStorage.getItem(key)) return;
  try {
    localStorage.setItem(key, JSON.stringify({ cart: [], orders: seedOrdersFor(account) }));
  } catch (err) {
    console.warn('Could not seed the demo history', err);
  }
}

/* A visitor who filled a cart before signing in keeps it afterwards. */
function adoptGuestCart() {
  if (!Auth.isSignedIn()) return;
  try {
    const guest = JSON.parse(localStorage.getItem(STORAGE_BASE) || '{}');
    if (!guest || !Array.isArray(guest.cart) || !guest.cart.length) return;
    const key = storageKey();
    const mine = JSON.parse(localStorage.getItem(key) || '{}');
    const cart = Array.isArray(mine.cart) ? mine.cart : [];
    guest.cart.forEach(line => {
      const match = cart.find(l => l.id === line.id);
      if (match) match.qty = Math.min(99, match.qty + line.qty);
      else cart.push({ id: line.id, qty: line.qty });
    });
    mine.cart = cart;
    localStorage.setItem(key, JSON.stringify(mine));
    guest.cart = [];
    localStorage.setItem(STORAGE_BASE, JSON.stringify(guest));
  } catch (err) {
    console.warn('Could not move the guest cart over', err);
  }
}

/* ---------- Greeting ---------- */

function renderGreeting() {
  const box = el('greeting');
  if (!box) return;
  const hello = Auth.greeting();
  box.hidden = !hello;
  box.textContent = hello ? hello + '.' : '';
}

/* ---------- Money helpers ---------- */

const subtotal = () => state.cart.reduce((sum, l) => sum + findProduct(l.id).price * l.qty, 0);
const shipping = () => (state.cart.length === 0 || subtotal() >= FREE_SHIPPING_AT ? 0 : SHIPPING_FLAT);
const total = () => subtotal() + shipping();

/* ---------- Catalog ---------- */

function visibleProducts() {
  const q = state.filter.q.trim().toLowerCase();
  let list = PRODUCTS.filter(p => {
    const inCategory = state.filter.category === 'All' || p.category === state.filter.category;
    const haystack = (p.name + ' ' + p.category + ' ' + p.blurb).toLowerCase();
    return inCategory && (!q || haystack.includes(q));
  });
  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    name: (a, b) => a.name.localeCompare(b.name)
  };
  if (sorters[state.filter.sort]) list = list.slice().sort(sorters[state.filter.sort]);
  return list;
}

function renderChips() {
  const box = el('categoryChips');
  box.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = cat;
    b.setAttribute('aria-pressed', String(state.filter.category === cat));
    b.addEventListener('click', () => {
      state.filter.category = cat;
      renderChips();
      renderGrid();
    });
    box.appendChild(b);
  });
}

function renderGrid() {
  const grid = el('productGrid');
  const list = visibleProducts();
  grid.innerHTML = '';
  el('emptyState').hidden = list.length > 0;
  el('resultLine').textContent = list.length
    ? `${list.length} product${list.length === 1 ? '' : 's'}${state.filter.category === 'All' ? '' : ' in ' + state.filter.category}${state.filter.q ? ' matching "' + state.filter.q + '"' : ''}`
    : 'No products match the current filters.';

  el('productGrid').querySelectorAll('img').forEach(img => { if (img.complete) markLoaded(img); });

  list.forEach(p => {
    const li = document.createElement('li');
    li.className = 'card product-card';
    li.innerHTML = `
      <a class="product-media" href="#/product/${p.id}" tabindex="-1">
        <img src="${imageFor(p)}" alt="${p.name}" width="900" height="675" loading="lazy" decoding="async">
      </a>
      <div class="product-body">
        <span class="product-cat">${p.category}</span>
        <h3 class="product-name"><a href="#/product/${p.id}">${p.name}</a></h3>
        <p class="product-meta">
          <span class="price-group">
            <span class="price">${money(p.price)}</span>
            ${p.oldPrice ? `<span class="price-old">${money(p.oldPrice)}</span>` : ''}
          </span>
          <span class="rating"><span class="stars" aria-hidden="true">★</span> ${p.rating.toFixed(1)}</span>
        </p>
        <button class="add-btn" type="button" data-add="${p.id}">Add to cart</button>
      </div>`;
    grid.appendChild(li);
  });
}

/* ---------- Product detail ---------- */

function renderProduct(id) {
  const p = findProduct(id);
  const host = el('productDetail');
  if (!p) {
    host.innerHTML = `<div class="empty-state"><h2>That product is not here</h2><p><a href="#/">Back to the store</a></p></div>`;
    return;
  }
  el('crumbCategory').textContent = p.category;
  const specs = Object.entries(p.specs).map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join('');
  host.innerHTML = `
    <div class="detail-media"><img src="${imageFor(p)}" alt="${p.name} photo" width="900" height="675"></div>
    <div>
      <h1 id="productTitle">${p.name}</h1>
      <p class="product-cat">${p.category}</p>
      <p class="detail-price">
        <span class="price">${money(p.price)}</span>
        ${p.oldPrice ? `<span class="price-old">${money(p.oldPrice)}</span>` : ''}
        <span class="rating"><span class="stars" aria-hidden="true">★</span> ${p.rating.toFixed(1)} out of 5</span>
      </p>
      <p class="detail-desc">${p.blurb}</p>
      <ul class="spec-list">${specs}</ul>
      <div class="buy-row">
        <button class="btn btn-primary" type="button" data-add="${p.id}">Add to cart — ${money(p.price)}</button>
        <a class="btn" href="#/">Keep browsing</a>
      </div>
    </div>`;
}

/* ---------- Cart ---------- */

function cartCount() {
  return state.cart.reduce((n, l) => n + l.qty, 0);
}

function renderCartBadge() {
  const n = cartCount();
  const badge = el('cartCount');
  badge.textContent = String(n);
  badge.dataset.empty = String(n === 0);
  el('cartOpen').setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`);
}

function renderCart() {
  const body = el('cartBody');
  const foot = el('cartFoot');
  body.innerHTML = '';
  if (state.cart.length === 0) {
    body.innerHTML = `<p class="cart-empty">Your cart is empty.<br><a href="#/">Browse the store</a></p>`;
    foot.hidden = true;
    return;
  }
  foot.hidden = false;
  state.cart.forEach(line => {
    const p = findProduct(line.id);
    const row = document.createElement('div');
    row.className = 'cart-line';
    row.dataset.line = p.id;
    row.innerHTML = `
      <div class="cart-thumb"><img src="${imageFor(p)}" alt="" width="62" height="62" loading="lazy"></div>
      <div>
        <p class="cart-name">${p.name}</p>
        <p class="cart-unit">${money(p.price)} each</p>
        <div class="qty">
          <button type="button" data-qty="-1" data-id="${p.id}" aria-label="Decrease quantity of ${p.name}">−</button>
          <output aria-label="Quantity of ${p.name}">${line.qty}</output>
          <button type="button" data-qty="1" data-id="${p.id}" aria-label="Increase quantity of ${p.name}">+</button>
        </div>
      </div>
      <div>
        <p class="cart-line-total">${money(p.price * line.qty)}</p>
        <button class="cart-remove" type="button" data-remove="${p.id}">Remove</button>
      </div>`;
    body.appendChild(row);
  });

  el('cartTotals').innerHTML = totalsMarkup();
}

function totalsMarkup() {
  const ship = shipping();
  return `
    <div><dt>Subtotal</dt><dd>${money(subtotal())}</dd></div>
    <div><dt>Shipping</dt><dd>${ship === 0 ? 'Free' : money(ship)}</dd></div>
    <div class="grand"><dt>Total</dt><dd>${money(total())}</dd></div>`;
}

function addToCart(id, qty = 1, source) {
  const line = state.cart.find(l => l.id === id);
  if (line) line.qty = Math.min(99, line.qty + qty);
  else state.cart.push({ id, qty });
  save();
  renderCartBadge();
  renderCart();
  bumpCartBadge();
  flyToCart(source);
  showToast(findProduct(id).name + ' added to cart');
  announce(`${findProduct(id).name} added to cart. ${cartCount()} items in cart.`);
}

function changeQty(id, delta) {
  const line = state.cart.find(l => l.id === id);
  if (!line) return;
  line.qty += delta;
  if (line.qty < 1) state.cart = state.cart.filter(l => l.id !== id);
  save();
  renderCartBadge();
  renderCart();
  const output = document.querySelector('.cart-line[data-line="' + id + '"] output');
  if (output && !reduceMotion()) {
    output.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }],
      { duration: 220, easing: 'ease-out' });
  }
}

function removeLine(id) {
  const name = findProduct(id) ? findProduct(id).name : 'Item';
  state.cart = state.cart.filter(l => l.id !== id);
  save();
  renderCartBadge();
  renderCart();
  bumpCartBadge();
  showToast(name + ' removed');
  announce('Item removed from cart.');
}

/* ---------- Motion and feedback ---------- */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function bumpCartBadge() {
  const badge = el('cartCount');
  if (!badge) return;
  badge.classList.remove('bump');
  void badge.offsetWidth;
  badge.classList.add('bump');
}

function flyToCart(source) {
  if (reduceMotion() || !source) return;
  const target = el('cartOpen').getBoundingClientRect();
  const start = source.getBoundingClientRect();
  if (!start.width || !target.width) return;
  const ghost = source.cloneNode();
  ghost.className = 'fly-ghost';
  ghost.style.left = start.left + 'px';
  ghost.style.top = start.top + 'px';
  ghost.style.width = start.width + 'px';
  ghost.style.height = start.height + 'px';
  document.body.appendChild(ghost);
  const dx = target.left + target.width / 2 - (start.left + start.width / 2);
  const dy = target.top + target.height / 2 - (start.top + start.height / 2);
  const scale = Math.max(0.1, Math.min(0.28, target.width / start.width));
  const flight = ghost.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 0.95 },
    { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ')', opacity: 0.2 }
  ], { duration: 340, easing: 'cubic-bezier(.4, .05, .75, 1)' });
  flight.onfinish = () => ghost.remove();
  flight.oncancel = () => ghost.remove();
  setTimeout(() => ghost.remove(), 600);
}

function showToast(message) {
  let host = el('storeToast');
  if (!host) {
    host = document.createElement('p');
    host.id = 'storeToast';
    host.className = 'store-toast';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  host.textContent = message;
  host.dataset.show = 'true';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { host.dataset.show = 'false'; }, 2200);
}

function markLoaded(img) {
  const media = img.closest('.product-media');
  if (media) media.classList.add('is-loaded');
}

/* ---------- Live region ---------- */

let announceTimer;
function announce(message) {
  let region = el('liveRegion');
  if (!region) {
    region = document.createElement('p');
    region.id = 'liveRegion';
    region.className = 'sr-only';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { region.textContent = message; }, 60);
}

/* ---------- Cart drawer ---------- */

let lastFocused = null;

function openCart() {
  lastFocused = document.activeElement;
  el('cartDrawer').hidden = false;
  el('scrim').hidden = false;
  el('cartOpen').setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
  el('cartClose').focus();
  document.addEventListener('keydown', onDrawerKey);
}

function closeCart() {
  el('cartDrawer').hidden = true;
  el('scrim').hidden = true;
  el('cartOpen').setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  document.removeEventListener('keydown', onDrawerKey);
  if (lastFocused) lastFocused.focus();
}

function onDrawerKey(event) {
  const drawer = el('cartDrawer');
  if (event.key === 'Escape') { closeCart(); return; }
  if (event.key !== 'Tab') return;
  const focusables = drawer.querySelectorAll('button, [href], input, select, textarea');
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

/* ---------- Checkout ---------- */

const RULES = {
  fullName: v => v.trim().length >= 2 || 'Enter your full name.',
  email: v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) || 'Enter a valid email address.',
  phone: v => /^[+\d][\d\s-]{6,}$/.test(v.trim()) || 'Enter a phone number with at least 7 digits.',
  address: v => v.trim().length >= 5 || 'Enter the street and building.',
  city: v => v.trim().length >= 2 || 'Enter your city.',
  postcode: v => /^\d{4,6}$/.test(v.trim()) || 'Enter a 4 to 6 digit postal code.'
};

function validateField(input) {
  const rule = RULES[input.name];
  if (!rule) return true;
  const result = rule(input.value);
  const errorBox = el(input.id + '-error');
  if (result === true) {
    input.removeAttribute('aria-invalid');
    if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
    return true;
  }
  input.setAttribute('aria-invalid', 'true');
  if (errorBox) { errorBox.hidden = false; errorBox.textContent = result; }
  return false;
}

function renderCheckout() {
  const account = Auth.current();
  if (account) {
    if (!el('fullName').value) el('fullName').value = account.name;
    if (!el('email').value) el('email').value = account.email;
  }
  const list = el('summaryItems');
  if (state.cart.length === 0) {
    list.innerHTML = `<li><span>Your cart is empty.</span></li>`;
    el('summaryTotals').innerHTML = '';
    el('placeOrder').disabled = true;
    return;
  }
  el('placeOrder').disabled = false;
  list.innerHTML = state.cart.map(line => {
    const p = findProduct(line.id);
    return `<li><span>${p.name} <span class="q">× ${line.qty}</span></span><span>${money(p.price * line.qty)}</span></li>`;
  }).join('');
  el('summaryTotals').innerHTML = totalsMarkup();
}

function nextOrderNumber() {
  const year = new Date().getFullYear();
  const highest = state.orders.reduce((max, o) => {
    const parts = String(o.number || '').split('-');
    const n = Number(parts[parts.length - 1]);
    return Number.isFinite(n) && n > max ? n : max;
  }, 1000);
  return 'MJ-' + year + '-' + (highest + 1);
}

function placeOrder(event) {
  event.preventDefault();
  const form = el('checkoutForm');
  const inputs = [...form.querySelectorAll('input[required], textarea[name="notes"]')].filter(i => i.name !== 'payment');
  let firstInvalid = null;
  inputs.forEach(input => {
    const ok = validateField(input);
    if (!ok && !firstInvalid) firstInvalid = input;
  });
  const formError = el('formError');
  if (state.cart.length === 0) {
    formError.hidden = false;
    formError.textContent = 'Your cart is empty, so there is nothing to order.';
    return;
  }
  if (firstInvalid) {
    formError.hidden = false;
    formError.textContent = 'Please fix the highlighted fields.';
    firstInvalid.focus();
    return;
  }
  formError.hidden = true;

  const data = new FormData(form);
  const order = {
    number: nextOrderNumber(),
    placedAt: new Date().toISOString(),
    customer: {
      name: data.get('fullName').trim(),
      email: data.get('email').trim(),
      phone: data.get('phone').trim(),
      address: data.get('address').trim(),
      city: data.get('city').trim(),
      postcode: data.get('postcode').trim(),
      notes: (data.get('notes') || '').trim(),
      payment: data.get('payment')
    },
    items: state.cart.map(l => {
      const p = findProduct(l.id);
      return { id: p.id, name: p.name, price: p.price, qty: l.qty };
    }),
    subtotal: subtotal(),
    shipping: shipping(),
    total: total()
  };
  state.orders.unshift(order);
  state.cart = [];
  save();
  form.reset();
  renderCartBadge();
  renderCart();
  location.hash = '#/confirm/' + order.number;
}

/* ---------- Confirmation and orders ---------- */

function renderConfirm(number) {
  const order = state.orders.find(o => o.number === number) || state.orders[0];
  const card = el('confirmCard');
  if (!order) {
    card.innerHTML = `<h1 id="confirmTitle">No order found</h1><p>Place an order to see it here.</p><a class="btn" href="#/">Back to the store</a>`;
    return;
  }
  card.innerHTML = `
    <div class="confirm-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7.5"/></svg></div>
    <h1 id="confirmTitle">Order confirmed</h1>
    <p>Thanks, ${order.customer.name.split(' ')[0]}. Your order number is</p>
    <p class="order-no">${order.number}</p>
    <p class="hint">A confirmation would go to ${order.customer.email}. Nothing is charged and nothing ships: this is a demo store.</p>
    <ul class="confirm-items">
      ${order.items.map(i => `<li><span>${i.name} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join('')}
    </ul>
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${money(order.subtotal)}</dd></div>
      <div><dt>Shipping</dt><dd>${order.shipping === 0 ? 'Free' : money(order.shipping)}</dd></div>
      <div class="grand"><dt>Total</dt><dd>${money(order.total)}</dd></div>
    </dl>
    <p style="margin-top:1.2rem">
      <a class="btn" href="#/orders">See my orders</a>
      <a class="btn btn-primary" href="#/">Keep shopping</a>
    </p>`;
}

function renderOrders() {
  const host = el('ordersList');
  if (state.orders.length === 0) {
    host.innerHTML = `<div class="empty-state"><h2>No orders yet</h2><p>Pick something from the store, check out, and the order will show up here with its number.</p><a class="btn btn-primary" href="#/">Go to the store</a></div>`;
    return;
  }
  host.innerHTML = state.orders.map(o => `
    <article class="card order-card">
      <div class="order-head">
        <span class="order-no">${o.number}</span>
        <span class="hint">${new Date(o.placedAt).toLocaleString()} · ${o.items.reduce((n, i) => n + i.qty, 0)} items · ${money(o.total)}</span>
      </div>
      <ul>
        ${o.items.map(i => `<li><span>${i.name} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join('')}
      </ul>
    </article>`).join('');
}

/* ---------- Routing ---------- */

const VIEWS = ['catalog', 'product', 'checkout', 'confirm', 'orders'];

function route() {
  if (Auth.handleRoute(location.hash)) return;
  const hash = location.hash.replace(/^#\/?/, '');
  const [name, param] = hash.split('/');
  let view = 'catalog';
  if (name === 'product' && param) { view = 'product'; renderProduct(param); }
  else if (name === 'checkout') { if (!Auth.guard('#/checkout')) return; view = 'checkout'; renderCheckout(); }
  else if (name === 'confirm') { if (!Auth.guard('#/confirm/' + (param || ''))) return; view = 'confirm'; renderConfirm(param); }
  else if (name === 'orders') { if (!Auth.guard('#/orders')) return; view = 'orders'; renderOrders(); }

  VIEWS.forEach(v => { el('view-' + v).hidden = v !== view; });
  if (name !== 'checkout' && view !== 'checkout') el('placeOrder') && (el('placeOrder').disabled = false);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  document.title = {
    catalog: 'Matjar — Everyday Store',
    product: (findProduct(param) ? findProduct(param).name : 'Product') + ' — Matjar',
    checkout: 'Checkout — Matjar',
    confirm: 'Order confirmed — Matjar',
    orders: 'Your orders — Matjar'
  }[view];
}

/* ---------- Wire up ---------- */

async function init() {
  await Auth.ready;
  Auth.mount();
  Auth.onChange(() => {
    adoptGuestCart();
    load();
    renderCartBadge();
    renderCart();
    renderGreeting();
    route();
  });
  load();
  renderGreeting();
  renderChips();
  renderGrid();
  renderCartBadge();
  renderCart();

  el('searchInput').addEventListener('input', event => {
    state.filter.q = event.target.value;
    el('searchClear').hidden = state.filter.q.length === 0;
    renderGrid();
  });
  el('searchForm').addEventListener('submit', e => e.preventDefault());
  el('searchClear').addEventListener('click', () => {
    state.filter.q = '';
    el('searchInput').value = '';
    el('searchClear').hidden = true;
    renderGrid();
    el('searchInput').focus();
  });
  el('sortSelect').addEventListener('change', event => {
    state.filter.sort = event.target.value;
    renderGrid();
  });
  el('resetFilters').addEventListener('click', () => {
    state.filter = { q: '', category: 'All', sort: 'featured' };
    el('searchInput').value = '';
    el('searchClear').hidden = true;
    el('sortSelect').value = 'featured';
    renderChips();
    renderGrid();
  });

  document.addEventListener('load', event => {
    if (event.target.tagName === 'IMG') markLoaded(event.target);
  }, true);

  document.addEventListener('click', event => {
    const add = event.target.closest('[data-add]');
    if (add) {
      const host = add.closest('.product-card, .product-detail');
      addToCart(add.dataset.add, 1, host ? host.querySelector('img') : null);
      return;
    }
    const qty = event.target.closest('[data-qty]');
    if (qty) { changeQty(qty.dataset.id, Number(qty.dataset.qty)); return; }
    const remove = event.target.closest('[data-remove]');
    if (remove) { removeLine(remove.dataset.remove); }
  });

  el('cartOpen').addEventListener('click', openCart);
  el('cartClose').addEventListener('click', closeCart);
  el('scrim').addEventListener('click', closeCart);
  el('goCheckout').addEventListener('click', () => { closeCart(); });

  el('checkoutForm').addEventListener('submit', placeOrder);
  el('checkoutForm').addEventListener('blur', event => {
    if (event.target.matches('input[required]')) validateField(event.target);
  }, true);

  window.addEventListener('hashchange', route);
  route();
}

document.addEventListener('DOMContentLoaded', init);
