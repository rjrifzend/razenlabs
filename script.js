// Razen Labs: bahasa, pindah halaman, dan animasi saat digulir. Tanpa library, tanpa pelacak.
{
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');   // pengguna minta animasi dikurangi
let lang = 'id';

/* ---------- 1. Bahasa ---------- */
const texts = $$('[data-en]').map((el) => ({ el, id: el.textContent, en: el.dataset.en }));
const alts = $$('[data-en-alt]').map((el) => ({ el, id: el.alt, en: el.dataset.enAlt }));
const labels = $$('[data-en-label]').map((el) => ({ el, id: el.ariaLabel, en: el.dataset.enLabel }));

function setLang(next) {
  lang = next;
  root.lang = lang;
  texts.forEach((t) => { t.el.textContent = t[lang]; });
  alts.forEach((t) => { t.el.alt = t[lang]; });
  labels.forEach((t) => { t.el.setAttribute('aria-label', t[lang]); });
  $$('.lang').forEach((b) => { b.textContent = lang === 'id' ? 'English' : 'Indonesia'; b.lang = lang === 'id' ? 'en' : 'id'; });
  splitWords();
  showAnswer(current);
  setTitle();
  onScroll();
  try { localStorage.setItem('bahasa', lang); } catch (e) { /* penyimpanan dimatikan: tidak apa-apa */ }
}

/* ---------- 2. Pindah halaman (klik produk) ---------- */
const parts = ['fitur', 'privasi', 'tanya'];          // bagian di dalam halaman Monthly
const pageOf = (hash) => (hash === 'monthly' || parts.includes(hash) ? 'monthly' : 'home');
let homeScroll = null;                                // posisi gulir beranda sebelum produk dibuka

function setTitle() {
  document.title = root.dataset.view === 'monthly'
    ? (lang === 'id' ? 'Monthly: Catatan Keuangan | Razen Labs' : 'Monthly: Money Tracker | Razen Labs')
    : 'Razen Labs';
}

function route() {
  const hash = location.hash.slice(1);
  const view = pageOf(hash);
  if (stopHello) stopHello();                         // pindah lagi sebelum Mobi selesai
  if (view === root.dataset.view) {
    if (hash === 'monthly' || hash === 'beranda') scrollTo({ top: 0 });
    return;
  }
  const from = clicked;
  clicked = null;
  if (view === 'monthly' && from && !calm.matches) return greetIn(from, hash);
  const swap = () => showPage(view, hash);
  $('.panel[data-app=monthly]').classList.add('pick');
  if (!document.startViewTransition || calm.matches) return swap();
  root.classList.add('moving');
  document.startViewTransition(swap).finished.finally(() => root.classList.remove('moving'));
}

function showPage(view, hash) {
  root.dataset.view = view;
  const part = hash !== view && document.getElementById(hash);
  let top = part ? part.getBoundingClientRect().top + scrollY : 0;
  if (view === 'home' && homeScroll !== null) top = homeScroll;
  scrollTo({ top, behavior: 'instant' });
  setTitle();
  measure();
  $(`#page-${view} h1`).focus({ preventScroll: true });
}

/* Mobi melambai: heksagon membesar dari titik klik, Mobi menyapa, lalu terbang ke samping HP */
const hello = $('.hello');
let clicked = null;                                   // titik klik terakhir
let stopHello = null;                                 // ada isinya selama transisi berjalan

function hexagon(x, y, r) {
  const points = [0, 60, 120, 180, 240, 300].map((d) => {
    const t = d * Math.PI / 180;
    return `${(x + r * Math.cos(t)).toFixed(1)}px ${(y + r * Math.sin(t)).toFixed(1)}px`;
  });
  return `polygon(${points.join(',')})`;
}

async function greetIn({ x, y }, hash) {
  const sheet = $('.sheet.main', hello), rim = $('.sheet.rim', hello), guide = $('.guide', hello), halo = $('.halo', hello);
  const place = $('.m-shot .buddy');                  // tempat Mobi mendarat
  const moves = [];
  const play = (el, frames, opt) => { const m = el.animate(frames, { fill: 'both', ...opt }); moves.push(m); return m.finished; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let live = true;
  stopHello = () => { live = false; stopHello = null; moves.forEach((m) => m.cancel()); hello.hidden = true; place.style.visibility = ''; rim.style.opacity = ''; };

  hello.hidden = false;
  try {
    const grow = [{ clipPath: hexagon(x, y, 0) }, { clipPath: hexagon(x, y, Math.hypot(innerWidth, innerHeight) * 1.2) }];
    const pace = { duration: 560, easing: 'cubic-bezier(.5, 0, .3, 1)' };
    play(rim, grow, pace);                            // tepi mint berjalan sedikit lebih dulu
    play(sheet, grow, { ...pace, delay: 80 });
    play(guide, [{ transform: `translateY(${innerHeight}px)` }, { transform: 'translateY(0)' }], { duration: 560, delay: 160, easing: 'cubic-bezier(.2, 1.25, .4, 1)' });
    play(halo, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 300, delay: 560, easing: 'cubic-bezier(.2, 1.5, .4, 1)' });
    await wait(1450);
    if (!live) return;

    showPage('monthly', hash);
    const a = guide.getBoundingClientRect(), b = place.getBoundingClientRect();
    place.style.visibility = 'hidden';
    rim.getAnimations().forEach((m) => m.cancel());
    rim.style.opacity = 0;
    play(halo, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 160 });
    play(sheet, [{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
    await play(guide, [{ transform: 'none' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` }], { duration: 620, easing: 'cubic-bezier(.5, 0, .2, 1)' });
  } catch (e) { /* animasi dihentikan di tengah jalan */ }
  if (live) stopHello();
}
// klik saat Mobi masih melambai = lewati, langsung ke halamannya
hello.addEventListener('click', () => {
  if (!stopHello) return;
  stopHello();
  if (root.dataset.view === 'home') showPage('monthly', 'monthly');
});

addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const to = a.getAttribute('href');
  // simpan posisi sebelum pindah, supaya tombol kembali tepat ke tempat semula
  if (root.dataset.view === 'home' && pageOf(to.slice(1)) === 'monthly') {
    homeScroll = scrollY;
    const r = a.getBoundingClientRect();               // lewat keyboard tidak ada titik klik: pakai tengah tombol
    clicked = e.detail ? { x: e.clientX, y: e.clientY } : { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  if (to === location.hash) { e.preventDefault(); const t = document.getElementById(to.slice(1)); t ? t.scrollIntoView() : scrollTo({ top: 0 }); }
});

/* ---------- 3. Animasi saat digulir ---------- */
const movers = $$('[data-scroll]');
const steps = $$('.steps li');
const shots = $$('.shots img');
const words = $('.words');
const clamp = (n) => Math.min(1, Math.max(0, n));

function splitWords() {   // tiap kata menyala bergantian
  const list = words.textContent.split(' ');
  words.replaceChildren(...list.flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
}

function measure() {
  const vh = innerHeight;
  for (const el of movers) {
    const r = el.getBoundingClientRect();
    if (!r.height) continue;                          // sedang disembunyikan
    // enter: 0 saat muncul dari bawah, 1 saat hampir di atas. leave: 0 di awal, 1 saat hilang ke atas
    const p = el.dataset.scroll === 'enter' ? (vh * 0.9 - r.top) / (vh * 0.75) : -r.top / r.height;
    el.style.setProperty('--p', calm.matches ? (el.dataset.scroll === 'enter' ? 1 : 0) : clamp(p).toFixed(4));
  }
  if (root.dataset.view !== 'monthly') return;

  // langkah fitur yang sedang dibaca. Di HP, layar menutupi bagian atas, jadi garis bacanya lebih rendah
  const line = vh * (innerWidth < 820 ? 0.78 : 0.55);
  let on = 0;
  steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) on = i; });
  steps.forEach((s, i) => s.classList.toggle('on', i === on));
  $('.shots .dev').style.setProperty('--turn', on % 2 ? -1 : 1);   // HP berputar tiap ganti fitur
  shots.forEach((s, i) => s.classList.toggle('next', i > on));

  const w = words.getBoundingClientRect();
  const lit = calm.matches ? 1 : clamp((vh * 0.85 - w.top) / (vh * 0.35 + w.height));
  [...words.children].forEach((s, i, all) => s.classList.toggle('lit', i < Math.ceil(lit * all.length)));
}
let waiting = false;
function onScroll() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => { waiting = false; measure(); });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
calm.addEventListener('change', onScroll);

/* ---------- 4. Mobi ---------- */
const mobis = $$('.mobi');
const mobi = $('.mobi.main');            // yang menjawab contoh kalimat
const chips = $$('.chips button');
const typed = $('.typed');
const answer = $('.answer');
const answers = [   // mengikuti cara Mobi menjawab di aplikasi
  { id: ['Tercatat! Rp 25.000', 'Masuk ke pengeluaran, kategori Makan.'], en: ['Recorded! Rp 25,000', 'Saved as spending, in the Food category.'] },
  { id: ['Tercatat! Rp 5.000.000', 'Masuk ke pemasukan, kategori Gaji.'], en: ['Recorded! Rp 5,000,000', 'Saved as income, in the Salary category.'] },
  { id: ['Rp 25 atau Rp 25.000?', 'Kalau kurang jelas, Mobi bertanya dulu.'], en: ['Rp 25 or Rp 25,000?', 'When something is unclear, Mobi asks first.'] },
];
let current = 0, typing = 0;

function showAnswer(i) {
  $('strong', answer).textContent = answers[i][lang][0];
  $('span', answer).textContent = answers[i][lang][1];
}
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function hop(who = mobi) { restart(who, 'hop'); clearTimeout(who.timer); who.timer = setTimeout(() => who.classList.remove('hop'), 1500); }

function say(i) {
  current = i;
  chips.forEach((c, n) => c.setAttribute('aria-pressed', n === i));
  clearInterval(typing);
  const text = chips[i].textContent;
  const done = () => { typed.textContent = text; showAnswer(i); restart(answer, 'pop'); hop(); };
  if (calm.matches) return done();
  let n = 0;
  typed.textContent = '';
  typing = setInterval(() => { typed.textContent = text.slice(0, ++n); if (n >= text.length) { clearInterval(typing); done(); } }, 45);
}
chips.forEach((c, i) => c.addEventListener('click', () => say(i)));
mobis.forEach((m) => m.addEventListener('click', () => hop(m)));
$('.panel').addEventListener('pointerenter', () => hop($('.panel .mobi')));
// Mobi menyapa saat pertama kali terlihat
const greet = new IntersectionObserver((seen) => seen.forEach((s) => { if (s.isIntersecting) { greet.unobserve(s.target); hop(s.target); } }), { threshold: 0.9 });
$$('.buddy').forEach((m) => greet.observe(m));

/* ---------- 5. Kedalaman 3D ---------- */
// lapisan di belakang layar = ketebalan HP
const devs = $$('.dev');
devs.forEach((d) => {
  for (let n = 1; n <= 7; n++) { const i = document.createElement('i'); i.style.setProperty('--n', n); d.insertBefore(i, d.lastElementChild); }
});
// HP dan Mobi menoleh ke arah kursor (hanya mouse: di layar sentuh gerakannya dari gulir)
let aim = null;
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calm.matches) return;
  if (!aim) requestAnimationFrame(() => { look(aim.x, aim.y); aim = null; });
  aim = { x: e.clientX, y: e.clientY };
}, { passive: true });
function look(x, y) {
  for (const el of [...devs, ...mobis]) {
    const r = (mobis.includes(el) ? el : el.parentElement).getBoundingClientRect();
    if (!r.height || r.bottom < 0 || r.top > innerHeight) continue;   // tidak terlihat
    const near = (n) => Math.min(1, Math.max(-1, n)).toFixed(3);
    el.style.setProperty('--mx', near((x - r.left - r.width / 2) / (innerWidth / 2)));
    el.style.setProperty('--my', near((y - r.top - r.height / 2) / (innerHeight / 2)));
  }
  for (const m of mobis) {                                             // mata melirik kursor
    const r = m.getBoundingClientRect();
    if (!r.height) continue;
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.37), far = Math.max(1, Math.hypot(dx, dy));
    m.style.setProperty('--ex', `${(dx / far) * 6}px`);
    m.style.setProperty('--ey', `${(dy / far) * 5}px`);
  }
}

// contoh pertama diketik sendiri saat Mobi pertama kali terlihat
new IntersectionObserver((seen, io) => { if (seen[0].isIntersecting) { io.disconnect(); say(0); } }, { threshold: 0.6 }).observe(answer);

/* ---------- 6. Ladang heksagon di pembuka ---------- */
const field = $('.field');
const hero = $('.hero');
const tiles = $$('.tile', field).map((el) => ({ el, x: +el.dataset.x, y: +el.dataset.y, z: +el.dataset.z, own: el.matches('.m') }));
const home = tiles.find((t) => t.own);               // heksagon Monthly
let point = null;                                     // posisi kursor di atas ladang

function drawField() {
  const p = calm.matches ? 0 : clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
  for (const t of tiles) {
    let z = t.z;
    if (t.own) z += p * 150;                          // digulir: Monthly naik, yang lain turun
    else z -= p * 190 * Math.min(1, Math.hypot(t.x - home.x, t.y - home.y) / 420);
    if (point) z += (t.own ? 26 : 54) * Math.max(0, 1 - Math.hypot(t.x - point.x, (t.y - point.y) / 0.6) / 300);
    t.el.style.setProperty('--z', z.toFixed(1));
  }
}
hero.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calm.matches) return;
  const m = field.getScreenCTM().inverse();
  const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  point = q;
  requestAnimationFrame(drawField);
});
hero.addEventListener('pointerleave', () => { point = null; drawField(); });
addEventListener('scroll', () => { if (root.dataset.view === 'home' && scrollY < innerHeight * 1.2) requestAnimationFrame(drawField); }, { passive: true });

if (!calm.matches && root.dataset.view === 'home') {  // sekali saat dibuka: naik bergantian dari Monthly ke tepi
  field.classList.add('rise');
  field.getBoundingClientRect();
  tiles.forEach((t) => { t.el.style.transitionDelay = `${Math.hypot(t.x - home.x, t.y - home.y) * 0.9}ms`; });
  requestAnimationFrame(() => field.classList.remove('rise'));
  setTimeout(() => tiles.forEach((t) => { t.el.style.transitionDelay = ''; }), 1600);
}

/* ---------- Mulai ---------- */
$$('.lang').forEach((b) => b.addEventListener('click', () => setLang(lang === 'id' ? 'en' : 'id')));
let saved = 'id';
try { saved = localStorage.getItem('bahasa') === 'en' ? 'en' : 'id'; } catch (e) { /* abaikan */ }
setLang(saved);
measure();
}
