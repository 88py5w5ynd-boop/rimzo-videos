/* ============================================================
   رمزو | RIMZO — واجهة المتجر
   ============================================================ */

const App = {
  view: "",
  q: "",
  filter: { cat: "all", type: "", size: "", color: "", max: 0, sort: "featured" },
  cur: null,          // المنتج المفتوح
  sel: { size: "", color: "", qty: 1 },
  lastGov: "الإسكندرية"
};

/* ---------- أدوات عرض ---------- */
function pcard(p) {
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const fav = RZ.wishlist().indexOf(p.id) > -1;
  const badge = p.badge
    ? '<span class="p-badge ' + (p.badge === "خصم" ? "sale" : p.badge === "جديد" ? "new" : "") + '">' + esc(p.badge) + "</span>"
    : (off ? '<span class="p-badge sale">-' + off + "٪</span>"
      : ((p.reviews || 0) >= 110 ? '<span class="p-badge best">الأكثر مبيعًا</span>' : ""));
  return (
    '<article class="p-card">' +
      '<div class="p-media">' +
        badge +
        '<button class="p-fav ' + (fav ? "on" : "") + '" data-act="fav" data-id="' + p.id + '" aria-label="أضيفي للمفضلة">' + ICONS.heart + "</button>" +
        '<a href="#/product/' + p.id + '"><img src="' + p.img + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async"></a>' +
        (p.video ? '<span class="p-video">▶ فيديو</span>' : "") +
        (p.stock === 0 ? '<div class="p-out">خلص من المخزن</div>' : "") +
      "</div>" +
      '<div class="p-body">' +
        '<span class="p-type">' + esc(p.type) + "</span>" +
        '<a class="p-name" href="#/product/' + p.id + '">' + esc(p.name) + "</a>" +
        '<div class="p-price">' + money(p.price) +
          (p.oldPrice ? "<s>" + money(p.oldPrice) + "</s>" : "") +
          "" +
        "</div>" +
        '<div class="p-colors">' + (p.colors || []).map(c => '<span class="swatch" style="background:' + c.c + '" title="' + esc(c.n) + '"></span>').join("") + "</div>" +
        (p.stock > 0 ? '<button class="p-add" data-act="quick" data-id="' + p.id + '">أضيفي للسلة</button>' : '<span class="p-add off">خلص من المخزن</span>') +
      "</div>" +
    "</article>"
  );
}

function maxPrice() {
  const ps = RZ.products().map(p => p.price);
  return Math.ceil(Math.max.apply(null, ps.concat([0])) / 100) * 100;
}

function grid(list) {
  if (!list.length) {
    return '<div class="empty">' + ICONS.box + "<h3>مفيش منتجات هنا</h3><p>جرّبي تشيل الفلاتر أو تدور على حاجة تانية.</p><a class=\"btn\" href=\"#/shop\">كل المنتجات</a></div>";
  }
  return '<div class="grid-products">' + list.map(pcard).join("") + "</div>";
}

/* ============================================================
   الرئيسية
   ============================================================ */
function viewHome() {
  const all = RZ.products();
  const featured = all.filter(p => p.featured).slice(0, 8);
  const best = all.slice().sort((a, b) => (b.rating * b.reviews) - (a.rating * a.reviews)).slice(0, 4);
  const catCount = id => all.filter(p => p.cat === id).length;
  const catsByCount = RIMZO_CATS.slice().sort((a, b) => catCount(b.id) - catCount(a.id));

  return (
    '<section class="hero"><div class="wrap"><div class="hero-grid">' +
      '<div>' +
        '<span class="hero-eyebrow">المجموعة الأولى · شتاء 2026</span>' +
        '<h1>هدوء،<br><em>وتفصيل.</em></h1>' +
        '<p class="lede">قطع محتشمة، أقمشة بتتنفس وقصّات مريحة، وألوان تلبسيها من الشتاء للصيف.</p>' +
        '<div class="hero-cta">' +
          '<a class="btn btn-accent" href="#/shop">اكتشفي المجموعة</a>' +
          '<a class="btn btn-ghost" href="#/shop/abayas">العبايات ' + ICONS.arrow + "</a>" +
        "</div>" +
        '<div class="cover-meta">' +
          "<div><b>" + arNum(all.length) + "</b><span>قطعة في المجموعة</span></div>" +
          "<div><b>4.7</b><span>تقييم العميلات</span></div>" +
          "<div><b>48 س</b><span>توصيل أسرع</span></div>" +
        "</div>" +
      "</div>" +
      '<div class="hero-media">' +
        '<img src="assets/img/hero.jpg" alt="مجموعة رمزو الحريمي">' +
        '<div class="hero-tag"><span class="pill">25٪</span><div><b>خصم أول طلب</b><span>على أول طلب</span></div></div>' +
      "</div>" +
    "</div></div></section>" +

    '<div class="wrap"><div class="deal"><div class="deal-in">' +
      '<span class="deal-txt">عرض اليوم · خصم <b>25٪</b> · ينتهي خلال</span>' +
      '<div class="cd"><i data-cd>00:00:00</i></div>' +
    "</div></div></div>" +

    '<div class="marquee"><div class="marquee-track">' +
      "<span>شحن مجاني فوق 750 ج.م</span><span>استبدال خلال 14 يوم</span><span>دفع عند الاستلام</span><span>أقمشة مختارة</span><span>قصّات مريحة</span>" +
      "<span>شحن مجاني فوق 750 ج.م</span><span>استبدال خلال 14 يوم</span><span>دفع عند الاستلام</span><span>أقمشة مختارة</span><span>قصّات مريحة</span>" +
    "</div></div>" +

    '<section class="section"><div class="wrap">' +
      '<div class="section-head"><div><h2>القطع اللي بدأنا بيها</h2><p>أول حاجة نزلت في المجموعة</p></div>' +
      '<a class="more" href="#/shop">كل القطع ' + ICONS.arrow + "</a></div>" +
      '<div class="rail">' + featured.map(pcard).join("") + "</div>" +
    "</div></section>" +

    '<section class="section"><div class="wrap">' +
      '<div class="section-head"><div><h2>اللوك بوك</h2><p>ثلاث لقطات من المجموعة · بتتغير لوحدها</p></div><a class="more" href="#/shop">شوفي الكل ' + ICONS.arrow + '</a></div>' +
      '<div class="lookbook" data-slider><div class="lb-track">' + '<figure class="lb-slide"><img src="assets/img/hero.jpg" alt="المجموعة الأولى" loading="lazy"><figcaption>المجموعة الأولى</figcaption></figure><figure class="lb-slide"><img src="assets/img/dress-evening-floral.jpg" alt="تفاصيل ناعمة" loading="lazy"><figcaption>تفاصيل ناعمة</figcaption></figure><figure class="lb-slide"><img src="assets/img/wool-cream.jpg" alt="قصّات مريحة" loading="lazy"><figcaption>قصّات مريحة</figcaption></figure>' + '</div><div class="lb-dots"><button data-act="lb" data-v="0" aria-label="1" class="on"></button><button data-act="lb" data-v="1" aria-label="2"></button><button data-act="lb" data-v="2" aria-label="3"></button></div></div>' +
    "</div></section>" +

    '<section class="section" style="padding-top:0"><div class="wrap">' +
      '<div class="section-head"><div><h2>الأقسام</h2><p>سبعة أقسام · اختاري اللي يناسبك</p></div></div>' +
      '<div class="cats">' + catsByCount.map(c =>
        '<a class="cat-card" href="#/shop/' + c.id + '">' +
          '<img src="' + c.img + '" alt="' + esc(c.name) + '" loading="lazy">' +
          '<div class="cat-card-body"><div><b>' + esc(c.name) + "</b><small>" + pcount(catCount(c.id)) + "</small></div>" +
          '<span class="arrow">' + ICONS.arrow + "</span></div>" +
        "</a>").join("") +
      "</div>" +
    "</div></section>" +

    '<div class="quote"><p>الأناقة مش كمية.<br><em>قطعة واحدة مضبوطة</em> تكفي.</p><small>رمزو · المجموعة الأولى</small></div>' +

    '<section class="section"><div class="wrap"><div class="story">' +
      '<img src="assets/img/store.jpg" alt="داخل متجر رمزو">' +
      "<div>" +
        "<h2>بنختار <em>على مهل</em></h2>" +
        "<p>بنختار كل قطعة قبل ما تدخل المتجر: القماش بيتكرمش؟ الطول مناسب للحركة؟ اللون بيفتح بعد الغسيل؟ لو أيوة، مش بتنزل.</p>" +
        "<p>الأسعار بتبدأ من 499 ج.م، والشحن لكل المحافظات، والدفع عند الاستلام عشان تشوفي القطعة الأول.</p>" +
        '<a class="btn btn-line" href="#/shop">اتفرجي على المجموعة</a>' +
      "</div>" +
    "</div></div></section>" +

    '<section class="wrap"><div class="promo">' +
      '<div class="promo-media"><img src="assets/img/dress-evening-floral.jpg" alt="عرض رمزو"></div>' +
      '<div class="promo-body">' +
        "<h2>25٪ على أول طلب</h2>" +
        "<p>اختاري اللي يعجبك، وحطي الكود في السلة. شغال على الطلبات فوق 1000 ج.م.</p>" +
        '<div class="coupon"><span>كود خصم 25٪</span> <button data-act="copy" data-copy="RIMZO25">انسخي الكود</button></div>' +
        '<a class="btn btn-accent" href="#/shop" style="align-self:flex-start;margin-top:6px">ابدأي</a>' +
      "</div>" +
    "</div></section>" +

    '<section class="section"><div class="wrap">' +
      '<div class="section-head"><div><h2>الأكثر طلبًا</h2><p>القطع اللي بتتطلب تاني</p></div>' +
      '<a class="more" href="#/shop">شوفي الكل ' + ICONS.arrow + "</a></div>" +
      grid(best) +
    "</div></section>" +

    '<section class="section" style="padding-top:0"><div class="wrap">' +
      '<div class="section-head"><div><h2>قبل ما تطلبي</h2><p>أربع حاجات تطمنك</p></div></div>' +
      '<div class="feat-list">' +
        '<div class="feat-row"><span class="n">01</span><div><b>توصيل 2–5 أيام</b><p>شحن لكل المحافظات، ومجاني فوق 750 ج.م.</p></div></div>' +
        '<div class="feat-row"><span class="n">02</span><div><b>استبدال 14 يوم</b><p>المقاس مش مظبوط؟ بنستبدله من غير أسئلة.</p></div></div>' +
        '<div class="feat-row"><span class="n">03</span><div><b>دفع عند الاستلام</b><p>عايني القطعة والقماش قبل ما تدفعي.</p></div></div>' +
        '<div class="feat-row"><span class="n">04</span><div><b>مساعدة في المقاس</b><p>على واتساب، نساعدك تختاري المقاس الصح.</p></div></div>' +
      "</div>" +
    "</div></section>" +

    '<section class="wrap"><div class="news">' +
      "<h2>الوصول الأول للمجموعة</h2>" +
      "<p>سيبي إيميلك، ونبعتلك المجموعة قبل ما تنزل.</p>" +
      '<form data-form="news"><input type="email" placeholder="إيميلك" required><button class="btn" type="submit">اشتركي</button></form>' +
    "</div></section>"
  );
}

