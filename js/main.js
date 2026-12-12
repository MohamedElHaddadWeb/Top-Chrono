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
function runTypewriter() {
  const el = $('typewriter');
  const text = 'Chaque minute, le monde change.';
  let i = 0;
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 55);
    else el.classList.add('done');
  };
  setTimeout(tick, 400);
}

/* ---------- Écran d'entrée : le clic débloque le son (obligatoire dans les navigateurs) ---------- */
$('enterBtn').addEventListener('click', () => {
  Sound.init();
  Sound.voidSuck();
  $('gate').classList.add('out');
  $('hero').classList.add('play');
  runTypewriter();
  setTimeout(() => $('gate').remove(), 1700);
});
function updateSoundBtn() {
  $('soundBtn').classList.toggle('muted', Sound.isMuted());
  $('soundBtn').setAttribute('aria-label', Sound.isMuted() ? 'Activer le son' : 'Couper le son');
}
$('soundBtn').addEventListener('click', () => { Sound.init(); Sound.toggle(); updateSoundBtn(); });
updateSoundBtn();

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
  Sound.startHit();
  Sound.startDrone();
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
    Sound.startDrone();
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
  if (e.code === 'KeyM') { Sound.init(); Sound.toggle(); updateSoundBtn(); return; }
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
    if (id !== 'canva') Sound.swell();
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

