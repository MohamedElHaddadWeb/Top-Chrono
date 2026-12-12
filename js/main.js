/* ===== Top Chrono — logique du site ===== */

// Colle ici le lien de ta présentation Canva (Partager → Intégrer → lien qui finit par "?embed").
// Exemple : 'https://www.canva.com/design/XXXXXXX/view?embed'
const CANVA_URL = '';

const DURATION = 10 * 60 * 1000; // 10 minutes
const CO2_PER_HOUR = 36;         // g de CO₂ par heure de vidéo/scroll (AIE, moyenne mondiale)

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
  $('gauge').classList.add('show');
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
    placeGauge();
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
function skip(ms) {
  if (!timer.started) return;
  timer.acc = Math.min(DURATION, Math.max(0, elapsed() + ms));
  timer.t0 = performance.now();
  if (finished && timer.acc < DURATION) {   // on revient en arrière après la fin
    finished = false;
    timer.running = true;
    $('pauseBtn').disabled = false;
    $('pauseBtn').textContent = 'Pause';
    document.body.classList.remove('finished');
    $('endTitle').textContent = 'Pendant ce temps, dans le monde :';
  }
  const c = $('clock');
  c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
}
function reset() {
  location.hash = '';
  location.reload();
}

$('startBtn').addEventListener('click', start);
$('pauseBtn').addEventListener('click', togglePause);
$('backBtn').addEventListener('click', () => skip(-10000));
$('fwdBtn').addEventListener('click', () => skip(10000));
$('speedBtn').addEventListener('click', toggleSpeed);
$('resetBtn').addEventListener('click', reset);
$('restartBtn').addEventListener('click', reset);
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (!timer.started) return;
  if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  if (e.code === 'ArrowLeft') { e.preventDefault(); skip(-10000); }
  if (e.code === 'ArrowRight') { e.preventDefault(); skip(10000); }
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
  document.querySelectorAll('.counter, .results, .canva-box').forEach((el) => { el.classList.add('reveal'); rev.observe(el); });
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
const CAR_G_PER_KM = 142;          // voiture thermique moyenne (ADEME)
const TANGER_TETOUAN_KM = 60;      // trajet routier ≈ 60 km
const MOROCCO_POP = 36.8e6;        // HCP, RGPH 2024

let people = [{ id: 1, name: '', hours: '' }];
let nextId = 2;
let period = 'an';
let resultsShown = false;
const PERIODS = { jour: [1, 'par jour'], semaine: [7, 'par semaine'], an: [365, 'par an'] };

const grams = (g) => g >= 1e6 ? fmtNum(g / 1e6, 2) + ' t' : g >= 1000 ? fmtNum(g / 1000, 1) + ' kg' : fmtNum(g) + ' g';
const hoursTxt = (h) => { const H = Math.floor(h), M = Math.round((h - H) * 60); return M ? `${H} h ${String(M).padStart(2, '0')}` : `${H} h`; };
const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

// Accepte "3", "2,5", "2.5", "2h30", "2 h 30"
function parseHours(txt) {
  const t = txt.trim().toLowerCase().replace(/\s+/g, '');
  if (t === '') return null;
  let m = t.match(/^(\d+)h(\d{1,2})?$/);
  if (m) return +m[1] + (m[2] ? +m[2] / 60 : 0);
  m = t.match(/^\d+([.,]\d+)?$/);
  if (m) return parseFloat(t.replace(',', '.'));
  return NaN;
}
const label = (p, i) => p.name || 'Personne ' + (i + 1);

function renderPeople() {
  $('people').innerHTML = people.map((p, i) => {
    const h = parseHours(p.hours);
    const fill = h > 0 ? Math.min(100, h / 10 * 100) : 0;
    return `
    <div class="person" data-id="${p.id}">
      <div class="phone"><div class="phone-fill" style="height:${fill}%"></div></div>
      <div class="person-body">
        <div class="person-top">
          <strong>${esc(label(p, i))}</strong>
          <button type="button" class="remove" aria-label="Supprimer ${esc(label(p, i))}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>
        <label>Prénom<input type="text" class="name" value="${esc(p.name)}" maxlength="20" autocomplete="off"></label>
        <label>Temps d'écran par jour
          <span class="hours-field"><input type="text" class="h" inputmode="decimal" value="${esc(p.hours)}" autocomplete="off"><span>h</span></span>
        </label>
        <div class="co2"></div>
      </div>
    </div>`;
  }).join('');
  $('emptyPeople').hidden = people.length > 0;
  refresh();
}

