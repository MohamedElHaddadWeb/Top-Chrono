/* ===== Top Chrono — logique du site ===== */

// Lien de la présentation Canva (Partager → Intégrer → lien qui finit par "?embed").
// Exemple : 'https://www.canva.com/design/XXXXXXX/view?embed'
const CANVA_URL = 'https://www.canva.com/design/DAHdmyNCnvc/91fZ5rJZL6iBGY5onwh3sQ/view';

let DURATION = TC.minutes() * 60 * 1000; // 10 minutes par défaut, réglable dans l'espace administration
const CO2_PER_HOUR = 36;         // g de CO₂ par heure de vidéo/scroll (AIE, moyenne mondiale)

// Chiffres annuels ramenés à la seconde (voir les sources en bas de page)
const SECONDS_PER_YEAR = 365 * 24 * 3600;
const COUNTERS = [
  { label: 'CO₂ émis dans le monde', perSec: 42.2e9 / SECONDS_PER_YEAR, unit: 'tonnes de CO₂', src: 'Global Carbon Budget 2025' },
  { label: 'Glace perdue (Groenland, Antarctique et glaciers)', perSec: 670e9 / SECONDS_PER_YEAR, unit: 'tonnes de glace (≈ 21 000 par seconde)', src: 'NASA GRACE-FO ; GlaMBIE, Nature 2025' },
  { label: "Plastique arrivé dans l'océan", perSec: 11e9 / SECONDS_PER_YEAR, unit: 'kg de plastique', src: 'PNUE' },
  { label: 'Arbres abattus dans le monde', perSec: 15e9 / SECONDS_PER_YEAR, unit: 'arbres (≈ 15 milliards par an)', src: 'Crowther et al., Nature 2015' },
  { label: 'Décès causés par la pollution (air, eau, sols, produits toxiques)', perSec: 9e6 / SECONDS_PER_YEAR, unit: 'personnes, uniquement à cause de la pollution (≈ 1 décès sur 6 dans le monde)', src: 'Commission Lancet pollution & santé, 2022', floor: true },
  { label: 'Déchets électroniques produits', perSec: 62e9 / SECONDS_PER_YEAR, unit: 'kg (téléphones, écrans, câbles…)', src: 'ONU, Global E-waste Monitor 2024' },
  { label: 'Nourriture gaspillée', perSec: 1.05e9 / SECONDS_PER_YEAR, unit: 'tonnes de nourriture', src: 'PNUE, Food Waste Index 2024' }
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

/* Durée réglable : tous les « 10 » et « 10:00 » du site suivent la durée choisie */
const minutesText = () => { const m = DURATION / 60000; return m === 1 ? '1 minute' : m + ' minutes'; };
function paintDuration() {
  const m = DURATION / 60000, clock = fmtClock(DURATION);
  document.querySelectorAll('.tc-min').forEach((el) => { el.textContent = m; });
  document.querySelectorAll('.tc-mins').forEach((el) => { el.textContent = minutesText(); });
  document.querySelectorAll('.tc-clock').forEach((el) => { el.textContent = clock; });
  if (!timer.started) {
    document.title = `${clock} · Top Chrono`;
    $('clockWords').textContent = `${m} min 0 s restantes`;
  }
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = `Ce qui se passe dans le monde en ${minutesText()} : climat, pollution, impact invisible du numérique.`;
}
TC.on((c) => {
  if (timer.started) return;   // la durée change au prochain lancement, jamais en plein chrono
  DURATION = c.minutes * 60000;
  paintDuration();
});

/* ---------- Intro : machine à écrire ---------- */
function runTypewriter() {
  const el = $('typewriter');
  const text = TC.text('hero.kicker');
  el.setAttribute('aria-label', text);
  let i = 0;
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(tick, 55);
    else el.classList.add('done');
  };
  setTimeout(tick, 400);
}

/* ---------- Écran d'entrée : le clic débloque le son (obligatoire dans les navigateurs) ---------- */
// Le bouton est fendu en deux : moitié gauche = parcours normal, moitié droite = directement le Canva
let gateEntered = false;
window.gateDragged = false;   // un glissement des deux moitiés (geste secret) n'est pas un clic
$('enterBtn').addEventListener('click', (e) => {
  if (window.gateDragged) { window.gateDragged = false; return; }
  if (gateEntered) return;
  gateEntered = true;
  const r = $('enterBtn').getBoundingClientRect();
  const right = e.detail > 0 && e.clientX > r.left + r.width * 0.515;
  Sound.init();
  Sound.crack();
  Sound.voidSuck();
  $('enterBtn').classList.add(right ? 'broken-right' : 'broken');
  if (right) Sound.swell();
  setTimeout(() => {
    $('gate').classList.add('out');
    if (right) { $('startBtn').textContent = 'Passer au Canva'; $('startBtn').dataset.mode = 'canva'; }
    $('hero').classList.add('play'); runTypewriter();
  }, 700);
  setTimeout(() => $('gate').remove(), 2400);
});

/* ---------- Entrée par la droite : seulement le Canva, puis compte à rebours ---------- */
function openCanvaMode() {
  $('hero').hidden = true;
  $('hero').classList.remove('leaving');
  document.body.classList.add('canva-mode');
  window.scrollTo({ top: 0 });
  window.dispatchEvent(new Event('tc:canva'));   // le petit carré d'outils apparaît aussi ici
}
$('canvaGo').addEventListener('click', () => {
  if (timer.started || $('canvaGo').disabled) return;
  $('canvaGo').disabled = true;
  runCountdown();
});
/* Compte à rebours 5 → 0, puis le chrono monte dans la barre (dans les deux entrées) */
let countdownOn = false;
function runCountdown() {
  if (countdownOn || timer.started) return;
  countdownOn = true;
  const cd = $('cd'), num = $('cdNum');
  let h = '';
  for (let i = 0; i < 26; i++) {
    const sz = (2 + Math.random() * 3).toFixed(1);
    h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${sz}px;height:${sz}px;animation-delay:${(-Math.random() * 6).toFixed(1)}s"></i>`;
  }
  $('cdDust').innerHTML = h;
  cd.hidden = false; void cd.offsetWidth; cd.classList.add('in');
  Sound.riser(5.2);
  [5, 4, 3, 2, 1, 0].forEach((n, k) => setTimeout(() => {
    num.textContent = n;
    num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
    $('cdProg').style.strokeDashoffset = (100 - k * 20).toString();
    cd.style.setProperty('--hot', (k / 5).toFixed(2));
    Sound.countBeat(n);
  }, 300 + k * 1000));
  setTimeout(() => { cd.classList.add('ready'); }, 5900);          // le 0 laisse place à 10:00
  setTimeout(() => {
    start($('cdClock'));
    cd.classList.add('out');
    setTimeout(() => { cd.hidden = true; }, 1200);
  }, 7000);
}
function updateSoundBtn() {
  $('soundBtn').classList.toggle('muted', Sound.isMuted());
  $('soundBtn').setAttribute('aria-label', Sound.isMuted() ? 'Activer le son' : 'Couper le son');
}
$('soundBtn').addEventListener('click', (e) => {
  if (volDragged) { volDragged = false; e.preventDefault(); return; }   // un glissement n'est pas un clic
  Sound.init(); Sound.toggle(); updateSoundBtn();
});

