import { initScene, setMoonDay, pulseGlow } from './scene3d.js';

const D = window.IMS;
const TZ = 'Africa/Cairo';
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (s) => String(s).replace(/[0-9]/g, (d) => AR[+d]);
const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const $ = (id) => document.getElementById(id);

/* ---------- الوقت في القاهرة ---------- */
const FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, hour12: false,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit'
});
function tzParts(d) {
  const p = {};
  for (const x of FMT.formatToParts(d)) p[x.type] = x.value;
  if (p.hour === '24') p.hour = '00';
  return p;
}
function tzOffsetMs(d) {
  const p = tzParts(d);
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUTC - Math.floor(d.getTime() / 1000) * 1000;
}
function instant(dateStr, hhmm) {
  const [Y, M, Dd] = dateStr.split('-').map(Number);
  const [h, m] = hhmm.split(':').map(Number);
  let t = Date.UTC(Y, M - 1, Dd, h, m, 0);
  for (let i = 0; i < 3; i++) {
    const off = tzOffsetMs(new Date(t));
    const nt = Date.UTC(Y, M - 1, Dd, h, m, 0) - off;
    if (nt === t) break;
    t = nt;
  }
  return new Date(t);
}
function todayISO() {
  const p = tzParts(new Date());
  return `${p.year}-${p.month}-${p.day}`;
}
const CLOCK = new Intl.DateTimeFormat('ar-EG-u-nu-arab', {
  timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true
});

/* ---------- تنسيق ---------- */
function fmt12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const p = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ar(h12)}:${ar(pad(m))} ${p}`;
}
function dateLong(day) {
  const [, m, d] = day.date.split('-').map(Number);
  return `${day.wdAr} ${ar(d)} ${MONTHS[m - 1]} ٢٠٢٧`;
}
function dateShort(day) {
  const [, m, d] = day.date.split('-').map(Number);
  return `${ar(d)} ${MONTHS[m - 1]}`;
}
function durText(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${ar(h)} ساعة و${ar(m)} دقيقة`;
  return `${ar(m)} دقيقة`;
}

/* ---------- الحالة ---------- */
const days = D.days;
const total = days.length;
const todayIdx = days.findIndex((d) => d.date === todayISO());
let sel = todayIdx >= 0 ? todayIdx : 0;
const isToday = () => sel === todayIdx;

const PRAYERS = [
  { k: 'imsak', n: 'الإمساك' },
  { k: 'fajr', n: 'الفجر' },
  { k: 'sunrise', n: 'الشروق' },
  { k: 'dhuhr', n: 'الظهر' },
  { k: 'asr', n: 'العصر' },
  { k: 'maghrib', n: 'المغرب' },
  { k: 'isha', n: 'العشاء' }
];

/* ---------- بناء العناصر ---------- */
function buildTimes() {
  const ul = $('timesList');
  ul.innerHTML = PRAYERS.map((p) => `
    <li class="time" data-k="${p.k}" data-id="t-${p.k}">
      <span class="time-k">${p.n}${p.k === 'maghrib' ? ' · الإفطار' : ''}</span>
      <span class="time-v" id="v-${p.k}">—</span>
    </li>`).join('');
}

function buildGrid() {
  const g = $('dayGrid');
  g.innerHTML = days.map((d, i) => {
    const cls = [i === todayIdx ? 'today' : '', d.extra ? 'extra' : ''].join(' ').trim();
    const title = d.extra ? 'احتياطي لو الشهر كمّل ٣٠ يوم' : `يوم ${ar(d.d)} — ${dateShort(d)}`;
    return `<button type="button" data-i="${i}" class="${cls}" title="${title}" aria-label="${title}">${ar(d.d)}</button>`;
  }).join('');
}

function buildTable() {
  const tb = document.querySelector('#fullTable tbody');
  tb.innerHTML = days.map((d, i) => `
    <tr data-i="${i}" class="${i === todayIdx ? 'today' : ''} ${d.extra ? 'extra' : ''}">
      <td>${ar(d.d)}${d.extra ? '*' : ''}</td>
      <td>${dateShort(d)}</td>
      <td>${d.wdAr}</td>
      <td>${fmt12(d.imsak)}</td>
      <td>${fmt12(d.fajr)}</td>
      <td>${fmt12(d.sunrise)}</td>
      <td>${fmt12(d.dhuhr)}</td>
      <td>${fmt12(d.asr)}</td>
      <td><b>${fmt12(d.maghrib)}</b></td>
      <td>${fmt12(d.isha)}</td>
    </tr>`).join('');
}

