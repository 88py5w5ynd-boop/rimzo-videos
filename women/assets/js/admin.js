/* ============================================================
   رمزو | RIMZO — لوحة التحكم
   ============================================================ */

const Adm = { tab: "dash", orderFilter: "all", q: "" };

/* ---------- أدوات ---------- */
function dt(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, "0");
  return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " · " + p(d.getHours()) + ":" + p(d.getMinutes());
}

function statusPill(s) {
  return '<span class="pill-status ' + s + '">' + (STATUS_LABELS[s] || s) + "</span>";
}

function payName(p) {
  return { cod: "عند الاستلام", vodafone: "فودافون كاش", instapay: "إنستاباي" }[p] || p;
}

function catName(id) {
  const c = RIMZO_CATS.find(x => x.id === id);
  return c ? c.name : id;
}

/* ---------- الدخول ---------- */
function isLogged() {
  try { return sessionStorage.getItem("rimzo_admin") === "1"; } catch (e) { return false; }
}

function login() {
  const pass = document.getElementById("pass").value;
  if (pass === RZ.settings().adminPass) {
    try { sessionStorage.setItem("rimzo_admin", "1"); } catch (e) {}
    showApp();
  } else {
    toast("كلمة السر غلط", "err");
  }
}

function showApp() {
  document.getElementById("loginWrap").style.display = "none";
  document.getElementById("shell").style.display = "";
  renderTab();
}

/* ---------- التابات ---------- */
function renderTab() {
  const titles = {
    dash: ["لوحة التحكم", "ملخص المتجر النهاردة"],
    orders: ["الأوردرات", "كل الأوردرات اللي جاية من الموقع"],
    products: ["المنتجات", "ضيف وعدّل المنتجات والأسعار والمخزون"],
    settings: ["الإعدادات", "بيانات المتجر وطرق الدفع والتخزين"]
  };
  document.getElementById("tabTitle").textContent = titles[Adm.tab][0];
  document.getElementById("tabSub").textContent = titles[Adm.tab][1];
  document.querySelectorAll("#admNav button").forEach(b => b.classList.toggle("on", b.getAttribute("data-tab") === Adm.tab));

  const top = document.getElementById("topActions");
  top.innerHTML = "";
  if (Adm.tab === "orders") top.innerHTML = '<button class="btn btn-line btn-sm" data-adm="export">تصدير CSV</button>';
  if (Adm.tab === "products") top.innerHTML = '<button class="btn btn-accent btn-sm" data-adm="new-product">+ منتج جديد</button>';

  const body = document.getElementById("admBody");
  if (Adm.tab === "dash") body.innerHTML = tabDash();
  if (Adm.tab === "orders") body.innerHTML = tabOrders();
  if (Adm.tab === "products") body.innerHTML = tabProducts();
  if (Adm.tab === "settings") body.innerHTML = tabSettings();
}

/* ============================================================
   لوحة التحكم
   ============================================================ */