// Liste des problèmes ; vide = tout est rempli correctement
function validate() {
  const errors = [];
  if (people.length === 0) errors.push({ msg: 'Ajoute au moins une personne.' });
  people.forEach((p, i) => {
    const h = parseHours(p.hours);
    if (!p.name && h === null) errors.push({ id: p.id, msg: `Personne ${i + 1} n'a ni prénom ni temps d'écran : remplis-la ou supprime-la.` });
    else if (h === null) errors.push({ id: p.id, msg: `Il manque le temps d'écran de ${p.name}.` });
    else if (isNaN(h) || h < 0 || h > 24) errors.push({ id: p.id, msg: `Le temps d'écran de ${label(p, i)} n'est pas valide (un nombre entre 0 et 24, par ex. 3 ou 2,5).` });
  });
  return errors;
}

function showErrors(errors) {
  const box = $('calcError');
  box.hidden = errors.length === 0;
  box.innerHTML = errors.map((e) => `<div>${esc(e.msg)}</div>`).join('');
  const bad = new Set(errors.map((e) => e.id));
  document.querySelectorAll('.person').forEach((c) => c.classList.toggle('invalid', bad.has(+c.dataset.id)));
}

// Met à jour les résultats s'ils sont affichés ; les cache si une donnée devient incomplète
function refresh() {
  if (!resultsShown) return;
  const errors = validate();
  if (errors.length) { hideResults(); return; }
  computeResults();
}
function hideResults() {
  resultsShown = false;
  $('resultsBox').hidden = true;
  $('showResults').textContent = 'Montrer les résultats';
  document.querySelectorAll('.person .co2').forEach((el) => { el.textContent = ''; });
}

function computeResults() {
  const [mult, plabel] = PERIODS[period];
  const hs = people.map((p) => parseHours(p.hours));
  const n = people.length;
  const sumH = hs.reduce((a, h) => a + h, 0);
  const g = sumH * CO2_PER_HOUR * mult;
  const hTot = sumH * mult;
  document.querySelectorAll('.person').forEach((card, i) => {
    card.querySelector('.co2').textContent = `${grams(hs[i] * CO2_PER_HOUR * mult)} ${plabel}`;
  });
  $('resLabel').textContent = `${n} personne${n > 1 ? 's' : ''} · ${plabel}`;
  $('resTotal').textContent = grams(g);
  $('resHours').textContent = `${hoursTxt(hTot)} d'écran au total`;
  const li = (v, t) => `<li><b>${v}</b><span>${t}</span></li>`;
  $('equivs').innerHTML =
    li(fmtNum(g / CAR_G_PER_KM, 1), 'km en voiture thermique') +
    li(fmtNum(g / CAR_G_PER_KM / TANGER_TETOUAN_KM, 2), 'trajets Tanger → Tétouan en voiture') +
    li(fmtNum(hTot / 24, 1), "jours entiers passés devant l'écran");
  $('instead').innerHTML =
    li(fmtNum(hTot / 6), 'livres lus (≈ 6 h par livre)') +
    li(fmtNum(hTot / 1.5), 'matchs de foot regardés entre amis') +
    li(fmtNum(hTot / 4), 'randonnées de 4 h dans le Rif');
  const avg = n ? sumH / n : 0;
  $('country').textContent = fmtNum(avg * CO2_PER_HOUR * 365 * MOROCCO_POP / 1e6) + ' tonnes';
}

$('showResults').addEventListener('click', () => {
  if (resultsShown) { hideResults(); showErrors([]); return; }
  const errors = validate();
  showErrors(errors);
  if (errors.length) return;
  resultsShown = true;
  $('resultsBox').hidden = false;
  $('showResults').textContent = 'Masquer les résultats';
  computeResults();
  $('resultsBox').classList.remove('appear'); void $('resultsBox').offsetWidth; $('resultsBox').classList.add('appear');
});

