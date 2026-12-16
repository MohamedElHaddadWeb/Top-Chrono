/* Le vieux cèdre : il se dégrade avec la pollution (même principe que la banquise, ≈ 22 s) */
(() => {
  const svg = document.getElementById('treeSvg');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const mix3 = (a, b, c, k) => (k < 0.5 ? mix(a, b, k * 2) : mix(b, c, (k - 0.5) * 2));

  const GROUND = 362, TX = 470;
  const TOTAL = 22;
  const STAGES = [
    { at: 0, text: 'Ce cèdre de l’Atlas a peut-être plusieurs siècles. Il ne peut pas fuir l’air qu’il respire.' },
    { at: 2, text: 'Fumées d’usines, de voitures, de charbon : les polluants voyagent sur des centaines de kilomètres.' },
    { at: 5.5, text: 'Ces fumées rendent la pluie acide : elle brûle les feuilles et appauvrit le sol.' },
    { at: 9, text: 'L’ozone de la pollution fait jaunir les feuilles de l’arbre. Affaibli, l’arbre résiste moins à la sécheresse et aux insectes.' },
    { at: 14.5, text: 'Les branches meurent une à une. Au Maroc, le cèdre de l’Atlas est classé « en danger » par l’UICN depuis 2013.' },
    { at: 21, text: 'La Terre a perdu près de la moitié de ses arbres depuis les débuts de l’agriculture.' }
  ];

  /* ---------- décor ---------- */
  const sky = el('rect', { x: 0, y: 0, width: 1000, height: 420, fill: '#14324A' }, svg);
  el('path', { d: 'M0 300 L90 250 L170 280 L260 225 L350 270 L430 240 L520 280 L610 230 L700 265 L800 238 L900 275 L1000 250 V420 H0Z', fill: '#1C3A50', opacity: '.7' }, svg);
  const sun = el('circle', { cx: 150, cy: 80, r: 30, fill: '#FFD58A', opacity: '.9' }, svg);
  // usines au loin
  const factory = el('g', { opacity: 0 }, svg);
  [[800, 60], [860, 48], [930, 70]].forEach(([x, w]) => el('rect', { x, y: GROUND - w, width: w * 0.9, height: w, fill: '#2A2A2E' }, factory));
  const chimneys = [[815, 150], [880, 130], [945, 160]];
  chimneys.forEach(([x, y]) => el('rect', { x, y, width: 12, height: GROUND - y, fill: '#33333A' }, factory));
  const smoke = el('g', { class: 'tree-smoke', opacity: 0 }, svg);
  chimneys.forEach(([x, y], i) => {
    for (let k = 0; k < 5; k++) {
      el('circle', { cx: x + 6, cy: y, r: 10, class: 'puff', style: `animation-delay:${(k * 1.1 + i * 0.4).toFixed(1)}s` }, smoke);
    }
  });
  const ground = el('path', { d: `M0 ${GROUND + 6} Q250 ${GROUND - 10} 500 ${GROUND} T1000 ${GROUND + 4} V420 H0Z`, fill: '#2E4A2A' }, svg);
  const grass = el('g', {}, svg);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 1000, h = 6 + rnd() * 10;
    el('path', { d: `M${x} ${GROUND + 6} q${rnd() * 4 - 2} ${-h / 2} ${rnd() * 6 - 3} ${-h}`, stroke: '#3F6A38', 'stroke-width': 2, fill: 'none' }, grass);
  }

  /* ---------- arbre ---------- */
  const tree = el('g', {}, svg);
  const BRANCHES = [
    { y: 270, dir: -1, len: 235, rise: -22, breakAt: 15.2 },
    { y: 258, dir: 1, len: 255, rise: -28 },
    { y: 222, dir: -1, len: 200, rise: -30 },
    { y: 212, dir: 1, len: 215, rise: -36, breakAt: 17.6 },
    { y: 182, dir: -1, len: 150, rise: -28 },
    { y: 172, dir: 1, len: 160, rise: -32, breakAt: 19.4 },
    { y: 150, dir: -1, len: 90, rise: -26 },
    { y: 146, dir: 1, len: 95, rise: -28 }
  ];
  const branchEls = [];
  const blobs = [];
  const behind = el('g', {}, tree);       // branches derrière le tronc
  // tronc noueux
  const trunkPts = [];
  for (let i = 0; i <= 10; i++) {
    const y = GROUND - i * 22, w = 46 - i * 3.2 + (i < 2 ? (2 - i) * 14 : 0);
    trunkPts.push([TX - w + Math.sin(i * 1.3) * 4, y, TX + w + Math.sin(i * 0.9 + 1) * 4]);
  }
  const left = trunkPts.map(([l, y]) => `${l.toFixed(1)},${y}`);
  const right = trunkPts.slice().reverse().map(([, y, r]) => `${r.toFixed(1)},${y}`);
  const trunkColor = '#5B4130';
  const trunk = el('polygon', { points: [...left, ...right].join(' '), fill: trunkColor }, tree);
  // racines
  const roots = [];
  [[-1, 70], [1, 64], [-1, 36], [1, 30]].forEach(([d, w]) => {
    roots.push(el('path', { d: `M${TX + d * 20} ${GROUND - 26} q${d * w * 0.5} 10 ${d * w} 32 l${-d * 16} 0 q${-d * w * 0.4} -8 ${-d * (w - 10)} -24z`, fill: trunkColor }, tree));
  });
  // écorce
  const bark = el('g', { stroke: '#3D2B20', 'stroke-width': 2, fill: 'none', opacity: '.7' }, tree);
  for (let i = 0; i < 9; i++) {
    const x = TX - 30 + i * 7.5;
    el('path', { d: `M${x} ${GROUND - 4} q${rnd() * 10 - 5} -60 ${rnd() * 8 - 4} -${120 + rnd() * 80}` }, bark);
  }
  el('ellipse', { cx: TX + 6, cy: GROUND - 92, rx: 9, ry: 14, fill: '#2A1D15' }, tree);   // nœud creux

  function addBlob(parent, x, y, rx, ry, base) {
    const g = el('ellipse', { cx: 0, cy: 0, rx, ry, fill: base, transform: `translate(${x} ${y})` }, parent);
    const turn = 7 + rnd() * 6.5;
    blobs.push({ g, x, y, base, turn, fall: turn + 3.2 + rnd() * 2.4, drift: (rnd() - 0.5) * 120, spin: (rnd() - 0.5) * 160, fallen: false });
  }
  BRANCHES.forEach((b, bi) => {
    const parent = el('g', {}, bi % 2 ? tree : behind);
    const jx = TX + b.dir * 10, jy = b.y;
    const tx = TX + b.dir * b.len, ty = b.y + b.rise;
    const mx = (jx + tx) / 2, my = (jy + ty) / 2 + 10;
    const th = 11 - bi * 0.7;
    el('path', { d: `M${jx} ${jy - th} Q${mx} ${my - th * 0.7} ${tx} ${ty} Q${mx} ${my + th * 0.4} ${jx} ${jy + th}Z`, fill: trunkColor, class: 'branch' }, parent);
    // petites branches secondaires
    [0.45, 0.72].forEach((k) => {
      const sx = jx + (tx - jx) * k, sy = jy + (ty - jy) * k + 4;
      el('path', { d: `M${sx} ${sy} q${b.dir * 22} -14 ${b.dir * 44} -20`, stroke: trunkColor, 'stroke-width': 4, fill: 'none', class: 'branch-s' }, parent);
    });
    // plateau d'aiguilles (forme typique du cèdre : étages plats)
    const n = Math.round(b.len / 15);
    for (let i = 0; i < n; i++) {
      const k = 0.3 + (i / n) * 0.78;
      const x = jx + (tx - jx) * k + (rnd() - 0.5) * 16;
      const y = jy + (ty - jy) * k - 12 - rnd() * 14;
      const dark = rnd() < 0.5;
      addBlob(parent, x, y + 8, 20 + rnd() * 14, 7 + rnd() * 4, dark ? '#24472A' : '#2F5D34');
      addBlob(parent, x + (rnd() - 0.5) * 10, y - 2, 16 + rnd() * 12, 6 + rnd() * 3, dark ? '#3A6E3E' : '#4C8550');
    }
    branchEls.push({ ...b, g: parent, jx, jy, state: 0 });
  });
  for (let i = 0; i < 12; i++) {   // couronne
    addBlob(tree, TX + (rnd() - 0.5) * 120, 128 + rnd() * 22, 18 + rnd() * 16, 7 + rnd() * 4, rnd() < 0.5 ? '#2F5D34' : '#4C8550');
  }

  // pluie acide + brume
  const rain = el('g', { class: 'acid-rain', opacity: 0 }, svg);
  for (let i = 0; i < 80; i++) {
    el('line', { x1: 0, y1: 0, x2: -4, y2: 14, style: `--x:${(rnd() * 1040).toFixed(0)}px;animation-delay:${(rnd() * 1.2).toFixed(2)}s;animation-duration:${(0.8 + rnd() * 0.5).toFixed(2)}s` }, rain);
  }
  const smog = el('rect', { x: 0, y: 0, width: 1000, height: 420, fill: '#6B5E48', opacity: 0, 'pointer-events': 'none' }, svg);
  const defs = el('defs', {}, svg);
  const lg = el('linearGradient', { id: 'treeFog', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#8A7D66', 'stop-opacity': 0 }, lg);
  el('stop', { offset: 1, 'stop-color': '#8A7D66', 'stop-opacity': 1 }, lg);
  const fog = el('rect', { x: 0, y: GROUND - 90, width: 1000, height: 150, fill: 'url(#treeFog)', opacity: 0, 'pointer-events': 'none' }, svg);

  /* ---------- panneau de données ---------- */
  const bar = document.getElementById('treeBar');
  bar.innerHTML = Array.from({ length: 10 }, () => '<i></i>').join('');
  const segs = [...bar.children];
  const stageList = document.getElementById('treeStages');
  const LABELS = ['Fumées', 'Pluies acides', 'Feuilles jaunies', 'Branches mortes', 'Arbre mort'];
  stageList.innerHTML = LABELS.map((l) => `<li>${l}</li>`).join('');
  const stageLis = [...stageList.children];

  let start = null, lastStage = -1, pausedAt = null;
  function frame() {
    requestAnimationFrame(frame);
    if (document.body.classList.contains('locked')) return;
    if (pausedAt !== null) return;   // scène arrêtée
    if (start === null) {
      const r = svg.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.6 && r.bottom > 0) start = performance.now();
      else return;
    }
    const t = (performance.now() - start) / 1000;
    const pol = ease(clamp01((t - 2) / 18));            // niveau de pollution global
    sky.setAttribute('fill', mix('#14324A', '#3A362F', pol));
    sun.setAttribute('opacity', (0.9 - pol * 0.65).toFixed(2));
    sun.setAttribute('fill', mix('#FFD58A', '#C9874A', pol));
    factory.setAttribute('opacity', clamp01((t - 1) / 2).toFixed(2));
    smoke.setAttribute('opacity', clamp01((t - 2) / 3).toFixed(2));
    rain.setAttribute('opacity', (clamp01((t - 5.5) / 2) * 0.8).toFixed(2));
    smog.setAttribute('opacity', (pol * 0.26).toFixed(2));
    fog.setAttribute('opacity', (pol * 0.5).toFixed(2));
    ground.setAttribute('fill', mix('#2E4A2A', '#4A443A', pol));
    grass.setAttribute('opacity', (1 - pol * 0.8).toFixed(2));
    const barkK = ease(clamp01((t - 9) / 12));
    const tc = mix('#5B4130', '#26221F', barkK);
    trunk.setAttribute('fill', tc);
    roots.forEach((r) => r.setAttribute('fill', tc));
    branchEls.forEach((b) => b.g.querySelectorAll('.branch').forEach((p) => p.setAttribute('fill', tc)));
    branchEls.forEach((b) => b.g.querySelectorAll('.branch-s').forEach((p) => p.setAttribute('stroke', tc)));

    // aiguilles : vert → jaune → brun → chute
    let health = 0;
    blobs.forEach((bl) => {
      const k = clamp01((t - bl.turn) / 3);
      if (t < bl.fall) {
        bl.g.setAttribute('fill', mix3(bl.base, '#A49A3C', '#7A5A32', k));
        bl.g.setAttribute('transform', `translate(${bl.x} ${bl.y})`);
        bl.g.setAttribute('opacity', 1);
        health += 1 - k * 0.6;
      } else {
        const ft = t - bl.fall;
        const dy = Math.min(GROUND - bl.y + 4, 40 * ft * ft + 20 * ft);
        bl.g.setAttribute('fill', '#6B4E2E');
        bl.g.setAttribute('transform', `translate(${(bl.x + bl.drift * Math.min(1, ft / 2.5)).toFixed(1)} ${(bl.y + dy).toFixed(1)}) rotate(${(bl.spin * Math.min(1, ft / 2)).toFixed(1)}) scale(${Math.max(0.35, 1 - ft * 0.3).toFixed(2)})`);
        bl.g.setAttribute('opacity', Math.max(0, 1 - Math.max(0, ft - 1.6) / 1.2).toFixed(2));
      }
    });
    health = Math.round((health / blobs.length) * 100);

    // branches qui cassent
    branchEls.forEach((b) => {
      if (!b.breakAt) return;
      const bt = t - b.breakAt;
      if (bt < 0) { b.g.removeAttribute('transform'); b.state = 0; return; }
      if (b.state === 0) { b.state = 1; Sound.crack(); }
      let a, dy = 0;
      if (bt < 0.7) a = b.dir * 22 * (bt / 0.7) ** 2;
      else {
        const ft = Math.min(bt - 0.7, 0.9);
        a = b.dir * (22 - 14 * (ft / 0.9));
        dy = Math.min(GROUND - b.jy - 6, 280 * ft * ft);
      }
      b.g.setAttribute('transform', `translate(0 ${dy.toFixed(1)}) rotate(${a.toFixed(1)} ${b.jx} ${b.jy})`);
    });

    // panneau
    const lit = Math.ceil(health / 10);
    segs.forEach((s, i) => {
      s.classList.toggle('on', i < lit);
      s.style.background = i < lit ? mix('#E5533D', '#4FC36B', health / 100) : '';
    });
    const hp = document.getElementById('treeHealth');
    hp.textContent = health + ' %';
    hp.style.color = mix('#E5533D', '#4FC36B', health / 100);
    let st = 0;
    STAGES.forEach((s, i) => { if (t >= s.at) st = i; });
    stageLis.forEach((li, i) => li.classList.toggle('on', i < st));
    if (st !== lastStage) {
      lastStage = st;
      const line = document.getElementById('treeLine');
      line.style.opacity = 0;
      setTimeout(() => { line.textContent = STAGES[st].text; line.style.opacity = 1; }, 300);
    }
  }
  requestAnimationFrame(frame);

  const pauseBtn = document.getElementById('pauseTree');
  function setPause(on) {
    if (on && pausedAt === null) pausedAt = performance.now();
    if (!on && pausedAt !== null) { if (start !== null) start += performance.now() - pausedAt; pausedAt = null; }
    svg.closest('.ice-scene').classList.toggle('paused', on);
    pauseBtn.textContent = on ? 'Continuer' : 'Arrêter';
    pauseBtn.classList.toggle('on', on);
    pauseBtn.setAttribute('aria-pressed', on);
  }
  pauseBtn.addEventListener('click', () => setPause(pausedAt === null));
  document.getElementById('replayTree').addEventListener('click', () => { start = performance.now(); lastStage = -1; setPause(false); });
})();
