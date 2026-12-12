/* ===== Top Chrono — logique du site ===== */

// Colle ici le lien de ta présentation Canva (Partager → Intégrer → lien qui finit par "?embed").
// Exemple : 'https://www.canva.com/design/XXXXXXX/view?embed'
const CANVA_URL = '';

const DURATION = 10 * 60 * 1000; // 10 minutes
const CO2_PER_HOUR = 36;         // g de CO₂ par heure de scroll

// Chiffres annuels ramenés à la seconde (voir les sources en bas de page)
const SECONDS_PER_YEAR = 365 * 24 * 3600;
const COUNTERS = [
  { label: 'CO₂ émis dans le monde', perSec: 42.2e9 / SECONDS_PER_YEAR, unit: 'tonnes de CO₂', src: 'Global Carbon Budget 2025' },
  { label: 'Glace perdue (Groenland + Antarctique)', perSec: 399e9 / SECONDS_PER_YEAR, unit: 'tonnes de glace', src: 'NASA GRACE / GRACE-FO' },
  { label: "Plastique arrivé dans l'océan", perSec: 11e9 / SECONDS_PER_YEAR, unit: 'kg de plastique', src: 'PNUE' },
  { label: 'Forêt tropicale primaire détruite', perSec: 18 / 60, unit: 'terrains de football', src: 'WRI Global Forest Watch 2024', decimals: 1 },
  { label: "Décès liés à la pollution de l'air", perSec: 6.7e6 / SECONDS_PER_YEAR, unit: 'personnes', src: 'OMS', floor: true }
];
const ICE_PER_SEC = COUNTERS[1].perSec;

const $ = (id) => document.getElementById(id);
const fmtNum = (x, d = 0) => x.toLocaleString('fr-FR', { maximumFractionDigits: d });

/* ---------- Chrono ---------- */
const timer = { running: false, started: false, t0: 0, acc: 0, speed: 1 };

function elapsed() {
  const e = timer.acc + (timer.running ? (performance.now() - timer.t0) * timer.speed : 0);
  return Math.min(DURATION, e);
}
function fmtClock(ms) {
  const t = Math.ceil(ms / 1000);
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}

/* ---------- Intro : machine à écrire ---------- */
(function typewriter() {
  const el = $('typewriter');
  const text = 'Chaque minute, le monde change.';
  let i = 0;
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 55);
    else el.classList.add('done');
  };
  setTimeout(tick, 400);
})();

/* ---------- Démarrage : le grand chrono rétrécit vers la barre du haut ---------- */
function start() {
  if (timer.started) return;
  const big = $('bigClock');
  const from = big.getBoundingClientRect();

  // Clone fixe du grand chrono, qu'on fait voler vers la barre
  const ghost = big.cloneNode(true);
  ghost.removeAttribute('id');
  Object.assign(ghost.style, {
    position: 'fixed', left: from.left + 'px', top: from.top + 'px', width: from.width + 'px',
    margin: 0, zIndex: 100, opacity: 1, animation: 'none', transformOrigin: 'top left', textAlign: 'center'
  });
  document.body.appendChild(ghost);
  big.style.visibility = 'hidden';

  // Position finale du petit chrono (la barre est encore cachée au-dessus de l'écran)
  const bar = $('topbar');
  const to = $('clock').getBoundingClientRect();
  const barOffset = bar.getBoundingClientRect().top; // négatif tant que la barre est cachée
  const toTop = to.top - barOffset;
  bar.classList.add('show');
  bar.setAttribute('aria-hidden', 'false');
  const scale = to.height / from.height;
  ghost.animate([
    { transform: 'none' },
    { transform: `translate(${to.left - from.left}px, ${toTop - from.top}px) scale(${scale})`, opacity: 0.2 }
  ], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).onfinish = () => ghost.remove();

  $('hero').classList.add('leaving');
  timer.started = true;
  timer.running = true;
  timer.t0 = performance.now();
  timer.acc = 0;

  setTimeout(() => {
    $('hero').hidden = true;
    document.body.classList.remove('locked');
    window.scrollTo({ top: 0 });
    setupObservers();
  }, 800);
}

