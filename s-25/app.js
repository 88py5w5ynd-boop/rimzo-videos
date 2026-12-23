/* ============================================================
   سنة أولى — سكربت الصفحة
   عدّل التواريخ والصور من هنا بس.
   ============================================================ */

/* التاريخ اللي بدأت منه الحكاية (٢٥ ديسمبر ٢٠٢٥، الساعة ١٢ بالليل بتوقيت مصر) */
const START = new Date('2025-12-25T00:00:00+02:00');

/* نفس اليوم بعد سنة بالظبط */
const FIRST_YEAR = new Date('2026-12-25T00:00:00+02:00');

/* ذكريات السنة: غيّر الصور من فولدر photos/ أو حط لينك صورة في src */
const MEMORIES = [
  { src: 'photos/r01.jpg' },  /* بوسة في الشارع بالليل (أبيض وأسود) */
  { src: 'photos/r02.jpg' },  /* حضن في الغروب تحت الهلال */
  { src: 'photos/r03.jpg' },  /* كولاج ٣ لقطات رومانسية */
  { src: 'photos/r04.jpg' },  /* حضن على البحر */
  { src: 'photos/r05.jpg' },  /* I LOVE YOU ALWAYS على الأرض */
  { src: 'photos/r06.jpg' },  /* بوسة في المكتبة */
  { src: 'photos/r07.jpg' },  /* رسمة: بوسة على الخد */
  { src: 'photos/r08.jpg' },  /* حضن في ميّة البحر */
  { src: 'photos/r09.jpg' },  /* ولد وبنت ماسكين إيدين */
  { src: 'photos/r10.jpg' }   /* ضوء شباك ووردة */
];

const FINAL_LINE = 'سنة أولى… وعقبال ما نعدّ السنين كلها';

/* ============================================================
   نجوم الخلفية
   ============================================================ */
(function stars() {
  const box = document.getElementById('stars');
  if (!box) return;
  const count = window.innerWidth < 640 ? 70 : 120;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    const size = Math.random() * 2 + 1;
    s.className = 'star' + (Math.random() > 0.72 ? ' star--gold' : '');
    s.style.width = size.toFixed(2) + 'px';
    s.style.height = size.toFixed(2) + 'px';
    s.style.left = (Math.random() * 100).toFixed(2) + '%';
    s.style.top = (Math.random() * 100).toFixed(2) + '%';
    s.style.animationDelay = (Math.random() * 4.5).toFixed(2) + 's';
    s.style.animationDuration = (3.2 + Math.random() * 3).toFixed(2) + 's';
    frag.appendChild(s);
  }
  box.appendChild(frag);
})();

/* ============================================================
   العدّاد
   ============================================================ */
