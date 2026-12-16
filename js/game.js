/* Jeu des différences : deux plages polluées, 8 détails à trouver */
(() => {
  const DIFFS = [
    { id: 'gull', x: 402, y: 92, text: 'La mouette : les oiseaux marins avalent le plastique en le prenant pour de la nourriture.' },
    { id: 'window', x: 158, y: 176, text: 'La fenêtre éclairée : beaucoup d’usines tournent jour et nuit, et leurs rejets aussi.' },
    { id: 'chimney', x: 84, y: 76, text: 'La cheminée : plus elle est haute, plus les fumées voyagent loin… sans disparaître.' },
    { id: 'cap', x: 352, y: 262, text: 'La bouteille qui flotte : environ 11 millions de tonnes de plastique arrivent dans l’océan chaque année.' },
    { id: 'can', x: 196, y: 352, text: 'La canette : une canette jetée peut rester plus de 100 ans dans la nature.' },
    { id: 'barrel', x: 527, y: 330, text: 'Le baril : les produits chimiques fuient dans le sable et rejoignent la mer.' },
    { id: 'twig', x: 470, y: 286, text: 'L’arbuste mort : le sel, les produits chimiques et le plastique étouffent la végétation du littoral.' },
    { id: 'sign', x: 46, y: 300, text: 'Le panneau : au Maroc comme ailleurs, des plages sont régulièrement déclarées impropres à la baignade.' }
  ];

  function scene(v) {
    const smoke = (cx, cy) => [0, 1, 2, 3].map((i) =>
      `<circle cx="${cx + i * 15}" cy="${cy - i * 12}" r="${8 + i * 4}" fill="#77716B" opacity="${0.7 - i * 0.14}"/>`).join('');
    const gulls = [[360, 96, 1], [402, 92, 0.8], [430, 120, 0.9], [470, 104, 1.1], [520, 132, 0.7]]
      .filter((g, i) => v === 0 || i !== 1)
      .map(([x, y, k]) => `<path d="M${x} ${y} q${6 * k} ${-6 * k} ${12 * k} 0 q${6 * k} ${-6 * k} ${12 * k} 0" stroke="#3B3B3B" stroke-width="1.8" fill="none"/>`).join('');
    const ch1 = v === 0 ? 62 : 72;   // la cheminée est un peu plus basse sur l'image 2
    const win = (x, lit) => `<rect x="${x}" y="168" width="16" height="14" fill="${lit ? '#E3B65A' : '#2B2825'}" opacity=".85"/>`;
    const cans = [[150, 360, 30], [214, 372, -60], [330, 382, 10]];
    if (v === 0) cans.push([196, 352, 75]);
    return `
    <defs>
      <linearGradient id="gSky${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E9396"/><stop offset="1" stop-color="#C7A882"/></linearGradient>
      <linearGradient id="gSea${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#506B6D"/><stop offset="1" stop-color="#3B4D46"/></linearGradient>
    </defs>
    <rect width="600" height="400" fill="url(#gSky${v})"/>
    <circle cx="500" cy="62" r="26" fill="#F2C98A" opacity=".6"/>
    <path d="M220 214 L280 184 L330 200 L390 176 L460 206 L520 186 L600 204 V214 H220Z" fill="#7D8580" opacity=".6"/>
    ${gulls}
    <!-- usine -->
    <rect x="75" y="${ch1}" width="18" height="${180 - ch1}" fill="#4A4542"/>
    <rect x="75" y="${ch1 + 12}" width="18" height="8" fill="#B5473C"/>
    <rect x="108" y="76" width="18" height="104" fill="#56504C"/>
    <rect x="108" y="88" width="18" height="8" fill="#B5473C"/>
    ${smoke(84, ch1 - 14)}${smoke(117, 62)}
    <rect x="20" y="150" width="190" height="65" fill="#3C3936"/>
    <polygon points="20,150 60,128 100,150 140,128 180,150 210,150 210,152 20,152" fill="#47423E"/>
    ${win(32, true)}${win(64, true)}${win(96, false)}${win(128, true)}${win(150, v === 0)}${win(182, true)}
    <rect x="40" y="194" width="30" height="21" fill="#2B2825"/>
    <!-- mer -->
    <rect x="0" y="212" width="600" height="80" fill="url(#gSea${v})"/>
    <path d="M0 228 Q40 224 80 228 T160 228 T240 228 T320 228 T400 228 T480 228 T560 228 T640 228" stroke="#7E9493" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M0 248 Q50 244 100 248 T200 248 T300 248 T400 248 T500 248 T600 248" stroke="#7E9493" stroke-width="1.5" fill="none" opacity=".35"/>
    <ellipse cx="300" cy="258" rx="64" ry="9" fill="#1E2422" opacity=".5"/>
    <ellipse cx="290" cy="256" rx="22" ry="3" fill="#6E5D8C" opacity=".35"/>
    <rect x="186" y="214" width="40" height="10" fill="#5B5550"/>
    <path d="M226 219 q10 4 8 14 q-2 8 8 14" stroke="#6B4A2A" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="246" cy="250" rx="22" ry="5" fill="#6B4A2A" opacity=".6"/>
    <!-- objets qui flottent -->
    <g transform="rotate(-12 352 262)"><rect x="330" y="257" width="22" height="9" rx="3" fill="#A9CFDD" opacity=".85"/><rect x="352" y="259" width="5" height="5" fill="${v === 0 ? '#2F6FA8' : '#B5473C'}"/></g>
    <path d="M410 238 q8 -6 16 0 q4 6 -2 9 q-6 3 -12 0z" fill="#E6E2D8" opacity=".75"/>
    <g transform="translate(442 268) rotate(180)"><ellipse rx="12" ry="5" fill="#B9C2C0"/><polygon points="10,0 18,-6 18,6" fill="#B9C2C0"/><circle cx="-7" cy="-1" r="1.5" fill="#333"/></g>
    <!-- sable -->
    <path d="M0 290 Q100 278 200 288 T400 284 T600 290 V400 H0 Z" fill="#B59F7C"/>
    <path d="M0 300 Q150 292 300 300 T600 298" stroke="#9E8866" stroke-width="2" fill="none" opacity=".6"/>
    <path d="M70 320 q30 -6 60 2 M380 312 q40 -5 80 3" stroke="#4E5A3A" stroke-width="3" fill="none" opacity=".7"/>
    <!-- déchets communs -->
    <circle cx="112" cy="342" r="16" fill="none" stroke="#2A2827" stroke-width="8"/>
    <path d="M250 330 l26 -4 l4 10 l-25 4z" fill="#7B6B57"/>
    <path d="M60 372 q14 -14 28 0 q-14 10 -28 0z" fill="#E9E4DA" opacity=".85"/>
    <path d="M400 360 l40 -6 l6 14 l-38 6z" fill="#7B6B57"/>
    <path d="M300 345 q8 -4 16 0 l-2 6 q-6 2 -12 0z" fill="#3A3A3A"/>
    <path d="M520 378 l30 4 M524 384 l26 -6 M530 372 l14 16" stroke="#556B6B" stroke-width="1.5"/>
    <g transform="rotate(-25 262 312)"><rect x="252" y="306" width="22" height="9" rx="3" fill="#8FC1D6" opacity=".9"/><rect x="274" y="308" width="5" height="5" fill="#2F6FA8"/></g>
    ${cans.map(([x, y, r]) => `<rect x="${x - 8}" y="${y - 4}" width="16" height="8" rx="2" fill="#B8B8B8" transform="rotate(${r} ${x} ${y})"/>`).join('')}
    ${[[90, 390], [180, 394], [370, 396], [470, 388], [560, 392], [240, 386]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.5" fill="#8C7A5E"/>`).join('')}
    <!-- arbuste mort -->
    <g stroke="#4B3B2C" stroke-width="2.4" fill="none" stroke-linecap="round">
      <path d="M470 300 L470 272 M470 286 L458 270 M470 282 L484 266 M458 270 L452 262 M484 266 L492 260"/>
      ${v === 0 ? '<path d="M470 276 L462 258"/>' : ''}
    </g>
    <path d="M482 268 q6 -4 10 1 l-2 6 q-5 2 -8 -1z" fill="#E8E8E8" opacity=".8"/>
    <!-- baril -->
    <g transform="translate(527 330)">
      <rect x="-14" y="-20" width="28" height="38" rx="3" fill="#C9961E"/>
      <rect x="-14" y="-10" width="28" height="3" fill="#333" opacity=".5"/>
      ${v === 0 ? '<rect x="-14" y="4" width="28" height="3" fill="#333" opacity=".5"/>' : ''}
      <ellipse cx="22" cy="20" rx="20" ry="4" fill="#2B2A20" opacity=".6"/>
    </g>
    <!-- panneau -->
    <rect x="44" y="290" width="4" height="40" fill="#5B4A36"/>
    <polygon points="46,270 66,302 26,302" fill="#F0C437" stroke="#3A3A3A" stroke-width="2"/>
    <rect x="44.5" y="281" width="3" height="${v === 0 ? 11 : 0}" fill="#222"/>
    <circle cx="46" cy="297" r="1.8" fill="#222"/>
    <g class="marks"></g>`;
  }

  const wrap = document.getElementById('diffGame');
  if (!wrap) return;
  const svgs = [...wrap.querySelectorAll('svg')];
  svgs.forEach((s, i) => { s.innerHTML = scene(i); });
  const found = new Set();
  let t0 = null, timerId = null, started = false;
  // Les deux images restent noires jusqu'au clic sur « Commencer », qui lance aussi le chrono du jeu
  function begin() {
    if (started) return;
    started = true;
    wrap.classList.remove('veiled');
    t0 = performance.now();
    clearInterval(timerId);
    timerId = setInterval(() => { document.getElementById('diffTime').textContent = fmtT(performance.now() - t0); }, 250);
    Sound.swell();
  }
  document.getElementById('diffStart').addEventListener('click', begin);

  const fmtT = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function update() {
    document.getElementById('diffCount').textContent = `${found.size} / ${DIFFS.length}`;
    document.getElementById('diffDots').innerHTML = DIFFS.map((d) => `<i class="${found.has(d.id) ? 'on' : ''}"></i>`).join('');
  }
  function mark(d, cls = 'found') {
    svgs.forEach((s) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', d.x); c.setAttribute('cy', d.y); c.setAttribute('r', 22);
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
      : `<b>Bravo !</b> Les 8 différences trouvées en ${time}. Sur une vraie plage, aucun de ces détails ne devrait exister.`, 'win');
    if (!revealed) Sound.swell();
  }
  function onClick(e) {
    if (!started || found.size === DIFFS.length) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const hit = DIFFS.find((d) => !found.has(d.id) && Math.hypot(d.x - p.x, d.y - p.y) < 26);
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
    if (!started) return;
    const d = DIFFS.find((x) => !found.has(x.id));
    if (!d) return;
    svgs.forEach((s) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', d.x + 25); c.setAttribute('cy', d.y - 15); c.setAttribute('r', 90);
      c.setAttribute('class', 'diff-hint');
      s.querySelector('.marks').appendChild(c);
      setTimeout(() => c.remove(), 1800);
    });
  });
  document.getElementById('diffReveal').addEventListener('click', () => {
    if (!started) begin();
    DIFFS.forEach((d) => { if (!found.has(d.id)) { found.add(d.id); mark(d, 'shown'); } });
    update(); finish(true);
  });
  document.getElementById('diffReset').addEventListener('click', () => {
    found.clear(); clearInterval(timerId); t0 = null;
    started = false; wrap.classList.add('veiled');
    svgs.forEach((s) => { s.querySelector('.marks').innerHTML = ''; });
    document.getElementById('diffTime').textContent = '0:00';
    say('');
    update();
  });
  update();
})();
