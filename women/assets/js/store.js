/* ============================================================
   رمزو | RIMZO — طبقة البيانات والتخزين
   كل حاجة بتتحفظ في localStorage على جهاز الزائر
   ============================================================ */

const RZ = (function () {
  const KEY = (typeof RIMZO_KEY !== "undefined") ? RIMZO_KEY : "rimzo_store_v1";
  let state = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function defaults() {
    return {
      products: clone(RIMZO_PRODUCTS),
      orders: [],
      coupons: clone(typeof RIMZO_COUPONS !== "undefined" ? RIMZO_COUPONS : {}),
      govs: clone(typeof RIMZO_GOVS !== "undefined" ? RIMZO_GOVS : []),
      cart: [],
      wishlist: [],
      coupon: null,
      counter: 1000,
      settings: Object.assign({}, RIMZO_DEFAULT_SETTINGS)
    };
  }

  function load() {
    if (state) return state;
    try {
      const raw = localStorage.getItem(KEY);
      state = raw ? JSON.parse(raw) : defaults();
    } catch (e) {
      state = defaults();
    }
    // لو المنتجات الافتراضية اتحدثت في data.js، ضيف الجديد من غير ما تمسح تعديلات الأدمن
    if (!state.products || !state.products.length) state.products = clone(RIMZO_PRODUCTS);
    if (!state.settings) state.settings = Object.assign({}, RIMZO_DEFAULT_SETTINGS);
    if (!state.coupons) state.coupons = clone(typeof RIMZO_COUPONS !== "undefined" ? RIMZO_COUPONS : {});
    if (!state.govs || !state.govs.length) state.govs = clone(typeof RIMZO_GOVS !== "undefined" ? RIMZO_GOVS : []);
    return state;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) { /* وضع التصفح الخاص */ }
  }

  /* ---------- المنتجات ---------- */
  function products() { return load().products; }
  function product(id) { return load().products.find(p => p.id === id) || null; }

  function upsertProduct(p) {
    const s = load();
    const i = s.products.findIndex(x => x.id === p.id);
    if (i > -1) s.products[i] = p; else s.products.unshift(p);
    save();
  }

  function deleteProduct(id) {
    const s = load();
    s.products = s.products.filter(p => p.id !== id);
    s.cart = s.cart.filter(c => c.pid !== id);
    save();
  }

  function resetProducts() {
    const s = load();
    s.products = clone(RIMZO_PRODUCTS);
    save();
  }

  /* ---------- السلة ---------- */
  function cart() { return load().cart; }
  function cartCount() { return cart().reduce((n, i) => n + i.qty, 0); }

  function addToCart(pid, size, color, qty) {
    const s = load();
    const key = pid + "|" + size + "|" + color;
    const found = s.cart.find(i => i.key === key);
    if (found) found.qty += qty;
    else s.cart.push({ key: key, pid: pid, size: size, color: color, qty: qty });
    save();
    return cartCount();
  }

  function setQty(key, qty) {
    const s = load();
    const it = s.cart.find(i => i.key === key);
    if (!it) return;
    if (qty <= 0) s.cart = s.cart.filter(i => i.key !== key);
    else it.qty = Math.min(qty, 20);
    save();
  }

  function removeFromCart(key) {
    const s = load();
    s.cart = s.cart.filter(i => i.key !== key);
    save();
  }

  function clearCart() {
    const s = load();
    s.cart = [];
    s.coupon = null;
    save();
  }

  /* ---------- المفضلة ---------- */
  function wishlist() { return load().wishlist; }
  function toggleWish(id) {
    const s = load();
    const i = s.wishlist.indexOf(id);
    if (i > -1) s.wishlist.splice(i, 1); else s.wishlist.push(id);
    save();
    return s.wishlist.indexOf(id) > -1;
  }

  /* ---------- الخصم ---------- */
  function setCoupon(code) {
    const s = load();
    const c = code ? String(code).trim().toUpperCase() : "";
    if (!c) { s.coupon = null; save(); return { ok: true, coupon: null }; }
    const rule = (load().coupons || {})[c];
    if (!rule) return { ok: false, msg: "الكود مش صحيح" };
    const sub = subtotal();
    if (sub < (rule.min || 0)) return { ok: false, msg: "الكود بيشتغل على أوردر فوق " + money(rule.min) };
    s.coupon = c;
    save();
    return { ok: true, coupon: c, rule: rule };
  }

  function couponRule() {
    const s = load();
    return s.coupon ? (s.coupons || {})[s.coupon] : null;
  }

  /* ---------- الحسابات ---------- */
  function subtotal() {
    return cart().reduce((sum, it) => {
      const p = product(it.pid);
      return sum + (p ? p.price * it.qty : 0);
    }, 0);
  }

  function discount() {
    const rule = couponRule();
    if (!rule || rule.type !== "percent") return 0;
    return Math.round(subtotal() * rule.value / 100);
  }

  function shippingCost(govName) {
    const s = load();
    const rule = couponRule();
    if (rule && rule.type === "shipping") return 0;
    if (subtotal() - discount() >= s.settings.freeShip) return 0;
    const g = (s.govs || []).find(x => x.name === govName);
    return g ? g.cost : 60;
  }

  function total(govName) {
    return Math.max(0, subtotal() - discount() + shippingCost(govName));
  }

  /* ---------- الأوردرات ---------- */
  function orders() { return load().orders.slice().sort((a, b) => b.ts - a.ts); }

  function createOrder(customer) {
    const s = load();
    s.counter = (s.counter || 1000) + 1;
    const items = cart().map(it => {
      const p = product(it.pid);
      return {
        pid: it.pid, name: p ? p.name : "منتج", img: p ? p.img : "",
        size: it.size, color: it.color, qty: it.qty, price: p ? p.price : 0
      };
    });
    const order = {
      no: "RZ-" + s.counter,
      ts: Date.now(),
      date: new Date().toISOString(),
      items: items,
      customer: customer,
      coupon: s.coupon || null,
      subtotal: subtotal(),
      discount: discount(),
      shipping: shippingCost(customer.gov),
      total: total(customer.gov),
      payment: customer.payment,
      status: "new",
      notes: customer.notes || ""
    };
    s.orders.push(order);
    // نقص المخزون
    items.forEach(it => {
      const p = product(it.pid);
      if (p) p.stock = Math.max(0, (p.stock || 0) - it.qty);
    });
    clearCart();
    save();
    return order;
  }

  function order(no) {
    return load().orders.find(o => o.no === String(no).trim().toUpperCase()) || null;
  }

  function setOrderStatus(no, status) {
    const o = order(no);
    if (o) { o.status = status; save(); }
  }

  function deleteOrder(no) {
    const s = load();
    s.orders = s.orders.filter(o => o.no !== no);
    save();
  }

  /* ---------- الإعدادات ---------- */
  function settings() { return load().settings; }
  function saveSettings(obj) {
    const s = load();
    s.settings = Object.assign({}, s.settings, obj);
    save();
  }

  /* ---------- الكوبونات والمحافظات ---------- */
  function coupons() { return load().coupons || {}; }
  function setCouponRule(code, rule) {
    const s = load();
    s.coupons = s.coupons || {};
    s.coupons[String(code).trim().toUpperCase()] = rule;
    save();
  }
  function deleteCouponRule(code) {
    const s = load();
    if (s.coupons) delete s.coupons[String(code).trim().toUpperCase()];
    if (s.coupon === String(code).trim().toUpperCase()) s.coupon = null;
    save();
  }

  function govs() { return load().govs || []; }
  function setGov(name, cost) {
    const s = load();
    s.govs = s.govs || [];
    const g = s.govs.find(x => x.name === name);
    if (g) g.cost = Number(cost) || 0; else s.govs.push({ name: name, cost: Number(cost) || 0 });
    save();
  }
  function deleteGov(name) {
    const s = load();
    s.govs = (s.govs || []).filter(x => x.name !== name);
    save();
  }

  /* ---------- نسخ احتياطي ---------- */
  function exportState() {
    const s = load();
    return JSON.stringify({ v: 1, key: KEY, exportedAt: new Date().toISOString(), data: s }, null, 2);
  }
  function importState(obj) {
    const incoming = obj && obj.data ? obj.data : obj;
    if (!incoming || !Array.isArray(incoming.products)) throw new Error("ملف غير صالح");
    state = Object.assign(defaults(), incoming);
    save();
  }

  function resetAll() {
    state = defaults();
    save();
  }

  return {
    load: load, save: save,
    products: products, product: product, upsertProduct: upsertProduct,
    deleteProduct: deleteProduct, resetProducts: resetProducts,
    cart: cart, cartCount: cartCount, addToCart: addToCart, setQty: setQty,
    removeFromCart: removeFromCart, clearCart: clearCart,
    wishlist: wishlist, toggleWish: toggleWish,
    setCoupon: setCoupon, couponRule: couponRule,
    subtotal: subtotal, discount: discount, shippingCost: shippingCost, total: total,
    orders: orders, createOrder: createOrder, order: order,
    setOrderStatus: setOrderStatus, deleteOrder: deleteOrder,
    coupons: coupons, setCouponRule: setCouponRule, deleteCouponRule: deleteCouponRule,
    govs: govs, setGov: setGov, deleteGov: deleteGov,
    exportState: exportState, importState: importState,
    settings: settings, saveSettings: saveSettings, resetAll: resetAll
  };
})();