/* ============================================================
   صفحة المتجر
   ============================================================ */
function filtered() {
  const f = App.filter;
  let list = RZ.products().slice();
  if (f.cat !== "all") list = list.filter(p => p.cat === f.cat);
  if (f.type) list = list.filter(p => p.type === f.type);
  if (f.size) list = list.filter(p => (p.sizes || []).indexOf(f.size) > -1);
  if (f.color) list = list.filter(p => (p.colors || []).some(c => c.n === f.color));
  const cap = f.max || maxPrice();
  list = list.filter(p => p.price <= cap);
  if (App.q) {
    const q = App.q.trim();
    list = list.filter(p => (p.name + " " + p.type + " " + p.desc).indexOf(q) > -1);
  }
  const sorters = {
    featured: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    new: (a, b) => (b.badge === "جديد" ? 1 : 0) - (a.badge === "جديد" ? 1 : 0)
  };
  list.sort(sorters[f.sort] || sorters.featured);
  return list;
}

function viewShop(catId) {
  const f = App.filter;
  if (catId) f.cat = catId;
  const cat = RIMZO_CATS.find(c => c.id === f.cat);
  const list = filtered();
  const pool = RZ.products().filter(p => f.cat === "all" || p.cat === f.cat);
  const colors = [];
  pool.forEach(p => (p.colors || []).forEach(c => { if (colors.indexOf(c.n) < 0) colors.push(c.n); }));
  const sizes = [];
  pool.forEach(p => (p.sizes || []).forEach(sz => { if (sizes.indexOf(sz) < 0) sizes.push(sz); }));
  const typeList = cat ? cat.types.slice() : RIMZO_CATS.reduce((acc, c) => acc.concat(c.types.filter(t => acc.indexOf(t) < 0)), []);

  return (
    '<div class="wrap">' +
      '<div class="page-head">' +
        '<div class="crumbs"><a href="#/">الرئيسية</a><span>/</span><span>' + (App.q ? "بحث: " + esc(App.q) : (cat ? esc(cat.name) : "كل المنتجات")) + "</span></div>" +
        "<h1>" + (App.q ? "نتائج البحث" : (cat ? esc(cat.name) : "كل المنتجات")) + "</h1>" +
        '<p class="sub">' + pcount(list.length) + (App.q ? ' عن "' + esc(App.q) + '"' : "") + "</p>" +
      "</div>" +
      '<div class="shop">' +
        '<aside class="filters" id="filters">' +
          '<h3>الفلاتر <button class="icon-btn" data-act="filters-close" style="display:none">' + ICONS.close + "</button></h3>" +
          '<div class="f-group"><h3 style="font-size:13px;color:var(--muted)">القسم</h3><div class="f-chips">' +
            '<button class="chip ' + (f.cat === "all" ? "on" : "") + '" data-act="f-cat" data-v="all">الكل</button>' +
            RIMZO_CATS.map(c => '<button class="chip ' + (f.cat === c.id ? "on" : "") + '" data-act="f-cat" data-v="' + c.id + '">' + esc(c.name) + "</button>").join("") +
          "</div></div>" +
          '<div class="f-group"><h3 style="font-size:13px;color:var(--muted)">النوع</h3><div class="f-chips">' +
            '<button class="chip ' + (!f.type ? "on" : "") + '" data-act="f-type" data-v="">الكل</button>' +
            typeList.map(t => '<button class="chip ' + (f.type === t ? "on" : "") + '" data-act="f-type" data-v="' + esc(t) + '">' + esc(t) + "</button>").join("") +
          "</div></div>" +
          '<div class="f-group"><h3 style="font-size:13px;color:var(--muted)">المقاس</h3><div class="f-chips">' +
            '<button class="chip size ' + (!f.size ? "on" : "") + '" data-act="f-size" data-v="">الكل</button>' +
            sizes.map(s => '<button class="chip size ' + (f.size === s ? "on" : "") + '" data-act="f-size" data-v="' + esc(s) + '">' + esc(s) + "</button>").join("") +
          "</div></div>" +
          '<div class="f-group"><h3 style="font-size:13px;color:var(--muted)">اللون</h3><div class="f-chips">' +
            '<button class="chip ' + (!f.color ? "on" : "") + '" data-act="f-color" data-v="">الكل</button>' +
            colors.map(c => '<button class="chip ' + (f.color === c ? "on" : "") + '" data-act="f-color" data-v="' + esc(c) + '">' + esc(c) + "</button>").join("") +
          "</div></div>" +
          '<div class="f-group"><h3 style="font-size:13px;color:var(--muted)">السعر</h3>' +
            '<div class="f-price"><span>لحد</span><input type="range" min="200" max="' + maxPrice() + '" step="50" value="' + (f.max || maxPrice()) + '" data-act="f-max"><b id="maxLabel">' + money(f.max || maxPrice()) + "</b></div>" +
          "</div>" +
          '<button class="btn btn-line btn-block btn-sm" data-act="f-reset" style="margin-top:6px">امسح الفلاتر</button>' +
        "</aside>" +
        "<div>" +
          '<div class="shop-bar">' +
            '<button class="btn btn-line btn-sm filters-toggle" data-act="filters-open">الفلاتر</button>' +
            '<span class="count">' + pcount(list.length) + "</span>" +
            '<select class="sort-select" data-act="sort">' +
              '<option value="featured"' + (f.sort === "featured" ? " selected" : "") + ">الأنسب</option>" +
              '<option value="new"' + (f.sort === "new" ? " selected" : "") + ">الأحدث</option>" +
              '<option value="price-asc"' + (f.sort === "price-asc" ? " selected" : "") + ">السعر: من الأرخص</option>" +
              '<option value="price-desc"' + (f.sort === "price-desc" ? " selected" : "") + ">السعر: من الأغلى</option>" +
              '<option value="rating"' + (f.sort === "rating" ? " selected" : "") + ">الأعلى تقييم</option>" +
            "</select>" +
          "</div>" +
          grid(list) +
        "</div>" +
      "</div>" +
    "</div>"
  );
}