function tabDash() {
  const orders = RZ.orders();
  const live = orders.filter(o => o.status !== "canceled");
  const revenue = live.reduce((s, o) => s + o.total, 0);
  const newOnes = orders.filter(o => o.status === "new").length;
  const low = RZ.products().filter(p => p.stock < 10);

  return (
    '<div class="stats">' +
      '<div class="stat"><svg class="icon" viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12z"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M6 6 5 3H2"/></svg><b>' + orders.length + "</b><span>إجمالي الأوردرات</span></div>" +
      '<div class="stat"><svg class="icon" viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg><b>' + money(revenue) + "</b><span>إجمالي المبيعات</span></div>" +
      '<div class="stat warn"><svg class="icon" viewBox="0 0 24 24"><path d="M12 3v18M5 8h14"/></svg><b>' + newOnes + "</b><span>أوردرات جديدة محتاجة تأكيد</span></div>" +
      '<div class="stat"><svg class="icon" viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg><b>' + RZ.products().length + "</b><span>منتج في المتجر</span></div>" +
    "</div>" +

    '<div class="panel"><div class="panel-head"><h2>آخر الأوردرات</h2><button class="btn btn-line btn-sm" data-adm="go-orders">كل الأوردرات</button></div>' +
      (orders.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم</th><th>العميل</th><th>المحافظة</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>' +
        orders.slice(0, 6).map(o =>
          '<tr><td class="name">' + esc(o.no) + "</td><td>" + esc(o.customer.name) + '<div class="muted">' + esc(o.customer.phone) + "</div></td>" +
          "<td>" + esc(o.customer.gov) + "</td><td>" + money(o.total) + "</td><td>" + statusPill(o.status) + "</td><td class=\"muted\">" + dt(o.ts) + "</td></tr>"
        ).join("") + "</tbody></table></div>"
      : '<p class="note">مفيش أوردرات لسه. أول ما حد يطلب من الموقع هتلاقيه هنا.</p>') +
    "</div>" +

    '<div class="panel"><div class="panel-head"><h2>منتجات مخزونها قليل</h2><button class="btn btn-line btn-sm" data-adm="go-products">المنتجات</button></div>' +
      (low.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المنتج</th><th>القسم</th><th>المخزون</th><th>السعر</th></tr></thead><tbody>' +
        low.map(p => '<tr><td class="name"><div style="display:flex;gap:10px;align-items:center"><img src="' + p.img + '" alt="">' + esc(p.name) + "</div></td><td>" + esc(catName(p.cat)) + "</td><td><b style=\"color:var(--accent)\">" + p.stock + "</b></td><td>" + money(p.price) + "</td></tr>").join("") +
        "</tbody></table></div>"
      : '<p class="note">كل المنتجات مخزونها كويس.</p>') +
    "</div>"
  );
}

/* ============================================================
   الأوردرات
   ============================================================ */
function tabOrders() {
  let list = RZ.orders();
  if (Adm.orderFilter !== "all") list = list.filter(o => o.status === Adm.orderFilter);
  if (Adm.q) {
    const q = Adm.q.trim().toLowerCase();
    list = list.filter(o => (o.no + " " + o.customer.name + " " + o.customer.phone).toLowerCase().indexOf(q) > -1);
  }
  const tabs = [["all", "الكل"]].concat(Object.keys(STATUS_LABELS).map(k => [k, STATUS_LABELS[k]]));

  return (
    '<div class="panel"><div class="panel-head">' +
      '<div class="chips-row">' + tabs.map(t => '<button class="chip ' + (Adm.orderFilter === t[0] ? "on" : "") + '" data-adm="ofilter" data-v="' + t[0] + '">' + t[1] + "</button>").join("") + "</div>" +
      '<input class="inp" placeholder="دوّر برقم الأوردر أو الموبايل" data-adm="oq" value="' + esc(Adm.q) + '">' +
    "</div>" +
    (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم</th><th>العميل</th><th>المحافظة</th><th>الدفع</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th><th></th></tr></thead><tbody>' +
      list.map(o =>
        '<tr><td class="name">' + esc(o.no) + "</td>" +
        "<td>" + esc(o.customer.name) + '<div class="muted">' + esc(o.customer.phone) + "</div></td>" +
        "<td>" + esc(o.customer.gov) + "</td>" +
        "<td>" + esc(payName(o.payment)) + "</td>" +
        "<td><b>" + money(o.total) + "</b></td>" +
        "<td>" + statusPill(o.status) + "</td>" +
        '<td class="muted">' + dt(o.ts) + "</td>" +
        '<td><div class="row-actions"><button data-adm="order" data-v="' + esc(o.no) + '" title="تفاصيل">' + ICONS.edit + "</button></div></td></tr>"
      ).join("") + "</tbody></table></div>"
    : '<div class="empty" style="padding:30px">' + ICONS.cart + "<h3>مفيش أوردرات هنا</h3><p>غيّر الفلتر أو استنى أول أوردر.</p></div>") +
    "</div>"
  );
}