(function counter() {
  const big = document.getElementById('daysBig');
  const cD = document.getElementById('cD');
  const cH = document.getElementById('cH');
  const cM = document.getElementById('cM');
  const cS = document.getElementById('cS');
  const note = document.getElementById('note');
  if (!big || !cD) return;

  const pad = (n) => (n < 10 ? '0' + n : String(n));

  function arabicNumber(n) {
    return String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  }

  function arDate(d) {
    const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    return arabicNumber(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + arabicNumber(d.getFullYear());
  }

  function tick() {
    const now = Date.now();
    let diff = now - START.getTime();
    const before = now < FIRST_YEAR.getTime();

    if (diff < 0) diff = 0;

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor(diff / 3600000) % 24;
    const mins = Math.floor(diff / 60000) % 60;
    const secs = Math.floor(diff / 1000) % 60;

    big.textContent = String(days);
    cD.textContent = pad(days);
    cH.textContent = pad(hours);
    cM.textContent = pad(mins);
    cS.textContent = pad(secs);

    if (before) {
      const left = FIRST_YEAR.getTime() - now;
      const ld = Math.floor(left / 86400000);
      const lh = Math.floor(left / 3600000) % 24;
      const lm = Math.floor(left / 60000) % 60;
      const num = (v) => '<span class="n">' + arabicNumber(v) + '</span>';
      let html;
      if (ld > 0) {
        html = 'فاضل ' + num(ld) + (ld === 1 ? ' يوم و' : ' أيام و') + num(lh) + (lh === 1 ? ' ساعة' : ' ساعات') + ' على سنة كاملة';
      } else if (lh > 0) {
        html = 'فاضل ' + num(lh) + (lh === 1 ? ' ساعة و' : ' ساعات و') + num(lm) + ' دقيقة على سنة كاملة';
      } else {
        html = 'فاضل ' + num(lm) + ' دقيقة على سنة كاملة';
      }
      note.innerHTML = html;
    } else {
      note.textContent = 'من ' + arDate(START) + '، وإحنا مع بعض';
    }
  }

  tick();
  setInterval(tick, 1000);
})();

/* ============================================================
   ظهور العناصر مع السكرول
   ============================================================ */
(function reveals() {
  const items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  const show = (el) => el.classList.add('is-in');

  if (!('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          show(e.target);
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px -6% 0px' }
  );
  items.forEach((el) => io.observe(el));

  /* شبكة أمان: أي عنصر دخل الشاشة أو عدّاها يظهر، حتى لو المستخدم وقف في نص الصفحة
     أو قفز بلينك (hash) أو المتصفح ماسمعش الإيفنت */
  let raf = 0;
  function sweep() {
    raf = 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      if (el.classList.contains('is-in')) continue;
      const r = el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) continue;
      if (r.top < vh - 24) {
        show(el);
        io.unobserve(el);
      }
    }
  }
  function queue() {
    if (!raf) raf = requestAnimationFrame(sweep);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('orientationchange', queue);
  window.addEventListener('load', queue);
  queue();
  window.setTimeout(queue, 700);
  window.setTimeout(queue, 1800);
})();

/* ============================================================
   الجواب
   ============================================================ */
(function letter() {
  const env = document.getElementById('env');
  const paper = document.getElementById('paper');
  const hint = document.getElementById('envHint');
  if (!env || !paper) return;
  let opened = false;

  function open() {
    if (opened) return;
    opened = true;
    env.classList.add('is-open');
    if (hint) hint.classList.add('is-gone');
    window.setTimeout(() => {
      env.classList.add('is-gone');
      paper.hidden = false;
      requestAnimationFrame(() => paper.classList.add('is-in'));
    }, 560);
  }

  env.addEventListener('click', open);
  env.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
})();

/* ============================================================
   ذكريات السنة
   ============================================================ */
(function memories() {
  const rail = document.getElementById('rail');
  if (!rail) return;

  const heart =
    '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.3">' +
    '<path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.65-7 9-7 9z"/></svg>';

  MEMORIES.forEach((m, i) => {
    const card = document.createElement('figure');
    card.className = 'card';
    card.style.margin = '0';
    card.style.setProperty('--i', i);

    const peg = document.createElement('span');
    peg.className = 'card__peg';

    const photo = document.createElement('div');
    photo.className = 'card__photo';

    const ph = document.createElement('div');
    ph.className = 'card__ph';
    ph.innerHTML = heart + '<span>صورة لسه فاضية</span>';
    photo.appendChild(ph);

    if (m.src) {
      const img = document.createElement('img');
      img.src = m.src;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('load', () => {
        ph.remove();
      });
      img.addEventListener('error', () => {
        img.remove();
      });
      photo.appendChild(img);
    }

    const mark = document.createElement('figcaption');
    mark.className = 'card__mark';
    mark.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M12 21s-8.5-5.4-8.5-11A4.9 4.9 0 0 1 12 6.9 4.9 4.9 0 0 1 20.5 10c0 5.6-8.5 11-8.5 11z"/></svg>';

    card.appendChild(peg);
    card.appendChild(photo);
    card.appendChild(mark);
    rail.appendChild(card);
  });
})();

/* ============================================================
   دخول البولارويدات واحد ورا التاني
   ============================================================ */
(function railReveal() {
  const rail = document.getElementById('rail');
  if (!rail) return;
  if (!('IntersectionObserver' in window)) {
    rail.classList.add('is-in');
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          rail.classList.add('is-in');
          io.disconnect();
        }
      });
    },
    { threshold: 0.04 }
  );
  io.observe(rail);
  window.addEventListener('scroll', () => {
    if (rail.classList.contains('is-in')) return;
    const r = rail.getBoundingClientRect();
    if (r.top < (window.innerHeight || 0) - 40) rail.classList.add('is-in');
  }, { passive: true });
})();