/* Volume : appuyer sur le bouton son et glisser vers le haut fait apparaître une jauge */
let volDragged = false;
(() => {
  const btn = $('soundBtn'), gauge = $('volGauge'), track = gauge.querySelector('.vol-track');
  let drag = null, hideT = null;
  const show = () => { clearTimeout(hideT); gauge.classList.add('show'); };
  const hideSoon = (ms = 1400) => { clearTimeout(hideT); hideT = setTimeout(() => gauge.classList.remove('show'), ms); };
  function paint(v) {
    $('volFill').style.height = (v * 100) + '%';
    $('volKnob').style.bottom = `calc(${(v * 100).toFixed(1)}% - 8px)`;
    $('volPct').textContent = Math.round(v * 100) + ' %';
  }
  function setFromY(y) {
    const r = track.getBoundingClientRect();
    const v = Math.max(0, Math.min(1, (r.bottom - y) / r.height));
    Sound.init(); Sound.setLevel(v); paint(v);
    if (Sound.isMuted() && v > 0) { Sound.toggle(); updateSoundBtn(); }
  }
  paint(Sound.getLevel());
  btn.addEventListener('pointerdown', (e) => {
    drag = { y: e.clientY, start: Sound.getLevel(), on: false };
    btn.setPointerCapture(e.pointerId);
  });
  btn.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = drag.y - e.clientY;
    if (!drag.on && Math.abs(dy) > 6) { drag.on = true; volDragged = true; show(); }
    if (drag.on) {
      const h = track.getBoundingClientRect().height;
      const v = Math.max(0, Math.min(1, drag.start + dy / h));
      Sound.init(); Sound.setLevel(v); paint(v);
      if (Sound.isMuted() && v > 0) { Sound.toggle(); updateSoundBtn(); }
    }
  });
  const end = () => { if (drag && drag.on) hideSoon(); drag = null; };
  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointercancel', end);
  // la jauge elle-même se règle aussi au doigt ou à la souris tant qu'elle est visible
  let gDrag = false;
  gauge.addEventListener('pointerdown', (e) => { gDrag = true; gauge.setPointerCapture(e.pointerId); show(); setFromY(e.clientY); });
  gauge.addEventListener('pointermove', (e) => { if (gDrag) setFromY(e.clientY); });
  gauge.addEventListener('pointerup', () => { gDrag = false; hideSoon(); });
  gauge.addEventListener('pointerenter', show);
  gauge.addEventListener('pointerleave', () => { if (!gDrag) hideSoon(900); });
})();
updateSoundBtn();

/* ---------- Démarrage : le grand chrono rétrécit vers la barre du haut ---------- */
function start(fromEl) {
  if (timer.started) return;
  const big = fromEl instanceof Element ? fromEl : $('bigClock');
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
    document.body.classList.remove('locked', 'canva-mode');
    window.scrollTo({ top: 0 });
    setupObservers();
    placeGauge();
    window.dispatchEvent(new Event('tc:start'));
  }, 800);
}

function togglePause() {
  if (!timer.started) return;
  if (timer.running) { timer.acc = elapsed(); timer.running = false; }
  else if (elapsed() < DURATION) { timer.t0 = performance.now(); timer.running = true; }
  $('pauseBtn').textContent = timer.running ? 'Pause' : 'Reprendre';
}
function setSpeed(v) {
  timer.acc = elapsed();
  timer.t0 = performance.now();
  timer.speed = timer.speed === v ? 1 : v;   // second clic : retour à la vitesse réelle
  $('speedBtn').classList.toggle('on', timer.speed === 20);
  $('slowBtn').classList.toggle('on', timer.speed === 0.5);
}
function toggleSpeed() { setSpeed(20); }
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
    $('endTitle').textContent = 'Pendant ce temps, dans le monde\u00A0:';
    Sound.startDrone();
  }
  const c = $('clock');
  c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
}
function reset() {
  location.hash = '';
  location.reload();
}

$('startBtn').addEventListener('click', (e) => {
  if ($('startBtn').disabled) return;
  // entrée par la gauche : compte à rebours, puis le chrono démarre
  if ($('startBtn').dataset.mode !== 'canva') { $('startBtn').disabled = true; runCountdown(); return; }
  // entrée par la droite : le globe s'efface, puis le Canva apparaît seul
  $('startBtn').disabled = true;
  Sound.swell();
  $('hero').classList.add('leaving');
  setTimeout(openCanvaMode, 800);
});
$('pauseBtn').addEventListener('click', togglePause);
$('backBtn').addEventListener('click', () => skip(-10000));
$('fwdBtn').addEventListener('click', () => skip(10000));
$('speedBtn').addEventListener('click', toggleSpeed);
$('slowBtn').addEventListener('click', () => setSpeed(0.5));
$('resetBtn').addEventListener('click', reset);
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

/* ---------- Canva ----------
   Lien complet « canva.com/design/…/view » → la présentation s'affiche directement dans la page.
   Lien court (canva.link/…) → un bouton ouvre la présentation dans un nouvel onglet. */