function orderModal(no) {
  const o = RZ.order(no);
  if (!o) return;
  const opts = Object.keys(STATUS_LABELS).map(k => '<option value="' + k + '"' + (o.status === k ? " selected" : "") + ">" + STATUS_LABELS[k] + "</option>").join("");
  const box = document.getElementById("modalBox");
  box.innerHTML =
    "<h3>أوردر " + esc(o.no) + '<button class="icon-btn" data-close>' + ICONS.close + "</button></h3>" +
    '<div class="o-detail">' +
      '<div class="line"><span>التاريخ</span><b>' + dt(o.ts) + "</b></div>" +
      '<div class="line"><span>العميل</span><b>' + esc(o.customer.name) + "</b></div>" +
      '<div class="line"><span>الموبايل</span><b><a href="tel:' + esc(o.customer.phone) + '">' + esc(o.customer.phone) + "</a></b></div>" +
      '<div class="line"><span>المحافظة</span><b>' + esc(o.customer.gov) + "</b></div>" +
      '<div class="line"><span>العنوان</span><b style="text-align:end;max-width:60%">' + esc(o.customer.address) + "</b></div>" +
      (o.notes ? '<div class="line"><span>ملاحظات</span><b style="text-align:end;max-width:60%">' + esc(o.notes) + "</b></div>" : "") +
      '<div class="line"><span>الدفع</span><b>' + esc(payName(o.payment)) + "</b></div>" +
      '<div class="o-items">' + o.items.map(i => '<div class="o-item"><img src="' + i.img + '" alt=""><div><b>' + esc(i.name) + "</b><div class=\"muted\">" + esc(i.size) + " · " + esc(i.color) + " · ×" + i.qty + '</div></div><span class="p">' + money(i.price * i.qty) + "</span></div>").join("") + "</div>" +
      '<div class="line"><span>الشحن</span><b>' + (o.shipping ? money(o.shipping) : "مجاني") + "</b></div>" +
      (o.discount ? '<div class="line"><span>الخصم</span><b>−' + money(o.discount) + "</b></div>" : "") +
      '<div class="line"><span>الإجمالي</span><b>' + money(o.total) + "</b></div>" +
      '<div class="line"><span>الحالة</span><select class="inp" data-adm="ostatus" data-v="' + esc(o.no) + '">' + opts + "</select></div>" +
    "</div>" +
    '<div class="modal-foot">' +
      '<button class="btn btn-line btn-sm" data-adm="odel" data-v="' + esc(o.no) + '">مسح الأوردر</button>' +
      '<a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/2' + esc(o.customer.phone.replace(/^0/, "")) + "?text=" + encodeURIComponent("أهلاً " + o.customer.name + "، بخصوص أوردر " + o.no + " من رمزو") + '">واتساب العميل</a>' +
      '<button class="btn btn-accent btn-sm" data-close>تمام</button>' +
    "</div>";
  document.getElementById("modal").classList.add("open");
}

/* ============================================================
   المنتجات
   ============================================================ */
function tabProducts() {
  let list = RZ.products();
  if (Adm.q) {
    const q = Adm.q.trim().toLowerCase();
    list = list.filter(p => (p.name + " " + p.type + " " + catName(p.cat)).toLowerCase().indexOf(q) > -1);
  }
  return (
    '<div class="panel"><div class="panel-head">' +
      '<div class="chips-row"><b style="font-size:14px">' + pcount(list.length) + "</b></div>" +
      '<input class="inp" placeholder="دوّر على منتج" data-adm="pq" value="' + esc(Adm.q) + '">' +
    "</div>" +
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المنتج</th><th>القسم</th><th>السعر</th><th>المخزون</th><th>شارة</th><th>مميز</th><th></th></tr></thead><tbody>' +
    list.map(p =>
      '<tr><td><div style="display:flex;gap:10px;align-items:center"><img src="' + p.img + '" alt=""><div><div class="name">' + esc(p.name) + '</div><div class="muted">' + esc(p.type) + "</div></div></div></td>" +
      "<td>" + esc(catName(p.cat)) + "</td>" +
      "<td><b>" + money(p.price) + "</b>" + (p.oldPrice ? '<div class="muted"><s>' + money(p.oldPrice) + "</s></div>" : "") + "</td>" +
      '<td><b style="color:' + (p.stock < 10 ? "var(--accent)" : "var(--ink)") + '">' + p.stock + "</b></td>" +
      "<td>" + (p.badge ? '<span class="p-badge" style="position:static;display:inline-block">' + esc(p.badge) + "</span>" : "—") + "</td>" +
      "<td>" + (p.featured ? "✓" : "—") + "</td>" +
      '<td><div class="row-actions"><button data-adm="edit-product" data-v="' + p.id + '" title="تعديل">' + ICONS.edit + '</button><button class="del" data-adm="del-product" data-v="' + p.id + '" title="مسح">' + ICONS.trash + "</button></div></td></tr>"
    ).join("") +
    "</tbody></table></div></div>"
  );
}