function togglePause() {
  if (!timer.started) return;
  if (timer.running) { timer.acc = elapsed(); timer.running = false; }
  else if (elapsed() < DURATION) { timer.t0 = performance.now(); timer.running = true; }
  $('pauseBtn').textContent = timer.running ? 'Pause' : 'Reprendre';
}
function toggleSpeed() {
  timer.acc = elapsed();
  timer.t0 = performance.now();
  timer.speed = timer.speed === 1 ? 20 : 1;
  $('speedBtn').classList.toggle('on', timer.speed !== 1);
  $('speedBtn').textContent = timer.speed === 1 ? 'Démo ×20' : 'Vitesse réelle';
}
function reset() {
  location.hash = '';
  location.reload();
}

$('startBtn').addEventListener('click', start);
$('pauseBtn').addEventListener('click', togglePause);
$('speedBtn').addEventListener('click', toggleSpeed);
$('resetBtn').addEventListener('click', reset);
$('restartBtn').addEventListener('click', reset);
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (e.code === 'Space' && timer.started) { e.preventDefault(); togglePause(); }
});

/* ---------- Sablier ---------- */
function drawHourglass(p) {
  const r = 1 - p;
  const L = 20 - 17 * r, hw = 10 * (20 - L) / 17;
  const Lb = 37 - 17 * p, hb = 10 * (Lb - 20) / 17;
  $('sandTop').setAttribute('points', `${12 - hw},${L} ${12 + hw},${L} 12,20`);
  $('sandBottom').setAttribute('points', `${12 - hb},${Lb} ${12 + hb},${Lb} 22,37 2,37`);
  $('sandStream').setAttribute('y2', timer.running ? Lb : 20);
}

/* ---------- Sections : couleur du sablier + moment d'arrivée ---------- */
const arrivals = {};
function setActiveSection(id, color) {
  document.documentElement.style.setProperty('--phase', color);
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.section === id));
  if (!arrivals[id] && timer.started) {
    arrivals[id] = fmtClock(DURATION - elapsed());
    const tag = document.querySelector(`[data-arrival="${id}"]`);
    if (tag) tag.textContent = `Section atteinte à ${arrivals[id]} restantes`;
  }
}

let observersReady = false;
function setupObservers() {
  if (observersReady) return;
  observersReady = true;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) setActiveSection(en.target.id, en.target.dataset.color);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main .section').forEach((s) => io.observe(s));

  const rev = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visible'); rev.unobserve(en.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.counter, .results, .canva-box, .ice-layout').forEach((el) => { el.classList.add('reveal'); rev.observe(el); });
}

/* ---------- Canva ---------- */
if (CANVA_URL) {
  const box = $('canvaBox');
  box.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.src = CANVA_URL;
  iframe.loading = 'lazy';
  iframe.allowFullscreen = true;
  iframe.allow = 'fullscreen';
  iframe.title = 'Présentation';
  box.appendChild(iframe);
}

/* ---------- Compteurs en direct ---------- */
function buildCounters() {
  $('counters').innerHTML = COUNTERS.map((c, i) => `
    <div class="counter">
      <div class="label">${c.label}</div>
      <div class="value" id="cv${i}">0</div>
      <div>${c.unit}</div>
      <div class="src">${c.src}</div>
    </div>`).join('');
  $('endCounters').innerHTML = COUNTERS.map((c, i) => `<div><b id="ce${i}">0</b><span>${c.unit}</span></div>`).join('');
}
function counterValue(c, secs) {
  const v = c.perSec * secs;
  return c.floor ? fmtNum(Math.floor(v)) : fmtNum(v, c.decimals || 0);
}

/* ---------- Calculateur du scroll ---------- */
let people = [{ id: 1, name: '', h: 2 }, { id: 2, name: '', h: 4.5 }, { id: 3, name: '', h: 3 }];
let nextId = 4;
let period = 'an';
const PERIODS = { jour: [1, 'par jour'], semaine: [7, 'par semaine'], an: [365, 'par an'] };

const grams = (g) => g >= 1e6 ? fmtNum(g / 1e6, 2) + ' t' : g >= 1000 ? fmtNum(g / 1000, 1) + ' kg' : fmtNum(g) + ' g';
const hoursTxt = (h) => { const H = Math.floor(h), M = Math.round((h - H) * 60); return M ? `${H} h ${String(M).padStart(2, '0')}` : `${H} h`; };
const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function renderPeople() {
  const [mult, label] = PERIODS[period];
  $('people').innerHTML = people.map((p, i) => `
    <div class="person" data-id="${p.id}">
      <div class="phone"><div class="phone-fill" style="height:${p.h * 10}%"></div></div>
      <div class="person-body">
        <div class="person-top">
          <strong>${p.name ? esc(p.name) : 'Personne ' + (i + 1)}</strong>
          <button type="button" class="remove" aria-label="Supprimer personne ${i + 1}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <label>Prénom (facultatif)<input type="text" class="name" value="${esc(p.name)}" placeholder="ex. Lina" maxlength="20"></label>
        <label>Scroll par jour : <span class="hours">${hoursTxt(p.h)}</span>
          <input type="range" class="h" min="0" max="10" step="0.5" value="${p.h}"></label>
        <div class="co2">${grams(p.h * CO2_PER_HOUR * mult)} ${label}</div>
      </div>
    </div>`).join('');
  $('emptyPeople').hidden = people.length > 0;
  renderResults();
}