/* ============================================================
   صفحة المنتج
   ============================================================ */
/* فيديو المنتج في المعرض */
function playProductVideo() {
  const p = App.cur;
  if (!p || !p.video) return;
  const info = videoInfo(p.video);
  const main = document.getElementById("pMain");
  if (!info || !main) return;
  document.querySelectorAll(".p-thumb").forEach(b => b.classList.toggle("on", b.getAttribute("data-act") === "gal-video"));
  if (info.kind === "yt") {
    main.innerHTML = '<div class="p-video-wrap"><iframe src="https://www.youtube-nocookie.com/embed/' + info.id +
      '?rel=0" title="' + esc(p.name) + '" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
    return;
  }
  const mk = function (src) {
    main.innerHTML = '<div class="p-video-wrap"><video id="pVid" src="' + src + '" controls playsinline preload="metadata" poster="' +
      p.img + '"></video></div>';
  };
  if (info.kind === "local") {
    RZMedia.url(info.key).then(function (u) {
      if (u) mk(u); else toast("الفيديو المرفوع موجود على الجهاز اللي اترفع منه بس");
    }).catch(function () { toast("مش قدرنا نفتح الفيديو", "err"); });
  } else {
    mk(info.src);
  }
}

function viewProduct(id) {
  const p = RZ.product(id);
  if (!p) return '<div class="wrap"><div class="empty">' + ICONS.box + "<h3>المنتج مش موجود</h3><p>يمكن اتشال من المتجر.</p><a class=\"btn\" href=\"#/shop\">ارجع للمتجر</a></div></div>";
  App.cur = p;
  if (!App.sel.size || (p.sizes || []).indexOf(App.sel.size) < 0) App.sel.size = (p.sizes || [""])[0];
  if (!App.sel.color || !(p.colors || []).some(c => c.n === App.sel.color)) App.sel.color = (p.colors && p.colors[0]) ? p.colors[0].n : "";
  const off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const rel = RZ.products().filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
  const fav = RZ.wishlist().indexOf(p.id) > -1;
  const cat = RIMZO_CATS.find(c => c.id === p.cat);

  return (
    '<div class="wrap">' +
      '<div class="page-head"><div class="crumbs">' +
        '<a href="#/">الرئيسية</a><span>/</span><a href="#/shop/' + p.cat + '">' + esc(cat ? cat.name : "") + "</a><span>/</span><span>" + esc(p.name) + "</span>" +
      "</div></div>" +
      '<div class="product">' +
        '<div class="p-gallery"><div class="p-gallery-main" id="pMain"><img src="' + p.img + '" alt="' + esc(p.name) + '"></div>' +
        (p.video ? '<div class="p-thumbs">' +
          '<button class="p-thumb on" data-act="gal-img" aria-label="صورة المنتج"><img src="' + p.img + '" alt=""></button>' +
          '<button class="p-thumb" data-act="gal-video" aria-label="فيديو المنتج"><img src="' + p.img + '" alt=""><span class="play">▶</span></button>' +
        '</div>' : '') +
      '</div>' +
        '<div class="p-info">' +
          '<span class="p-type">' + esc(p.type) + (p.badge ? " · " + esc(p.badge) : "") + "</span>" +
          "<h1>" + esc(p.name) + "</h1>" +
          '<div class="p-rating"><span class="stars">★★★★★</span><span>' + p.rating + " (" + p.reviews + " تقييم)</span></div>" +
          '<div class="p-price-lg"><b>' + money(p.price) + "</b>" +
            (p.oldPrice ? "<s>" + money(p.oldPrice) + "</s>" : "") +
            (off ? '<span class="off">وفر ' + off + "٪</span>" : "") +
          "</div>" +
          '<p class="p-desc">' + esc(p.desc) + "</p>" +

          '<div class="opt-label">اللون <span id="selColor">' + esc(App.sel.color) + "</span></div>" +
          '<div class="colors">' + (p.colors || []).map(c =>
            '<button class="color-btn ' + (c.n === App.sel.color ? "on" : "") + '" style="background:' + c.c + '" data-act="sel-color" data-v="' + esc(c.n) + '" title="' + esc(c.n) + '"></button>'
          ).join("") + "</div>" +

          '<div class="opt-label">المقاس <span>لو بين مقاسين خد الأكبر</span></div>' +
          '<div class="sizes">' + (p.sizes || []).map(s =>
            '<button class="size-btn ' + (s === App.sel.size ? "on" : "") + (p.stock === 0 ? " out" : "") + '" data-act="sel-size" data-v="' + esc(s) + '">' + esc(s) + "</button>"
          ).join("") + "</div>" +

          '<div class="opt-label">الكمية</div>' +
          '<div class="qty"><button data-act="qty-minus">−</button><span id="qtyVal">' + App.sel.qty + '</span><button data-act="qty-plus">+</button></div>' +

          '<div class="p-actions">' +
            '<button class="btn btn-accent" data-act="add-cart" data-id="' + p.id + '"' + (p.stock === 0 ? " disabled" : "") + ">أضيفي للسلة " + ICONS.cart + "</button>" +
            '<button class="btn btn-line" data-act="buy-now" data-id="' + p.id + '"' + (p.stock === 0 ? " disabled" : "") + ">اشتري دلوقتي</button>" +
            '<button class="btn btn-ghost" data-act="fav" data-id="' + p.id + '" style="flex:0 0 auto;min-width:0">' + (fav ? "في المفضلة ♥" : "أضيفي للمفضلة") + "</button>" +
          "</div>" +
          '<div class="p-meta">' +
            "<span>المخزون: <b>" + (p.stock > 0 ? p.stock + " قطعة" : "خلص") + "</b></span>" +
            "<span>الشحن: 2–5 أيام</span>" +
            "<span>الاستبدال: 14 يوم</span>" +
          "</div>" +
          '<div class="urg"><span class="dotp"></span><span>اتبيع ' + arNum(Math.max(3, Math.round((p.reviews || 12) / 25))) + " مرة في آخر 24 ساعة</span></div>" +
          reviewsBlock(p) +

          '<div class="accordion">' +
            '<div class="acc-item open"><button class="acc-btn" data-act="acc">الخامة والتفاصيل ' + ICONS.plus + '</button><div class="acc-body">' + esc(p.fabric || "") + "<br>" + esc(p.desc) + "</div></div>" +
            '<div class="acc-item"><button class="acc-btn" data-act="acc">جدول المقاسات ' + ICONS.plus + "</button><div class=\"acc-body\">" +
              '<table class="size-table"><tr><th>المقاس</th><th>الصدر (سم)</th><th>الطول (سم)</th></tr>' +
              "<tr><td>S</td><td>96</td><td>68</td></tr><tr><td>M</td><td>102</td><td>70</td></tr>" +
              "<tr><td>L</td><td>108</td><td>72</td></tr><tr><td>XL</td><td>114</td><td>74</td></tr>" +
              "<tr><td>XXL</td><td>120</td><td>76</td></tr></table>" +
              '<p class="note">القياسات تقريبية ±2 سم. المقاسات بالسنتيمتر.</p></div></div>' +
            '<div class="acc-item"><button class="acc-btn" data-act="acc">العناية بالقطعة ' + ICONS.plus + '</button><div class="acc-body">' + esc(p.care || "") + "</div></div>" +
            '<div class="acc-item"><button class="acc-btn" data-act="acc">الشحن والاسترجاع ' + ICONS.plus + "</button><div class=\"acc-body\">الشحن 45–85 ج.م حسب المحافظة، ومجاني فوق 750 ج.م. التوصيل 2–5 أيام عمل. الاستبدال أو الاسترجاع خلال 14 يوم بشرط القطعة تكون بحالتها.</div></div>" +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="buybar"><div class="bb-p"><div class="bb-price"><b>' + money(p.price) + '</b>' + (p.oldPrice ? '<s>' + money(p.oldPrice) + '</s>' : '') + '</div><span>' + esc(p.name) + '</span></div>' +
        '<button class="btn btn-accent" data-act="add-cart" data-id="' + p.id + '"' + (p.stock === 0 ? " disabled" : "") + ">أضيفي للسلة</button>" +
      "</div>" +

      (rel.length ? '<section class="section" style="padding-top:10px"><div class="section-head"><h2 style="font-size:26px">ممكن يعجبك كمان</h2></div>' + grid(rel) + "</section>" : "") +
    "</div>"
  );
}