/* ============================================================
   أدوات مساعدة عامة
   ============================================================ */

function money(n) {
  const v = Math.round(Number(n) || 0);
  return arNum(v.toLocaleString("en-US").replace(/,/g, "٬")) + " ج.م";
}

/* أرقام عربية-هندية للعرض */
function arNum(s) {
  return String(s).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
}

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const ICONS = {
  cart: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M6 6 5 3H2"/></svg>',
  heart: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 20s-7-4.6-7-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7 3.6C19 15.4 12 20 12 20z"/></svg>',
  search: '<svg class="icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  user: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
  menu: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  arrow: '<svg class="icon" viewBox="0 0 24 24"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  plus: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24"><path d="m4 12.5 5.5 5.5L20 6.5"/></svg>',
  truck: '<svg class="icon" viewBox="0 0 24 24"><path d="M2 7h11v9H2z"/><path d="M13 10h4l3 3v3h-7z"/><circle cx="6" cy="18.5" r="1.6"/><circle cx="17" cy="18.5" r="1.6"/></svg>',
  shield: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
  refresh: '<svg class="icon" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 5v6h-6"/></svg>',
  chat: '<svg class="icon" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/></svg>',
  home: '<svg class="icon" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
  grid: '<svg class="icon" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  edit: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg>',
  box: '<svg class="icon" viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
  money: '<svg class="icon" viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>',
  chart: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3 13.5H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.6V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/></svg>',
  out: '<svg class="icon" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  copy: '<svg class="icon" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V4a1 1 0 0 1 1-1h10"/></svg>'
};