$('people').addEventListener('input', (e) => {
  const card = e.target.closest('.person');
  if (!card) return;
  const p = people.find((x) => x.id === +card.dataset.id);
  const i = people.indexOf(p);
  if (e.target.classList.contains('h')) {
    p.hours = e.target.value;
    const h = parseHours(p.hours);
    card.querySelector('.phone-fill').style.height = (h > 0 ? Math.min(100, h * 10) : 0) + '%';
  }
  if (e.target.classList.contains('name')) {
    p.name = e.target.value.trim();
    card.querySelector('.person-top strong').textContent = label(p, i);
  }
  // si un message d'erreur est affiché, il se met à jour pendant qu'on corrige
  if (!$('calcError').hidden) showErrors(validate());
  refresh();
});
$('people').addEventListener('click', (e) => {
  const btn = e.target.closest('.remove');
  if (!btn) return;
  const card = btn.closest('.person');
  card.classList.add('removing');
  setTimeout(() => {
    people = people.filter((x) => x.id !== +card.dataset.id);
    renderPeople();
    if (!$('calcError').hidden) showErrors(validate());
  }, 230);
});
function addPeople(k) {
  for (let j = 0; j < k; j++) people.push({ id: nextId++, name: '', hours: '' });
  renderPeople();
  const inputs = document.querySelectorAll('.person .name');
  inputs[inputs.length - k].focus({ preventScroll: true });
}
$('addPerson').addEventListener('click', () => addPeople(1));
$('addFive').addEventListener('click', () => addPeople(5));
$('clearPeople').addEventListener('click', () => { people = []; hideResults(); showErrors([]); renderPeople(); });
document.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => {
  period = b.dataset.period;
  document.querySelectorAll('[data-period]').forEach((x) => x.classList.toggle('active', x === b));
  refresh();
}));

/* ---------- Banquise ---------- */
// Le corps de gauche reste en place ; 8 blocs se détachent un par un, de droite à gauche,
// pendant environ 20 secondes dès que la banquise apparaît à l'écran.
const SLAB_EDGES = [360, 415, 470, 525, 580, 635, 690, 745, 800];
const TOP_Y = [148, 154, 146, 152, 158, 147, 155, 150, 156];
const ICE_START = 0.8;      // s avant la première fissure
const ICE_STEP = 2.4;       // s entre deux blocs
const ICE_LINES = [
  "La glace de mer réfléchit le soleil. Quand elle fond, l'océan sombre absorbe la chaleur, et la fonte s'accélère.",
  'Chaque seconde, environ 12 600 tonnes de glace disparaissent des calottes du Groenland et de l’Antarctique.',
  "Cette eau fait monter le niveau des mers, et menace les côtes du monde entier, y compris celles du Maroc.",
  'Ce qui a mis des milliers d’années à se former peut disparaître en quelques décennies.'
];
const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs, parent) {
  const el = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  parent.appendChild(el);
  return el;
}
// Dessine un morceau de glace : face, dessus enneigé, strates
function drawIce(parent, x1, x2, y1, y2, frontSlant) {
  const mid = (x1 + x2) / 2, ymid = Math.min(y1, y2) - 4;
  svgEl('polygon', { class: 'ice-face', points: `${x1},${y1} ${mid},${ymid} ${x2},${y2} ${x2 + frontSlant},296 ${mid},310 ${x1},302` }, parent);
  svgEl('polygon', { class: 'ice-top', points: `${x1},${y1} ${mid},${ymid} ${x2},${y2} ${x2},${y2 + 12} ${mid},${ymid + 13} ${x1},${y1 + 12}` }, parent);
  [205, 235].forEach((y, k) => svgEl('path', { class: 'ice-strata', d: `M${x1},${y + k * 2} Q${mid},${y + 5} ${x2},${y - 1}` }, parent));
}
let slabEls = [];
function buildIce() {
  const body = $('iceBody');
  body.innerHTML = ''; $('slabs').innerHTML = ''; $('splashes').innerHTML = '';
  svgEl('polygon', { class: 'ice-face', points: '0,158 60,150 130,156 200,144 270,152 330,146 360,148 360,302 320,314 240,306 150,318 70,308 0,316' }, body);
  svgEl('polygon', { class: 'ice-top', points: '0,158 60,150 130,156 200,144 270,152 330,146 360,148 360,160 330,158 270,164 200,156 130,168 60,162 0,170' }, body);
  [205, 235].forEach((y) => svgEl('path', { class: 'ice-strata', d: `M0,${y} Q180,${y + 10} 360,${y - 2}` }, body));

  slabEls = [];
  for (let i = 0; i < SLAB_EDGES.length - 1; i++) {
    const a = SLAB_EDGES[i], b = SLAB_EDGES[i + 1];
    const g = svgEl('g', { class: 'slab' }, $('slabs'));
    g.style.setProperty('--dx', 30 + (i % 3) * 18 + 'px');
    g.style.setProperty('--rot', 18 + (i % 4) * 7 + 'deg');
    drawIce(g, a, b, TOP_Y[i], TOP_Y[i + 1], i === SLAB_EDGES.length - 2 ? 12 : 0);
    const crack = svgEl('path', { class: 'crack', d: `M${a},${TOP_Y[i] - 2} l5,22 l-7,20 l6,24 l-5,26 l4,40 l-3,20` }, $('slabs'));
    const splash = svgEl('ellipse', { class: 'splash', cx: (a + b) / 2 + 45, cy: 262, rx: 55, ry: 9 }, $('splashes'));
    slabEls.push({ g, crack, splash, a, b, top: Math.min(TOP_Y[i], TOP_Y[i + 1]) });
  }
  $('collapseBar').innerHTML = Array.from({ length: 10 }, () => '<div class="seg"></div>').join('');
}