function productModal(id) {
  const p = id ? RZ.product(id) : {
    id: "p" + Date.now(), name: "", cat: "men", type: "تيشيرتات", price: 0, oldPrice: null,
    img: "assets/img/blouse-yellow.jpg", colors: [{ n: "أسود", c: "#111111" }], sizes: ["S", "M", "L"],
    stock: 10, rating: 4.5, reviews: 0, badge: null, featured: false, desc: "", fabric: "", care: ""
  };
  const box = document.getElementById("modalBox");
  box.innerHTML =
    "<h3>" + (id ? "تعديل منتج" : "منتج جديد") + '<button class="icon-btn" data-close>' + ICONS.close + "</button></h3>" +
    '<div class="field"><label>اسم المنتج</label><input id="f-name" value="' + esc(p.name) + '"></div>' +
    '<div class="grid2">' +
      '<div class="field"><label>القسم</label><select id="f-cat">' + RIMZO_CATS.map(c => '<option value="' + c.id + '"' + (p.cat === c.id ? " selected" : "") + ">" + c.name + "</option>").join("") + "</select></div>" +
      '<div class="field"><label>النوع</label><select id="f-type">' + RIMZO_TYPES.map(t => '<option' + (p.type === t ? " selected" : "") + ">" + t + "</option>").join("") + "</select></div>" +
    "</div>" +
    '<div class="grid2">' +
      '<div class="field"><label>السعر (ج.م)</label><input id="f-price" type="number" value="' + p.price + '"></div>' +
      '<div class="field"><label>السعر قبل الخصم (اختياري)</label><input id="f-old" type="number" value="' + (p.oldPrice || "") + '"></div>' +
    "</div>" +
    '<div class="grid2">' +
      '<div class="field"><label>المخزون</label><input id="f-stock" type="number" value="' + p.stock + '"></div>' +
      '<div class="field"><label>الشارة</label><select id="f-badge"><option value="">بدون</option>' +
        ["جديد", "خصم", "الأكثر مبيعًا"].map(b => '<option' + (p.badge === b ? " selected" : "") + ">" + b + "</option>").join("") + "</select></div>" +
    "</div>" +
    '<div class="field"><label>المقاسات (بينهم فاصلة)</label><input id="f-sizes" value="' + esc((p.sizes || []).join(", ")) + '"></div>' +
    '<div class="field"><label>الألوان (الاسم:الكود وبينهم فاصلة)</label><input id="f-colors" value="' + esc((p.colors || []).map(c => c.n + ":" + c.c).join(", ")) + '" placeholder="أسود:#111111, بيج:#e6ddcc"></div>' +
    '<div class="field"><label>مسار الصورة أو رابطها</label><input id="f-img" value="' + esc(p.img) + '" placeholder="assets/img/blouse-yellow.jpg"><div class="note">حط الصورة في مجلد assets/img واكتب اسمها هنا، أو حط رابط صورة من النت.</div></div>' +
    '<div class="field"><label>الوصف</label><textarea id="f-desc" rows="2">' + esc(p.desc) + "</textarea></div>" +
    '<div class="grid2">' +
      '<div class="field"><label>الخامة</label><input id="f-fabric" value="' + esc(p.fabric || "") + '"></div>' +
      '<div class="field"><label>العناية</label><input id="f-care" value="' + esc(p.care || "") + '"></div>' +
    "</div>" +
    '<div class="field"><label><input type="checkbox" id="f-feat" style="width:auto;margin-inline-end:6px"' + (p.featured ? " checked" : "") + "> يظهر في «وصل حديثًا» بالصفحة الرئيسية</label></div>" +
    '<div class="modal-foot"><button class="btn btn-line btn-sm" data-close>إلغاء</button><button class="btn btn-accent btn-sm" data-adm="save-product" data-v="' + esc(p.id) + '">حفظ المنتج</button></div>';
  document.getElementById("modal").classList.add("open");
}