function toast(msg, kind) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const t = document.createElement("div");
  t.className = "toast " + (kind || "");
  t.innerHTML = (kind === "ok" ? ICONS.check : kind === "err" ? ICONS.close : "") + "<span>" + esc(msg) + "</span>";
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translateY(10px)"; t.style.transition = ".3s"; }, 2200);
  setTimeout(() => t.remove(), 2600);
}

/* عدّاد بالعربي الصحيح: ١ منتج، منتجين، ٣ منتجات، ١١ منتج */
function pcount(n) {
  n = Number(n) || 0;
  if (n === 0) return "مفيش منتجات";
  if (n === 1) return "منتج واحد";
  if (n === 2) return "منتجين";
  if (n <= 10) return n + " منتجات";
  return n + " منتج";
}

function qcount(n) {
  n = Number(n) || 0;
  if (n === 0) return "مفيش قطع";
  if (n === 1) return "قطعة واحدة";
  if (n === 2) return "قطعتين";
  if (n <= 10) return n + " قطع";
  return n + " قطعة";
}

const STATUS_LABELS = {
  new: "جديد",
  confirmed: "تم التأكيد",
  shipped: "في الطريق",
  delivered: "تم التسليم",
  canceled: "ملغي"
};

/* ============================================================
   RZMedia — فيديوهات المنتجات المرفوعة من الجهاز (IndexedDB)
   ============================================================ */
const RZMedia = (function () {
  const DB = "rz_media_v1", ST = "videos";
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function put(blob) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        const key = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const tx = d.transaction(ST, "readwrite");
        tx.objectStore(ST).put(blob, key);
        tx.oncomplete = function () { res(key); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }
  function url(key) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        const rq = d.transaction(ST, "readonly").objectStore(ST).get(key);
        rq.onsuccess = function () { const b = rq.result; res(b ? URL.createObjectURL(b) : ""); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }
  function del(key) {
    return db().then(function (d) {
      return new Promise(function (res) {
        const tx = d.transaction(ST, "readwrite");
        tx.objectStore(ST).delete(key);
        tx.oncomplete = function () { res(true); };
      });
    });
  }
  return { put: put, url: url, del: del };
})();

/* فيديو المنتج: ملف مرفوع محليًا، أو يوتيوب، أو رابط mp4 */
function videoInfo(v) {
  if (!v) return null;
  v = String(v).trim();
  if (!v) return null;
  if (v.indexOf("local:") === 0) return { kind: "local", key: v.slice(6) };
  const yt = v.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (yt) return { kind: "yt", id: yt[1] };
  return { kind: "file", src: v };
}