/* ---------- الرسم ---------- */
function renderDay() {
  const day = days[sel];
  const h = D.hadith[sel % D.hadith.length];

  const title = $('heroTitle');
  const first = days[0];
  if (todayISO() < first.date) {
    const dd = Math.round((instant(first.date, first.imsak) - Date.now()) / 86400000);
    title.innerHTML = `باقي <b>${ar(dd)}</b> يوم على رمضان`;
  } else if (isToday()) {
    title.innerHTML = `اليوم <b>${ar(day.d)}</b> من رمضان`;
  } else {
    title.innerHTML = `يوم <b>${ar(day.d)}</b> من رمضان`;
  }
  $('heroDate').textContent = dateLong(day);
  $('selDayTxt').textContent = `اليوم ${ar(day.d)}`;
  $('hadithText').textContent = `«${h.t}»`;
  $('hadithRef').textContent = h.r;

  PRAYERS.forEach((p) => {
    $('v-' + p.k).innerHTML = fmt12(day[p.k]).replace(/\s(ص|م)$/, ' <small>$1</small>');
  });

  document.querySelectorAll('#dayGrid button').forEach((b) => {
    const i = +b.dataset.i;
    b.classList.toggle('sel', i === sel);
  });
  document.querySelectorAll('#fullTable tbody tr').forEach((tr) => {
    tr.classList.toggle('sel', +tr.dataset.i === sel);
  });

  setMoonDay(sel, total);
  updateShare();
  tick(true);
}