/* ============================================================
   آخر حاجة: زرار «فكر» بيهرب
   ============================================================ */
(function lastThing() {
  const yes = document.getElementById('yes');
  const think = document.getElementById('think');
  const msg = document.getElementById('lastMsg');
  const final = document.getElementById('final');
  const typeEl = document.getElementById('type');
  if (!yes || !think) return;

  let dodges = 0;
  const lines = ['مش لاقيه', 'جرّب تاني', 'مش هينفع', 'خلاص، الزرار استقال'];

  function dodge(e) {
    if (e && e.cancelable) e.preventDefault();
    if (dodges >= 3) return;
    dodges++;

    if (dodges >= 4) return;

    if (dodges === 4) {
      think.classList.add('is-gone');
      msg.textContent = lines[3];
      return;
    }

    const dx = (Math.random() * 90 + 30) * (Math.random() > 0.5 ? 1 : -1);
    const dy = (Math.random() * 34 + 10) * (Math.random() > 0.5 ? 1 : -1);
    think.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px)';
    msg.textContent = lines[dodges - 1];

    if (dodges === 3) {
      window.setTimeout(() => {
        think.classList.add('is-gone');
        msg.textContent = lines[3];
      }, 700);
    }
  }

  think.addEventListener('mouseenter', dodge);
  think.addEventListener('touchstart', dodge, { passive: false });
  think.addEventListener('click', dodge);
  think.addEventListener('focus', dodge);

  yes.addEventListener('click', () => {
    msg.textContent = 'أحسن قرار في السنة.';
    if (final) {
      final.hidden = false;
      final.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(typewrite, 700);
      burst(1);
    }
  });

  /* الآلة الكاتبة */
  let typed = false;
  function typewrite() {
    if (typed || !typeEl) return;
    typed = true;
    let i = 0;
    (function step() {
      typeEl.textContent = FINAL_LINE.slice(0, i);
      i++;
      if (i <= FINAL_LINE.length) {
        window.setTimeout(step, 55);
      } else {
        typeEl.classList.add('is-done');
      }
    })();
  }
})();

/* ============================================================
   كونفيتي
   ============================================================ */
let burst;
(function confetti() {
  const canvas = document.getElementById('confetti');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let parts = [];
  let raf = null;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const colors = ['#e3c07a', '#f0d49a', '#f6efe1', '#b3123c', '#d8b067'];

  burst = function burst(intensity) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const w = window.innerWidth;
    const n = Math.round(90 * (intensity || 1));
    for (let i = 0; i < n; i++) {
      parts.push({
        x: w * (0.15 + Math.random() * 0.7),
        y: window.innerHeight * (0.12 + Math.random() * 0.12),
        vx: (Math.random() - 0.5) * 2.2,
        vy: Math.random() * 1.6 + 0.4,
        w: 3 + Math.random() * 5,
        h: 4 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.16,
        c: colors[(Math.random() * colors.length) | 0],
        life: 0,
        ttl: 150 + Math.random() * 110
      });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  };

  function frame() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    parts = parts.filter((p) => p.life < p.ttl && p.y < window.innerHeight + 40);
    parts.forEach((p) => {
      p.life++;
      p.vy += 0.012;
      p.vx *= 0.995;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (parts.length) {
      raf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      raf = null;
    }
  }

  /* أول ما قسم التهنئة يبان */
  const wish = document.getElementById('wish');
  if (wish && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            burst(1);
            io.disconnect();
          }
        });
      },
      { threshold: 0.5 }
    );
    io.observe(wish);
  }
})();