function renderResults() {
  const [mult, label] = PERIODS[period];
  const n = people.length;
  const sumH = people.reduce((a, p) => a + p.h, 0);
  const g = sumH * CO2_PER_HOUR * mult;
  const hTot = sumH * mult;
  $('resLabel').textContent = `${n} personne${n > 1 ? 's' : ''} · ${label}`;
  $('resTotal').textContent = grams(g);
  $('resHours').textContent = `${hoursTxt(hTot)} d'écran au total`;
  const li = (v, t) => `<li><b>${v}</b><span>${t}</span></li>`;
  $('equivs').innerHTML =
    li(fmtNum(g / 142, 1), 'km en voiture thermique') +
    li(fmtNum(g / 142 / 775, 2), 'trajets Paris → Marseille en voiture') +
    li(fmtNum(hTot / 24, 1), "jours entiers passés devant l'écran");
  $('instead').innerHTML =
    li(fmtNum(hTot / 6), 'livres lus (≈ 6 h par livre)') +
    li(fmtNum(hTot / 1.5), 'films vus au cinéma entre amis') +
    li(fmtNum(hTot / 4), 'randonnées de 4 h en pleine nature');
  const avg = n ? sumH / n : 0;
  $('france').textContent = fmtNum(avg * CO2_PER_HOUR * 365 * 68e6 / 1e6) + ' tonnes';
}

// Mise à jour d'une carte sans tout redessiner (le curseur reste fluide)
function updateCard(card, p) {
  const [mult, label] = PERIODS[period];
  card.querySelector('.phone-fill').style.height = p.h * 10 + '%';
  card.querySelector('.hours').textContent = hoursTxt(p.h);
  card.querySelector('.co2').textContent = `${grams(p.h * CO2_PER_HOUR * mult)} ${label}`;
  const idx = people.indexOf(p);
  card.querySelector('.person-top strong').textContent = p.name || 'Personne ' + (idx + 1);
}

$('people').addEventListener('input', (e) => {
  const card = e.target.closest('.person');
  if (!card) return;
  const p = people.find((x) => x.id === +card.dataset.id);
  if (e.target.classList.contains('h')) p.h = parseFloat(e.target.value);
  if (e.target.classList.contains('name')) p.name = e.target.value.trim();
  updateCard(card, p);
  renderResults();
});
$('people').addEventListener('click', (e) => {
  const btn = e.target.closest('.remove');
  if (!btn) return;
  const card = btn.closest('.person');
  card.classList.add('removing');
  setTimeout(() => {
    people = people.filter((x) => x.id !== +card.dataset.id);
    renderPeople();
  }, 230);
});
$('addPerson').addEventListener('click', () => { people.push({ id: nextId++, name: '', h: 3 }); renderPeople(); });
$('addFive').addEventListener('click', () => { for (let k = 0; k < 5; k++) people.push({ id: nextId++, name: '', h: 3 }); renderPeople(); });
$('clearPeople').addEventListener('click', () => { people = []; renderPeople(); });
document.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => {
  period = b.dataset.period;
  document.querySelectorAll('[data-period]').forEach((x) => x.classList.toggle('active', x === b));
  renderPeople();
}));