function updateShare() {
  const day = days[sel];
  const lines = [
    `🌙 إمساكية رمضان ١٤٤٨ — ${D.cityFull || D.city}`,
    `اليوم ${ar(day.d)} · ${dateLong(day)}`,
    '',
    `الإمساك: ${fmt12(day.imsak)}`,
    `الفجر: ${fmt12(day.fajr)}`,
    `الشروق: ${fmt12(day.sunrise)}`,
    `الظهر: ${fmt12(day.dhuhr)}`,
    `العصر: ${fmt12(day.asr)}`,
    `المغرب (الإفطار): ${fmt12(day.maghrib)}`,
    `العشاء: ${fmt12(day.isha)}`,
    '',
    `«${D.hadith[sel % D.hadith.length].t}»`,
    D.hadith[sel % D.hadith.length].r,
    '',
    `من إمساكية رمضان ١٤٤٨: ${location.href.split('#')[0]}`
  ];
  const txt = lines.join('\n');
  $('waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
  $('waBtn').dataset.text = txt;
}

/* ---------- العدّاد ---------- */
function setClock(parts) {
  const el = $('cdClock');
  const b = el.querySelectorAll('b');
  for (let i = 0; i < 3; i++) {
    const v = parts[i];
    if (b[i].textContent !== v) b[i].textContent = v;
  }
}

function tick(force) {
  const day = days[sel];
  const now = new Date();
  const first = days[0];
  const last = days[days.length - 1];
  const start = instant(first.date, first.imsak);
  const end = instant(last.date, last.maghrib);

  $('clock').textContent = CLOCK.format(now);

  const imsak = instant(day.date, day.imsak);
  const fajr = instant(day.date, day.fajr);
  const maghrib = instant(day.date, day.maghrib);

  let label = '', sub = '', target = null, mode = 'hms';

  if (now < start) {
    target = start;
    label = 'باقي على رمضان';
    sub = `أول يوم صيام ${dateLong(first)}`;
    mode = 'dhm';
  } else if (isToday()) {
    if (now < imsak) {
      target = imsak;
      label = 'باقي على الإمساك';
      sub = `الإمساك ${fmt12(day.imsak)} · الفجر ${fmt12(day.fajr)}`;
    } else if (now < maghrib) {
      target = maghrib;
      label = 'باقي على الإفطار';
      sub = `المغرب ${fmt12(day.maghrib)}`;
    } else {
      const next = sel + 1 < total ? instant(days[sel + 1].date, days[sel + 1].fajr) : null;
      if (next) {
        target = next;
        label = 'باقي على فجر بكرة';
        sub = `فجر يوم ${ar(days[sel + 1].d)} — ${fmt12(days[sel + 1].fajr)}`;
      } else {
        label = 'خلص رمضان';
        sub = 'كل سنة وأنت طيب';
      }
    }
  } else if (now > end) {
    label = 'خلص رمضان ١٤٤٨';
    sub = 'كل سنة وأنت طيب';
  } else if (instant(day.date, '00:00') > now) {
    target = maghrib;
    label = `باقي على إفطار اليوم ${ar(day.d)}`;
    sub = `${dateLong(day)} · المغرب ${fmt12(day.maghrib)}`;
    mode = 'dhm';
  } else {
    label = `إفطار اليوم ${ar(day.d)} كان`;
    sub = `${dateLong(day)} · المغرب ${fmt12(day.maghrib)}`;
  }

  if (target) {
    const ms = target - now;
    const s = Math.max(0, Math.floor(ms / 1000));
    const dd = Math.floor(s / 86400);
    const hh = Math.floor((s % 86400) / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    if (mode === 'dhm') {
      setClock([ar(dd), ar(pad(hh)), ar(pad(mm))]);
      if (force || !$('cdSub').dataset.mode || $('cdSub').dataset.mode !== 'dhm') {
        $('cdSub').dataset.mode = 'dhm';
      }
      $('cdSub').textContent = sub + ' · يوم : ساعة : دقيقة';
    } else {
      setClock([ar(pad(hh)), ar(pad(mm)), ar(pad(ss))]);
      $('cdSub').dataset.mode = 'hms';
      $('cdSub').textContent = sub;
    }
  } else {
    setClock(['٠٠', '٠٠', '٠٠']);
    $('cdSub').textContent = sub;
  }
  $('cdLabel').textContent = label;

  /* شريط تقدم اليوم */
  const fill = $('barFill');
  if (isToday() && now >= imsak && now <= maghrib) {
    const pct = Math.min(1, Math.max(0, (now - imsak) / (maghrib - imsak)));
    fill.style.width = (pct * 100).toFixed(2) + '%';
  } else {
    fill.style.width = isToday() ? (now > maghrib ? '100%' : '0%') : '0%';
  }

  /* الصلاة الجاية */
  const pill = $('nextPill');
  const list = document.querySelectorAll('.time');
  list.forEach((el) => el.classList.remove('is-next', 'is-past'));
  if (isToday()) {
    let nextK = null;
    for (const p of PRAYERS) {
      const t = instant(day.date, day[p.k]);
      if (t > now) { nextK = p; break; }
      document.querySelector(`.time[data-k="${p.k}"]`).classList.add('is-past');
    }
    if (nextK) {
      pill.textContent = `الجاية: ${nextK.n}`;
      pill.classList.remove('off');
      document.querySelector(`.time[data-k="${nextK.k}"]`).classList.add('is-next');
      const left = instant(day.date, day[nextK.k]) - now;
      $('timesNote').textContent = `${nextK.n} بعد ${durText(left)} — ${dateLong(day)}`;
    } else {
      pill.textContent = 'خلصت صلوات النهاردة';
      pill.classList.add('off');
      $('timesNote').textContent = `مواقيت ${dateLong(day)} — الإسكندرية`;
    }
  } else {
    pill.textContent = `يوم ${ar(day.d)} من رمضان`;
    pill.classList.add('off');
    $('timesNote').textContent = `بتشوف مواقيت ${dateLong(day)} — ارجع لليوم من زرار «اليوم» فوق.`;
  }
}

/* ---------- أحداث ---------- */
function go(i) {
  sel = Math.min(total - 1, Math.max(0, i));
  renderDay();
  pulseGlow();
}

$('prevDay').addEventListener('click', () => go(sel - 1));
$('nextDay').addEventListener('click', () => go(sel + 1));
$('todayBtn').addEventListener('click', () => {
  if (todayIdx >= 0) go(todayIdx);
  else { go(0); toast('رمضان ١٤٤٨ لسه ما جاش — دي مواقيت أول يوم.'); }
});
$('dayGrid').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  go(+b.dataset.i);
  document.getElementById('times').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('fullTable').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-i]');
  if (!tr) return;
  go(+tr.dataset.i);
});
$('copyBtn').addEventListener('click', async () => {
  const txt = $('waBtn').dataset.text || '';
  try {
    await navigator.clipboard.writeText(txt);
    toast('اتنسخت — الصقها في أي مكان.');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('اتنسخت — الصقها في أي مكان.'); }
    catch (_) { toast('مش عارف أنسخ — جرّب زرار واتساب.'); }
    ta.remove();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') go(sel + 1);
  if (e.key === 'ArrowRight') go(sel - 1);
});

let toastEl = null;
function toast(msg) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ---------- تشغيل ---------- */
buildTimes();
buildGrid();
buildTable();
$('methodTxt').textContent = D.methodAr;

const hero = document.getElementById('hero');
initScene(document.getElementById('sky3d'), hero);
renderDay();
tick(true);
setInterval(tick, 1000);