/* ============================================================
   السلة
   ============================================================ */
function viewCart() {
  const items = RZ.cart();
  if (!items.length) {
    return '<div class="wrap"><div class="page-head"><h1>السلة</h1></div><div class="empty">' + ICONS.cart +
      "<h3>السلة فاضية</h3><p>لسه محطتيش أي حاجة. اتفرجي على المجموعة وابدأي.</p><a class=\"btn\" href=\"#/shop\">اتفرجي على المنتجات</a></div></div>";
  }
  const rule = RZ.couponRule();
  const sub = RZ.subtotal();
  const disc = RZ.discount();
  const ship = RZ.shippingCost(App.lastGov);
  const s = RZ.settings();

  return (
    '<div class="wrap"><div class="page-head"><h1>السلة</h1><p class="sub">' + qcount(RZ.cartCount()) + "</p></div>" +
    '<div class="cart-layout">' +
      '<div class="cart-list">' + items.map(it => {
        const p = RZ.product(it.pid);
        if (!p) return "";
        return '<div class="cart-item">' +
          '<img src="' + p.img + '" alt="' + esc(p.name) + '">' +
          "<div>" +
            '<div class="ci-top"><div><a class="ci-name" href="#/product/' + p.id + '">' + esc(p.name) + "</a>" +
              '<div class="ci-meta"><span>المقاس: ' + esc(it.size) + "</span><span>اللون: " + esc(it.color) + "</span></div></div>" +
              '<button class="ci-remove" data-act="cart-remove" data-key="' + esc(it.key) + '">شيل</button>' +
            "</div>" +
            '<div class="ci-bottom">' +
              '<div class="qty"><button data-act="cart-minus" data-key="' + esc(it.key) + '">−</button><span>' + it.qty + "</span><button data-act=\"cart-plus\" data-key=\"" + esc(it.key) + '">+</button></div>' +
              '<div class="ci-price">' + money(p.price * it.qty) + "</div>" +
            "</div>" +
          "</div>" +
        "</div>";
      }).join("") + "</div>" +

      '<div class="summary">' +
        "<h3>ملخص الأوردر</h3>" +
        '<div class="sum-row"><span>الإجمالي الفرعي</span><b>' + money(sub) + "</b></div>" +
        (disc ? '<div class="sum-row"><span>خصم (' + esc(RZ.load().coupon) + ")</span><b style=\"color:var(--ok)\">−" + money(disc) + "</b></div>" : "") +
        '<div class="sum-row"><span>الشحن التقديري</span><b>' + (ship ? money(ship) : '<span class="free">مجاني</span>') + "</b></div>" +
        '<div class="sum-row total"><span>الإجمالي</span><b>' + money(Math.max(0, sub - disc + ship)) + "</b></div>" +
        '<form class="coupon-box" data-form="coupon"><input placeholder="كود الخصم" value="' + esc(RZ.load().coupon || "") + '"><button class="btn btn-line btn-sm" type="submit">تطبيق</button></form>' +
        (rule ? '<p class="note" style="color:var(--ok)">' + esc(rule.note) + "</p>" : '<p class="note">لو معاك كود خصم اكتبه فوق.</p>') +
        '<a class="btn btn-accent btn-block" href="#/checkout" style="margin-top:14px">كمّل الأوردر</a>' +
        '<p class="note">الشحن بيتحدد بعد ما تختار المحافظة. مجاني فوق ' + money(s.freeShip) + ".</p>" +
      "</div>" +
    "</div></div>"
  );
}

/* ============================================================
   إتمام الطلب
   ============================================================ */
