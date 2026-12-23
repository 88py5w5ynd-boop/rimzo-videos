var RIMZO_ADMIN_ACCENT = "#a8335a";
/* ============================================================
   رمزو — لوحة الإدارة (مستقلة عن واجهة المتجر)
   صفحة واحدة، دخول بكلمة سر، ٨ أقسام، متجاوبة ٣٧٥ / ٧٦٨ / ١٤٤٠
   ============================================================ */
(function () {
  "use strict";

  var ACCENT = (typeof RIMZO_ADMIN_ACCENT !== "undefined") ? RIMZO_ADMIN_ACCENT : "#1f6f5c";
  document.documentElement.style.setProperty("--accent", ACCENT);
  document.documentElement.style.setProperty("--accent-soft", hexA(ACCENT, 0.12));

  var SESSION_KEY = "rz_admin_ok_" + (typeof RIMZO_KEY !== "undefined" ? RIMZO_KEY : "store");
  var F = { orders: { q: "", status: "all", from: "", to: "" },
            products: { q: "", cat: "all", type: "all", low: false },
            customers: { q: "" } };

  /* ---------------- أدوات ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function hexA(hex, a) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function egp(n) { return (Math.round(Number(n) || 0)).toLocaleString("en-US") + " ج.م"; }
  function num(n) { return (Math.round(Number(n) || 0)).toLocaleString("en-US"); }
  function dt(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }) +
      " · " + d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function daysAgo(n) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - n); return d.getTime(); }
  function toast(msg, kind) {
    var wrap = $("#toasts"); if (!wrap) return;
    var t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = ".3s"; }, 2200);
    setTimeout(function () { t.remove(); }, 2600);
  }
  var STATUS = { new: "جديد", confirmed: "تم التأكيد", shipped: "في الطريق", delivered: "تم التسليم", canceled: "ملغي" };
  var STATUS_ORDER = ["new", "confirmed", "shipped", "delivered", "canceled"];

  /* ---------------- الدخول ---------------- */
  function pass() { return (RZ.settings() || {}).adminPass || "rimzo2026"; }
  function isIn() { try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return false; } }
  function setIn(v) { try { v ? sessionStorage.setItem(SESSION_KEY, "1") : sessionStorage.removeItem(SESSION_KEY); } catch (e) {} }

  function boot() {
    $("#loginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = $("#pass").value;
      if (v === pass()) { setIn(true); showApp(); }
      else { $("#loginErr").hidden = false; $("#pass").value = ""; }
    });
    $("#logout").addEventListener("click", function () { setIn(false); location.reload(); });
    if (isIn()) showApp(); else $("#pass").focus();
  }

  function showApp() {
    $("#loginWrap").hidden = true;
    $("#shell").hidden = false;
    var n = RZ.settings().storeName || "رمزو";
    $$("[data-store-name]").forEach(function (el) { el.textContent = n; });
    document.title = "لوحة الإدارة | " + n;
    wire();
    if (!location.hash || !/^#\//.test(location.hash)) location.hash = "#/dash";
    route();
  }

  function wire() {
    $("#burger").addEventListener("click", function () { openSide(true); });
    $("#sideClose").addEventListener("click", function () { openSide(false); });
    $("#scrim").addEventListener("click", function () { openSide(false); });
    window.addEventListener("hashchange", route);
    $("#modal").addEventListener("click", function (e) { if (e.target.hasAttribute("data-close")) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
  }
  function openSide(on) { $("#side").classList.toggle("open", on); $("#scrim").hidden = !on; }

  function route() {
    var v = (location.hash.replace(/^#\//, "") || "dash").split("?")[0];
    if (!/^(dash|orders|products|coupons|shipping|customers|settings|backup)$/.test(v)) v = "dash";
    view = v;
    $$("#nav a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-view") === v); });
    openSide(false);
    render();
  }

  /* ---------------- الرسم العام ---------------- */
  var view = "dash";
  var TITLES = {
    dash: ["نظرة عامة", "ملخص المتجر والحركة"],
    orders: ["الأوردرات", "كل الطلبات — بحث وفلترة وتغيير حالة"],
    products: ["المنتجات", "إضافة وتعديل ومنتجات ومخزون"],
    coupons: ["الكوبونات", "أكواد الخصم الشغالة على المتجر"],
    shipping: ["الشحن والمحافظات", "أسعار التوصيل وحد الشحن المجاني"],
    customers: ["العملاء", "كل عميل اشترى من المتجر"],
    settings: ["الإعدادات", "بيانات المتجر وكلمة السر"],
    backup: ["نسخ احتياطي", "تصدير واستيراد ومسح البيانات"]
  };

  function render() {
    var t = TITLES[view];
    $("#viewTitle").textContent = t[0];
    $("#viewSub").textContent = t[1];
    $("#navOrders").textContent = RZ.orders().filter(function (o) { return o.status === "new"; }).length || "";
    $("#topActions").innerHTML = "";
    $("#view").innerHTML = "";
    ({ dash: viewDash, orders: viewOrders, products: viewProducts, coupons: viewCoupons,
       shipping: viewShipping, customers: viewCustomers, settings: viewSettings, backup: viewBackup })[view]();
  }

  /* ---------------- ١) نظرة عامة ---------------- */
  function viewDash() {
    var orders = RZ.orders();
    var prods = RZ.products();
    var revenue = orders.filter(function (o) { return o.status !== "canceled"; })
                        .reduce(function (s, o) { return s + (o.total || 0); }, 0);
    var today = orders.filter(function (o) { return dayKey(o.ts) === dayKey(Date.now()); });
    var todayRev = today.reduce(function (s, o) { return s + (o.total || 0); }, 0);
    var avg = orders.length ? Math.round(revenue / Math.max(1, orders.filter(function (o) { return o.status !== "canceled"; }).length)) : 0;
    var low = prods.filter(function (p) { return (p.stock || 0) <= 5; });
    var custs = customers();
    var newCount = orders.filter(function (o) { return o.status === "new"; }).length;

    var kpis = [
      ["إجمالي المبيعات", egp(revenue), orders.length + " أوردر", true],
      ["أوردرات جديدة", num(newCount), "محتاجة متابعة", false],
      ["مبيعات النهاردة", egp(todayRev), today.length + " أوردر النهاردة", false],
      ["متوسط الأوردر", egp(avg), "لكل أوردر", false],
      ["المنتجات", num(prods.length), low.length + " قربوا يخلصوا", false],
      ["العملاء", num(custs.length), "عميل مسجّل بأوردر", false]
    ];

    $("#view").innerHTML =
      '<div class="grid-kpi">' + kpis.map(function (k) {
        return '<div class="kpi' + (k[3] ? " accent" : "") + '">' +
          '<div class="k-l">' + k[0] + '</div><div class="k-v">' + k[1] + '</div><div class="k-s">' + k[2] + "</div></div>";
      }).join("") + "</div>" +

      '<div class="grid-2">' +
        '<section class="card"><div class="card-h"><h2>مبيعات آخر ١٤ يوم</h2>' +
          '<span class="spacer"></span><span class="muted small">' + egp(last14().total) + "</span></div>" +
          '<div class="card-b">' + chart14() + "</div></section>" +

        '<section class="card"><div class="card-h"><h2>حالات الأوردرات</h2></div><div class="card-b"><div class="bars">' +
          STATUS_ORDER.map(function (s) {
            var n = orders.filter(function (o) { return o.status === s; }).length;
            var pct = orders.length ? Math.round(n / orders.length * 100) : 0;
            return '<div><div class="bar-row"><span>' + STATUS[s] + '</span><b>' + num(n) + "</b></div>" +
              '<div class="bar-track"><div class="bar-fill' + (s === "canceled" ? " alt" : "") + '" style="width:' + pct + '%"></div></div></div>';
          }).join("") + "</div></div></section>" +
      "</div>" +

      '<div class="grid-2">' +
        '<section class="card"><div class="card-h"><h2>الأكثر مبيعًا</h2></div><div class="card-b">' + topProducts() + "</div></section>" +
        '<section class="card"><div class="card-h"><h2>آخر الأوردرات</h2><span class="spacer"></span>' +
          '<a class="btn btn-sm" href="#/orders">كل الأوردرات</a></div>' +
          '<div class="card-b"><div class="tbl-wrap">' + ordersTable(orders.slice(0, 6), true) + "</div></div></section>" +
      "</div>";
  }

  function last14() {
    var orders = RZ.orders(), map = {}, total = 0;
    for (var i = 13; i >= 0; i--) map[dayKey(daysAgo(i))] = 0;
    orders.forEach(function (o) {
      var k = dayKey(o.ts);
      if (k in map && o.status !== "canceled") { map[k] += (o.total || 0); total += (o.total || 0); }
    });
    return { map: map, total: total };
  }

  function chart14() {
    var d = last14(), keys = Object.keys(d.map), max = Math.max.apply(null, keys.map(function (k) { return d.map[k]; }).concat([1]));
    var W = 640, H = 200, pad = 26, bw = (W - pad * 2) / keys.length;
    var bars = keys.map(function (k, i) {
      var v = d.map[k], h = Math.round((v / max) * (H - 50));
      var x = pad + i * bw + bw * 0.16, w = bw * 0.68, y = H - 30 - h;
      var lbl = k.split("-").slice(1).join("/");
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(2, h) + '" rx="4" fill="' + ACCENT + '" opacity="' + (v ? 0.9 : 0.18) + '"></rect>' +
             '<text x="' + (x + w / 2) + '" y="' + (H - 12) + '" font-size="10" fill="#8b8073" text-anchor="middle">' + lbl + "</text>";
    }).join("");
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="مبيعات آخر ١٤ يوم">' +
      '<line x1="' + pad + '" y1="' + (H - 30) + '" x2="' + (W - pad) + '" y2="' + (H - 30) + '" stroke="#e7dccd"></line>' + bars + "</svg>";
  }

  function topProducts() {
    var map = {};
    RZ.orders().forEach(function (o) {
      if (o.status === "canceled") return;
      (o.items || []).forEach(function (it) {
        var k = it.pid;
        if (!map[k]) map[k] = { name: it.name, img: it.img, qty: 0, rev: 0 };
        map[k].qty += it.qty; map[k].rev += it.qty * (it.price || 0);
      });
    });
    var rows = Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.qty - a.qty; }).slice(0, 5);
    if (!rows.length) return '<p class="muted small" style="margin:0">لسه مفيش مبيعات مسجّلة.</p>';
    return '<div class="bars">' + rows.map(function (r) {
      return '<div><div class="bar-row"><span>' + esc(r.name) + '</span><b>' + num(r.qty) + " قطعة</b></div>" +
        '<div class="bar-track"><div class="bar-fill" style="width:' + Math.round(r.qty / rows[0].qty * 100) + '%"></div></div></div>';
    }).join("") + "</div>";
  }

  /* ---------------- ٢) الأوردرات ---------------- */
  function filteredOrders() {
    var q = F.orders.q.trim().toLowerCase();
    return RZ.orders().filter(function (o) {
      if (F.orders.status !== "all" && o.status !== F.orders.status) return false;
      if (F.orders.from && o.ts < new Date(F.orders.from + "T00:00:00").getTime()) return false;
      if (F.orders.to && o.ts > new Date(F.orders.to + "T23:59:59").getTime()) return false;
      if (!q) return true;
      var c = o.customer || {};
      return (o.no + " " + (c.name || "") + " " + (c.phone || "") + " " + (c.gov || "")).toLowerCase().indexOf(q) > -1;
    });
  }

  function viewOrders() {
    $("#topActions").innerHTML = '<button class="btn btn-sm" id="expOrders">تصدير CSV</button>';
    $("#expOrders").addEventListener("click", exportOrders);
    $("#view").innerHTML =
      '<section class="card"><div class="card-b">' +
        '<div class="filters">' +
          '<label class="field search"><span>بحث</span><input id="fq" placeholder="رقم الأوردر / اسم / تليفون" value="' + esc(F.orders.q) + '"></label>' +
          '<label class="field"><span>الحالة</span><select id="fs"><option value="all">كل الحالات</option>' +
            STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (F.orders.status === s ? " selected" : "") + ">" + STATUS[s] + "</option>"; }).join("") +
          "</select></label>" +
          '<label class="field"><span>من تاريخ</span><input id="ff" type="date" value="' + F.orders.from + '"></label>' +
          '<label class="field"><span>لتاريخ</span><input id="ft" type="date" value="' + F.orders.to + '"></label>' +
          '<button class="btn" id="fclear">مسح الفلاتر</button>' +
        "</div>" +
      '</div><div class="card-b" id="ordersBody"></div></section>';
    $("#fq").addEventListener("input", function () { F.orders.q = this.value; paintOrders(); });
    $("#fs").addEventListener("change", function () { F.orders.status = this.value; paintOrders(); });
    $("#ff").addEventListener("change", function () { F.orders.from = this.value; paintOrders(); });
    $("#ft").addEventListener("change", function () { F.orders.to = this.value; paintOrders(); });
    $("#fclear").addEventListener("click", function () {
      F.orders = { q: "", status: "all", from: "", to: "" }; viewOrders();
    });
    paintOrders();
  }

  function paintOrders() {
    var rows = filteredOrders();
    $("#ordersBody").innerHTML = rows.length
      ? '<div class="tbl-wrap">' + ordersTable(rows, false) + "</div>" +
        '<p class="muted small" style="margin:12px 0 0">' + rows.length + " أوردر · إجمالي " +
        egp(rows.filter(function (o) { return o.status !== "canceled"; }).reduce(function (s, o) { return s + (o.total || 0); }, 0)) + "</p>"
      : '<div class="empty"><b>مفيش أوردرات بالفلاتر دي</b>جرب توسّع البحث أو تمسح الفلاتر.</div>';
    bindOrdersTable();
  }

  function ordersTable(rows, compact) {
    if (!rows.length) return '<div class="empty"><b>مفيش أوردرات لسه</b>أول أوردر هيظهر هنا على طول.</div>';
    return '<table class="tbl"><thead><tr>' +
      "<th>الأوردر</th><th>التاريخ</th><th>العميل</th>" + (compact ? "" : "<th>المحافظة</th><th>القطع</th>") +
      "<th>الإجمالي</th><th>الحالة</th>" + (compact ? "" : "<th>إجراءات</th>") + "</tr></thead><tbody>" +
      rows.map(function (o) {
        var c = o.customer || {};
        var items = (o.items || []).reduce(function (s, i) { return s + i.qty; }, 0);
        return "<tr>" +
          '<td data-l="الأوردر" class="cell-card-top"><div class="cell-main"><div><b>' + esc(o.no) + "</b><small>" + (o.payment === "cod" ? "دفع عند الاستلام" : esc(o.payment || "")) + "</small></div></div></td>" +
          '<td data-l="التاريخ">' + dt(o.ts) + "</td>" +
          '<td data-l="العميل">' + esc(c.name || "—") + '<br><small class="muted">' + esc(c.phone || "") + "</small></td>" +
          (compact ? "" : '<td data-l="المحافظة">' + esc(c.gov || "—") + "</td>") +
          (compact ? "" : '<td data-l="القطع">' + num(items) + "</td>") +
          '<td data-l="الإجمالي"><b>' + egp(o.total) + "</b></td>" +
          '<td data-l="الحالة"><select class="inline" data-act="order-status" data-no="' + esc(o.no) + '">' +
            STATUS_ORDER.map(function (s) { return '<option value="' + s + '"' + (o.status === s ? " selected" : "") + ">" + STATUS[s] + "</option>"; }).join("") +
          "</select></td>" +
          (compact ? "" :
            '<td data-l="إجراءات"><div class="row-actions">' +
              '<button class="btn btn-sm" data-act="order-view" data-no="' + esc(o.no) + '">تفاصيل</button>' +
              '<button class="btn btn-sm" data-act="order-print" data-no="' + esc(o.no) + '">فاتورة</button>' +
              '<button class="btn btn-sm btn-danger" data-act="order-del" data-no="' + esc(o.no) + '">مسح</button>' +
            "</div></td>") +
        "</tr>";
      }).join("") + "</tbody></table>";
  }

  function bindOrdersTable() {
    var box = $("#ordersBody") || $("#view");
    box.addEventListener("change", function (e) {
      var s = e.target.closest('[data-act="order-status"]');
      if (!s) return;
      RZ.setOrderStatus(s.getAttribute("data-no"), s.value);
      toast("اتغيرت حالة " + s.getAttribute("data-no") + " لـ " + STATUS[s.value], "ok");
      $("#navOrders").textContent = RZ.orders().filter(function (o) { return o.status === "new"; }).length || "";
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var act = b.getAttribute("data-act"), no = b.getAttribute("data-no");
      if (act === "order-view") showOrder(no);
      if (act === "order-print") printInvoice(no);
      if (act === "order-del") {
        if (confirm("تمسح الأوردر " + no + "؟ مش هيرجع.")) { RZ.deleteOrder(no); toast("اتمسح", "ok"); paintOrders(); }
      }
    });
  }

  function showOrder(no) {
    var o = RZ.order(no); if (!o) return;
    var c = o.customer || {};
    var body =
      '<div class="modal-h"><h3>أوردر ' + esc(o.no) + '</h3><button class="icon-btn x" data-close>✕</button></div>' +
      '<div class="modal-b">' +
        '<div class="grid-2" style="gap:14px">' +
          '<div class="card"><div class="card-b small">' +
            "<b>العميل</b><br>" + esc(c.name || "—") + "<br>" + esc(c.phone || "") + "<br>" + esc(c.gov || "") +
            (c.address ? "<br>" + esc(c.address) : "") + (c.notes ? '<br><span class="muted">ملاحظات: ' + esc(c.notes) + "</span>" : "") +
          "</div></div>" +
          '<div class="card"><div class="card-b small">' +
            "<b>الدفع</b><br>" + (o.payment === "cod" ? "دفع عند الاستلام" : esc(o.payment || "—")) +
            "<br>التاريخ: " + dt(o.ts) +
            (o.coupon ? "<br>كوبون: " + esc(o.coupon) : "") +
            '<br><span class="tag ' + o.status + '">' + STATUS[o.status] + "</span>" +
          "</div></div>" +
        "</div>" +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المنتج</th><th>المقاس</th><th>اللون</th><th>الكمية</th><th>السعر</th></tr></thead><tbody>' +
          (o.items || []).map(function (i) {
            return "<tr>" +
              '<td data-l="المنتج" class="cell-card-top"><div class="cell-main"><img class="thumb" src="' + esc(i.img) + '" alt=""><div><b>' + esc(i.name) + "</b></div></div></td>" +
              '<td data-l="المقاس">' + esc(i.size || "—") + "</td>" +
              '<td data-l="اللون">' + esc(i.color || "—") + "</td>" +
              '<td data-l="الكمية">' + i.qty + "</td>" +
              '<td data-l="السعر">' + egp(i.price * i.qty) + "</td></tr>";
          }).join("") + "</tbody></table></div>" +
        '<div class="card"><div class="card-b small" style="display:grid;gap:4px">' +
          '<div style="display:flex;justify-content:space-between"><span>المجموع</span><b>' + egp(o.subtotal) + "</b></div>" +
          '<div style="display:flex;justify-content:space-between"><span>الخصم</span><b>' + egp(o.discount) + "</b></div>" +
          '<div style="display:flex;justify-content:space-between"><span>الشحن</span><b>' + egp(o.shipping) + "</b></div>" +
          '<div style="display:flex;justify-content:space-between;border-top:1px solid var(--line);padding-top:6px"><b>الإجمالي</b><b>' + egp(o.total) + "</b></div>" +
        "</div></div>" +
      "</div>" +
      '<div class="modal-f">' +
        '<button class="btn btn-primary" data-act2="print">فاتورة / طباعة</button>' +
        STATUS_ORDER.map(function (s) { return '<button class="btn btn-sm" data-act2="st" data-st="' + s + '">' + STATUS[s] + "</button>"; }).join("") +
      "</div>";
    openModal(body);
    $("#modalBox").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act2]"); if (!b) return;
      if (b.getAttribute("data-act2") === "print") printInvoice(no);
      if (b.getAttribute("data-act2") === "st") {
        RZ.setOrderStatus(no, b.getAttribute("data-st"));
        toast("اتغيرت الحالة", "ok"); closeModal(); render();
      }
    }, { once: true });
  }

  function printInvoice(no) {
    var o = RZ.order(no); if (!o) return;
    var c = o.customer || {}, s = RZ.settings();
    var w = window.open("", "_blank", "width=820,height=900");
    if (!w) { toast("المتصفح منع فتح نافذة الطباعة", "err"); return; }
    var rows = (o.items || []).map(function (i) {
      return "<tr><td>" + esc(i.name) + "</td><td>" + esc(i.size || "-") + "</td><td>" + esc(i.color || "-") +
        "</td><td>" + i.qty + "</td><td>" + egp(i.price * i.qty) + "</td></tr>";
    }).join("");
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فاتورة ' + esc(o.no) + '</title>' +
      '<style>body{font-family:Tahoma,Arial,sans-serif;padding:28px;color:#191512}h1{font-size:20px;margin:0 0 4px}' +
      'table{width:100%;border-collapse:collapse;margin:18px 0;font-size:13px}th,td{border:1px solid #ddd;padding:8px;text-align:right}' +
      'th{background:#f6f1e9}.meta{font-size:13px;line-height:1.9}.tot{font-size:14px;margin-top:8px}' +
      '.brand{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #191512;padding-bottom:10px}</style></head><body>' +
      '<div class="brand"><div><h1>' + esc(s.storeName || "رمزو") + '</h1><div class="meta">فاتورة أوردر ' + esc(o.no) + "</div></div>" +
      '<div class="meta">' + dt(o.ts) + "<br>" + (s.whatsapp ? "واتساب: " + esc(s.whatsapp) : "") + "</div></div>" +
      '<div class="meta"><b>العميل:</b> ' + esc(c.name || "") + " — " + esc(c.phone || "") + "<br><b>العنوان:</b> " +
      esc(c.gov || "") + " " + esc(c.address || "") + (c.notes ? "<br><b>ملاحظات:</b> " + esc(c.notes) : "") + "</div>" +
      "<table><thead><tr><th>المنتج</th><th>المقاس</th><th>اللون</th><th>الكمية</th><th>الإجمالي</th></tr></thead><tbody>" + rows + "</tbody></table>" +
      '<div class="tot"><b>المجموع:</b> ' + egp(o.subtotal) + " · <b>الخصم:</b> " + egp(o.discount) +
      " · <b>الشحن:</b> " + egp(o.shipping) + " · <b>الإجمالي:</b> " + egp(o.total) + "</div>" +
      '<p class="meta">شكراً لطلبك من ' + esc(s.storeName || "رمزو") + " 🤍</p>" +
      "<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>");
    w.document.close();
  }

  function exportOrders() {
    var rows = filteredOrders();
    if (!rows.length) { toast("مفيش أوردرات تتصدّر", "err"); return; }
    var head = ["رقم الأوردر", "التاريخ", "العميل", "التليفون", "المحافظة", "العنوان", "القطع", "المجموع", "الخصم", "الشحن", "الإجمالي", "الدفع", "الحالة", "كوبون"];
    var lines = rows.map(function (o) {
      var c = o.customer || {}, n = (o.items || []).reduce(function (s, i) { return s + i.qty; }, 0);
      return [o.no, new Date(o.ts).toLocaleString("ar-EG"), c.name || "", c.phone || "", c.gov || "", c.address || "",
        n, o.subtotal, o.discount, o.shipping, o.total, o.payment === "cod" ? "دفع عند الاستلام" : (o.payment || ""),
        STATUS[o.status] || o.status, o.coupon || ""];
    });
    var csv = [head].concat(lines).map(function (r) {
      return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    download("\ufeff" + csv, "orders-" + RIMZO_KEY + "-" + new Date().toISOString().slice(0, 10) + ".csv", "text/csv;charset=utf-8");
    toast("تم تصدير " + rows.length + " أوردر", "ok");
  }

  function download(text, name, type) {
    var blob = new Blob([text], { type: type || "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------------- ٣) المنتجات ---------------- */
  function viewProducts() {
    $("#topActions").innerHTML = '<button class="btn btn-primary btn-sm" id="addP">+ منتج جديد</button>';
    $("#addP").addEventListener("click", function () { productForm(null); });
    var cats = [{ id: "all", name: "كل الأقسام" }].concat(RIMZO_CATS);
    $("#view").innerHTML =
      '<section class="card"><div class="card-b"><div class="filters">' +
        '<label class="field search"><span>بحث</span><input id="pq" placeholder="اسم المنتج" value="' + esc(F.products.q) + '"></label>' +
        '<label class="field"><span>القسم</span><select id="pc">' + cats.map(function (c) {
          return '<option value="' + c.id + '"' + (F.products.cat === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>النوع</span><select id="pt"><option value="all">كل الأنواع</option>' +
          RIMZO_TYPES.map(function (t) { return '<option value="' + esc(t) + '"' + (F.products.type === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>مخزون</span><select id="pl"><option value="0">الكل</option><option value="1"' + (F.products.low ? " selected" : "") + ">قرب يخلص (≤٥)</option></select></label>" +
      '</div></div><div class="card-b" id="prodBody"></div></section>';
    $("#pq").addEventListener("input", function () { F.products.q = this.value; paintProducts(); });
    $("#pc").addEventListener("change", function () { F.products.cat = this.value; paintProducts(); });
    $("#pt").addEventListener("change", function () { F.products.type = this.value; paintProducts(); });
    $("#pl").addEventListener("change", function () { F.products.low = this.value === "1"; paintProducts(); });
    paintProducts();
  }

  function filteredProducts() {
    var q = F.products.q.trim().toLowerCase();
    return RZ.products().filter(function (p) {
      if (F.products.cat !== "all" && p.cat !== F.products.cat) return false;
      if (F.products.type !== "all" && p.type !== F.products.type) return false;
      if (F.products.low && (p.stock || 0) > 5) return false;
      if (q && (p.name || "").toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function paintProducts() {
    var rows = filteredProducts();
    var body = $("#prodBody");
    if (!rows.length) { body.innerHTML = '<div class="empty"><b>مفيش منتجات بالفلاتر دي</b>جرب بحث تاني.</div>'; return; }
    body.innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
      "<th>المنتج</th><th>القسم / النوع</th><th>السعر</th><th>المخزون</th><th>حالة</th><th>إجراءات</th></tr></thead><tbody>" +
      rows.map(function (p) {
        var cat = (RIMZO_CATS.find(function (c) { return c.id === p.cat; }) || {}).name || p.cat;
        return "<tr>" +
          '<td data-l="المنتج" class="cell-card-top"><div class="cell-main"><img class="thumb" src="' + esc(p.img) + '" alt="" loading="lazy">' +
            "<div><b>" + esc(p.name) + (p.video ? ' <span class="tag" style="font-size:11px">▶ فيديو</span>' : "") + '</b><small>' + esc(p.id) + "</small></div></div></td>" +
          '<td data-l="القسم">' + esc(cat) + '<br><small class="muted">' + esc(p.type) + "</small></td>" +
          '<td data-l="السعر"><b>' + egp(p.price) + "</b>" + (p.oldPrice ? '<br><small class="muted" style="text-decoration:line-through">' + egp(p.oldPrice) + "</small>" : "") + "</td>" +
          '<td data-l="المخزون">' + ((p.stock || 0) <= 5 ? '<span class="tag low">' + num(p.stock) + "</span>" : num(p.stock)) + "</td>" +
          '<td data-l="حالة">' + (p.featured ? '<span class="tag ok">مميز</span> ' : "") + (p.badge ? '<span class="tag">' + esc(p.badge) + "</span>" : (p.featured ? "" : '<span class="muted small">عادي</span>')) + "</td>" +
          '<td data-l="إجراءات"><div class="row-actions">' +
            '<button class="btn btn-sm" data-act="p-edit" data-id="' + esc(p.id) + '">تعديل</button>' +
            '<button class="btn btn-sm btn-danger" data-act="p-del" data-id="' + esc(p.id) + '">مسح</button>' +
          "</div></td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<p class="muted small" style="margin:12px 0 0">' + rows.length + " منتج من " + RZ.products().length + "</p>";
    body.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var id = b.getAttribute("data-id");
      if (b.getAttribute("data-act") === "p-edit") productForm(RZ.product(id));
      if (b.getAttribute("data-act") === "p-del") {
        if (confirm("تمسح " + (RZ.product(id) || {}).name + "؟")) { RZ.deleteProduct(id); toast("اتمسح", "ok"); paintProducts(); }
      }
    });
  }

  function productForm(p) {
    var isNew = !p;
    p = p || { id: "", name: "", cat: (RIMZO_CATS[0] || {}).id, type: RIMZO_TYPES[0], price: 0, oldPrice: null,
               img: "assets/img/", colors: [], sizes: ["S", "M", "L"], stock: 10, rating: 4.5, reviews: 0,
               badge: "", featured: false, desc: "", fabric: "", care: "" };
    var html =
      '<div class="modal-h"><h3>' + (isNew ? "منتج جديد" : "تعديل: " + esc(p.name)) + '</h3><button class="icon-btn x" data-close>✕</button></div>' +
      '<form class="modal-b" id="pForm"><div class="form-grid">' +
        '<label class="field full"><span>اسم المنتج</span><input name="name" required value="' + esc(p.name) + '"></label>' +
        '<label class="field"><span>القسم</span><select name="cat">' + RIMZO_CATS.map(function (c) {
          return '<option value="' + c.id + '"' + (p.cat === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>النوع</span><select name="type">' + RIMZO_TYPES.map(function (t) {
          return '<option value="' + esc(t) + '"' + (p.type === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select></label>" +
        '<label class="field"><span>السعر (ج.م)</span><input name="price" type="number" min="0" step="1" value="' + (p.price || 0) + '"></label>' +
        '<label class="field"><span>السعر قبل الخصم (اختياري)</span><input name="oldPrice" type="number" min="0" step="1" value="' + (p.oldPrice || "") + '"></label>' +
        '<label class="field"><span>المخزون</span><input name="stock" type="number" min="0" step="1" value="' + (p.stock || 0) + '"></label>' +
        '<label class="field"><span>الشارة (اختياري)</span><input name="badge" placeholder="جديد / خصم / الأكثر مبيعًا" value="' + esc(p.badge || "") + '"></label>' +
        '<label class="field full"><span>المقاسات (بفاصلة)</span><input name="sizes" value="' + esc((p.sizes || []).join(", ")) + '"></label>' +
        '<label class="field full"><span>الألوان (اسم:كود بفاصلة)</span><input name="colors" placeholder="أسود:#151515, بيج:#e6ddcc" value="' +
          esc((p.colors || []).map(function (c) { return c.n + ":" + c.c; }).join(", ")) + '"></label>' +
        '<div class="field full"><span>الصورة</span><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
          '<img class="img-preview" id="pPrev" src="' + esc(p.img) + '" alt="">' +
          '<input name="img" style="flex:1 1 220px" value="' + esc(p.img) + '" placeholder="assets/img/name.jpg">' +
          '<label class="btn btn-sm" style="cursor:pointer">ارفع صورة<input type="file" id="pFile" accept="image/*" hidden></label>' +
        "</div></div>" +
        '<div class="field full"><span>فيديو المنتج (اختياري)</span>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
            '<input name="video" style="flex:1 1 220px" value="' + esc(p.video || "") + '" placeholder="assets/video/name.mp4 أو رابط mp4 أو يوتيوب">' +
            '<label class="btn btn-sm" style="cursor:pointer">ارفع فيديو<input type="file" id="pVidFile" accept="video/mp4,video/webm,video/*" hidden></label>' +
            '<button type="button" class="btn btn-sm btn-danger" id="pVidClear">مسح</button>' +
          "</div>" +
          '<small class="muted small" id="pVidNote">' + (p.video ? "فيه فيديو متسجل للمنتج." : "مفيش فيديو.") + "</small>" +
        "</div>" +
        '<label class="field full"><span>الوصف</span><textarea name="desc" rows="2">' + esc(p.desc || "") + "</textarea></label>" +
        '<label class="field"><span>الخامة</span><input name="fabric" value="' + esc(p.fabric || "") + '"></label>' +
        '<label class="field"><span>العناية</span><input name="care" value="' + esc(p.care || "") + '"></label>' +
        '<label class="field full" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="featured" ' +
          (p.featured ? "checked" : "") + ' style="width:20px;height:20px"> <span style="margin:0">منتج مميز (يظهر في الرئيسية)</span></label>' +
      "</div></form>" +
      '<div class="modal-f"><button class="btn btn-primary" id="pSave">حفظ</button><button class="btn" data-close>إلغاء</button></div>';
    openModal(html);
    $("#pPrev").onerror = function () { this.style.opacity = .25; };
    $("#pFile").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      if (f.size > 400 * 1024) { toast("الصورة كبيرة — أقصى ٤٠٠ كيلو", "err"); return; }
      var r = new FileReader();
      r.onload = function () { $("#pForm").img.value = r.result; $("#pPrev").src = r.result; $("#pPrev").style.opacity = 1; };
      r.readAsDataURL(f);
    });
    $("#pForm").img.addEventListener("input", function () { $("#pPrev").src = this.value; $("#pPrev").style.opacity = 1; });
    $("#pVidFile").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      if (f.size > 12 * 1024 * 1024) { toast("الفيديو كبير — خليه أقل من ١٢ ميجا أو استخدم رابط", "err"); return; }
      $("#pVidNote").textContent = "بيرفع الفيديو…";
      RZMedia.put(f).then(function (key) {
        $("#pForm").video.value = "local:" + key;
        $("#pVidNote").textContent = "الفيديو اتحفظ على الجهاز ده (للمعاينة). للنشر على النت حط رابط أو حط الملف في assets/video.";
        toast("اتحفظ الفيديو على الجهاز", "ok");
      }).catch(function () { $("#pVidNote").textContent = "مش قدرنا نحفظ الفيديو."; toast("فشل الحفظ", "err"); });
    });
    $("#pVidClear").addEventListener("click", function () {
      $("#pForm").video.value = ""; $("#pVidNote").textContent = "اتمسح — احفظ المنتج.";
    });
    $("#pSave").addEventListener("click", function () {
      var f = $("#pForm");
      if (!f.name.value.trim()) { toast("اكتب اسم المنتج", "err"); return; }
      var colors = f.colors.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
        var parts = s.split(":");
        return { n: (parts[0] || "").trim(), c: (parts[1] || "#cccccc").trim() };
      });
      var obj = {
        id: p.id || ("p" + Date.now().toString(36)),
        cat: f.cat.value, type: f.type.value, name: f.name.value.trim(),
        price: Number(f.price.value) || 0,
        oldPrice: f.oldPrice.value ? Number(f.oldPrice.value) : null,
        img: f.img.value.trim() || "assets/img/",
        colors: colors.length ? colors : [{ n: "أساسي", c: "#cccccc" }],
        sizes: f.sizes.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
        stock: Number(f.stock.value) || 0,
        rating: p.rating || 4.5, reviews: p.reviews || 0,
        badge: f.badge.value.trim() || null, featured: !!f.featured.checked,
        desc: f.desc.value.trim(), fabric: f.fabric.value.trim(), care: f.care.value.trim(),
        video: (f.video.value || "").trim() || null
      };
      RZ.upsertProduct(obj);
      closeModal(); toast("تم الحفظ", "ok"); paintProducts();
    });
  }

  /* ---------------- ٤) الكوبونات ---------------- */
  function viewCoupons() {
    $("#topActions").innerHTML = '<button class="btn btn-primary btn-sm" id="addC">+ كوبون</button>';
    $("#addC").addEventListener("click", function () { couponForm(null, null); });
    var cs = RZ.coupons(), codes = Object.keys(cs);
    $("#view").innerHTML = '<section class="card"><div class="card-h"><h2>الكوبونات الشغالة</h2></div><div class="card-b">' +
      (codes.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>أقل مبلغ</th><th>ملاحظة</th><th>إجراءات</th></tr></thead><tbody>' +
        codes.map(function (code) {
          var r = cs[code];
          return "<tr>" +
            '<td data-l="الكود" class="cell-card-top"><div class="cell-main"><b>' + esc(code) + "</b></div></td>" +
            '<td data-l="النوع">' + (r.type === "percent" ? "نسبة خصم" : "شحن مجاني") + "</td>" +
            '<td data-l="القيمة">' + (r.type === "percent" ? r.value + "%" : "—") + "</td>" +
            '<td data-l="أقل مبلغ">' + egp(r.min || 0) + "</td>" +
            '<td data-l="ملاحظة">' + esc(r.note || "") + "</td>" +
            '<td data-l="إجراءات"><div class="row-actions">' +
              '<button class="btn btn-sm" data-act="c-edit" data-code="' + esc(code) + '">تعديل</button>' +
              '<button class="btn btn-sm btn-danger" data-act="c-del" data-code="' + esc(code) + '">مسح</button>' +
            "</div></td></tr>";
        }).join("") + "</tbody></table></div>"
        : '<div class="empty"><b>مفيش كوبونات</b>ضيف كود خصم أول واحد.</div>') +
      "</div></section>";
    $("#view").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var code = b.getAttribute("data-code");
      if (b.getAttribute("data-act") === "c-edit") couponForm(code, RZ.coupons()[code]);
      if (b.getAttribute("data-act") === "c-del" && confirm("تمسح الكوبون " + code + "؟")) {
        RZ.deleteCouponRule(code); toast("اتمسح", "ok"); render();
      }
    });
  }

  function couponForm(code, rule) {
    var isNew = !code;
    rule = rule || { type: "percent", value: 10, min: 0, note: "" };
    openModal(
      '<div class="modal-h"><h3>' + (isNew ? "كوبون جديد" : "تعديل كوبون " + esc(code)) + '</h3><button class="icon-btn x" data-close>✕</button></div>' +
      '<form class="modal-b" id="cForm"><div class="form-grid">' +
        '<label class="field full"><span>الكود</span><input name="code" ' + (isNew ? "" : "readonly") + ' value="' + esc(code || "") + '" placeholder="RIMZO25"></label>' +
        '<label class="field"><span>النوع</span><select name="type">' +
          '<option value="percent"' + (rule.type === "percent" ? " selected" : "") + ">نسبة خصم %</option>" +
          '<option value="shipping"' + (rule.type === "shipping" ? " selected" : "") + ">شحن مجاني</option></select></label>" +
        '<label class="field"><span>القيمة (%)</span><input name="value" type="number" min="0" max="100" value="' + (rule.value || 0) + '"></label>' +
        '<label class="field"><span>أقل مبلغ للأوردر</span><input name="min" type="number" min="0" value="' + (rule.min || 0) + '"></label>' +
        '<label class="field"><span>ملاحظة تظهر للعميل</span><input name="note" value="' + esc(rule.note || "") + '"></label>' +
      "</div></form>" +
      '<div class="modal-f"><button class="btn btn-primary" id="cSave">حفظ</button><button class="btn" data-close>إلغاء</button></div>');
    $("#cSave").addEventListener("click", function () {
      var f = $("#cForm"), code2 = (f.code.value || "").trim().toUpperCase();
      if (!code2) { toast("اكتب الكود", "err"); return; }
      RZ.setCouponRule(code2, { type: f.type.value, value: Number(f.value.value) || 0, min: Number(f.min.value) || 0, note: f.note.value.trim() });
      closeModal(); toast("تم الحفظ", "ok"); render();
    });
  }

  /* ---------------- ٥) الشحن ---------------- */
  function viewShipping() {
    var s = RZ.settings(), govs = RZ.govs();
    $("#view").innerHTML =
      '<section class="card"><div class="card-h"><h2>حد الشحن المجاني</h2></div><div class="card-b">' +
        '<div class="filters" style="align-items:flex-end">' +
          '<label class="field" style="max-width:240px"><span>الشحن مجاني فوق (ج.م)</span><input id="freeShip" type="number" min="0" value="' + (s.freeShip || 0) + '"></label>' +
          '<button class="btn btn-primary" id="saveShip">حفظ</button>' +
        "</div></div></section>" +
      '<section class="card"><div class="card-h"><h2>أسعار التوصيل حسب المحافظة</h2><span class="spacer"></span>' +
        '<button class="btn btn-sm" id="addGov">+ محافظة</button></div><div class="card-b">' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>المحافظة</th><th>سعر التوصيل</th><th>إجراء</th></tr></thead><tbody>' +
        govs.map(function (g) {
          return "<tr>" +
            '<td data-l="المحافظة" class="cell-card-top"><div class="cell-main"><b>' + esc(g.name) + "</b></div></td>" +
            '<td data-l="السعر"><input class="inline" type="number" min="0" data-gov="' + esc(g.name) + '" value="' + g.cost + '" style="width:120px"></td>' +
            '<td data-l="إجراء"><div class="row-actions"><button class="btn btn-sm btn-danger" data-act="g-del" data-gov="' + esc(g.name) + '">مسح</button></div></td></tr>';
        }).join("") + "</tbody></table></div></div></section>";
    $("#saveShip").addEventListener("click", function () {
      RZ.saveSettings({ freeShip: Number($("#freeShip").value) || 0 }); toast("تم الحفظ", "ok");
    });
    $("#view").addEventListener("change", function (e) {
      var i = e.target.closest("[data-gov]"); if (!i || e.target.type !== "number") return;
      RZ.setGov(i.getAttribute("data-gov"), i.value); toast("اتحدث سعر " + i.getAttribute("data-gov"), "ok");
    });
    $("#view").addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      if (b.getAttribute("data-act") === "g-del" && confirm("تمسح " + b.getAttribute("data-gov") + "؟")) {
        RZ.deleteGov(b.getAttribute("data-gov")); render();
      }
    });
    $("#addGov").addEventListener("click", function () {
      openModal('<div class="modal-h"><h3>محافظة جديدة</h3><button class="icon-btn x" data-close>✕</button></div>' +
        '<form class="modal-b" id="gForm"><div class="form-grid">' +
          '<label class="field"><span>الاسم</span><input name="name" required></label>' +
          '<label class="field"><span>سعر التوصيل</span><input name="cost" type="number" min="0" value="60"></label>' +
        "</div></form>" +
        '<div class="modal-f"><button class="btn btn-primary" id="gSave">حفظ</button><button class="btn" data-close>إلغاء</button></div>');
      $("#gSave").addEventListener("click", function () {
        var f = $("#gForm");
        if (!f.name.value.trim()) return;
        RZ.setGov(f.name.value.trim(), Number(f.cost.value) || 0);
        closeModal(); toast("اتضافت", "ok"); render();
      });
    });
  }

  /* ---------------- ٦) العملاء ---------------- */
  function customers() {
    var map = {};
    RZ.orders().forEach(function (o) {
      var c = o.customer || {}, k = (c.phone || c.name || "?").trim();
      if (!map[k]) map[k] = { name: c.name || "—", phone: c.phone || "", gov: c.gov || "", orders: 0, total: 0, last: 0 };
      map[k].orders++; map[k].total += (o.status === "canceled" ? 0 : (o.total || 0));
      map[k].last = Math.max(map[k].last, o.ts);
      if (c.gov) map[k].gov = c.gov;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.total - a.total; });
  }

  function viewCustomers() {
    $("#view").innerHTML = '<section class="card"><div class="card-b"><div class="filters">' +
      '<label class="field search"><span>بحث</span><input id="cq" placeholder="اسم أو تليفون" value="' + esc(F.customers.q) + '"></label>' +
      '</div></div><div class="card-b" id="custBody"></div></section>';
    $("#cq").addEventListener("input", function () { F.customers.q = this.value; paintCustomers(); });
    paintCustomers();
  }

  function paintCustomers() {
    var q = F.customers.q.trim().toLowerCase();
    var rows = customers().filter(function (c) {
      return !q || (c.name + " " + c.phone).toLowerCase().indexOf(q) > -1;
    });
    $("#custBody").innerHTML = rows.length
      ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>العميل</th><th>المحافظة</th><th>أوردرات</th><th>إجمالي الشراء</th><th>آخر أوردر</th><th>إجراء</th></tr></thead><tbody>' +
        rows.map(function (c) {
          return "<tr>" +
            '<td data-l="العميل" class="cell-card-top"><div class="cell-main"><div><b>' + esc(c.name) + "</b><small>" + esc(c.phone) + "</small></div></div></td>" +
            '<td data-l="المحافظة">' + esc(c.gov || "—") + "</td>" +
            '<td data-l="أوردرات">' + num(c.orders) + "</td>" +
            '<td data-l="إجمالي الشراء"><b>' + egp(c.total) + "</b></td>" +
            '<td data-l="آخر أوردر">' + (c.last ? dt(c.last) : "—") + "</td>" +
            '<td data-l="إجراء"><div class="row-actions"><a class="btn btn-sm" href="https://wa.me/' + esc((c.phone || "").replace(/[^0-9]/g, "")) + '" target="_blank" rel="noopener">واتساب</a></div></td></tr>';
        }).join("") + "</tbody></table></div>"
      : '<div class="empty"><b>مفيش عملاء لسه</b>أول ما حد يطلب هيظهر هنا.</div>';
  }

  /* ---------------- ٧) الإعدادات ---------------- */
  function viewSettings() {
    var s = RZ.settings();
    $("#view").innerHTML = '<section class="card"><div class="card-h"><h2>بيانات المتجر</h2></div><div class="card-b">' +
      '<div class="form-grid">' +
        '<label class="field"><span>اسم المتجر</span><input id="sName" value="' + esc(s.storeName || "") + '"></label>' +
        '<label class="field"><span>رقم واتساب (بكود الدولة)</span><input id="sWa" value="' + esc(s.whatsapp || "") + '" placeholder="201000000000"></label>' +
        '<label class="field"><span>حد الشحن المجاني</span><input id="sFree" type="number" min="0" value="' + (s.freeShip || 0) + '"></label>' +
        '<label class="field"><span>إنستجرام</span><input id="sIg" value="' + esc(s.instagram || "") + '"></label>' +
        '<label class="field"><span>تيك توك</span><input id="sTk" value="' + esc(s.tiktok || "") + '"></label>' +
        '<label class="field"><span>كلمة سر اللوحة</span><input id="sPass" type="text" value="' + esc(s.adminPass || "") + '"></label>' +
      "</div>" +
      '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">' +
        '<button class="btn btn-primary" id="saveSet">حفظ الإعدادات</button>' +
        '<a class="btn" href="index.html" target="_blank" rel="noopener">معاينة المتجر ↗</a>' +
      "</div>" +
      '<p class="muted small" style="margin-top:14px">كلمة السر دي هي اللي بتفتح اللوحة. غيّرها من هنا بعد أول دخول، وحافظ عليها.</p>' +
      "</div></section>";
    $("#saveSet").addEventListener("click", function () {
      var p = $("#sPass").value.trim();
      if (p && p.length < 4) { toast("كلمة السر قصيرة (٤ حروف على الأقل)", "err"); return; }
      RZ.saveSettings({
        storeName: $("#sName").value.trim() || "رمزو",
        whatsapp: $("#sWa").value.trim(),
        freeShip: Number($("#sFree").value) || 0,
        instagram: $("#sIg").value.trim(),
        tiktok: $("#sTk").value.trim(),
        adminPass: p || s.adminPass
      });
      $$("[data-store-name]").forEach(function (el) { el.textContent = $("#sName").value.trim() || "رمزو"; });
      toast("تم حفظ الإعدادات", "ok");
    });
  }

  /* ---------------- ٨) نسخ احتياطي ---------------- */
  function viewBackup() {
    var st = RZ.load();
    $("#view").innerHTML =
      '<section class="card"><div class="card-h"><h2>تصدير واستيراد</h2></div><div class="card-b" style="display:grid;gap:14px">' +
        '<p class="muted small" style="margin:0">النسخة بتشمل: ' + RZ.products().length + " منتج · " + RZ.orders().length +
          " أوردر · " + Object.keys(RZ.coupons()).length + " كوبون · " + RZ.govs().length + " محافظة · الإعدادات.</p>" +
        '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
          '<button class="btn btn-primary" id="expAll">تنزيل نسخة JSON</button>' +
          '<label class="btn" style="cursor:pointer">استيراد نسخة<input type="file" id="impFile" accept="application/json,.json" hidden></label>' +
        "</div>" +
        '<p class="muted small" style="margin:0">الاستيراد بيستبدل كل البيانات الحالية بالنسخة اللي تختارها.</p>' +
      "</div></section>" +
      '<section class="card"><div class="card-h"><h2>منطقة خطر</h2></div><div class="card-b" style="display:grid;gap:10px">' +
        '<button class="btn btn-danger" id="clearOrders">مسح كل الأوردرات</button>' +
        '<button class="btn btn-danger" id="resetProds">رجّع المنتجات الافتراضية</button>' +
        '<button class="btn btn-danger" id="resetAll">مسح كل حاجة والرجوع للأصل</button>' +
      "</div></section>";
    $("#expAll").addEventListener("click", function () {
      download(RZ.exportState(), "rimzo-backup-" + RIMZO_KEY + "-" + new Date().toISOString().slice(0, 10) + ".json", "application/json");
      toast("تم تنزيل النسخة", "ok");
    });
    $("#impFile").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          RZ.importState(JSON.parse(r.result));
          toast("تم الاستيراد", "ok"); render();
        } catch (err) { toast("ملف غير صالح", "err"); }
      };
      r.readAsText(f);
    });
    $("#clearOrders").addEventListener("click", function () {
      if (!confirm("تمسح كل الأوردرات؟")) return;
      var s = RZ.load(); s.orders = []; RZ.save(); toast("اتمسحت", "ok"); render();
    });
    $("#resetProds").addEventListener("click", function () {
      if (!confirm("ترجّع المنتجات الافتراضية وتمسح تعديلاتك؟")) return;
      RZ.resetProducts(); toast("رجعت", "ok"); render();
    });
    $("#resetAll").addEventListener("click", function () {
      if (!confirm("مسح كل حاجة (منتجات، أوردرات، إعدادات) والرجوع للأصل؟")) return;
      RZ.resetAll(); toast("تم المسح", "ok"); location.reload();
    });
  }

  /* ---------------- مودال ---------------- */
  function openModal(html) {
    $("#modalBox").innerHTML = html;
    $("#modal").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    $("#modal").hidden = true;
    $("#modalBox").innerHTML = "";
    document.body.style.overflow = "";
  }

  boot();
})();