const MAX_HOURS = 24;
// Accepte "3", "2,5" ou "2.5"
function parseHours(txt) {
  const t = txt.trim();
  if (t === '') return null;
  if (!/^\d+([.,]\d*)?$/.test(t)) return NaN;
  return parseFloat(t.replace(',', '.'));
}
// Ne garde que les chiffres et une seule virgule (pas de lettres)
function cleanHours(v) {
  v = v.replace(/[^\d.,]/g, '').replace('.', ',');
  const i = v.indexOf(',');
  if (i !== -1) v = v.slice(0, i + 1) + v.slice(i + 1).replace(/[.,]/g, '').slice(0, 2);
  return v.slice(0, 5);
}
const tooMuch = (h) => h !== null && !isNaN(h) && h > MAX_HOURS;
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
        <div class="field-error" ${tooMuch(h) ? '' : 'hidden'}>Maximum ${MAX_HOURS} h par jour.</div>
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
    else if (isNaN(h)) errors.push({ id: p.id, msg: `Le temps d'écran de ${label(p, i)} n'est pas valide (par ex. 3 ou 2,5).` });
    else if (h > MAX_HOURS) errors.push({ id: p.id, msg: `${label(p, i)} : ${fmtNum(h, 2)} h, c'est impossible ! Une journée ne dure que ${MAX_HOURS} h.` });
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
    const cleaned = cleanHours(e.target.value);
    if (cleaned !== e.target.value) e.target.value = cleaned;
    p.hours = cleaned;
    const h = parseHours(p.hours);
    card.querySelector('.phone-fill').style.height = (h > 0 ? Math.min(100, h * 10) : 0) + '%';
    // alerte immédiate si plus de 24 h
    card.querySelector('.field-error').hidden = !tooMuch(h);
    card.classList.toggle('invalid', tooMuch(h));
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
// Banquise dessinée par le code : morceaux de tailles et de formes différentes, séparés par
// des fissures irrégulières. Dès qu'elle apparaît, ils se détachent un à un (≈ 20 s) :
// fissure → penche → bascule → plonge → flotte ou coule. Chaque morceau a son propre mouvement.
const WATER = 262;
const ICE_TOTAL = 18;        // s : moment où le dernier morceau commence à tomber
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
// Hasard "fixe" : la banquise a toujours la même forme d'une visite à l'autre
function seeded(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const pts = (arr) => arr.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

let pieces = [];
let iceStart = null, lastLine = -1, waterLevel = WATER;

function buildIce() {
  const R = seeded(2026);
  ['iceBody', 'slabs', 'splashes'].forEach((id) => { $(id).innerHTML = ''; });
  pieces = []; iceStart = null; lastLine = -1; waterLevel = WATER;

  // Surface supérieure irrégulière
  const surf = (x) => 150 + 6 * Math.sin(x / 47) + 4 * Math.sin(x / 13 + 1.7) + 3 * Math.sin(x / 7.3);
  // Fissures : lignes brisées du haut jusque sous l'eau
  const edges = [330];
  while (edges[edges.length - 1] < 790) edges.push(edges[edges.length - 1] + 32 + R() * 58);
  edges[edges.length - 1] = Math.min(edges[edges.length - 1], 840);
  const crackLine = (x0) => {
    const slant = (R() - 0.5) * 18;
    const line = [[x0, surf(x0)]];
    for (let k = 1; k <= 6; k++) {
      const y = lerp(surf(x0), 300 + R() * 18, k / 6);
      line.push([x0 + slant * k / 6 + (R() - 0.5) * 12, y]);
    }
    return line;
  };
  const lines = edges.map(crackLine);
  const surfacePts = (x1, x2) => { const out = []; for (let x = x1; x < x2; x += 9) out.push([x, surf(x)]); out.push([x2, surf(x2)]); return out; };

  // Dessine un morceau délimité par deux fissures
  function drawPiece(parent, left, right) {
    const top = surfacePts(left[0][0], right[0][0]);
    const face = [...left, ...[...right].reverse(), ...[...top].reverse()];
    svgEl('polygon', { class: 'ice-face', points: pts(face) }, parent);
    const capDepth = 9 + R() * 6;
    svgEl('polygon', { class: 'ice-top', points: pts([...top, ...[...top].reverse().map(([x, y]) => [x, y + capDepth])]) }, parent);
    [196 + R() * 10, 228 + R() * 10].forEach((y) => {
      const x1 = left[0][0] + 2, x2 = right[0][0] - 2;
      svgEl('path', { class: 'ice-strata', d: `M${x1},${y} Q${(x1 + x2) / 2},${y + 4 + R() * 6} ${x2},${y - 2 + R() * 4}` }, parent);
    });
    // ombre bleutée en bas de la face
    svgEl('polygon', { class: 'ice-shade', points: pts([...left.slice(3), ...[...right.slice(3)].reverse()]) }, parent);
  }
  // Corps principal, fixe (du bord gauche jusqu'à la première fissure)
  const leftWall = [[-5, surf(0)], [-5, 312]];
  drawPiece($('iceBody'), leftWall, lines[0]);

  // Morceaux qui vont tomber, du plus avancé (droite) au plus proche
  const n = lines.length - 1;
  const order = [];
  for (let i = n - 1; i >= 0; i--) order.push(i);
  const gaps = order.map(() => 0.6 + R() * 1.6);
  const scale = (ICE_TOTAL - 1) / gaps.slice(0, -1).reduce((a, g) => a + g, 0);
  let tAcc = 1;
  order.forEach((i, k) => {
    const left = lines[i], right = lines[i + 1];
    const g = svgEl('g', { class: 'piece' }, $('slabs'));
    drawPiece(g, left, right);
    const crack = svgEl('path', { class: 'crack', d: 'M' + left.map(([x, y]) => `${x},${y}`).join(' L') }, $('slabs'));
    let len = 0;
    for (let k = 1; k < left.length; k++) len += Math.hypot(left[k][0] - left[k - 1][0], left[k][1] - left[k - 1][1]);
    crack.style.strokeDasharray = len; crack.style.strokeDashoffset = len;
    const width = right[0][0] - left[0][0];
    const floats = R() < 0.45;                              // certains flottent, d'autres coulent
    pieces.push({
      g, crack, len, width, floats,
      px: right[0][0] + (right[4][0] - right[0][0]), py: WATER,  // pivot : pied avant du morceau
      start: tAcc,
      crackDur: 1 + R() * 1.4,
      leanDur: 0.7 + R() * 1.6, lean: 2 + R() * 5,
      fallDur: 1.4 + R() * 1.6 + width / 90,
      angle: floats ? 25 + R() * 40 : 55 + R() * 50,
      drop: 70 + R() * 50, drift: 10 + R() * 45,
      sink: floats ? 6 + R() * 10 : 70 + R() * 60,
      bob: 2 + R() * 3, bobSpeed: 1.6 + R() * 1.4,
      state: 0
    });
    tAcc += gaps[k] * scale;
  });
}

// Gouttes et anneau quand un morceau touche l'eau
function splashAt(x, size) {
  const ring = svgEl('ellipse', { class: 'splash go', cx: x, cy: waterLevel, rx: 30 + size * 40, ry: 6 + size * 4 }, $('splashes'));
  setTimeout(() => ring.remove(), 2000);
  const count = 5 + Math.round(size * 6);
  for (let k = 0; k < count; k++) {
    const d = svgEl('circle', { class: 'droplet', cx: x + (Math.random() - 0.5) * 30, cy: waterLevel, r: 1.5 + Math.random() * 2.5 }, $('splashes'));
    d.style.setProperty('--x', (Math.random() - 0.5) * 120 * size + 'px');
    d.style.setProperty('--h', -(30 + Math.random() * 70 * size) + 'px');
    d.style.animationDuration = 0.9 + Math.random() * 0.6 + 's';
    setTimeout(() => d.remove(), 1700);
  }
}
// Petits éclats qui tombent pendant qu'un morceau penche
function dropChip(x, y) {
  const w = 4 + Math.random() * 8;
  const chip = svgEl('polygon', { class: 'chip', points: `${x - w},${y} ${x},${y - 5} ${x + 3},${y + w}` }, $('slabs'));
  chip.style.setProperty('--cx', 8 + Math.random() * 25 + 'px');
  chip.style.transitionDuration = 1.6 + Math.random() * 1.2 + 's';
  requestAnimationFrame(() => requestAnimationFrame(() => chip.classList.add('drop')));
  setTimeout(() => chip.remove(), 3200);
}

function updateIce() {
  if (document.body.classList.contains('locked')) return; // page pas encore ouverte
  if (iceStart === null) {
    const rect = document.querySelector('.ice-scene').getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.6 && rect.bottom > 0) iceStart = performance.now();
    else return;
  }
  const t = (performance.now() - iceStart) / 1000;
  let fallenCount = 0;
  pieces.forEach((p) => {
    const lt = t - p.start;
    if (lt < 0) return;
    // 1. la fissure se dessine
    const uc = clamp01(lt / p.crackDur);
    p.crack.style.strokeDashoffset = p.len * (1 - uc);
    if (p.state === 0) { p.state = 1; Sound.crack(); }
    let angle = 0, dx = 0, dy = 0, opacity = 1;
    const tLean = lt - p.crackDur * 0.7;
    const tFall = tLean - p.leanDur;
    // 2. le morceau penche lentement vers la mer
    if (tLean > 0) {
      const ul = clamp01(tLean / p.leanDur);
      angle = p.lean * ul * ul;
      if (p.state === 1 && ul > 0.4) { p.state = 2; dropChip(p.px - 4, 150 + Math.random() * 20); }
    }
    // 3. il bascule et tombe (accélère comme avec la gravité)
    if (tFall > 0) {
      p.crack.style.opacity = 0;
      const uf = clamp01(tFall / p.fallDur), g = uf * uf;
      angle = lerp(p.lean, p.angle, g);
      dy = p.drop * g; dx = p.drift * g;
      if (p.state === 2 && uf > 0.55) { p.state = 3; dropChip(p.px - 10, 170); }
      if (p.state < 4 && uf >= 1) {
        p.state = 4;
        splashAt(p.px + dx + 25, Math.min(1.4, p.width / 60));
        Sound.splash(Math.min(1.3, p.width / 60));
      }
    }
    // 4. dans l'eau : il ralentit, se balance, puis flotte ou coule doucement
    const tWater = tFall - p.fallDur;
    if (tWater > 0) {
      const ease = 1 - Math.exp(-tWater / 1.8);
      const bob = Math.sin(tWater * p.bobSpeed) * p.bob * Math.exp(-tWater / 4);
      angle = p.angle + (p.floats ? -8 : 6) * ease + bob * 0.6;
      dy = p.drop + p.sink * ease + bob;
      dx = p.drift + 12 * ease;
      opacity = p.floats ? 0.85 : 1 - 0.55 * ease;
    }
    if (p.state >= 4) fallenCount++;
    p.g.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${angle.toFixed(2)} ${p.px.toFixed(1)} ${p.py})`);
    p.g.style.opacity = opacity;
  });
  // l'eau monte doucement à chaque morceau tombé
  const target = WATER - fallenCount * 1.5;
  waterLevel += (target - waterLevel) * 0.03;
  $('water').setAttribute('y', waterLevel);
  $('waterLine').setAttribute('y', waterLevel);
  const n = pieces.length;
  const line = fallenCount === 0 ? 0 : fallenCount < n / 2 ? 1 : fallenCount < n ? 2 : 3;
  if (line !== lastLine) { lastLine = line; $('iceLine').textContent = ICE_LINES[line]; }
}
function replayIce() {
  buildIce();
  iceStart = performance.now();
}

/* ---------- Jauge verticale ---------- */
function placeGauge() { $('gauge').style.top = $('topbar').offsetHeight + 16 + 'px'; }
window.addEventListener('resize', placeGauge);
function buildGauge() {
  $('collapseBar').innerHTML = Array.from({ length: 10 }, () => '<div class="seg"></div>').join('');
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
let lastTickS = null;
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
  Sound.setTension(e / DURATION);
  if (timer.running && remS <= 60 && remS > 0 && remS !== lastTickS) Sound.tick(remS <= 10);
  lastTickS = remS;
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
    Sound.alarm();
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