function saveProduct(id) {
  const v = n => { const el = document.getElementById(n); return el ? el.value : ""; };
  const base = RZ.product(id) || { rating: 4.5, reviews: 0 };
  const colors = v("f-colors").split(",").map(s => s.trim()).filter(Boolean).map(s => {
    const [n, c] = s.split(":");
    return { n: (n || "").trim(), c: (c || "#cccccc").trim() };
  });
  const p = Object.assign({}, base, {
    id: id,
    name: v("f-name").trim() || "منتج جديد",
    cat: v("f-cat"),
    type: v("f-type"),
    price: Number(v("f-price")) || 0,
    oldPrice: v("f-old") ? Number(v("f-old")) : null,
    stock: Number(v("f-stock")) || 0,
    badge: v("f-badge") || null,
    sizes: v("f-sizes").split(",").map(s => s.trim()).filter(Boolean),
    colors: colors.length ? colors : [{ n: "أسود", c: "#111111" }],
    img: v("f-img").trim() || "assets/img/blouse-yellow.jpg",
    desc: v("f-desc").trim(),
    fabric: v("f-fabric").trim(),
    care: v("f-care").trim(),
    featured: document.getElementById("f-feat").checked
  });
  RZ.upsertProduct(p);
  closeModal();
  renderTab();
  toast("اتحفظ المنتج", "ok");
}

/* ============================================================
   الإعدادات
   ============================================================ */
function tabSettings() {
  const s = RZ.settings();
  return (
    '<div class="panel"><div class="panel-head"><h2>بيانات المتجر</h2></div>' +
      '<div class="grid2" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
        '<div class="field"><label>اسم المتجر</label><input class="inp" id="s-name" style="width:100%" value="' + esc(s.storeName) + '"></div>' +
        '<div class="field"><label>رقم واتساب (بصيغة دولية بدون +)</label><input class="inp" id="s-wa" style="width:100%" value="' + esc(s.whatsapp) + '" placeholder="201234567890"></div>' +
        '<div class="field"><label>الشحن مجاني فوق (ج.م)</label><input class="inp" id="s-free" type="number" style="width:100%" value="' + s.freeShip + '"></div>' +
        '<div class="field"><label>باسورد لوحة التحكم</label><input class="inp" id="s-pass" style="width:100%" value="' + esc(s.adminPass) + '"></div>' +
      "</div>" +
      '<button class="btn btn-accent btn-sm" data-adm="save-settings">حفظ الإعدادات</button>' +
    "</div>" +

    '<div class="panel"><div class="panel-head"><h2>الشحن لكل محافظة</h2></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المحافظة</th><th>سعر الشحن</th></tr></thead><tbody>' +
      RIMZO_GOVS.map(g => "<tr><td>" + esc(g.name) + "</td><td>" + money(g.cost) + "</td></tr>").join("") +
      "</tbody></table></div>" +
      '<p class="note">أسعار الشحن دي في ملف <b>assets/js/data.js</b> (قائمة RIMZO_GOVS). عدّلها من هناك.</p>' +
    "</div>" +

    '<div class="panel"><div class="panel-head"><h2>البيانات</h2></div>' +
      '<p class="note" style="margin-bottom:12px">كل الأوردرات والمنتجات بتتحفظ في متصفح الجهاز ده (localStorage). لو مسحت بيانات المتصفح هتتمسح معاها. للأمان، نزّل نسخة CSV من الأوردرات كل فترة.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn btn-line btn-sm" data-adm="export">تصدير الأوردرات CSV</button>' +
        '<button class="btn btn-line btn-sm" data-adm="reset-products">رجّع المنتجات الافتراضية</button>' +
        '<button class="btn btn-line btn-sm" data-adm="clear-orders">امسح كل الأوردرات</button>' +
      "</div>" +
    "</div>"
  );
}

function exportCsv() {
  const rows = [["رقم الأوردر", "التاريخ", "الاسم", "الموبايل", "المحافظة", "العنوان", "الدفع", "الإجمالي", "الحالة", "المنتجات"]];
  RZ.orders().forEach(o => {
    rows.push([
      o.no, new Date(o.ts).toLocaleString("en-GB"), o.customer.name, o.customer.phone,
      o.customer.gov, o.customer.address, payName(o.payment), o.total,
      STATUS_LABELS[o.status] || o.status,
      o.items.map(i => i.name + " (" + i.size + "/" + i.color + ") ×" + i.qty).join(" | ")
    ]);
  });
  const csv = "\uFEFF" + rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "rimzo-orders-" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("اتنزّل ملف الأوردرات", "ok");
}