let iceStart = null;     // moment où l'effondrement a commencé
let chipsDone = 0;
let lastLine = -1;
// Petits éclats de glace qui tombent du bord entre deux gros blocs
function dropChip(x, y) {
  const w = 8 + Math.random() * 10;
  const chip = svgEl('polygon', { class: 'chip', points: `${x - w},${y} ${x},${y - 6} ${x + 3},${y + w}` }, $('slabs'));
  chip.style.setProperty('--cx', 10 + Math.random() * 25 + 'px');
  requestAnimationFrame(() => requestAnimationFrame(() => chip.classList.add('drop')));
  setTimeout(() => chip.remove(), 3500);
}
function updateIce() {
  if (document.body.classList.contains('locked')) return; // page pas encore ouverte
  if (iceStart === null) {
    const rect = document.querySelector('.ice-scene').getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.6 && rect.bottom > 0) iceStart = performance.now();
    else return;
  }
  const t = (performance.now() - iceStart) / 1000;
  let fallen = 0;
  const n = slabEls.length;
  for (let k = 0; k < n; k++) {
    const s = slabEls[n - 1 - k];               // le bloc le plus à droite part en premier
    const crackAt = ICE_START + k * ICE_STEP;
    const shakeAt = crackAt + 0.7;
    const fallAt = crackAt + 1.7;
    if (t > crackAt) s.crack.classList.add('show');
    if (t > shakeAt && t <= fallAt) s.g.classList.add('shake');
    if (t > fallAt && !s.g.classList.contains('fallen')) {
      s.g.classList.remove('shake');
      s.g.classList.add('fallen');
      s.crack.style.opacity = 0;
      s.splash.classList.add('go');
    }
    if (s.g.classList.contains('fallen')) fallen++;
  }
  // un éclat tombe à mi-chemin entre deux gros blocs
  const chipTimes = n;
  while (chipsDone < chipTimes && t > ICE_START + chipsDone * ICE_STEP + 1.2) {
    const front = slabEls[Math.max(0, n - 1 - chipsDone)];
    dropChip(front.b - 6, front.top + 10);
    chipsDone++;
  }
  const waterY = 262 - fallen * 2;
  $('water').setAttribute('y', waterY);
  $('waterLine').setAttribute('y', waterY);
  const line = fallen === 0 ? 0 : fallen < 4 ? 1 : fallen < n ? 2 : 3;
  if (line !== lastLine) { lastLine = line; $('iceLine').textContent = ICE_LINES[line]; }
}
function replayIce() {
  buildIce();
  iceStart = performance.now();
  chipsDone = 0;
  lastLine = -1;
}

/* ---------- Jauge verticale ---------- */
function placeGauge() { $('gauge').style.top = $('topbar').offsetHeight + 16 + 'px'; }
window.addEventListener('resize', placeGauge);
function buildGauge() {
  $('gaugeTicks').innerHTML = Array.from({ length: 11 }, (_, i) => `<i style="top:calc(${i * 10}% - 1px)"></i>`).join('');
}
function updateGauge(p, clock) {
  const pct = (p * 100).toFixed(2) + '%';
  $('gaugeFill').style.height = pct;
  $('gaugeMarker').style.top = pct;
  $('gaugeLabel').textContent = clock;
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
  updateIce();
  updateGauge(e / DURATION, clock);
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
buildGauge();
$('replayIce').addEventListener('click', replayIce);
renderPeople();
requestAnimationFrame(loop);