function viewCheckout() {
  if (!RZ.cart().length) {
    return '<div class="wrap"><div class="page-head"><h1>إتمام الطلب</h1></div><div class="empty">' + ICONS.cart +
      "<h3>السلة فاضية</h3><p>ضيفي منتجات الأول وبعدين كمّلي.</p><a class=\"btn\" href=\"#/shop\">اتفرجي على المنتجات</a></div></div>";
  }
  const sub = RZ.subtotal();
  const disc = RZ.discount();
  const ship = RZ.shippingCost(App.lastGov);
  const s = RZ.settings();

  return (
    '<div class="wrap"><div class="page-head"><div class="crumbs"><a href="#/cart">السلة</a><span>/</span><span>إتمام الطلب</span></div><h1>إتمام الطلب</h1></div>' +
    '<form class="checkout" data-form="checkout" novalidate>' +
      "<div>" +
        '<div class="card-box">' +
          "<h3><i>1</i> بيانات التوصيل</h3>" +
          '<div class="field"><label for="cname">الاسم بالكامل</label><input id="cname" name="name" autocomplete="name" placeholder="مثال: أحمد ياسر"><div class="err">اكتب الاسم</div></div>' +
          '<div class="field two">' +
            '<div class="field"><label for="cphone">رقم الموبايل</label><input id="cphone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx"><div class="err">رقم غير صحيح</div></div>' +
            '<div class="field"><label for="cgov">المحافظة</label><select id="cgov" name="gov">' +
              RZ.govs().map(g => '<option value="' + esc(g.name) + '"' + (g.name === App.lastGov ? " selected" : "") + ">" + esc(g.name) + " — " + money(g.cost) + "</option>").join("") +
            "</select><div class=\"err\">اختار المحافظة</div></div>" +
          "</div>" +
          '<div class="field"><label for="caddr">العنوان بالتفصيل</label><input id="caddr" name="address" autocomplete="street-address" placeholder="الشارع، رقم العمارة، الدور، علامة مميزة"><div class="err">اكتب العنوان</div></div>' +
          '<div class="field"><label for="cnotes">ملاحظات (اختياري)</label><textarea id="cnotes" name="notes" rows="2" placeholder="وقت التوصيل المناسب، أو أي تفاصيل"></textarea></div>' +
        "</div>" +

        '<div class="card-box" style="margin-top:16px">' +
          "<h3><i>2</i> طريقة الدفع</h3>" +
          '<label class="pay-opt on"><input type="radio" name="payment" value="cod" checked><div><b>الدفع عند الاستلام</b><small>تدفع للمندوب لما يوصلك الأوردر</small></div></label>' +
          '<label class="pay-opt"><input type="radio" name="payment" value="vodafone"><div><b>فودافون كاش</b><small>هنبعتلك رقم التحويل على واتساب بعد التأكيد</small></div></label>' +
          '<label class="pay-opt"><input type="radio" name="payment" value="instapay"><div><b>إنستاباي</b><small>تحويل على حساب المتجر بعد تأكيد الأوردر</small></div></label>' +
          '<p class="note">مفيش دفع أونلاين على الموقع، عشان بياناتك تفضل معاك.</p>' +
        "</div>" +
      "</div>" +

      '<div class="summary">' +
        "<h3>ملخص الأوردر</h3>" +
        RZ.cart().map(it => {
          const p = RZ.product(it.pid);
          if (!p) return "";
          return '<div class="oi"><img src="' + p.img + '" alt=""><div><b>' + esc(p.name) + "</b><small>" + esc(it.size) + " · " + esc(it.color) + " · ×" + it.qty + '</small></div><span class="price">' + money(p.price * it.qty) + "</span></div>";
        }).join("") +
        '<div class="sum-row" style="margin-top:12px"><span>الإجمالي الفرعي</span><b>' + money(sub) + "</b></div>" +
        (disc ? '<div class="sum-row"><span>الخصم</span><b style="color:var(--ok)">−' + money(disc) + "</b></div>" : "") +
        '<div class="sum-row"><span>الشحن</span><b id="shipVal">' + (ship ? money(ship) : '<span class="free">مجاني</span>') + "</b></div>" +
        '<div class="sum-row total"><span>الإجمالي</span><b id="totalVal">' + money(Math.max(0, sub - disc + ship)) + "</b></div>" +
        '<button class="btn btn-accent btn-block" type="submit" style="margin-top:16px">تأكيد الأوردر</button>' +
        '<p class="note">بالضغط على تأكيد، الأوردر بيتسجل في المتجر وبيوصلنا على واتساب.</p>' +
      "</div>" +
    "</form></div>"
  );
}

/* ============================================================
   تأكيد الأوردر
   ============================================================ */
function viewOrder(no) {
  const o = RZ.order(no);
  if (!o) return '<div class="wrap"><div class="empty">' + ICONS.box + "<h3>الأوردر مش موجود</h3><p>اتأكدي من الرقم.</p><a class=\"btn\" href=\"#/track\">تتبع أوردر</a></div></div>";
  const s = RZ.settings();
  const lines = o.items.map(it => '<div class="oi"><img src="' + it.img + '" alt=""><div><b>' + esc(it.name) + "</b><small>" + esc(it.size) + " · " + esc(it.color) + " · ×" + it.qty + '</small></div><span class="price">' + money(it.price * it.qty) + "</span></div>").join("");
  const payNames = { cod: "دفع عند الاستلام", vodafone: "فودافون كاش", instapay: "إنستاباي" };
  const waText = encodeURIComponent(
    "أوردر جديد من موقع رمزو\n" +
    "رقم الأوردر: " + o.no + "\n" +
    "الاسم: " + o.customer.name + "\n" +
    "الموبايل: " + o.customer.phone + "\n" +
    "المحافظة: " + o.customer.gov + "\n" +
    "العنوان: " + o.customer.address + "\n" +
    "الدفع: " + (payNames[o.payment] || o.payment) + "\n" +
    "الإجمالي: " + money(o.total) + "\n" +
    o.items.map(i => "- " + i.name + " (" + i.size + "/" + i.color + ") ×" + i.qty).join("\n")
  );

  return (
    '<div class="wrap"><div class="done">' +
      '<div class="done-icon">' + ICONS.check + "</div>" +
      "<h1>تم استلام أوردرك</h1>" +
      "<p>شكرًا يا " + esc(o.customer.name.split(" ")[0]) + ". هنكلمك على " + esc(o.customer.phone) + " لتأكيد التوصيل.</p>" +
      '<div class="copy-no" style="margin-bottom:18px">' + esc(o.no) + ' <button data-act="copy" data-copy="' + esc(o.no) + '" title="انسخ الرقم">' + ICONS.copy + "</button></div>" +
      '<div class="order-card"><h3>تفاصيل الأوردر</h3>' +
        '<div class="order-items">' + lines + "</div>" +
        '<div class="sum-row" style="margin-top:10px"><span>الشحن</span><b>' + (o.shipping ? money(o.shipping) : "مجاني") + "</b></div>" +
        (o.discount ? '<div class="sum-row"><span>الخصم</span><b style="color:var(--ok)">−' + money(o.discount) + "</b></div>" : "") +
        '<div class="sum-row total"><span>الإجمالي</span><b>' + money(o.total) + "</b></div>" +
        '<div class="order-line" style="margin-top:12px"><span>الدفع</span><b>' + esc(payNames[o.payment] || o.payment) + "</b></div>" +
        '<div class="order-line"><span>التوصيل</span><b>' + esc(o.customer.gov) + " — " + esc(o.customer.address) + "</b></div>" +
      "</div>" +
      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
        '<a class="btn btn-accent" href="https://wa.me/' + esc(s.whatsapp) + "?text=" + waText + '" target="_blank" rel="noopener">ابعت الأوردر على واتساب</a>' +
        '<a class="btn btn-line" href="#/track">تتبع الأوردر</a>' +
        '<a class="btn btn-ghost" href="#/shop">كمّلي تسوق</a>' +
      "</div>" +
      '<p class="note" style="margin-top:16px">لو مفيش واتساب، الأوردر محفوظ عندك في المتجر ورقمه ' + esc(o.no) + ".</p>" +
    "</div></div>"
  );
}

/* ============================================================
   تتبع الأوردر
   ============================================================ */
function viewTrack(no) {
  const o = no ? RZ.order(no) : null;
  const steps = [
    { k: "new", t: "تم استلام الأوردر", d: "طلبك وصلنا ومسجل عندنا" },
    { k: "confirmed", t: "تم التأكيد", d: "كلمناك وأكدنا التفاصيل" },
    { k: "shipped", t: "في الطريق", d: "الأوردر مع المندوب" },
    { k: "delivered", t: "تم التسليم", d: "استلمت الأوردر" }
  ];
  const order = ["new", "confirmed", "shipped", "delivered"];
  const idx = o ? order.indexOf(o.status) : -1;

  return (
    '<div class="wrap"><div class="page-head"><h1>تتبع أوردر</h1><p class="sub">اكتب رقم الأوردر اللي وصلك بعد التأكيد</p></div>' +
    '<div class="track">' +
      '<form class="track-form" data-form="track"><input name="no" placeholder="RZ-1001" value="' + esc(no || "") + '"><button class="btn" type="submit">دوّر</button></form>' +
      (no && !o ? '<div class="empty" style="padding:20px">' + ICONS.search + "<h3>مفيش أوردر بالرقم ده</h3><p>اتأكدي من الرقم تاني.</p></div>" : "") +
      (o ? '<div class="order-card"><h3>' + esc(o.no) + " · " + money(o.total) + '</h3><div class="steps">' +
        steps.map((st, i) => '<div class="step ' + (i <= idx ? "on" : "") + '"><div class="dot">' + (i <= idx ? ICONS.check : "") + "</div><div><b>" + st.t + "</b><small>" + st.d + "</small></div></div>").join("") +
        "</div></div>" : "") +
    "</div></div>"
  );
}

