/* Jeu des différences : deux plages polluées, 6 détails à trouver */
(() => {
  const DIFFS = [
    { id: 'bag', x: 300, y: 62, text: 'Le sac plastique : il peut voler sur des kilomètres et mettre des centaines d’années à disparaître.' },
    { id: 'chimney', x: 117, y: 98, text: 'La cheminée : les usines rejettent des particules fines et des gaz toxiques.' },
    { id: 'pipe', x: 222, y: 232, text: 'Le tuyau : des eaux usées rejetées sans traitement directement dans la mer.' },
    { id: 'fish', x: 432, y: 244, text: 'Le poisson mort : la pollution prive l’eau d’oxygène, les poissons étouffent.' },
    { id: 'bottle', x: 262, y: 328, text: 'La bouteille : chaque année, environ 11 millions de tonnes de plastique arrivent dans l’océan.' },
    { id: 'barrel', x: 528, y: 334, text: 'Le baril : les produits chimiques fuient dans le sable et rejoignent la mer.' }
  ];

  function scene(v) {
    const smoke = (cx, cy, k) => [0, 1, 2, 3].map((i) =>
      `<circle cx="${cx + i * 16 + k}" cy="${cy - i * 13}" r="${9 + i * 4}" fill="#6E6A66" opacity="${0.75 - i * 0.14}"/>`).join('');
    return `
    <defs>
      <linearGradient id="gSky${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A8F94"/><stop offset="1" stop-color="#C9A57E"/></linearGradient>
      <linearGradient id="gSea${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E6A6E"/><stop offset="1" stop-color="#3A4C45"/></linearGradient>
    </defs>
    <rect width="600" height="400" fill="url(#gSky${v})"/>
    <circle cx="488" cy="78" r="30" fill="#F2C98A" opacity=".7"/>
    <!-- usine -->
    <rect x="90" y="70" width="18" height="110" fill="#4A4542"/>
    <rect x="108" y="78" width="18" height="102" fill="#56504C"/>
    ${v === 0 ? '<rect x="108" y="92" width="18" height="10" fill="#C0453A"/>' : ''}
    ${smoke(99, 56, 0)}${smoke(117, 64, 6)}
    <rect x="20" y="150" width="190" height="65" fill="#3C3936"/>
    <polygon points="20,150 60,128 100,150 140,128 180,150 210,150 210,152 20,152" fill="#47423E"/>
    <rect x="34" y="168" width="22" height="16" fill="#E3B65A" opacity=".8"/><rect x="70" y="168" width="22" height="16" fill="#E3B65A" opacity=".8"/>
    <rect x="148" y="168" width="22" height="16" fill="#E3B65A" opacity=".8"/>
    <!-- mer -->
    <rect x="0" y="212" width="600" height="80" fill="url(#gSea${v})"/>
    <path d="M0 226 Q40 222 80 226 T160 226 T240 226 T320 226 T400 226 T480 226 T560 226 T640 226" stroke="#7E9493" stroke-width="2" fill="none" opacity=".6"/>
    <ellipse cx="330" cy="256" rx="60" ry="9" fill="#1E2422" opacity=".55"/>
    <!-- tuyau -->
    <rect x="186" y="214" width="40" height="10" fill="#5B5550"/>
    ${v === 0 ? '<path d="M226 219 q10 4 8 14 q-2 8 8 14" stroke="#6B4A2A" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/><ellipse cx="246" cy="250" rx="22" ry="5" fill="#6B4A2A" opacity=".7"/>' : ''}
    <!-- poisson mort -->
    ${v === 0 ? '<g transform="translate(432 244) rotate(180)"><ellipse rx="14" ry="6" fill="#B9C2C0"/><polygon points="12,0 22,-7 22,7" fill="#B9C2C0"/><circle cx="-8" cy="-1" r="1.8" fill="#333"/><path d="M-10 2 l3 -3 m-1 3 l3 -3" stroke="#333" stroke-width="1"/></g>' : ''}
    <!-- sable -->
    <path d="M0 290 Q100 278 200 288 T400 284 T600 290 V400 H0 Z" fill="#B59F7C"/>
    <path d="M0 300 Q150 292 300 300 T600 298" stroke="#9E8866" stroke-width="2" fill="none" opacity=".6"/>
    <!-- déchets communs -->
    <circle cx="120" cy="340" r="17" fill="none" stroke="#2A2827" stroke-width="9"/>
    <rect x="360" y="318" width="20" height="10" rx="3" fill="#B8B8B8" transform="rotate(20 370 323)"/>
    <path d="M60 370 q14 -14 28 0 q-14 10 -28 0z" fill="#E9E4DA" opacity=".85"/>
    <path d="M420 365 l40 -6 l6 14 l-38 6z" fill="#7B6B57"/>
    ${v === 0 ? '<g transform="rotate(-25 262 328)"><rect x="250" y="320" width="26" height="11" rx="4" fill="#8FC1D6" opacity=".9"/><rect x="276" y="322" width="6" height="7" fill="#2F6FA8"/></g>' : ''}
    <!-- baril -->
    <g transform="translate(528 334)">
      <rect x="-14" y="-20" width="28" height="38" rx="3" fill="${v === 0 ? '#D6A21E' : '#2F6FA8'}"/>
      <rect x="-14" y="-10" width="28" height="3" fill="#333" opacity=".5"/><rect x="-14" y="4" width="28" height="3" fill="#333" opacity=".5"/>
      <ellipse cx="22" cy="20" rx="20" ry="4" fill="#2B2A20" opacity=".6"/>
    </g>
    <!-- panneau -->
    <rect x="565" y="248" width="4" height="54" fill="#5B4A36"/>
    <rect x="532" y="236" width="62" height="24" rx="3" fill="#F2EFE6"/>
    <text x="563" y="246" font-size="8" text-anchor="middle" fill="#B23A2E" font-family="sans-serif" font-weight="700">BAIGNADE</text>
    <text x="563" y="256" font-size="8" text-anchor="middle" fill="#B23A2E" font-family="sans-serif" font-weight="700">INTERDITE</text>
    <!-- sac dans le ciel -->
    ${v === 0 ? '<path d="M290 56 q10 -10 20 0 l4 16 q-14 6 -28 0z" fill="#EDEDED" opacity=".85"/><path d="M294 54 q2 -6 5 -1 M306 54 q2 -6 5 -1" stroke="#EDEDED" stroke-width="2" fill="none"/>' : ''}
    <!-- oiseaux -->
    <path d="M380 110 q6 -6 12 0 q6 -6 12 0" stroke="#3B3B3B" stroke-width="2" fill="none"/>
    <path d="M420 130 q5 -5 10 0 q5 -5 10 0" stroke="#3B3B3B" stroke-width="2" fill="none"/>
    <g class="marks"></g>`;
  }

  const wrap = document.getElementById('diffGame');
  if (!wrap) return;
  const svgs = [...wrap.querySelectorAll('svg')];
  svgs.forEach((s, i) => { s.innerHTML = scene(i); });
  const found = new Set();
  let t0 = null, timerId = null;

  const fmtT = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function update() {
    document.getElementById('diffCount').textContent = `${found.size} / ${DIFFS.length}`;
    document.getElementById('diffDots').innerHTML = DIFFS.map((d) => `<i class="${found.has(d.id) ? 'on' : ''}"></i>`).join('');
  }
  function mark(d, cls = 'found') {
    svgs.forEach((s) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', d.x); c.setAttribute('cy', d.y); c.setAttribute('r', 28);
      c.setAttribute('class', 'diff-ring ' + cls);
      s.querySelector('.marks').appendChild(c);
    });
  }
  function say(html, cls = '') {
    const el = document.getElementById('diffMsg');
    el.className = 'diff-msg ' + cls;
    el.innerHTML = html;
  }
  function finish(revealed) {
    clearInterval(timerId);
    const time = t0 ? fmtT(performance.now() - t0) : '0:00';
    say(revealed ? 'Toutes les différences sont affichées.'
      : `<b>Bravo !</b> Les 6 différences trouvées en ${time}. Sur une vraie plage, aucun de ces détails ne devrait exister.`, 'win');
    if (!revealed) Sound.swell();
  }
  function onClick(e) {
    if (found.size === DIFFS.length) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (!t0) {
      t0 = performance.now();
      timerId = setInterval(() => { document.getElementById('diffTime').textContent = fmtT(performance.now() - t0); }, 250);
    }
    const hit = DIFFS.find((d) => !found.has(d.id) && Math.hypot(d.x - p.x, d.y - p.y) < 36);
    if (hit) {
      found.add(hit.id); mark(hit); update();
      Sound.tick(true);
      if (found.size === DIFFS.length) finish(false);
      else say(`✔ ${hit.text}`, 'ok');
    } else {
      const g = svg.querySelector('.marks');
      const x = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      x.setAttribute('d', `M${p.x - 9} ${p.y - 9} L${p.x + 9} ${p.y + 9} M${p.x + 9} ${p.y - 9} L${p.x - 9} ${p.y + 9}`);
      x.setAttribute('class', 'diff-miss');
      g.appendChild(x);
      setTimeout(() => x.remove(), 700);
    }
  }
  svgs.forEach((s) => s.addEventListener('click', onClick));

  document.getElementById('diffHint').addEventListener('click', () => {
    const d = DIFFS.find((x) => !found.has(x.id));
    if (!d) return;
    svgs.forEach((s) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', d.x + 18); c.setAttribute('cy', d.y - 10); c.setAttribute('r', 70);
      c.setAttribute('class', 'diff-hint');
      s.querySelector('.marks').appendChild(c);
      setTimeout(() => c.remove(), 1800);
    });
  });
  document.getElementById('diffReveal').addEventListener('click', () => {
    DIFFS.forEach((d) => { if (!found.has(d.id)) { found.add(d.id); mark(d, 'shown'); } });
    update(); finish(true);
  });
  document.getElementById('diffReset').addEventListener('click', () => {
    found.clear(); clearInterval(timerId); t0 = null;
    svgs.forEach((s) => { s.querySelector('.marks').innerHTML = ''; });
    document.getElementById('diffTime').textContent = '0:00';
    say('Toucher une différence sur l’une des deux images.');
    update();
  });
  update();
})();