function closeModal() {
  document.getElementById("modal").classList.remove("open");
}

/* ============================================================
   الأحداث
   ============================================================ */
document.addEventListener("click", function (e) {
  if (e.target.closest("[data-close]")) { closeModal(); return; }
  const el = e.target.closest("[data-adm]");
  if (!el) return;
  const act = el.getAttribute("data-adm");
  const v = el.getAttribute("data-v");

  if (act === "ofilter") { Adm.orderFilter = v; Adm.q = ""; renderTab(); return; }
  if (act === "go-orders") { Adm.tab = "orders"; renderTab(); return; }
  if (act === "go-products") { Adm.tab = "products"; renderTab(); return; }
  if (act === "order") { orderModal(v); return; }
  if (act === "odel") {
    if (confirm("متأكد إنك عايز تمسح الأوردر " + v + "؟")) {
      RZ.deleteOrder(v); closeModal(); renderTab(); toast("اتمسح الأوردر");
    }
    return;
  }
  if (act === "new-product") { productModal(null); return; }
  if (act === "edit-product") { productModal(v); return; }
  if (act === "del-product") {
    if (confirm("متأكد إنك عايز تمسح المنتج ده؟")) {
      RZ.deleteProduct(v); renderTab(); toast("اتمسح المنتج");
    }
    return;
  }
  if (act === "save-product") { saveProduct(v); return; }
  if (act === "export") { exportCsv(); return; }
  if (act === "save-settings") {
    RZ.saveSettings({
      storeName: document.getElementById("s-name").value.trim() || "رمزو",
      whatsapp: document.getElementById("s-wa").value.replace(/[^0-9]/g, ""),
      freeShip: Number(document.getElementById("s-free").value) || 0,
      adminPass: document.getElementById("s-pass").value || "rimzo2026"
    });
    document.querySelectorAll("[data-store-name]").forEach(x => x.textContent = RZ.settings().storeName);
    toast("اتحفظت الإعدادات", "ok");
    return;
  }
  if (act === "reset-products") {
    if (confirm("هترجع المنتجات الافتراضية وتمسح أي تعديل عليهم. متأكد؟")) {
      RZ.resetProducts(); renderTab(); toast("رجعت المنتجات الافتراضية", "ok");
    }
    return;
  }
  if (act === "clear-orders") {
    if (confirm("هتمسح كل الأوردرات نهائي. متأكد؟")) {
      const s = RZ.load(); s.orders = []; RZ.save(); renderTab(); toast("اتمسحت الأوردرات");
    }
    return;
  }
});

document.addEventListener("change", function (e) {
  const sel = e.target.closest('[data-adm="ostatus"]');
  if (sel) {
    RZ.setOrderStatus(sel.getAttribute("data-v"), sel.value);
    toast("اتحدثت حالة الأوردر", "ok");
    renderTab();
    return;
  }
  const q = e.target.closest('[data-adm="oq"]');
  if (q) { Adm.q = q.value; renderTab(); return; }
  const pq = e.target.closest('[data-adm="pq"]');
  if (pq) { Adm.q = pq.value; renderTab(); return; }
});

document.addEventListener("input", function (e) {
  const q = e.target.closest('[data-adm="oq"], [data-adm="pq"]');
  if (!q) return;
  clearTimeout(window.__admT);
  window.__admT = setTimeout(() => {
    Adm.q = q.value;
    renderTab();
    const again = document.querySelector('[data-adm="' + (Adm.tab === "orders" ? "oq" : "pq") + '"]');
    if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
  }, 220);
});

document.addEventListener("click", function (e) {
  const nav = e.target.closest("#admNav button");
  if (nav) { Adm.tab = nav.getAttribute("data-tab"); Adm.q = ""; renderTab(); }
});

/* ---------- تشغيل ---------- */
window.addEventListener("DOMContentLoaded", function () {
  document.getElementById("loginForm").addEventListener("submit", function (e) { e.preventDefault(); login(); });
  document.getElementById("logout").addEventListener("click", function () {
    try { sessionStorage.removeItem("rimzo_admin"); } catch (e) {}
    location.reload();
  });
  document.querySelectorAll("[data-store-name]").forEach(x => x.textContent = RZ.settings().storeName);
  if (isLogged()) showApp();
});