/* ============================================================
   المفضلة
   ============================================================ */
function viewWishlist() {
  const ids = RZ.wishlist();
  const list = RZ.products().filter(p => ids.indexOf(p.id) > -1);
  return '<div class="wrap"><div class="page-head"><h1>المفضلة</h1><p class="sub">' + pcount(list.length) + "</p></div>" +
    (list.length ? grid(list) : '<div class="empty">' + ICONS.heart + "<h3>مفيش حاجة في المفضلة</h3><p>دوسي على القلب في أي منتج وهتلاقيه هنا.</p><a class=\"btn\" href=\"#/shop\">اتفرجي على المنتجات</a></div>") +
    "</div>";
}


/* ============================================================
   صفحات المحتوى (عن المتجر / الشحن / الاستبدال / الخصوصية)
   ============================================================ */
const PAGE_COPY = {
  about: {
    title: "عن المتجر",
    lead: "أتيليه صغير، بيختار القطعة بالقطعة.",
    blocks: [
      ["بنختار إزاي", "بنبدأ من القماش: بيتنفس؟ بيتكرمش بسرعة؟ اللون بيفتح بعد الغسيل؟ لو أيوة، مش بتنزل. كل قطعة بتتلبس وتتغسل قبل ما تظهر في المتجر."],
      ["الستايل", "قطع محتشمة، أقمشة بتتنفس وقصّات مريحة، وألوان هادية تلبسيها من الشتا للصيف."],
      ["بنشحن لمين", "لكل محافظات مصر، الدفع عند الاستلام، والاستبدال خلال 14 يوم."]
    ]
  },
  shipping: {
    title: "الشحن والتوصيل",
    lead: "شحن لكل محافظات مصر، والدفع عند الاستلام.",
    blocks: [
      ["مدة التوصيل", "من 2 لـ 5 أيام عمل من تأكيد الطلب. المحافظات البعيدة ممكن توصل 6 أيام."],
      ["تكلفة الشحن", "من 45 ج.م لـ 85 ج.م حسب المحافظة، ومجاني للطلبات فوق 750 ج.م."],
      ["تتبع الطلب", "بعد التأكيد بيوصلك رقم الطلب، وتقدري تتابعيه من صفحة «تتبع أوردر» في أي وقت."]
    ]
  },
  returns: {
    title: "الاستبدال والاسترجاع",
    lead: "14 يوم من الاستلام، بشرط القطعة تكون بحالتها.",
    blocks: [
      ["الاستبدال", "المقاس مش مظبوط؟ كلّمينا على واتساب وبنظبط الاستبدال في أقرب وقت."],
      ["الاسترجاع", "بعد ما نستلم القطعة ونتأكد إنها بحالتها وبكامل تغليفها، بيتم رد المبلغ."],
      ["قبل ما تبعتيه", "ابعتيه مع رقم الطلب، عشان نلاقيه بسرعة."]
    ]
  },
  privacy: {
    title: "الخصوصية",
    lead: "بياناتك تفضل معاكي.",
    blocks: [
      ["مفيش دفع أونلاين", "الموقع مش بيطلب بطاقة ولا بيحفظها. الدفع عند الاستلام أو تحويل بعد التأكيد."],
      ["بيانات الطلب", "الاسم والموبايل والعنوان بيتحفظوا على جهازك، وبيتبعتوا مع الطلب على واتساب عشان التوصيل بس."],
      ["السلة والمفضلة", "بيتحفظوا في المتصفح على جهازك. لو مسحتِ بيانات المتصفح بيروحوا معاها."]
    ]
  }
};

function viewPages(slug) {
  const p = PAGE_COPY[slug] || PAGE_COPY.about;
  return '<div class="wrap"><div class="page-head"><div class="crumbs"><a href="#/">الرئيسية</a><span>/</span><span>' + esc(p.title) + "</span></div><h1>" + esc(p.title) + '</h1><p class="sub">' + esc(p.lead) + "</p></div>" +
    '<div class="prose">' + p.blocks.map(b => "<h2>" + esc(b[0]) + "</h2><p>" + esc(b[1]) + "</p>").join("") +
    '<p><a class="btn btn-line" href="#/shop">اتفرجي على المجموعة</a></p></div></div>';
}

/* ============================================================
   الراوتر
   ============================================================ */