let canvaMounted = null;
function mountCanva(url) {
  if (!url || url === canvaMounted) return;
  canvaMounted = url;
  const box = $('canvaBox');
  if (!box.querySelector('.canva-placeholder')) box.innerHTML = '<div class="canva-placeholder"><strong>Présentation Canva</strong><span></span></div>';
  const m = url.match(/^https:\/\/www\.canva\.com\/design\/([^/]+)\/([^/?#]+)/);
  if (m) {
    box.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`;
    iframe.loading = 'lazy';
    iframe.allowFullscreen = true;
    iframe.allow = 'fullscreen';
    iframe.title = 'Présentation';
    box.appendChild(iframe);
  } else {
    box.querySelector('.canva-placeholder span').textContent = 'La présentation s’ouvre dans un nouvel onglet.';
    box.querySelector('.canva-placeholder').insertAdjacentHTML('beforeend',
      `<a class="btn-canva" href="${url.replace(/"/g, '%22')}" target="_blank" rel="noopener">Ouvrir la présentation</a>`);
  }
}
TC.on(() => mountCanva(TC.text('canva.url') || CANVA_URL));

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
  if (people.length === 0) errors.push({ msg: 'Au moins une personne est nécessaire.' });
  people.forEach((p, i) => {
    const h = parseHours(p.hours);
    if (!p.name && h === null) errors.push({ id: p.id, msg: `Personne ${i + 1} n'a ni prénom ni temps d'écran : à compléter ou à supprimer.` });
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

let countToken = 0;
function computeResults() {
  countToken++;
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
  animateResults();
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
/* Classes enregistrées dans l'espace administration : un choix remplit la liste, tout reste modifiable */
function renderClassPick() {
  const sel = $('classPick'), list = TC.content.classes || [];
  const cur = sel.value;
  sel.innerHTML = '<option value="">Sans classe</option>' + list.map((c) =>
    `<option value="${esc(String(c.id))}">${esc(String(c.name || 'Classe sans nom'))} · ${(c.people || []).length} pers.</option>`).join('');
  sel.value = list.some((c) => c.id === cur) ? cur : '';
  $('classPickWrap').hidden = list.length === 0;
}
$('classPick').addEventListener('change', () => {
  const c = (TC.content.classes || []).find((x) => x.id === $('classPick').value);
  people = c && c.people.length
    ? c.people.map((p) => ({ id: nextId++, name: p.name || '', hours: p.hours === '' || p.hours == null ? '' : String(p.hours).replace('.', ',') }))
    : [{ id: nextId++, name: '', hours: '' }];
  hideResults(); showErrors([]); renderPeople();
});
TC.on(renderClassPick);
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
  'Ce qui a mis des milliers d’années à se former peut disparaître en quelques décennies.',
  "Sans banquise, l'ours polaire ne peut plus chasser. Il est l'un des premiers à payer le prix du réchauffement."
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
let surfFn = null;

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
  edges[1] = 330 + 46;                 // dernier morceau : petit, l'ours y sera piégé
  surfFn = surf;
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
    const last = i === 0;              // morceau collé à la banquise fixe : se sépare en premier, tombe en dernier
    pieces.push({
      g, crack, len, width, floats: last ? false : floats, last,
      left: left[0][0], right: right[0][0],
      px: right[0][0] + (right[4][0] - right[0][0]), py: WATER,  // pivot : pied avant du morceau
      start: tAcc,
      crackDur: last ? 0.4 : 1 + R() * 1.4,
      leanDur: last ? 3.2 : 0.7 + R() * 1.6, lean: last ? 9 : 2 + R() * 5,
      fallDur: 1.4 + R() * 1.6 + width / 90,
      angle: floats ? 25 + R() * 40 : 55 + R() * 50,
      drop: 70 + R() * 50, drift: 10 + R() * 45,
      sink: floats ? 6 + R() * 10 : 70 + R() * 60,
      bob: 2 + R() * 3, bobSpeed: 1.6 + R() * 1.4,
      state: 0
    });
    tAcc += gaps[k] * scale;
  });
  buildBear();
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

let icePausedAt = null;   // bouton « Arrêter / Continuer »
function updateIce() {
  if (document.body.classList.contains('locked')) return; // page pas encore ouverte
  if (icePausedAt !== null) return;
  if (iceStart === null) {
    const rect = document.querySelector('.ice-scene').getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.6 && rect.bottom > 0) iceStart = performance.now();
    else return;
  }
  const t = (performance.now() - iceStart) / 1000;
  let fallenCount = 0;
  // Au début, une fissure coupe la banquise : l'ours se retrouve sur un radeau de glace qui s'éloigne
  const sep = pieces[pieces.length - 1];
  const us = clamp01((t - 0.5) / 1.8);
  if (sep.state === 0 && us > 0) { sep.state = 1; Sound.crack(); }
  if (sep.state <= 1 && t - sep.start < sep.crackDur * 0.7) sep.crack.style.strokeDashoffset = sep.len * (1 - us);
  const gap = 12 * (1 - Math.pow(1 - clamp01((t - 2.2) / 2.5), 3));
  pieces.forEach((p) => {
    const lt = t - p.start;
    if (lt < 0) { p.g.setAttribute('transform', `translate(${gap.toFixed(2)} 0)`); return; }
    // 1. la fissure se dessine
    if (!p.last) {
      const uc = clamp01(lt / p.crackDur);
      p.crack.style.strokeDashoffset = p.len * (1 - uc);
      if (p.state === 0) { p.state = 1; Sound.crack(); bearStartle(); }
    } else if (p.state === 1) { p.state = 1.5; bearStartle(); }
    let angle = 0, dx = 0, dy = 0, opacity = 1;
    const tLean = lt - p.crackDur * 0.7;
    const tFall = tLean - p.leanDur;
    // 2. le morceau penche lentement vers la mer
    if (tLean > 0) {
      const ul = clamp01(tLean / p.leanDur);
      angle = p.lean * ul * ul;
      if (p.state < 2 && ul > 0.4) { p.state = 2; dropChip(p.px - 4, 150 + Math.random() * 20); }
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
    dx += gap;
    p.cur = { dx, dy, angle, tLean, tFall };
    p.g.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${angle.toFixed(2)} ${p.px.toFixed(1)} ${p.py})`);
    p.g.style.opacity = opacity;
  });
  // l'eau monte doucement à chaque morceau tombé
  const target = WATER - fallenCount * 1.5;
  waterLevel += (target - waterLevel) * 0.03;
  $('water').setAttribute('y', waterLevel);
  $('waterLine').setAttribute('y', waterLevel);
  const n = pieces.length;
  const line = bear.dead ? 4 : fallenCount === 0 ? 0 : fallenCount < n / 2 ? 1 : fallenCount < n ? 2 : 3;
  if (line !== lastLine) { lastLine = line; $('iceLine').textContent = ICE_LINES[line]; }
  updateBear(t, gap);
}

/* ---------- Ours polaire ---------- */
// Il recule à mesure que la glace tombe, se retrouve sur le dernier petit bout, puis tombe à l'eau.
let bear = {};
function buildBear() {
  $('bearLayer').innerHTML = ''; $('skullLayer').innerHTML = '';
  const g = svgEl('g', {}, $('bearLayer'));
  const inner = svgEl('g', { class: 'bear-inner' }, g);
  inner.style.filter = 'drop-shadow(0 0 .8px #5E7890)';
  // Silhouette d'ours polaire (profil, tourné vers la mer) : long cou, petite tête, arrière-train haut
  const leg = (d, cls) => svgEl('path', { class: cls, d }, inner);
  leg('M-30,-20 C-29,-10 -27,-4 -28,0 L-18,0 C-18,-6 -16,-13 -13,-19 Z', 'bear-far leg alt');
  leg('M18,-19 C18,-9 19,-4 18,0 L27,0 C28,-4 27,-11 28,-20 Z', 'bear-far leg');
  svgEl('path', { class: 'bear-body', d: 'M-42,-22 C-44,-35 -31,-45 -12,-44 C3,-43 15,-41 23,-38 C29,-36 33,-38 38,-40 C42,-42 47,-41 51,-38 L57,-34 C58.5,-32 57,-29.5 54,-29.5 L46,-28.5 C41,-27.5 36,-25 32,-21 C27,-16 21,-14 12,-14 L-29,-14 C-37,-14 -41,-17 -42,-22 Z' }, inner);
  svgEl('ellipse', { class: 'bear-shade', cx: -8, cy: -16.5, rx: 30, ry: 3.5 }, inner);   // ombre du ventre
  svgEl('path', { class: 'bear-shade', d: 'M-38,-30 C-36,-38 -26,-42 -14,-42 C-26,-39 -33,-35 -38,-30 Z' }, inner); // relief du dos
  svgEl('circle', { class: 'bear-body', cx: -43, cy: -27, r: 2.6 }, inner);               // queue
  svgEl('circle', { class: 'bear-shade', cx: 37.5, cy: -41.5, r: 3.2 }, inner);           // oreille
  svgEl('ellipse', { class: 'bear-dark', cx: 56.4, cy: -33, rx: 2.3, ry: 1.9 }, inner);   // truffe
  svgEl('circle', { cx: 45, cy: -36.5, r: 2.2, fill: '#FFFFFF', stroke: '#1B2433', 'stroke-width': 0.7 }, inner); // œil écarquillé
  svgEl('circle', { class: 'bear-dark', cx: 45.6, cy: -36.4, r: 1.1 }, inner);
  svgEl('path', { d: 'M42,-40.5 L48,-39', stroke: '#1B2433', 'stroke-width': 0.9, 'stroke-linecap': 'round' }, inner); // sourcil inquiet
  svgEl('path', { d: 'M48,-29.6 q1.3,-1.2 2.6,0 q1.3,1.2 2.6,0', fill: 'none', stroke: '#1B2433', 'stroke-width': 0.8 }, inner); // bouche tremblante
  leg('M-25,-19 C-24,-9 -22,-4 -23,0 L-12,0 C-12,-6 -10,-12 -8,-18 Z', 'bear-body leg');
  leg('M12,-18 C12,-8 13,-4 12,0 L22,0 C23,-4 22,-10 23,-19 Z', 'bear-body leg alt');
  ['M-23,0 h11', 'M12,0 h10'].forEach((d) => svgEl('path', { d, stroke: '#3A3226', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, inner)); // griffes
  svgEl('path', { class: 'sweat', d: 'M36,-50 q2.4,3.4 0,5.6 q-2.4,-2.2 0,-5.6z' }, inner);
  bear = { g, inner, bx: 640, state: 'stand', hop: -1, rot: 0, opacity: 1, last: performance.now(), dead: false };
  placeBear(640 + 0, surfFn(640), 0);
}
function placeBear(x, y, rot) {
  bear.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(1.4)`);
}
function bearStartle() {
  if (!bear.g || bear.state === 'falling' || bear.state === 'sinking') return;
  bear.hop = performance.now();
  bear.inner.classList.add('bear-scared');
}
function updateBear(t, gap) {
  const now = performance.now();
  const dt = Math.min(0.05, (now - bear.last) / 1000);
  bear.last = now;
  const p0 = pieces[pieces.length - 1];             // le petit morceau final
  const hopY = bear.hop > 0 ? -7 * Math.sin(Math.PI * clamp01((now - bear.hop) / 350)) : 0;

  if (bear.state === 'stand' || bear.state === 'retreat') {
    // bord de la glace encore solide (morceaux pas encore fissurés)
    let front = p0.right;
    pieces.forEach((p) => { if (!p.last && t < p.start) front = Math.max(front, p.right); });
    const target = Math.max(p0.left + 18, Math.min(bear.bx, front - 62));
    const moving = Math.abs(target - bear.bx) > 0.5;
    if (moving) bear.bx += Math.sign(target - bear.bx) * Math.min(Math.abs(target - bear.bx), 34 * dt);
    bear.inner.classList.toggle('bear-walk', moving);
    bear.state = moving ? 'retreat' : bear.state;
    placeBear(bear.bx + gap, surfFn(bear.bx) + hopY, 0);
    // le dernier morceau commence à pencher : l'ours est emporté avec lui
    if (p0.cur && p0.cur.tLean > 0) {
      bear.state = 'onPiece';
      bear.inner.classList.remove('bear-walk');
      p0.g.appendChild(bear.g);
      bear.attachX = bear.bx;
    }
  } else if (bear.state === 'onPiece') {
    // il glisse vers le bord, s'accroche en se penchant en arrière
    const a = p0.cur.angle;
    bear.bx = lerp(bear.attachX, p0.right - 6, clamp01(a / 22));
    placeBear(bear.bx, surfFn(bear.bx), -a * 0.6);
    if (a > 20) {
      // il lâche : on calcule sa position réelle et il tombe
      const rad = a * Math.PI / 180, lx = bear.bx - p0.px, ly = surfFn(bear.bx) - p0.py;
      bear.wx = p0.px + lx * Math.cos(rad) - ly * Math.sin(rad) + p0.cur.dx;
      bear.wy = p0.py + lx * Math.sin(rad) + ly * Math.cos(rad) + p0.cur.dy;
      bear.rot = a * 0.4; bear.vx = 30; bear.vy = -40;
      $('bearLayer').appendChild(bear.g);
      bear.state = 'falling';
      bear.inner.classList.remove('bear-scared');
    }
  } else if (bear.state === 'falling') {
    bear.vy += 420 * dt;
    bear.wx += bear.vx * dt; bear.wy += bear.vy * dt; bear.rot += 140 * dt;
    placeBear(bear.wx, bear.wy, bear.rot);
    if (bear.wy > waterLevel + 6) {
      bear.state = 'sinking'; bear.sinkStart = now;
      splashAt(bear.wx, 1.2);
      Sound.splash(1.2);
    }
  } else if (bear.state === 'sinking') {
    const u = (now - bear.sinkStart) / 1000;
    bear.wy += 18 * dt; bear.rot += 25 * dt;
    bear.g.style.opacity = Math.max(0, 1 - u / 2.4);
    placeBear(bear.wx, bear.wy, bear.rot);
    if (u > 1.4 && !bear.dead) { bear.dead = true; showSkull(bear.wx, waterLevel - 40); Sound.death(); }
  }
}
// Tête de mort qui remonte à la surface, lumineuse
function showSkull(x, y) {
  const outer = svgEl('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`, filter: 'url(#glow)' }, $('skullLayer'));
  [0, 0.6, 1.2].forEach((d) => {
    const r = svgEl('ellipse', { class: 'skull-ring', cx: 0, cy: 40, rx: 50, ry: 8 }, outer);
    r.style.animationDelay = d + 's';
  });
  const g = svgEl('g', { class: 'skull' }, outer);
  const bone = (x1, y1, x2, y2) => {
    svgEl('line', { x1, y1, x2, y2, stroke: '#E8EEF3', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    [[x1, y1], [x2, y2]].forEach(([cx, cy]) => svgEl('circle', { cx, cy, r: 3.6, fill: '#E8EEF3' }, g));
  };
  bone(-22, 24, 22, 8); bone(-22, 8, 22, 24);
  svgEl('circle', { cx: 0, cy: -6, r: 17, fill: '#F4F7FA' }, g);
  svgEl('rect', { x: -10, y: 4, width: 20, height: 13, rx: 4, fill: '#F4F7FA' }, g);
  svgEl('ellipse', { cx: -6.5, cy: -5, rx: 5, ry: 5.6, fill: '#0C1322' }, g);
  svgEl('ellipse', { cx: 6.5, cy: -5, rx: 5, ry: 5.6, fill: '#0C1322' }, g);
  svgEl('path', { d: 'M0,2 l-2.6,4.4 h5.2z', fill: '#0C1322' }, g);
  [-5, 0, 5].forEach((tx) => svgEl('line', { x1: tx, y1: 11, x2: tx, y2: 17, stroke: '#0C1322', 'stroke-width': 1.4 }, g));
}
function replayIce() {
  buildIce();
  iceStart = performance.now();
  setIcePause(false);
}
function setIcePause(on) {
  if (on && icePausedAt === null) icePausedAt = performance.now();
  if (!on && icePausedAt !== null) {
    if (iceStart !== null) iceStart += performance.now() - icePausedAt;
    if (typeof bear === 'object' && bear) bear.last = performance.now();
    icePausedAt = null;
  }
  document.querySelector('#banquise .ice-scene').classList.toggle('paused', on);
  const b = $('pauseIce');
  b.textContent = on ? 'Continuer' : 'Arrêter';
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', on);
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
  const color = rem > DURATION / 2 ? '#7CC4FA' : rem > DURATION / 5 ? '#FF8A3D' : '#FF5A5A';
  const minutesGone = Math.floor(e / DURATION * 10);   // 10 segments = 10 dixièmes du temps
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
  $('treeCut').textContent = fmtNum(Math.floor(15e9 / SECONDS_PER_YEAR * secs));   // comme la banquise : depuis le début du chrono
  updateIce();
  updateGauge(e / DURATION, clock);
  updateBar(e);

  if (timer.started && rem <= 0 && !finished) {
    finished = true;
    timer.running = false;
    timer.acc = DURATION;
    $('pauseBtn').disabled = true;
    $('endTitle').textContent = `Pendant ces ${minutesText()}, dans le monde\u00A0:`;
    document.body.classList.add('finished');
    Sound.alarm();
    if (!TC.isOff('fin')) $('fin').scrollIntoView({ behavior: 'smooth' });
  }
  requestAnimationFrame(loop);
}

buildCounters();
buildIce();
buildGauge();
$('replayIce').addEventListener('click', replayIce);
$('pauseIce').addEventListener('click', () => setIcePause(icePausedAt === null));
renderPeople();
requestAnimationFrame(loop);

/* ---------- Le globe : un point par pays ---------- */
const COUNTRIES = {
  maroc: {
    name: 'Maroc', color: '#FF8A3D', title: "L'eau qui manque",
    big: '6 ans', bigText: 'de sécheresse d’affilée (2018-2024)',
    facts: [
      'Environ 600 m³ d’eau par habitant et par an : sous le seuil de pénurie (1 000 m³).',
      'Début 2024, les barrages étaient remplis à moins de 30 %.',
      'Bonne nouvelle : depuis 2016, la loi « zéro mika » interdit les sacs plastiques.'
    ],
    src: 'Banque mondiale ; ministère de l’Équipement et de l’Eau ; loi 77-15'
  },
  espagne: {
    name: 'Espagne', color: '#FFC14D', title: 'Le désert avance',
    big: '≈ 75 %', bigText: 'du territoire menacé par la désertification',
    facts: [
      'Mar Menor (2019, 2021) : des tonnes de poissons morts, la lagune asphyxiée par les engrais agricoles.',
      'Été 2022 : environ 11 000 décès liés à la chaleur.',
      'Octobre 2024 : les inondations de Valence font plus de 220 morts.'
    ],
    src: 'Ministère espagnol de la Transition écologique ; Nature Medicine 2023'
  },
  france: {
    name: 'France', color: '#B69CFF', title: 'Des polluants invisibles',
    big: '≈ 40 000', bigText: 'décès par an liés aux particules fines',
    facts: [
      'Chlordécone : plus de 90 % des habitants de Guadeloupe et de Martinique ont ce pesticide dans le sang.',
      'Au sud de Lyon, consommation des œufs du jardin déconseillée à cause des PFAS (2022).',
      '2025 : une loi interdit les PFAS dans les cosmétiques et les vêtements à partir de 2026.'
    ],
    src: 'Santé publique France ; ARS Auvergne-Rhône-Alpes ; loi du 27 février 2025'
  },
  ghana: {
    name: 'Ghana', color: '#FF5A5A', title: 'La poubelle électronique du monde',
    big: '220×', bigText: 'la dose de dioxines tolérable, dans un seul œuf d’Agbogbloshie',
    facts: [
      'Agbogbloshie (Accra) : câbles et appareils brûlés à l’air libre pour récupérer le cuivre. Fumées de plomb, mercure, dioxines.',
      'Kantamanto : environ 15 millions de vêtements d’occasion arrivent chaque semaine, près de 40 % finissent en déchets.',
      'Orpaillage illégal (« galamsey ») : rivières polluées au mercure.'
    ],
    src: 'IPEN & BAN 2019 ; The Or Foundation ; Commission des ressources en eau du Ghana',
    link: true
  },
  islande: {
    name: 'Islande', color: '#7CC4FA', title: 'Propre… mais pas innocente',
    big: '≈ 100 %', bigText: 'de l’électricité vient de l’eau et de la géothermie',
    facts: [
      'Un air parmi les plus purs du monde : 4 µg/m³ de particules fines (OMS : 5 maximum).',
      'Okjökull : premier glacier déclaré « mort » (2014). Une plaque « Lettre au futur » marque sa disparition.',
      'Pourtant : ≈ 22 kg de déchets électroniques et 9,7 t de CO₂ par habitant chaque année.'
    ],
    src: 'Orkustofnun ; IQAir 2023 ; Global E-waste Monitor 2024 ; Global Carbon Budget',
    link: true
  }
};
function showCountry(key) {
  const c = COUNTRIES[key];
  document.querySelectorAll('.pin').forEach((p) => p.classList.toggle('active', p.dataset.country === key));
  const card = $('countryCard');
  card.style.setProperty('--cc', c.color);
  document.querySelector(`.pin[data-country="${key}"]`).style.setProperty('--pin', c.color);
  card.innerHTML = `<div class="cc-body">
    <p class="cc-name">${c.name}</p>
    <h3 class="cc-title">${c.title}</h3>
    <div class="cc-big"><b>${c.big}</b><span>${c.bigText}</span></div>
    <ul class="cc-facts">${c.facts.map((f) => `<li>${f}</li>`).join('')}</ul>
    <p class="cc-src">Sources : ${c.src}</p>
    ${c.link ? '<a class="cc-link" href="#toxique">Voir le duel Ghana / Islande →</a>' : ''}
  </div>`;
  Sound.tick(true);
}
document.querySelectorAll('.pin').forEach((p) => p.addEventListener('click', () => showCountry(p.dataset.country)));

/* ---------- Pollution toxique : chiffre qui monte + cartes à retourner ---------- */
let toxDone = false;
new IntersectionObserver((entries, obs) => {
  if (!entries[0].isIntersecting || toxDone) return;
  toxDone = true; obs.disconnect();
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 2200);
    $('toxDeaths').textContent = fmtNum(Math.round(9e6 * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}, { threshold: 0.5 }).observe($('toxDeaths'));

document.querySelectorAll('.flip').forEach((f) => f.querySelectorAll('[data-vote]').forEach((btn) => btn.addEventListener('click', () => {
  const ok = btn.dataset.vote === f.dataset.answer;
  f.querySelector('.vf-res').textContent = ok ? '✔ Bonne réponse' : '✘ Raté';
  f.classList.add('open', ok ? 'win' : 'lose');
  if (ok) Sound.swell(); else Sound.crack();
})));
document.querySelectorAll('.flip-back').forEach((b) => b.addEventListener('click', () => {
  b.closest('.flip').classList.remove('open', 'win', 'lose');
}));

/* ---------- Le voyage d'un smartphone : Ghana → Islande → Ghana ---------- */
const TRIP = [
  { where: 'Ghana', cls: 'gh', title: 'Tout commence dans une mine',
    big: '≈ 60 %', bigText: 'des cours d’eau du Ghana pollués par l’orpaillage illégal',
    facts: ['Le Ghana est le 1er producteur d’or d’Afrique. Chaque smartphone contient un peu d’or, de cuivre, de cobalt, de lithium.',
      'Dans les mines illégales (« galamsey »), l’or est séparé avec du mercure, qui finit dans les rivières et l’eau potable.',
      'Lithium, cobalt, terres rares : leur extraction abîme les sols et contamine les réserves d’eau.'],
    src: 'Commission des ressources en eau du Ghana ; CSIR' },
  { where: 'Monde', cls: '', title: 'Fabriquer pèse plus que l’utiliser',
    big: '≈ 80 %', bigText: 'de l’empreinte carbone d’un smartphone vient de sa fabrication',
    facts: ['À l’échelle mondiale, la fabrication des équipements représente la plus grosse part de l’empreinte du numérique.',
      'Garder son téléphone 4 ans au lieu de 2 réduit fortement son impact : c’est le geste le plus efficace.',
      'L’aluminium des appareils est souvent produit en Islande, grâce à son électricité renouvelable : les usines d’aluminium y consomment environ 3/4 de l’électricité du pays.'],
    src: 'ADEME ; Orkustofnun (Islande)' },
  { where: 'Islande', cls: 'is', title: 'Le « cloud » n’est pas un nuage',
    big: '≈ 415 TWh', bigText: 'd’électricité consommée par les data centers du monde en 2024, presque autant que la France entière',
    facts: ['Réseaux sociaux, vidéos, IA : tout passe par des data centers géants qui tournent 24 h/24.',
      'En Islande, l’air froid refroidit les serveurs sans climatisation, et l’électricité vient à près de 100 % de la géothermie et des barrages.',
      'Un modèle plus propre… mais l’Islande reste l’exception : ailleurs, beaucoup de data centers fonctionnent encore au charbon et au gaz.'],
    src: 'Agence internationale de l’énergie, 2025 ; Orkustofnun' },
  { where: 'Ghana', cls: 'gh', title: 'Et tout finit à Agbogbloshie',
    big: '62 Mt', bigText: 'de déchets électroniques en 2022 dans le monde ; 22,3 % seulement recyclés officiellement',
    facts: ['Des tonnes d’appareils usagés arrivent des pays riches, souvent déclarés comme « produits d’occasion ».',
      'Les câbles sont brûlés à l’air libre pour récupérer le cuivre : fumées toxiques, sols pollués au plomb, œufs contaminés aux dioxines.',
      'En 2021, la décharge a été rasée… mais le brûlage s’est déplacé vers le quartier voisin d’Old Fadama, encore plus près des habitations.'],
    src: 'ONU, Global E-waste Monitor 2024 ; IPEN & BAN 2019' }
];
function showTrip(i) {
  const s = TRIP[i];
  document.querySelectorAll('.trip-step').forEach((b) => b.classList.toggle('active', +b.dataset.step === i));
  $('tripPanel').className = 'trip-panel ' + s.cls;
  $('tripPanel').innerHTML = `<div class="cc-body">
    <p class="cc-name">${i + 1}. ${s.where}</p>
    <h4 class="trip-title">${s.title}</h4>
    <div class="cc-big"><b>${s.big}</b><span>${s.bigText}</span></div>
    <ul class="cc-facts">${s.facts.map((f) => `<li>${f}</li>`).join('')}</ul>
    <p class="cc-src">Sources : ${s.src}</p>
    ${i < TRIP.length - 1 ? '<button type="button" class="trip-next">Étape suivante →</button>' : '<p class="trip-end">Le même appareil : propre en Islande, toxique au Ghana.</p>'}
  </div>`;
  const nx = $('tripPanel').querySelector('.trip-next');
  if (nx) nx.addEventListener('click', () => showTrip(i + 1));
}
document.querySelectorAll('.trip-step').forEach((b) => b.addEventListener('click', () => { showTrip(+b.dataset.step); Sound.tick(true); }));
showTrip(0);

/* ---------- Duel Ghana / Islande ---------- */
const DUEL = [
  { q: 'Où l’air est-il le plus sale ?', gh: 37, is: 3.9, unit: 'µg/m³ de particules fines', answer: 'gh',
    note: 'L’air d’Accra dépasse <b>7 fois</b> la limite recommandée par l’OMS (5 µg/m³).', src: 'Étude Accra 2019-2020 ; IQAir 2023' },
  { q: 'Qui pollue le plus le climat, par habitant ?', gh: 0.7, is: 9.7, unit: 't de CO₂ par an', answer: 'is',
    note: 'Une personne en Islande émet autant que <b>14 personnes</b> au Ghana.', src: 'Our World in Data ; Banque mondiale' },
  { q: 'Qui jette le plus d’appareils électroniques, par habitant ?', gh: 2.2, is: 22.4, unit: 'kg par an', answer: 'is',
    note: 'Environ <b>10 fois plus</b> en Islande. Les pays riches jettent le plus.', src: 'ONU, Global E-waste Monitor' },
  { q: 'Où finissent beaucoup de vieux appareils des pays riches ?', gh: 'Agbogbloshie', is: 'Recyclés sur place', answer: 'gh',
    note: 'Exportés comme « produits d’occasion », ils sont <b>démontés et brûlés</b> à la main, souvent par des enfants.', src: 'IPEN & BAN 2019 ; ONU' }
];
const duel = { i: 0, score: 0 };
const fmtVal = (v) => (typeof v === 'number' ? fmtNum(v, 1) : v);
function renderDuel() {
  const r = DUEL[duel.i];
  const box = $('duel');
  box.classList.remove('revealed');
  $('duelProgress').innerHTML = DUEL.map((_, k) => `<i class="${k < duel.i ? 'done' : k === duel.i ? 'cur' : ''}"></i>`).join('');
  $('duelQ').textContent = r.q;
  box.querySelectorAll('.side').forEach((s) => {
    s.disabled = false; s.classList.remove('voted', 'right');
    s.querySelector('.side-bar i').style.width = '0';
    s.querySelector('.side-val').textContent = '';
  });
  $('duelNote').innerHTML = '';
  $('duelNext').hidden = true;
  $('duelScore').textContent = duel.i ? `Bonnes réponses du public : ${duel.score} / ${duel.i}` : '';
}
function voteDuel(side) {
  const r = DUEL[duel.i];
  const box = $('duel');
  if (box.classList.contains('revealed')) return;
  box.classList.add('revealed');
  const ok = side === r.answer;
  if (ok) duel.score++;
  const max = typeof r.gh === 'number' ? Math.max(r.gh, r.is) : 1;
  box.querySelectorAll('.side').forEach((s) => {
    const k = s.dataset.side, v = r[k];
    s.disabled = true;
    s.classList.toggle('voted', k === side);
    s.classList.toggle('right', k === r.answer);
    s.querySelector('.side-val').textContent = typeof v === 'number' ? `${fmtVal(v)} ${r.unit}` : v;
    const w = typeof v === 'number' ? Math.max(3, (v / max) * 100) : (k === r.answer ? 100 : 8);
    requestAnimationFrame(() => { s.querySelector('.side-bar i').style.width = w + '%'; });
  });
  $('duelNote').innerHTML = `${ok ? '✔ Bonne réponse. ' : '✘ Raté. '}${r.note}<span class="src">${r.src}</span>`;
  $('duelScore').textContent = `Bonnes réponses du public : ${duel.score} / ${duel.i + 1}`;
  $('duelNext').textContent = duel.i < DUEL.length - 1 ? 'Question suivante' : 'Voir le verdict';
  $('duelNext').hidden = false;
  if (ok) Sound.swell(); else Sound.tick(true);
}
function verdictDuel() {
  $('duel').innerHTML = `<div class="verdict">
    <h4>L’Islande pollue plus.<br><em>Le Ghana respire la fumée.</em></h4>
    <p>Ceux qui polluent le moins subissent souvent le plus : c’est ce que l’on appelle <b>l’injustice environnementale</b>.</p>
    <p>Score du public : ${duel.score} / ${DUEL.length}</p>
    <button type="button" class="btn-ghost" id="duelAgain">Rejouer le duel</button>
  </div>`;
  Sound.death();
  $('duelAgain').addEventListener('click', () => { $('duel').innerHTML = duelTemplate; bindDuel(); duel.i = 0; duel.score = 0; renderDuel(); });
}
const duelTemplate = $('duel').innerHTML;
function bindDuel() {
  $('duel').querySelectorAll('.side').forEach((s) => s.addEventListener('click', () => voteDuel(s.dataset.side)));
  $('duelNext').addEventListener('click', () => {
    if (duel.i < DUEL.length - 1) { duel.i++; renderDuel(); } else verdictDuel();
  });
}
bindDuel();
renderDuel();

/* ---------- Le saviez-vous ? : compteurs qui grimpent depuis le lancement du chrono ---------- */
const FUN = [
  { id: 'ffBirths', perSec: 132e6 / SECONDS_PER_YEAR },
  { id: 'ffDeaths', perSec: 63e6 / SECONDS_PER_YEAR },
  { id: 'ffNet', perSec: (132e6 - 63e6) / SECONDS_PER_YEAR },
  { id: 'ffBolts', perSec: 44 },
  { id: 'ffPhones', perSec: 44 * 1e9 / 54000 },   // 1 éclair ≈ 1 GJ ; 1 recharge ≈ 15 Wh = 54 000 J
  { id: 'ffLight', perSec: 299792.458 / 40075 }
].map((f) => ({ ...f, el: $(f.id), last: -1 }));
let nextBolt = 0;
function updateFun() {
  requestAnimationFrame(updateFun);
  const secs = timer.started ? elapsed() / 1000 : 0;
  FUN.forEach((f) => {
    const v = Math.floor(f.perSec * secs);
    if (v !== f.last) {
      if (f.perSec < 10 && f.last >= 0) {        // petits compteurs : léger « pop » à chaque nouvelle unité
        const card = f.el.closest('.fun-card');
        card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
      }
      f.last = v;
      f.el.textContent = fmtNum(v);
    }
  });
  const now = performance.now();
  if (timer.running && now > nextBolt) {           // un flash de temps en temps sur la carte des éclairs
    nextBolt = now + 1500 + Math.random() * 3000;
    const c = $('ffBolts').closest('.fun-card');
    c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
  }
}
requestAnimationFrame(updateFun);

/* ---------- Résultats du calculateur : les nombres montent de 0 à la valeur exacte ---------- */
function countUpText(el, dur = 1300) {
  const txt = el.textContent;
  const m = txt.match(/\d[\d\s  ]*(,\d+)?/);
  if (!m) return;
  const target = parseFloat(m[0].replace(/[\s  ]/g, '').replace(',', '.'));
  const dec = m[1] ? m[1].length - 1 : 0;
  const before = txt.slice(0, m.index), after = txt.slice(m.index + m[0].length);
  const t0 = performance.now(), token = countToken;
  const step = (now) => {
    if (token !== countToken) return;          // les valeurs ont changé entre-temps : on s'arrête
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = k < 1 ? before + fmtNum(target * e, dec) + after : txt;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function animateResults() {
  ['resTotal', 'country'].forEach((id) => countUpText($(id), 1600));
  document.querySelectorAll('#equivs b, #instead b, .person .co2').forEach((el) => countUpText(el));
}

/* ---------- Conclusion : le cycle d'un appareil, qui se dessine ---------- */
(() => {
  const svg = $('cycleSvg');
  if (!svg) return;
  const C = 300, R = 205;
  const STEPS = [
    { t: 'Extraction', s: 'mines, mercure', c: '#FF8A3D', ico: 'M-14 10 L0 -14 L14 10 Z M-6 10 v-8 h12 v8' },
    { t: 'Fabrication', s: '≈ 80 % du CO₂', c: '#FFC14D', ico: 'M-15 12 V-4 l8 -6 v6 l8 -6 v6 l8 -6 V12 Z M9 -10 v-6 h5 v10' },
    { t: 'Utilisation', s: 'cloud, data centers', c: '#7CC4FA', ico: 'M-14 8 a7 7 0 0 1 2 -13 a9 9 0 0 1 17 -1 a7 7 0 0 1 9 7 a7 7 0 0 1 -6 7 Z' },
    { t: 'Déchets', s: '22 % recyclés', c: '#FF5A5A', ico: 'M-11 -8 h22 l-2 20 h-18 Z M-14 -8 h28 M-5 -8 v-4 h10 v4' },
    { t: 'Pollution', s: 'air, eau, glace', c: '#C6F432', ico: 'M-12 10 a6 6 0 0 1 0 -12 a8 8 0 0 1 15 -3 a6 6 0 0 1 9 8 a5 5 0 0 1 -4 7 Z' }
  ];
  const ang = (i) => (-90 + i * 72) * Math.PI / 180;
  const pt = (a, r = R) => [C + r * Math.cos(a), C + r * Math.sin(a)];
  let html = `<defs><marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#5A6478"/></marker>
    <radialGradient id="core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FF5A5A" stop-opacity=".25"/><stop offset="1" stop-color="#FF5A5A" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${C}" cy="${C}" r="150" fill="url(#core)" class="cyc-core"/>
    <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#1C2333" stroke-width="2" stroke-dasharray="3 8"/>`;
  STEPS.forEach((_, i) => {   // flèches entre les étapes
    const a1 = ang(i) + 0.27, a2 = ang(i + 1) - 0.27;
    const [x1, y1] = pt(a1), [x2, y2] = pt(a2);
    html += `<path class="cyc-arrow" style="--i:${i}" d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#5A6478" stroke-width="3" marker-end="url(#arr)" pathLength="1"/>`;
  });
  STEPS.forEach((s, i) => {
    const [x, y] = pt(ang(i));
    // étiquettes : au-dessus, en dessous ou sur le côté, sans toucher les cercles
    const cx = Math.cos(ang(i)), side = Math.abs(cx) > 0.6;
    const anchor = side ? (cx > 0 ? 'start' : 'end') : 'middle';
    const lx = side ? x + Math.sign(cx) * 58 : x;
    const ly = side ? y + 2 : (Math.sin(ang(i)) < 0 ? y - 74 : y + 74);
    html += `<g class="cyc-node" style="--i:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
      <circle r="44" fill="#0B1220" stroke="${s.c}" stroke-width="3"/>
      <path d="${s.ico}" fill="none" stroke="${s.c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    </g>
    <g class="cyc-label" style="--i:${i}"><text x="${lx.toFixed(1)}" y="${(ly - 4).toFixed(1)}" text-anchor="${anchor}" fill="#EEF3F8" font-size="20" font-weight="700" font-family="Space Grotesk, sans-serif">${s.t}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 18).toFixed(1)}" text-anchor="${anchor}" fill="${s.c}" font-size="14" font-family="Inter, sans-serif">${s.s}</text></g>`;
  });
  html += `<circle class="cyc-dot" r="7" fill="#fff"><animateMotion dur="9s" repeatCount="indefinite" path="M${C} ${C - R} A${R} ${R} 0 1 1 ${C - 0.01} ${C - R}"/></circle>
    <text x="${C}" y="${C - 6}" text-anchor="middle" fill="#FF5A5A" font-size="54" font-weight="700" font-family="Space Grotesk, sans-serif" class="cyc-center tc-clock">${fmtClock(DURATION)}</text>
    <text x="${C}" y="${C + 26}" text-anchor="middle" fill="#9AA6BA" font-size="16" font-family="Inter, sans-serif" class="cyc-center">et le cycle continue</text>`;
  svg.setAttribute('viewBox', '-90 -90 780 780');
  svg.innerHTML = html;
  new IntersectionObserver((en, obs) => {
    if (en[0].isIntersecting) { $('concl').classList.add('play'); obs.disconnect(); }
  }, { threshold: 0.35 }).observe($('concl'));
  new IntersectionObserver((en, obs) => {
    if (en[0].isIntersecting) { $('words').classList.add('play'); obs.disconnect(); }
  }, { threshold: 0.3 }).observe(document.querySelector('#words .words-grid'));
})();

/* ---------- Aller voir une information, puis revenir là où on était ---------- */
const returnBtn = document.createElement('button');
returnBtn.type = 'button'; returnBtn.className = 'go-return'; returnBtn.hidden = true;
document.body.appendChild(returnBtn);
let returnTo = null;
returnBtn.addEventListener('click', () => {
  returnBtn.hidden = true;
  if (returnTo) returnTo.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
function goAndFlash(el, label, back) {
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('seen-flash'); void el.offsetWidth; el.classList.add('seen-flash');
  setTimeout(() => el.classList.remove('seen-flash'), 3200);
  returnTo = back; returnBtn.textContent = label; returnBtn.hidden = false;
}
document.querySelectorAll('.word[data-go]').forEach((w) => w.addEventListener('click', (e) => {
  const el = document.querySelector(w.dataset.go);
  if (!el) return;
  e.preventDefault();
  goAndFlash(el, '‹ Retour à la conclusion', document.querySelector('#words .words-grid'));
}));

/* ---------- Conclusion : prisme 3D qui tourne en continu ---------- */
(() => {
  const stage = $('prismStage'), prism = $('prism');
  if (!stage) return;
  const faces = [...prism.querySelectorAll('.pface')];
  const tabs = [...document.querySelectorAll('#prismTabs button[data-face]')];
  const N = faces.length, STEP = 360 / N;
  const norm = (a) => ((a % 360) + 540) % 360 - 180;
  let angle = 0, vel = 0, hover = false, drag = null, target = null, visible = false, last = 0, hold = 0, stable = false;
  const snap = () => angle + norm(Math.round(-angle / STEP) * -STEP - angle);   // face la plus proche, bien de face
  const AUTO = -0.009;   // degrés par ms : un tour complet en ≈ 40 s

  function layout() {
    if (!stage.clientWidth) return;   // section encore cachée : on attendra le ResizeObserver
    const w = Math.min(760, stage.clientWidth - 20);
    stage.style.setProperty('--w', w + 'px');
    const r = (w / 2) / Math.tan(Math.PI / N) + 6;   // distance centre → face
    faces.forEach((f, i) => { f.style.transform = `rotateY(${i * STEP}deg) translateZ(${r.toFixed(1)}px)`; });
    prism.style.setProperty('--r', r + 'px');
  }
  function render() {
    prism.style.transform = `translateZ(calc(var(--r) * -1)) rotateY(${angle.toFixed(2)}deg)`;
    let front = 0, best = 999;
    faces.forEach((f, i) => {
      const rel = norm(angle + i * STEP);
      f.style.setProperty('--sh', (0.75 * (1 - Math.max(0, Math.cos(rel * Math.PI / 180)))).toFixed(2));
      if (Math.abs(rel) < best) { best = Math.abs(rel); front = i; }
    });
    tabs.forEach((t, i) => {
      t.classList.toggle('on', i === front);
      t.style.setProperty('--p', i === front ? (1 - best / (STEP / 2)).toFixed(2) : 0);
    });
  }
  function frame(now) {
    const dt = Math.min(50, now - (last || now)); last = now;
    if (!drag) {
      if (target !== null) {
        const d = target - angle;
        angle += d * Math.min(1, dt * 0.006);
        if (Math.abs(d) < 0.05) { angle = target; target = null; hold = 3500; }
      } else if (stable) {
        // image stable : rien ne bouge
      } else if (Math.abs(vel) > 0.002) {
        angle += vel * dt; vel *= Math.pow(0.995, dt);
      } else if (hold > 0) {
        hold -= dt;
      } else if (!hover) {
        angle += AUTO * dt;
      }
    }
    render();
    if (visible) requestAnimationFrame(frame); else last = 0;
  }
  new IntersectionObserver((en) => {
    const was = visible; visible = en[0].isIntersecting;
    if (visible && !was) requestAnimationFrame(frame);
  }).observe(stage);

  stage.addEventListener('pointerenter', () => { hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  stage.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, a: angle, t: performance.now(), lx: e.clientX };
    target = null; vel = 0; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    angle = drag.a + (e.clientX - drag.x) * 0.35;
    vel = ((e.clientX - drag.lx) * 0.35) / Math.max(1, now - drag.t);
    drag.lx = e.clientX; drag.t = now;
  });
  const end = () => {
    if (!drag) return;
    drag = null; stage.classList.remove('drag');
    if (stable) { vel = 0; target = snap(); return; }   // stable : on se recale bien droit
    vel = Math.max(-0.6, Math.min(0.6, vel));
  };
  const lock = $('prismLock');
  lock.addEventListener('click', () => {
    stable = !stable;
    lock.classList.toggle('on', stable);
    lock.setAttribute('aria-pressed', stable);
    const lbl = stable ? 'Relancer la rotation' : "Stabiliser l'image";
    lock.setAttribute('aria-label', lbl); lock.title = lbl;
    vel = 0;
    if (stable) target = snap(); else hold = 0;
    if (!visible) { angle = stable ? snap() : angle; target = null; render(); }
  });
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    vel = 0;
    target = angle + norm(-i * STEP - angle);   // le chemin le plus court vers la face
    if (window.Sound) Sound.tick(true);
  }));
  new ResizeObserver(layout).observe(stage);
  layout(); render();
})();

/* ---------- Écran de fin : poussières, respiration en temps réel ---------- */
(() => {
  const dust = $('endDust');
  if (dust) {
    let h = '';
    for (let i = 0; i < 34; i++) {
      const sz = (1.5 + Math.random() * 3).toFixed(1);
      h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 100).toFixed(1)}%;width:${sz}px;height:${sz}px;animation-duration:${(14 + Math.random() * 18).toFixed(1)}s;animation-delay:${(-Math.random() * 30).toFixed(1)}s"></i>`;
    }
    dust.innerHTML = h;
  }
  const BPM = 15, LITRE = 0.5;   // au repos : ≈ 15 respirations par minute, ≈ 0,5 L d'air chacune
  (function tick() {
    const secs = timer.started ? elapsed() / 1000 : 0;
    const n = Math.floor(secs * BPM / 60);
    $('breathN').textContent = fmtNum(n);
    const l = Math.round(n * LITRE);
    $('breathL').textContent = fmtNum(l) + (l > 1 ? ' litres' : ' litre');
    setTimeout(tick, 250);
  })();
})();

/* ---------- Fenêtre « Des questions ? » ---------- */
(() => {
  const qa = $('qa');
  const words = 'Des questions ?'.split(' ');
  let k = 0;
  $('qaTitle').innerHTML = words.map((w, wi) => `<span class="qa-word w${wi}">${[...w].map((c) => `<span class="qa-l" style="--k:${k++}">${c}</span>`).join('')}</span>`).join(' ');
  function open() {
    qa.hidden = false;
    void qa.offsetWidth;
    qa.classList.add('in');
    document.body.classList.add('qa-open');
    if (window.Sound) Sound.swell();
  }
  function close() {
    qa.classList.remove('in');
    document.body.classList.remove('qa-open');
    setTimeout(() => { if (!qa.classList.contains('in')) qa.hidden = true; }, 900);
  }
  $('qBtn').addEventListener('click', open);
  $('qaClose').addEventListener('click', close);
  $('restartBtn').addEventListener('click', reset);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !qa.hidden) close(); });
})();

/* ---------- Sons discrets sur tout ce qui est cliquable ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('button, a, .pin, .flip, [role="button"]');
  if (!el || el.id === 'enterBtn' || el.disabled) return;
  Sound.ui();
}, true);
document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest('.nav a, .controls button, .btn-q, .canva-go, .word, .prism-tabs button');
  if (!el || el.contains(e.relatedTarget)) return;
  Sound.ui('soft');
});
