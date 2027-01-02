// Razen Labs: bahasa, pindah halaman, dan animasi saat digulir. Tanpa library, tanpa pelacak.
{
const root = document.documentElement;
const base = new URL('.', document.currentScript.src);          // folder utama website
// Halaman yang tidak sedang dibuka ada di <template id="lain">. Disiapkan di sini, baru dipasang saat pindah halaman
const slot = document.getElementById('lain');
const spare = document.createElement('div');
spare.append(document.importNode(slot.content, true));
const $ = (s, el = document) => el.querySelector(s) || (el === document ? spare.querySelector(s) : null);
const $$ = (s, el = document) => [...el.querySelectorAll(s), ...(el === document ? spare.querySelectorAll(s) : [])];
// alamat dibuat lengkap, supaya tetap benar setelah alamat halaman berubah
for (const [name, list] of [['href', $$('link[href]:not([rel=stylesheet])')], ['src', $$('img[src], source[src]')], ['poster', $$('video[poster]')], ['href', $$('a[href]:not([href^="#"]), image[href]')]])
  list.forEach((el) => el.setAttribute(name, new URL(el.getAttribute(name), document.baseURI).href));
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
const parts = ['langkah', 'video', 'fitur', 'privasi', 'tanya'];          // bagian di dalam halaman Monthly
const viewOf = (url) => (url.pathname.slice(base.pathname.length).startsWith('monthly') ? 'monthly' : 'home');
let homeScroll = null;                                // posisi gulir beranda sebelum produk dibuka

function setTitle() {
  document.title = root.dataset.view === 'monthly'
    ? (lang === 'id' ? 'Monthly: Catatan Keuangan | Razen Labs' : 'Monthly: Money Tracker | Razen Labs')
    : 'Razen Labs';
}

let going = null;                                     // halaman yang sedang dituju
function route() {
  const hash = location.hash.slice(1);
  const view = viewOf(location);
  if (view === 'home' && (hash === 'monthly' || parts.includes(hash))) return location.replace(new URL(`monthly/${hash === 'monthly' ? '' : `#${hash}`}`, base));   // tautan lama
  if (view === going) return;
  if (stopHello) stopHello();                         // pindah lagi sebelum Mobi selesai
  if (view === root.dataset.view) return;
  const from = clicked;
  clicked = null;
  if (view === 'monthly' && from && !calm.matches) return greetIn(from, hash);
  const swap = () => showPage(view, hash);
  $('.panel[data-app=monthly]').classList.add('pick');
  if (!document.startViewTransition || calm.matches) return swap();
  going = view;
  root.classList.add('moving');
  document.startViewTransition(swap).finished.finally(() => root.classList.remove('moving'));
}

function showPage(view, hash) {
  going = null;
  if (spare.firstChild) slot.replaceWith(...spare.childNodes);
  root.dataset.view = view;
  const part = hash && document.getElementById(hash);
  let top = part ? part.getBoundingClientRect().top + scrollY : 0;
  if (view === 'home' && homeScroll !== null) top = homeScroll;
  scrollTo({ top, behavior: 'instant' });
  setTitle();
  sizePanel();
  measure();
  $(`#page-${view} h1`).focus({ preventScroll: true });
}

/* Mobi melambai: heksagon membesar dari titik klik, Mobi menyapa, lalu terbang ke samping HP */
const hello = $('.hello');
let clicked = null;                                   // titik klik terakhir
let stopHello = null;                                 // ada isinya selama transisi berjalan

function hexagon(x, y, r) {
  const points = [30, 90, 150, 210, 270, 330].map((d) => {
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
  stopHello = () => { live = false; stopHello = null; root.classList.remove('covered'); moves.forEach((m) => m.cancel()); hello.hidden = true; place.style.visibility = ''; rim.style.opacity = ''; };

  hello.hidden = false;
  try {
    const r = Math.hypot(innerWidth, innerHeight) * 0.6;   // setengah ukuran akhir, lalu dibesarkan 2 kali
    for (const el of [rim, sheet]) Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${r * Math.sqrt(3)}px`, height: `${r * 2}px` });
    const grow = [{ transform: 'scale(0)' }, { transform: 'scale(2)' }];
    $$('#page-monthly .m-hero img, .m-shot img').forEach((im) => im.decode().catch(() => {}));   // gambar disiapkan selagi Mobi melambai
    const pace = { duration: 560, easing: 'cubic-bezier(.5, 0, .3, 1)' };
    play(rim, grow, pace);                            // tepi mint berjalan sedikit lebih dulu
    play(sheet, grow, { ...pace, delay: 80 });
    play(guide, [{ transform: `translateY(${innerHeight}px)` }, { transform: 'translateY(0)' }], { duration: 560, delay: 160, easing: 'cubic-bezier(.2, 1.25, .4, 1)' });
    play(halo, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 300, delay: 560, easing: 'cubic-bezier(.2, 1.5, .4, 1)' });
    await wait(660);
    if (!live) return;
    root.classList.add('covered');
    await wait(790);
    if (!live) return;

    root.classList.remove('covered');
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
  if (root.dataset.view === 'home') showPage('monthly', location.hash.slice(1));
});

addEventListener('hashchange', route);
addEventListener('popstate', route);                  // tombol kembali dan maju
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // buka di tab baru tetap berfungsi
  const url = new URL(a.getAttribute('href'), document.baseURI);
  if (url.origin !== base.origin || !/^(index\.html|monthly\/(index\.html)?)?$/.test(url.pathname.startsWith(base.pathname) ? url.pathname.slice(base.pathname.length) : '-')) return;
  e.preventDefault();
  if (viewOf(url) === root.dataset.view) {             // masih di halaman yang sama: cukup menggulir
    const part = url.hash && document.getElementById(url.hash.slice(1));
    if (url.hash !== location.hash) history.pushState(null, '', location.pathname + url.hash);
    if (part) part.scrollIntoView(); else scrollTo({ top: 0 });
    return;
  }
  // simpan posisi sebelum pindah, supaya tombol kembali tepat ke tempat semula
  if (root.dataset.view === 'home') {
    homeScroll = scrollY;
    const r = a.getBoundingClientRect();               // lewat keyboard tidak ada titik klik: pakai tengah tombol
    clicked = e.detail ? { x: e.clientX, y: e.clientY } : { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  history.pushState(null, '', url);
  route();
});

/* ---------- 3. Animasi saat digulir ---------- */
const movers = $$('[data-scroll]').map((el) => ({ el, parts: [el, ...$$('.dev', el)], last: '' }));
const steps = $$('.steps > li');
const shots = $$('.shots img');
const words = $('.words');
let lit = 0;                                           // bagian judul privasi yang sudah menyala, 0 sampai 1
const clamp = (n) => Math.min(1, Math.max(0, n));

function splitWords() {   // tiap kata menyala bergantian
  const list = words.textContent.split(' ');
  words.replaceChildren(...list.flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
}

const smooth = CSS.supports('animation-timeline: view()');   // gerakan gulir dijalankan CSS (lihat akhir style.css)

function measure() {
  const vh = innerHeight;
  for (const m of smooth && !calm.matches ? [] : movers) {
    const el = m.el, r = el.getBoundingClientRect();
    if (!r.height) continue;                          // sedang disembunyikan
    // enter: 0 saat muncul dari bawah, 1 saat hampir di atas. leave: 0 di awal, 1 saat hilang ke atas
    const p = el.dataset.scroll === 'enter' ? (vh * 0.9 - r.top) / (vh * 0.75) : -r.top / r.height;
    const now = calm.matches ? (el.dataset.scroll === 'enter' ? '1' : '0') : clamp(p).toFixed(3);
    if (now === m.last) continue;                     // tidak berubah, tidak perlu digambar ulang
    m.last = now;
    m.parts.forEach((x) => x.style.setProperty('--p', now));
  }
  if (root.dataset.view !== 'monthly') { sinkField(); return; }

  // langkah fitur yang sedang dibaca. Di HP, layar menutupi bagian atas, jadi garis bacanya lebih rendah
  const line = vh * (innerWidth < 820 ? 0.8 : 0.55);
  let on = 0;
  steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) on = i; });
  steps.forEach((s, i) => s.classList.toggle('on', i === on));
  if (on !== shown) { shown = on; $('.shots .dev').style.setProperty('--turn', on % 2 ? -1 : 1); }   // HP berputar tiap ganti fitur
  shots.forEach((s, i) => s.classList.toggle('next', i > on));

  const w = words.getBoundingClientRect();
  // mulai saat judul muncul dari bawah, sudah menyala penuh sebelum sampai tengah layar, dan tetap menyala
  lit = calm.matches ? 1 : Math.max(lit, clamp((vh * 0.92 - w.top) / (vh * 0.3)));
  [...words.children].forEach((s, i, all) => s.classList.toggle('lit', i < Math.ceil(lit * all.length)));
}
let shown = 0;
let waiting = false;
function onScroll() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => { waiting = false; measure(); });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
calm.addEventListener('change', onScroll);

// lebar awal panel dibanding lebar layar
function sizePanel() { $$('.panel').forEach((el) => { const w = el.clientWidth; if (w) el.style.setProperty('--s', (1 - 2 * Math.max(20, (w - 1200) / 2) / w).toFixed(4)); }); }
addEventListener('resize', sizePanel);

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
  { id: ['Tercatat! Rp 25.000', 'Masuk ke pengeluaran, kategori Makan, dari dompet BCA.'], en: ['Recorded! Rp 25,000', 'Saved as spending, in the Food category, from the BCA wallet.'] },
];
let current = 0, typing = 0;
let picked = false;                                   // pengunjung sudah memilih contoh sendiri
chips.forEach((c) => c.addEventListener('click', () => { picked = true; }));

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
  // dua lapis cukup: tepi depan yang terang dan sisi belakang. Sudutnya bulat, jadi celahnya tidak terlihat
  for (const n of [1, 7]) { const i = document.createElement('i'); i.style.setProperty('--n', n); d.insertBefore(i, d.lastElementChild); }
});
// garis putih stiker Mobi: salinan bentuknya yang lebih tebal di belakang (jauh lebih ringan daripada filter)
function sticker(svg) {
  const body = $('.body', svg), rims = new Map();
  for (const el of $$('path, circle, rect, line, ellipse', body)) {
    if (el.closest('[clip-path], .eyes, .lids, .happy, .wink, .oh, .smile')) continue;
    const owner = el.closest('.arm, .arm2') || body;
    if (!rims.has(owner)) rims.set(owner, document.createElementNS(svg.namespaceURI, 'g'));
    const copy = el.cloneNode();
    if (el.getAttribute('fill') !== 'none') copy.setAttribute('fill', '#fff');
    copy.setAttribute('stroke', '#fff');
    copy.setAttribute('stroke-width', 6 + (el.hasAttribute('stroke') ? +(el.getAttribute('stroke-width') || 1) : 0));
    copy.setAttribute('stroke-linejoin', 'round');
    copy.removeAttribute('opacity');
    rims.get(owner).append(copy);
  }
  rims.forEach((g, owner) => owner.prepend(g));
}
$$('.buddy svg, .run svg, .hello .mobi svg').forEach(sticker);

// HP, Mobi, dan heksagon mengikuti kursor (hanya mouse: di layar sentuh gerakannya dari gulir).
// Nilainya mendekati tujuan sedikit demi sedikit di tiap gambar, jadi halus walau kursor bergerak cepat
const turnBy = (el) => (el.closest('.m-shot') ? [12, 7] : el.closest('.shots') ? [10, 6] : el.matches('.c') ? [13, 7] : [9, 5]);
const lookers = [
  ...devs.map((el) => ({ el, box: el.parentElement, by: turnBy(el) })),
  ...mobis.map((el) => ({ el, box: el, eyes: $('.eyes', el) })),
].map((o) => ({ ...o, x: 0, y: 0, ex: 0, ey: 0, seen: false }));
const near = new IntersectionObserver((list) => list.forEach((s) => lookers.forEach((o) => { if (o.box === s.target) o.seen = s.isIntersecting; })));
new Set(lookers.map((o) => o.box)).forEach((box) => near.observe(box));
const unit = (n) => Math.min(1, Math.max(-1, n));
let mouse = null, last = 0, ticking = false;

function follow(now) {
  const k = 1 - Math.exp(-Math.min(50, now - last) / 90);   // seberapa jauh mendekat, sama di layar 60 maupun 120 Hz
  last = now;
  let busy = false;
  const active = lookers.filter((o) => o.seen);
  const rects = active.map((o) => o.box.getBoundingClientRect());   // baca semua dulu, baru mengubah
  busy = liftTiles(k);
  active.forEach((o, i) => {
    const r = rects[i];
    const x = unit((mouse.x - r.left - r.width / 2) / (innerWidth / 2)) - o.x, y = unit((mouse.y - r.top - r.height / 2) / (innerHeight / 2)) - o.y;
    let ex = 0, ey = 0;
    if (o.eyes) {                                             // mata melirik kursor
      const dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height * 0.37), far = Math.max(1, Math.hypot(dx, dy));
      ex = (dx / far) * 6 - o.ex; ey = (dy / far) * 5 - o.ey;
    }
    if (Math.abs(x) + Math.abs(y) < 0.004 && Math.abs(ex) + Math.abs(ey) < 0.1) return;
    busy = true;
    o.x += x * k; o.y += y * k; o.ex += ex * k; o.ey += ey * k;
    if (o.eyes) {
      o.el.style.transform = `perspective(700px) rotateY(${(o.x * 20).toFixed(2)}deg) rotateX(${(o.y * -10).toFixed(2)}deg)`;
      o.eyes.style.transform = `translate(${o.ex.toFixed(2)}px, ${o.ey.toFixed(2)}px)`;
    } else {
      const ax = -o.y * o.by[1], ay = o.x * o.by[0], deg = Math.hypot(ax, ay);
      o.el.style.rotate = deg > 0.01 ? `${ax.toFixed(3)} ${ay.toFixed(3)} 0 ${deg.toFixed(2)}deg` : 'none';
    }
  });
  if (busy) requestAnimationFrame(follow); else ticking = false;
}
function wake() { if (!ticking && mouse) { ticking = true; last = performance.now(); requestAnimationFrame(follow); } }
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calm.matches) return;
  mouse = { x: e.clientX, y: e.clientY, on: hero.contains(e.target) };
  wake();
}, { passive: true });
document.addEventListener('pointerleave', () => { if (mouse) { mouse.on = false; wake(); } });

// contoh pertama diketik sendiri saat Mobi pertama kali terlihat
new IntersectionObserver((seen, io) => { if (seen[0].isIntersecting) { io.disconnect(); if (!picked) say(0); } }, { threshold: 0.6 }).observe(answer);

/* ---------- 6. Ladang heksagon di pembuka ---------- */
const field = $('.field');
const hero = $('.hero');
const tiles = $$('.tile', field).map((el) => ({ el, x: +el.dataset.x, y: +el.dataset.y, z: +el.dataset.z, own: el.matches('.m, [data-own]'), now: +el.dataset.z }));
const home = tiles.find((t) => t.own);               // heksagon Monthly

// digulir: Monthly naik, yang lain turun. Hanya menggeser lapisan
const layers = [['.back', 13], ['.own', -16], ['.front', 17], ['.ico', -16]].map(([c, far]) => [$(c, field), far]);
let sunk = '';
function sinkField() {
  const p = calm.matches ? 0 : clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
  if (smooth && !calm.matches) return;
  if (p.toFixed(3) === sunk) return;
  sunk = p.toFixed(3);
  layers.forEach(([el, far]) => { el.style.translate = `0 ${(p * far).toFixed(2)}%`; });
}

function liftTiles(k) {   // heksagon di sekitar kursor naik; hanya yang berubah yang digambar ulang
  let point = null, busy = false;
  if (mouse.on) {
    const r = layers[0][0].getBoundingClientRect(), f = 1240 / r.width;
    point = { x: (mouse.x - r.left) * f, y: (mouse.y - r.top) * f };
  }
  for (const t of tiles) {
    const goal = t.z + (point ? (t.own ? 26 : 54) * Math.max(0, 1 - Math.hypot(t.x - point.x, (t.y - point.y) / 0.6) / 300) : 0);
    if (Math.abs(goal - t.now) < 0.2) continue;
    busy = true;
    t.now += (goal - t.now) * k * 0.7;
    t.el.style.transform = `translateY(${-t.now.toFixed(1)}px)`;
  }
  return busy;
}

// Mobi dan ikon yang mengambang hanya bergerak saat terlihat
const awake = new IntersectionObserver((seen) => seen.forEach((s) => s.target.classList.toggle('rest', !s.isIntersecting)), { rootMargin: '80px' });
[field, ...mobis].forEach((el) => awake.observe(el));

if (!calm.matches && root.dataset.view === 'home') {  // sekali saat dibuka: Monthly naik dulu, disusul ladang di sekitarnya
  const wait = { '.own': 0, '.ico': 0, '.back': 90, '.front': 180 };
  for (const [cls, delay] of Object.entries(wait)) $(cls, field).animate([{ transform: 'translateY(70%)' }, { transform: 'none' }], { duration: 950, delay, easing: 'cubic-bezier(.2, .9, .3, 1)', fill: 'backwards' });
}

// memutar satu video menghentikan yang lain
const films = $$('video');
films.forEach((v) => v.addEventListener('play', () => films.forEach((o) => { if (o !== v) o.pause(); })));

/* ---------- 7. Nama besar di kaki halaman (berulang) ----------
   Mobi melompat di huruf yang redup. Saat ia menginjak logo Z, heksagon cahaya
   membesar dan menyalakan nama. Setelah Mobi lewat, cahayanya kembali ke logo. */
const sign = $('.sign');
// Pose Mobi, satu untuk tiap lompatan. right/left = putaran tangan, body = kemiringan badan (derajat)
const poses = [
  { right: -115, left: 115, eyes: 'happy' },                       // masuk: dua tangan ke atas
  { right: -70, left: 70, body: -10, eyes: 'happy' },              // tangan terbentang
  { right: -120, left: 120, body: 8, eyes: 'open', oh: true },     // kaget, siap mendarat di logo
  { right: -80, left: 80, body: 360, eyes: 'happy' },              // salto
  { right: -110, left: 0, body: -14, eyes: 'wink' },               // kedip sambil melambai
  { right: -95, left: -35, body: 32, eyes: 'open' },               // terbang seperti pahlawan
  { right: -120, left: -25, body: 14, eyes: 'happy' },             // menari ke kanan
  { right: 25, left: 120, body: -14, eyes: 'happy' },              // menari ke kiri
  { right: -90, left: 90, body: -360, eyes: 'open', oh: true },    // salto ke belakang
  { right: -110, left: 60, body: -12, eyes: 'wink' },              // pamit
];
let show = [];                                        // semua animasi nama
let signSeen = false;

function buildSign() {
  show.forEach((a) => a.cancel());
  show = [];
  sign.classList.toggle('live', !calm.matches);
  if (calm.matches) return;

  const run = $('.run', sign), jump = $('.jump', sign), lit = $('.lit', sign), stage = $('.stage', sign);
  const layers = [$$('.dim b, .dim .mark', sign), $$('.lit b, .lit .mark', sign)];
  const box = stage.getBoundingClientRect(), area = lit.getBoundingClientRect();
  const w = run.offsetWidth, step = 560, total = 11800;                  // milidetik
  const middle = layers[0].map((el) => { const r = el.getBoundingClientRect(); return r.x + r.width / 2 - box.x; });
  const stops = [-w * 1.8, ...middle.map((x) => x - w / 2), box.width + w];
  const at = (i) => i * step / total;                                    // langkah ke-i, 0 sampai 1
  const add = (el, frames) => show.push(el.animate(frames, { duration: total, iterations: Infinity }));

  // jalan ke samping, dan lompatan naik turun
  add(run, [...stops.map((x, i) => ({ transform: `translateX(${x}px)`, offset: at(i) })), { transform: `translateX(${stops.at(-1)}px)`, offset: 1 }]);
  const hops = [];
  stops.forEach((x, i) => {
    hops.push({ transform: 'scale(1.08, .9)', offset: at(i), easing: 'cubic-bezier(.2, .7, .5, 1)' });
    if (i < stops.length - 1) hops.push({ transform: `translateY(${-w * 0.5}px) scale(.96, 1.05)`, offset: at(i + 0.5), easing: 'cubic-bezier(.5, 0, .8, .3)' });
  });
  jump.style.transformOrigin = '50% 90%';
  add(jump, [...hops, { transform: 'none', offset: 1 }]);

  // satu pose untuk tiap lompatan
  const parts = { right: $('.arm', run), left: $('.arm2', run), body: $('.body', run) };
  const turn = (el, key) => {
    const f = [{ transform: 'none', offset: 0 }];
    poses.forEach((p, i) => {
      const deg = p[key] || 0, full = Math.abs(deg) >= 360;
      f.push({ transform: 'rotate(0deg)', offset: at(i + 0.06), easing: full ? 'ease-in-out' : 'cubic-bezier(.2, .9, .3, 1)' });
      if (full) f.push({ transform: `rotate(${deg}deg)`, offset: at(i + 0.92) }, { transform: 'rotate(0deg)', offset: at(i + 0.92) });
      else f.push({ transform: `rotate(${deg}deg)`, offset: at(i + 0.36) }, { transform: `rotate(${deg * 0.85}deg)`, offset: at(i + 0.68), easing: 'ease-in' }, { transform: 'rotate(0deg)', offset: at(i + 0.98) });
    });
    add(el, [...f, { transform: 'rotate(0deg)', offset: 1 }]);
  };
  turn(parts.right, 'right');
  turn(parts.left, 'left');
  turn(parts.body, 'body');
  // raut wajah berganti seketika
  const face = (cls, on) => {
    const f = [];
    poses.forEach((p, i) => { const v = on(p) ? 1 : 0; f.push({ opacity: v, offset: at(i) }, { opacity: v, offset: at(i + 0.999) }); });
    add($(cls, run), [...f, { opacity: f.at(-1).opacity, offset: 1 }]);
  };
  face('.lids', (p) => p.eyes === 'open');
  face('.happy', (p) => p.eyes === 'happy');
  face('.wink', (p) => p.eyes === 'wink');
  face('.oh', (p) => p.oh);
  face('.smile', (p) => !p.oh);

  // huruf turun saat diinjak; logo Z ikut berputar
  layers.forEach((row) => row.forEach((el, i) => {
    const t = at(i + 1), end = el.matches('.mark') ? 'rotate(180deg)' : 'none';
    add(el, [{ transform: 'none', offset: 0 }, { transform: 'none', offset: t }, { transform: 'translateY(.12em)', offset: t + 0.012, easing: 'cubic-bezier(.3, 1.8, .5, 1)' }, { transform: end, offset: t + 0.06 }, { transform: end, offset: 1 }]);
  }));

  // cahaya dari logo Z
  const z = $('.lit .mark', sign).getBoundingClientRect();
  const x = z.x + z.width / 2 - area.x, y = z.y + z.height / 2 - area.y;
  const small = hexagon(x, y, z.height * 0.53), big = hexagon(x, y, area.width * 0.95), ease = 'cubic-bezier(.5, 0, .2, 1)';
  add(lit, [{ clipPath: small, offset: 0 }, { clipPath: small, offset: at(3), easing: ease }, { clipPath: big, offset: at(3) + 0.13 }, { clipPath: big, offset: 0.84, easing: ease }, { clipPath: small, offset: 0.94 }, { clipPath: small, offset: 1 }]);
  if (!signSeen) show.forEach((a) => a.pause());
}
// hanya berjalan saat terlihat, supaya HP tidak bekerja sia-sia
new IntersectionObserver((seen) => {
  signSeen = seen[0].isIntersecting;
  show.forEach((a) => (signSeen ? a.play() : a.pause()));
}, { threshold: 0.2 }).observe(sign);
let signWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== signWidth) { signWidth = innerWidth; buildSign(); } });
calm.addEventListener('change', buildSign);
document.fonts.ready.then(buildSign);

/* ---------- Mulai ---------- */
$$('.lang').forEach((b) => b.addEventListener('click', () => setLang(lang === 'id' ? 'en' : 'id')));
let saved = 'id';
try { saved = localStorage.getItem('bahasa') === 'en' ? 'en' : 'id'; } catch (e) { /* abaikan */ }
setLang(saved);
sizePanel();
measure();
}