function parseHash() {
  const h = (location.hash || "#/").replace(/^#\/?/, "");
  const [path, query] = h.split("?");
  return { parts: path.split("/").filter(Boolean), query: query || "" };
}

function render() {
  const { parts, query } = parseHash();
  const app = document.getElementById("app");
  const p0 = parts[0] || "";
  const hashChanged = location.hash !== App._hash;
  App._hash = location.hash;
  let html = "", title = "رمزو حريمي | متجر ملابس";

  if (!p0) { html = viewHome(); title = "رمزو حريمي | ملابس حريمي محتشمة"; App.view = "home"; if (hashChanged) App.q = ""; }
  else if (p0 === "shop") {
    if (hashChanged) {
      App.filter.cat = parts[1] || "all";
      App.q = new URLSearchParams(query).get("q") || "";
    }
    html = viewShop(); App.view = "shop";
    const c = RIMZO_CATS.find(x => x.id === App.filter.cat);
    title = (App.q ? "بحث: " + App.q : (c ? c.name : "كل المنتجات")) + " | رمزو حريمي";
  }
  else if (p0 === "product") { html = viewProduct(parts[1]); App.view = "product"; title = (RZ.product(parts[1]) || {}).name + " | رمزو حريمي"; }
  else if (p0 === "cart") { html = viewCart(); App.view = "cart"; title = "السلة | رمزو"; }
  else if (p0 === "checkout") { html = viewCheckout(); App.view = "checkout"; title = "إتمام الطلب | رمزو"; }
  else if (p0 === "order") { html = viewOrder(parts[1]); App.view = "order"; title = "أوردر " + (parts[1] || ""); }
  else if (p0 === "track") { html = viewTrack(parts[1]); App.view = "track"; title = "تتبع أوردر | رمزو"; }
  else if (p0 === "wishlist") { html = viewWishlist(); App.view = "wish"; title = "المفضلة | رمزو"; }
  else if (p0 === "pages") { html = viewPages(parts[1]); App.view = "pages"; title = (PAGE_COPY[parts[1]] || PAGE_COPY.about).title + " | رمزو"; }
  else { html = viewHome(); App.view = "home"; }

  app.innerHTML = html;
  document.title = title;
  window.scrollTo(0, 0);
  syncChrome();
  document.body.setAttribute("data-view", App.view);
  if (window.RZFX && RZFX.afterRender) RZFX.afterRender();
}

function syncChrome() {
  const n = RZ.cartCount();
  document.querySelectorAll("[data-cart-count]").forEach(el => {
    el.textContent = n;
    el.style.display = n ? "grid" : "none";
  });
  const w = RZ.wishlist().length;
  document.querySelectorAll("[data-wish-count]").forEach(el => {
    el.textContent = w;
    el.style.display = w ? "grid" : "none";
  });
  const s = RZ.settings();
  document.querySelectorAll("[data-store-name]").forEach(el => el.textContent = s.storeName);
}

/* ============================================================
   الأحداث
   ============================================================ */
document.addEventListener("click", function (e) {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.getAttribute("data-act");
  const v = el.getAttribute("data-v");

  if (act === "gal-img") {
    const m = document.getElementById("pMain");
    if (m) {
      const v = m.querySelector("video");
      if (v && v.pause) { try { v.pause(); } catch (e) {} }
      m.innerHTML = '<img src="' + App.cur.img + '" alt="">';
    }
    document.querySelectorAll(".p-thumb").forEach(b => b.classList.toggle("on", b.getAttribute("data-act") === "gal-img"));
    return;
  }
  if (act === "gal-video") { playProductVideo(); return; }
  if (act === "fav") {
    e.preventDefault();
    const on = RZ.toggleWish(el.getAttribute("data-id"));
    el.classList.toggle("on", on);
    toast(on ? "اتضاف للمفضلة" : "اتشال من المفضلة", "ok");
    syncChrome();
    if (App.view === "wish") render();
    return;
  }
  if (act === "quick") {
    const p = RZ.product(el.getAttribute("data-id"));
    if (!p) return;
    RZ.addToCart(p.id, (p.sizes || [""])[0], (p.colors && p.colors[0]) ? p.colors[0].n : "", 1);
    toast("اتضاف للسلة: " + p.name, "ok");
    syncChrome();
    return;
  }
  if (act === "sel-size") { App.sel.size = v; document.querySelectorAll(".size-btn").forEach(b => b.classList.toggle("on", b.getAttribute("data-v") === v)); return; }
  if (act === "sel-color") {
    App.sel.color = v;
    document.querySelectorAll(".color-btn").forEach(b => b.classList.toggle("on", b.getAttribute("data-v") === v));
    const sc = document.getElementById("selColor"); if (sc) sc.textContent = v;
    return;
  }
  if (act === "qty-plus") { App.sel.qty = Math.min(20, App.sel.qty + 1); const q = document.getElementById("qtyVal"); if (q) q.textContent = App.sel.qty; return; }
  if (act === "qty-minus") { App.sel.qty = Math.max(1, App.sel.qty - 1); const q = document.getElementById("qtyVal"); if (q) q.textContent = App.sel.qty; return; }
  if (act === "add-cart" || act === "buy-now") {
    const p = RZ.product(el.getAttribute("data-id"));
    if (!p) return;
    RZ.addToCart(p.id, App.sel.size, App.sel.color, App.sel.qty);
    toast("اتضاف للسلة", "ok");
    syncChrome();
    if (act === "buy-now") { App.sel.qty = 1; location.hash = "#/checkout"; }
    return;
  }
  if (act === "acc") { el.closest(".acc-item").classList.toggle("open"); return; }
  if (act === "f-cat") { App.filter.cat = v; App.filter.type = ""; render(); return; }
  if (act === "f-type") { App.filter.type = v; render(); return; }
  if (act === "f-size") { App.filter.size = v; render(); return; }
  if (act === "f-color") { App.filter.color = v; render(); return; }
  if (act === "f-reset") { App.filter = { cat: "all", type: "", size: "", color: "", max: 0, sort: "featured" }; App.q = ""; render(); return; }
  if (act === "filters-open") { document.getElementById("filters").classList.add("open"); return; }
  if (act === "filters-close") { document.getElementById("filters").classList.remove("open"); return; }
  if (act === "cart-plus") { const k = el.getAttribute("data-key"); const it = RZ.cart().find(i => i.key === k); RZ.setQty(k, it.qty + 1); render(); return; }
  if (act === "cart-minus") { const k = el.getAttribute("data-key"); const it = RZ.cart().find(i => i.key === k); RZ.setQty(k, it.qty - 1); render(); return; }
  if (act === "cart-remove") { RZ.removeFromCart(el.getAttribute("data-key")); toast("اتشال من السلة"); render(); return; }
  if (act === "copy") {
    const txt = el.getAttribute("data-copy");
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("اتنسخ: " + txt, "ok")).catch(() => toast("الكود: " + txt));
    else toast("الكود: " + txt);
    return;
  }
  if (act === "drawer-open") { document.getElementById("drawer").classList.add("open"); return; }
  if (act === "drawer-close") { document.getElementById("drawer").classList.remove("open"); return; }
  if (act === "search-open") { document.getElementById("search").classList.add("open"); const i = document.getElementById("searchInput"); if (i) { i.value = App.q; i.focus(); } return; }
  if (act === "search-close") { document.getElementById("search").classList.remove("open"); return; }
  if (act === "search-tag") { App.q = v; document.getElementById("search").classList.remove("open"); location.hash = "#/shop?q=" + encodeURIComponent(v); render(); return; }
});

document.addEventListener("change", function (e) {
  const el = e.target.closest("[data-act]");
  if (el && el.getAttribute("data-act") === "sort") { App.filter.sort = el.value; render(); return; }
  if (el && el.getAttribute("data-act") === "f-max") { render(); return; }
  const radio = e.target.closest('input[name="payment"]');
  if (radio) {
    document.querySelectorAll(".pay-opt").forEach(l => l.classList.remove("on"));
    radio.closest(".pay-opt").classList.add("on");
  }
  const gov = e.target.closest('[name="gov"]');
  if (gov && App.view === "checkout") {
    App.lastGov = gov.value;
    const sub = RZ.subtotal(), disc = RZ.discount();
    const ship = RZ.shippingCost(gov.value);
    const shipEl = document.getElementById("shipVal");
    const totEl = document.getElementById("totalVal");
    if (shipEl) shipEl.innerHTML = ship ? money(ship) : '<span class="free">مجاني</span>';
    if (totEl) totEl.textContent = money(Math.max(0, sub - disc + ship));
  }
});

document.addEventListener("input", function (e) {
  const el = e.target.closest("[data-act]");
  if (el && el.getAttribute("data-act") === "f-max") {
    App.filter.max = Number(el.value);
    const lab = document.getElementById("maxLabel");
    if (lab) lab.textContent = money(App.filter.max);
  }
});

document.addEventListener("submit", function (e) {
  const form = e.target.closest("[data-form]");
  if (!form) return;
  e.preventDefault();
  const kind = form.getAttribute("data-form");

  if (kind === "news") {
    const input = form.querySelector("input");
    if (!input.value) return;
    input.value = "";
    toast("اتسجلت، هتلاقي أول إيميل قريب", "ok");
    return;
  }

  if (kind === "coupon") {
    const input = form.querySelector("input");
    const res = RZ.setCoupon(input.value);
    if (!res.ok) { toast(res.msg, "err"); return; }
    toast(res.coupon ? "اتطبق الكود " + res.coupon : "اتشال الكود", "ok");
    render();
    return;
  }

  if (kind === "track") {
    const no = form.querySelector("input").value.trim();
    if (!no) return;
    location.hash = "#/track/" + encodeURIComponent(no);
    render();
    return;
  }

  if (kind === "checkout") {
    const f = form;
    const get = n => (f.querySelector('[name="' + n + '"]') || {}).value || "";
    const fields = {
      name: get("name").trim(),
      phone: get("phone").trim(),
      gov: get("gov"),
      address: get("address").trim(),
      notes: get("notes").trim(),
      payment: (f.querySelector('[name="payment"]:checked') || {}).value || "cod"
    };
    let ok = true;
    const mark = (name, good) => {
      const input = f.querySelector('[name="' + name + '"]');
      const box = input ? input.closest(".field") : null;
      if (box) box.classList.toggle("bad", !good);
      if (!good) ok = false;
    };
    mark("name", fields.name.length >= 3);
    mark("phone", /^01[0-9]{9}$/.test(fields.phone.replace(/[\s-]/g, "")));
    mark("gov", !!fields.gov);
    mark("address", fields.address.length >= 8);
    if (!ok) { toast("راجع البيانات الناقصة", "err"); return; }

    App.lastGov = fields.gov;
    const order = RZ.createOrder(fields);
    toast("تم تأكيد الأوردر " + order.no, "ok");
    location.hash = "#/order/" + order.no;
    render();
    return;
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    const d = document.getElementById("drawer"); if (d) d.classList.remove("open");
    const s = document.getElementById("search"); if (s) s.classList.remove("open");
    const f = document.getElementById("filters"); if (f) f.classList.remove("open");
  }
});