/* ---------- Banquise ---------- */
const CHUNKS = [[60, 190], [190, 300], [300, 420], [420, 540], [540, 650], [650, 770], [770, 900]];
const FALL_ORDER = [6, 0, 5, 1, 4, 2, 3]; // ordre dans lequel les blocs tombent
const ICE_LINES = [
  "La glace de mer réfléchit le soleil. Quand elle fond, l'océan sombre absorbe la chaleur, et la fonte s'accélère.",
  'Chaque seconde, environ 12 600 tonnes de glace disparaissent des calottes du Groenland et de l’Antarctique.',
  "Cette eau fait monter le niveau des mers, et menace les côtes où vivent des centaines de millions de personnes."
];
function buildIce() {
  const NS = 'http://www.w3.org/2000/svg';
  CHUNKS.forEach(([a, b], i) => {
    const top = 205 - (i % 3) * 9;
    const poly = document.createElementNS(NS, 'polygon');
    poly.setAttribute('points', `${a},${top + 8} ${(a + b) / 2},${top} ${b},${top + 4} ${b - 6},258 ${a + 6},262`);
    poly.setAttribute('class', 'chunk');
    const dir = i < 3 ? -1 : 1;
    poly.style.setProperty('--rot', dir * 3 + 'deg');
    poly.style.setProperty('--dx', dir * 30 + 'px');
    poly.style.setProperty('--fall', dir * 24 + 'deg');
    $('chunks').appendChild(poly);
    if (i > 0) {
      const crack = document.createElementNS(NS, 'path');
      crack.setAttribute('d', `M${a},${top} l6,18 l-8,16 l7,20`);
      crack.setAttribute('class', 'crack');
      $('cracks').appendChild(crack);
    }
  });
  // Barre du chrono : 10 segments = 10 minutes
  $('collapseBar').innerHTML = Array.from({ length: 10 }, () => '<div class="seg"></div>').join('');
}

let lastLine = -1;
function updateIce(timeProgress) {
  const sec = $('banquise');
  const rect = sec.getBoundingClientRect();
  const vh = window.innerHeight;
  const scrollProg = Math.min(1, Math.max(0, (vh * 0.6 - rect.top) / (rect.height - vh * 0.4)));
  const crack = Math.max(scrollProg, timeProgress * 0.3);

  const chunks = $('chunks').children;
  for (let i = 0; i < chunks.length; i++) {
    const rank = FALL_ORDER.indexOf(i);
    chunks[i].classList.toggle('fallen', crack > (rank + 1) / 8);
    chunks[i].classList.toggle('wobble', crack > rank / 8 + 0.04 && crack <= (rank + 1) / 8);
  }
  const cracks = $('cracks').children;
  for (let i = 0; i < cracks.length; i++) cracks[i].classList.toggle('show', crack > 0.03 + i * 0.05);

  const waterY = 250 - crack * 26;
  $('water').setAttribute('y', waterY);
  $('waterLine').setAttribute('y', waterY);

  const line = Math.min(2, Math.floor(crack * 3));
  if (line !== lastLine) { lastLine = line; $('iceLine').textContent = ICE_LINES[line]; }
}

function updateBar(e) {
  const rem = DURATION - e;
  const color = rem > 5 * 60000 ? '#7CC4FA' : rem > 2 * 60000 ? '#FF8A3D' : '#FF5A5A';
  const minutesGone = Math.floor(e / 60000);
  [...$('collapseBar').children].forEach((seg, i) => {
    // le segment du haut tombe en premier
    seg.classList.toggle('fallen', 9 - i < minutesGone);
    seg.style.background = color;
  });
}

/* ---------- Boucle principale ---------- */
let finished = false;
function loop() {
  const e = elapsed();
  const rem = DURATION - e;
  const secs = e / 1000;
  const clock = fmtClock(rem);
  const remS = Math.ceil(rem / 1000);

  $('clock').textContent = clock;
  $('clock2').textContent = clock;
  $('clock3').textContent = clock;
  $('clockWords').textContent = `${Math.floor(remS / 60)} min ${remS % 60} s restantes`;
  if (timer.started) document.title = `${clock} · Top Chrono`;

  drawHourglass(e / DURATION);
  COUNTERS.forEach((c, i) => {
    const v = counterValue(c, secs);
    $('cv' + i).textContent = v;
    $('ce' + i).textContent = v;
  });
  $('iceLost').textContent = fmtNum(ICE_PER_SEC * secs);
  updateIce(e / DURATION);
  updateBar(e);

  if (timer.started && rem <= 0 && !finished) {
    finished = true;
    timer.running = false;
    timer.acc = DURATION;
    $('pauseBtn').disabled = true;
    $('endTitle').textContent = 'Pendant ces 10 minutes, dans le monde :';
    document.body.classList.add('finished');
    $('fin').scrollIntoView({ behavior: 'smooth' });
  }
  requestAnimationFrame(loop);
}

buildCounters();
buildIce();
renderPeople();
requestAnimationFrame(loop);