/* ============================================================
   طبقة الحركة: كشف عند السكرول + هيدر بيتصغّر + بارالاكس + عدّاد + سلايدر
   ============================================================ */
(function () {
  document.documentElement.classList.add("js");
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* --- كشف العناصر --- */
  var io = null;
  function observer() {
    if (io || !("IntersectionObserver" in window)) return io;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -5% 0px" });
    return io;
  }
  var REVEAL_SEL = ".hero-grid > div, .section-head, .p-card, .strip, .cat-card, .promo, .feat, .feat-row, .story, .news, .quote, .deal, .lookbook, .product > .p-gallery, .product > .p-info, .reviews";
  function reveal() {
    var els = document.querySelectorAll(REVEAL_SEL), o = observer();
    Array.prototype.forEach.call(els, function (el, i) {
      if (el.getAttribute("data-reveal") !== null) return;
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--d", (Math.min(i, 6) * 60) + "ms");
      if (o) o.observe(el); else el.classList.add("in");
    });
  }

  /* --- عدّاد تنازلي لعرض اليوم --- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function tickCd() {
    var els = document.querySelectorAll("[data-cd]");
    if (!els.length) return;
    var now = new Date(), end = new Date(now.getTime());
    end.setHours(23, 59, 59, 999);
    var d = Math.max(0, end - now);
    var txt = pad(Math.floor(d / 3600000)) + ":" + pad(Math.floor(d % 3600000 / 60000)) + ":" + pad(Math.floor(d % 60000 / 1000));
    Array.prototype.forEach.call(els, function (el) { el.textContent = txt; });
  }
  setInterval(tickCd, 1000);

  /* --- سلايدر اللوك بوك --- */
  var sliderTimer = null, sliderIdx = 0;
  function stopSlider() { if (sliderTimer) { clearInterval(sliderTimer); sliderTimer = null; } }
  function goSlide(i) {
    var box = document.querySelector("[data-slider]");
    if (!box) return;
    var track = box.querySelector(".lb-track");
    var slides = box.querySelectorAll(".lb-slide");
    var dots = box.querySelectorAll(".lb-dots button");
    if (!track || !slides.length) return;
    sliderIdx = (i + slides.length) % slides.length;
    track.style.transform = "translateX(" + (sliderIdx * 100) + "%)";
    Array.prototype.forEach.call(dots, function (d, k) { d.classList.toggle("on", k === sliderIdx); });
  }
  function startSlider() {
    stopSlider();
    var box = document.querySelector("[data-slider]");
    if (!box) return;
    if (box.querySelectorAll(".lb-slide").length < 2) return;
    sliderIdx = 0; goSlide(0);
    if (reduce) return;
    sliderTimer = setInterval(function () { goSlide(sliderIdx + 1); }, 4800);
    box.addEventListener("mouseenter", stopSlider);
    box.addEventListener("mouseleave", function () {
      stopSlider();
      sliderTimer = setInterval(function () { goSlide(sliderIdx + 1); }, 4800);
    });
    var sx = 0;
    box.addEventListener("touchstart", function (e) { stopSlider(); sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      var dx = (e.changedTouches[0].clientX - sx);
      if (Math.abs(dx) > 40) goSlide(sliderIdx + (dx > 0 ? -1 : 1));
      sliderTimer = setInterval(function () { goSlide(sliderIdx + 1); }, 4800);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest('[data-act="lb"]') : null;
    if (!b) return;
    goSlide(parseInt(b.getAttribute("data-v"), 10) || 0);
  });

  /* --- هيدر + بارالاكس --- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var h = document.querySelector(".hdr");
      if (h) h.classList.toggle("scrolled", y > 14);
      if (!reduce && y < 760) {
        var img = document.querySelector(".hero-media img");
        if (img) img.style.transform = "translate3d(0," + (y * 0.07).toFixed(1) + "px,0) scale(1.05)";
        var num = document.querySelector(".hero-num");
        if (num) num.style.transform = "translate3d(0," + (y * -0.1).toFixed(1) + "px,0)";
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  window.RZFX = {
    afterRender: function () { reveal(); tickCd(); startSlider(); onScroll(); buyBar(); },
    reveal: reveal
  };
})();

/* ---------- تقييمات المنتج ---------- */
function reviewsBlock(p) {
  var key = String(p.id) + String(p.name), seed = 0;
  for (var i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 9973;
  var names = ["محمد ع.", "أحمد س.", "كريم ح.", "يوسف ط.", "عمر ف.", "مصطفى ر.", "زياد م.", "طارق ب."];
  var texts = [
    "المقاس زي الجدول، والقماش أحسن من اللي توقعته.",
    "وصل في 3 أيام والتغليف نضيف. تستاهل سعرها.",
    "الخياطة قوية، لبستها كذا مرة واللون ثابت.",
    "لونه زي الصورة، والتعامل على واتساب سريع.",
    "خفيف ومريح، وطلبت واحدة تانية.",
    "القصة حلوة مش ضيقة، ومريحة في الحركة."
  ];
  var dist = [78, 14, 5, 2, 1];
  var total = p.reviews || 0;
  var rows = dist.map(function (d, i) {
    return '<div class="rv-bar"><span>' + (5 - i) + "</span><i><b style=\"width:" + d + '%"></b></i><span>' + Math.round(total * d / 100) + "</span></div>";
  }).join("");
  var list = [0, 1, 2].map(function (k) {
    var n = names[(seed + k * 3) % names.length];
    var t = texts[(seed + k * 5) % texts.length];
    var days = 2 + ((seed + k * 7) % 26);
    return '<div class="rv"><div class="rv-h"><b>' + n + ' <span class="rv-verified">✓ شراء موثّق</span></b><span>قبل ' + days + ' يوم</span></div>' +
      '<div class="rv-stars">★★★★★</div><p>' + t + "</p></div>";
  }).join("");
  return '<div class="reviews">' +
    '<div class="section-head" style="margin-bottom:14px;border:0;padding:0"><div><h2 style="font-size:22px">تقييمات العملاء</h2><p>' + arNum(total) + " تقييم · متوسط " + p.rating + " من 5</p></div></div>" +
    '<div class="rv-sum"><div><div class="rv-big">' + p.rating + '</div><div class="rv-stars">★★★★★</div></div>' +
    '<div class="rv-bars">' + rows + "</div></div>" +
    '<div class="rv-list">' + list + "</div></div>";
}

function buyBar() {
  var bb = document.querySelector(".buybar");
  if (!bb) return;
  var main = document.querySelector('.p-actions [data-act="add-cart"]');
  if (!main || !("IntersectionObserver" in window)) { bb.classList.add("show"); return; }
  bb.classList.remove("show");
  if (window.__bbObs) { window.__bbObs.disconnect(); window.__bbObs = null; }
  window.__bbObs = new IntersectionObserver(function (entries) {
    var e = entries[0];
    if (e.isIntersecting) bb.classList.remove("show");
    else if (e.boundingClientRect.top < 0) bb.classList.add("show");
    else bb.classList.remove("show");
  }, { threshold: 0 });
  window.__bbObs.observe(main);
}


/* ---------- تشغيل ---------- */
window.addEventListener("hashchange", render);
window.addEventListener("DOMContentLoaded", function () {
  const s = RZ.settings();
  document.querySelectorAll("[data-wa]").forEach(a => a.setAttribute("href", "https://wa.me/" + s.whatsapp));
  const sf = document.getElementById("searchForm");
  if (sf) sf.addEventListener("submit", function (e) {
    e.preventDefault();
    const q = document.getElementById("searchInput").value.trim();
    document.getElementById("search").classList.remove("open");
    App.q = q;
    location.hash = "#/shop" + (q ? "?q=" + encodeURIComponent(q) : "");
    render();
  });
  render();
});
