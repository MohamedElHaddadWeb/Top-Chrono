/* ===== Top Chrono — sons générés en direct (Web Audio API, aucun fichier) ===== */
const Sound = (() => {
  let ctx = null, master = null, reverb = null, drone = null;
  let muted = localStorage.getItem('tc-muted') === '1';
  let level = parseFloat(localStorage.getItem('tc-vol') || '1');   // réglage de la jauge, de 0 à 1
  if (!(level >= 0 && level <= 1)) level = 1;
  const VOLUME = 1.2;   // volume général (le compresseur évite la saturation)

  /* Variations de session : à chaque visite, l'ambiance change un peu (tonalité, vent, rythme) */
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const vary = (x, pct) => x * (1 + (Math.random() * 2 - 1) * pct);
  const V = {
    key: Math.pow(2, pick([-2, -1, 0, 0, 1, 2, 3]) / 12),   // transposition du piano et de la nappe
    wind: vary(1, 0.06),                                   // couleur du vent
    gust: vary(1, 0.25),                                   // vitesse des rafales
    sea: vary(1, 0.25),                                    // rythme de la houle
    pad: pick([[1, 1.5], [1, 1.2], [1, 1.335], [1, 1.5, 2]]), // accord de la nappe
    sadEvery: vary(1, 0.2),                                // fréquence des phrases de piano
    data: vary(1, 0.15)                                    // hauteur des signaux numériques
  };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 10; comp.ratio.value = 6;
    comp.attack.value = 0.005; comp.release.value = 0.25;
    const makeup = ctx.createGain(); makeup.gain.value = 1.8;   // gain de sortie après compression
    comp.connect(makeup).connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOLUME * level;
    master.connect(comp);
    // Réverbération "grande salle vide" fabriquée avec du bruit qui s'éteint
    reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 4;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    reverb.connect(wet).connect(master);
  }

  // Sortie : son sec + une partie dans la réverbération
  function out(node, wetAmount = 0.4) {
    node.connect(master);
    if (wetAmount > 0) {
      const g = ctx.createGain();
      g.gain.value = wetAmount;
      node.connect(g).connect(reverb);
    }
  }
  function noiseBuffer(seconds) {
    const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function env(gainNode, t, attack, peak, release) {
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(peak, t + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
  }
  const ok = () => ctx && !muted;

  /* Aspiration dans le vide : souffle qui monte puis est "avalé", et un grave qui chute */
  function voidSuck() {
    if (!ok()) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(4);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
    bp.frequency.setValueAtTime(180, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 2.2);
    bp.frequency.exponentialRampToValueAtTime(90, t + 3.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 2.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.3);
    n.connect(bp).connect(g); out(g, 0.6);
    n.start(t); n.stop(t + 3.5);

    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t + 1.8);
    o.frequency.exponentialRampToValueAtTime(28, t + 4.5);
    const og = ctx.createGain(); env(og, t + 1.8, 0.4, 0.6, 2.4);
    o.connect(og); out(og, 0.5);
    o.start(t + 1.8); o.stop(t + 5);
  }

  /* Coup sourd + note mystérieuse, au lancement du chrono */
  function startHit() {
    if (!ok()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 1.2);
    const g = ctx.createGain(); env(g, t, 0.01, 0.9, 1.6);
    o.connect(g); out(g, 0.5); o.start(t); o.stop(t + 2);
    [196, 233.1, 293.7].forEach((f, i) => {           // accord mineur, lointain
      const s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = f;
      const sg = ctx.createGain(); env(sg, t + 0.05 + i * 0.08, 0.6, 0.07, 3.5);
      s.connect(sg); out(sg, 0.9); s.start(t); s.stop(t + 5);
    });
  }

  /* Ambiance naturelle : vent qui souffle par rafales + houle lointaine + nappe très douce.
     Elle devient plus agitée au fil des 10 minutes. */
  function brownNoise(seconds) {
    const b = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    }
    return b;
  }
  function lfo(freq, depth, target) {
    const o = ctx.createOscillator(); o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = depth;
    o.connect(g).connect(target); o.start();
    return { o, g };
  }
  function startDrone() {
    if (!ctx || drone) return;
    const t = ctx.currentTime;
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.28, t + 6);
    const src = ctx.createBufferSource(); src.buffer = brownNoise(12); src.loop = true;
    // vent : bande de fréquences qui se déplace lentement (rafales)
    const wind = ctx.createBiquadFilter(); wind.type = 'bandpass'; wind.frequency.value = 361 * V.wind; wind.Q.value = 0.9;
    const windGain = ctx.createGain(); windGain.gain.value = 0.55;
    const gust = lfo(0.06 * V.gust, 209, wind.frequency);
    const gust2 = lfo(0.11 * V.gust, 0.25, windGain.gain);
    src.connect(wind).connect(windGain).connect(gain);
    // houle : grave, monte et descend comme des vagues
    const sea = ctx.createBiquadFilter(); sea.type = 'lowpass'; sea.frequency.value = 218 * V.wind;
    const seaGain = ctx.createGain(); seaGain.gain.value = 0.5;
    const swellL = lfo(0.09 * V.sea, 0.35, seaGain.gain);
    src.connect(sea).connect(seaGain).connect(gain);
    // nappe très douce (deux notes graves)
    const pad = ctx.createGain(); pad.gain.value = 0.07 / V.pad.length;
    const oscs = V.pad.map((r) => 98.6 * V.key * r).map((f) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(pad); o.start(); return o; });
    pad.connect(gain);
    // numérique : bourdonnement très discret de serveurs (ventilateurs + secteur)
    const fan = ctx.createBiquadFilter(); fan.type = 'bandpass'; fan.frequency.value = 2600; fan.Q.value = 3;
    const fanGain = ctx.createGain(); fanGain.gain.value = 0.065;
    src.connect(fan).connect(fanGain).connect(gain);
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 100;
    const humGain = ctx.createGain(); humGain.gain.value = 0.02;
    hum.connect(humGain).connect(gain); hum.start(); oscs.push(hum);
    src.start();
    out(gain, 0.35);
    drone = { gain, src, wind, gust, gust2, swellL, oscs, timers: [] };
    scheduleSad(); scheduleData(); scheduleNature();
  }
  /* Notes de piano lentes et tristes (la mineur), comme un regret */
  const SAD = [[220, 196], [261.6, 246.9, 220], [329.6, 293.7], [196, 174.6], [293.7, 261.6, 246.9]];
  function pianoNote(f, t, vol) {
    [[1, 1], [2, 0.35], [3, 0.12]].forEach(([h, a]) => {
      const o = ctx.createOscillator(); o.type = h === 1 ? 'triangle' : 'sine'; o.frequency.value = f * h;
      const g = ctx.createGain(); env(g, t, 0.01, vol * a, 4.5 / h);
      o.connect(g); out(g, 1.1); o.start(t); o.stop(t + 5);
    });
  }
  function scheduleSad() {
    if (!drone) return;
    const id = setTimeout(() => {
      if (!drone) return;
      const phrase = SAD[Math.floor(Math.random() * SAD.length)];
      const t = ctx.currentTime + 0.05;
      phrase.forEach((f, i) => pianoNote(f * V.key, t + i * (0.9 + Math.random() * 0.4), 0.06 - i * 0.009));
      scheduleSad();
    }, (7000 + Math.random() * 6000) * V.sadEvery);
    drone.timers.push(id);
  }
  /* Petits signaux de données, comme des paquets qui circulent */
  function scheduleData() {
    if (!drone) return;
    const id = setTimeout(() => {
      if (!drone) return;
      const t = ctx.currentTime + 0.05, n = 3 + Math.floor(Math.random() * 5);
      const base = (1800 + Math.random() * 1400) * V.data;
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.value = base * (Math.random() < 0.5 ? 1 : 1.5);
        const g = ctx.createGain(); env(g, t + i * 0.07, 0.003, 0.016, 0.04);
        o.connect(g); out(g, 0.4); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.08);
      }
      scheduleData();
    }, 3500 + Math.random() * 5000);
    drone.timers.push(id);
  }
  /* Petits bruits naturels : gouttes, brindilles, très espacés */
  function scheduleNature() {
    if (!drone) return;
    const id = setTimeout(() => {
      if (!drone) return;
      const t = ctx.currentTime + 0.05, n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const tt = t + i * (0.18 + Math.random() * 0.3);
        if (Math.random() < 0.6) {           // goutte : note courte qui glisse vers le haut
          const o = ctx.createOscillator(); o.type = 'sine';
          const f = 900 + Math.random() * 900;
          o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f * 1.6, tt + 0.06);
          const g = ctx.createGain(); env(g, tt, 0.002, 0.03, 0.09);
          o.connect(g); out(g, 0.8); o.start(tt); o.stop(tt + 0.15);
        } else {                              // brindille : petit craquement sec
          const b = ctx.createBufferSource(); b.buffer = noiseBuffer(0.08);
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500 + Math.random() * 2000; bp.Q.value = 4;
          const g = ctx.createGain(); env(g, tt, 0.001, 0.05, 0.03);
          b.connect(bp).connect(g); out(g, 0.6); b.start(tt); b.stop(tt + 0.08);
        }
      }
      scheduleNature();
    }, 5000 + Math.random() * 7000);
    drone.timers.push(id);
  }
  function setTension(p) {               // p : 0 → 1 au fil des 10 minutes
    if (!drone) return;
    const t = ctx.currentTime;
    drone.wind.frequency.setTargetAtTime((361 + p * 456) * V.wind, t, 1);
    drone.gust.g.gain.setTargetAtTime(209 + p * 342, t, 1);
    drone.gust.o.frequency.setTargetAtTime((0.06 + p * 0.12) * V.gust, t, 1);
  }
  function stopDrone(fade = 3) {
    if (!drone) return;
    const t = ctx.currentTime, d = drone;
    d.timers.forEach(clearTimeout);
    d.gain.gain.setTargetAtTime(0.0001, t, fade / 4);
    setTimeout(() => {
      d.src.stop(); d.oscs.forEach((o) => o.stop());
      [d.gust, d.gust2, d.swellL].forEach((l) => l.o.stop());
    }, fade * 1000 + 200);
    drone = null;
  }

  /* Tic de la dernière minute */
  function tick(strong) {
    if (!ok()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = strong ? 1400 : 1900;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const g = ctx.createGain(); env(g, t, 0.002, strong ? 0.12 : 0.06, 0.05);
    o.connect(hp).connect(g); out(g, 0.3); o.start(t); o.stop(t + 0.1);
  }

  /* Souffle léger quand on arrive dans une nouvelle section */
  function swell() {
    if (!ok()) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(2.5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(1200, t + 1.2);
    bp.frequency.exponentialRampToValueAtTime(250, t + 2.3);
    const g = ctx.createGain(); env(g, t, 1.1, 0.12, 1.2);
    n.connect(bp).connect(g); out(g, 0.7); n.start(t); n.stop(t + 2.5);
  }

  /* Craquement de glace */
  function crack() {
    if (!ok()) return;
    const t0 = ctx.currentTime;
    const pops = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < pops; i++) {
      const t = t0 + Math.random() * 0.5;
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.2);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = 1500 + Math.random() * 3000; bp.Q.value = 6;
      const g = ctx.createGain(); env(g, t, 0.002, 0.25 + Math.random() * 0.3, 0.06 + Math.random() * 0.1);
      n.connect(bp).connect(g); out(g, 0.5); n.start(t); n.stop(t + 0.25);
    }
    const o = ctx.createOscillator(); o.type = 'sine';             // grondement sourd
    o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.6);
    const g = ctx.createGain(); env(g, t0, 0.02, 0.25, 0.6);
    o.connect(g); out(g, 0.3); o.start(t0); o.stop(t0 + 0.8);
  }

  /* Bloc qui tombe dans l'eau : impact grave + gerbe d'eau */
  function splash(size = 1) {
    if (!ok()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(65, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    const og = ctx.createGain(); env(og, t, 0.01, 0.7 * size, 1.1);
    o.connect(og); out(og, 0.4); o.start(t); o.stop(t + 1.3);
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(300, t + 1.6);
    const g = ctx.createGain(); env(g, t, 0.03, 0.35 * size, 1.6);
    n.connect(lp).connect(g); out(g, 0.6); n.start(t); n.stop(t + 2);
  }

  function distortion(amount) {
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = (1 + amount) * x / (1 + amount * Math.abs(x)); }
    const w = ctx.createWaveShaper(); w.curve = c; w.oversample = '4x'; return w;
  }
  /* Fin du chrono : montée inversée → deux « BRAAAM » de cinéma → battements de cœur → sifflement d'oreille */
  /* Fin du chrono (≈ 7 s) : tic-tac qui s'emballe → silence → impact → accord sombre qui « ralentit » comme une bande qui s'arrête */
  function alarm() {
    if (!ok()) return;
    stopDrone(0.8);
    const t = ctx.currentTime;
    // 1. tic-tac de plus en plus rapide (0 → 1,5 s)
    let d = 0, gap = 0.26;
    for (let i = 0; i < 14 && d < 1.45; i++) {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = i % 2 ? 1500 : 1950;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const g = ctx.createGain(); env(g, t + d, 0.002, 0.08 + i * 0.012, 0.045);
      o.connect(hp).connect(g); out(g, 0.25); o.start(t + d); o.stop(t + d + 0.08);
      d += gap; gap *= 0.8;
    }
    // souffle qui monte sous le tic-tac, coupé net
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(1.6);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(5000, t + 1.5);
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.45, t + 1.5); ng.gain.linearRampToValueAtTime(0, t + 1.52);
    n.connect(bp).connect(ng); out(ng, 0.3); n.start(t); n.stop(t + 1.6);

    const T = t + 1.65;   // 2. impact après un court silence
    const sub = ctx.createOscillator(); sub.type = 'sine';
    sub.frequency.setValueAtTime(130, T); sub.frequency.exponentialRampToValueAtTime(28, T + 1.8);
    const sg = ctx.createGain(); env(sg, T, 0.005, 1.2, 2.2);
    sub.connect(sg); out(sg, 0.3); sub.start(T); sub.stop(T + 2.4);
    const hit = ctx.createBufferSource(); hit.buffer = noiseBuffer(1);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, T); lp.frequency.exponentialRampToValueAtTime(120, T + 0.8);
    const hg = ctx.createGain(); env(hg, T, 0.003, 0.7, 0.9);
    hit.connect(lp).connect(hg); out(hg, 0.9); hit.start(T); hit.stop(T + 1);

    // 3. accord sombre (ré mineur + triton) qui se tord vers le grave jusqu'à 7 s
    const end = t + 7;
    const shaper = distortion(2.5);
    const flp = ctx.createBiquadFilter(); flp.type = 'lowpass'; flp.Q.value = 2;
    flp.frequency.setValueAtTime(2600, T); flp.frequency.exponentialRampToValueAtTime(260, end);
    const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, T);
    cg.gain.exponentialRampToValueAtTime(0.32, T + 0.04);
    cg.gain.setValueAtTime(0.32, T + 1.2);
    cg.gain.exponentialRampToValueAtTime(0.0001, end);
    shaper.connect(flp).connect(cg); out(cg, 0.9);
    [73.4, 146.8, 174.6, 220, 207.7, 293.7].forEach((f, i) => {
      [-6, 6].forEach((cents) => {
        const o = ctx.createOscillator(); o.type = i === 0 ? 'sine' : 'sawtooth';
        o.frequency.value = f; o.detune.value = cents;
        o.frequency.setValueAtTime(f, T + 1.1);
        o.frequency.exponentialRampToValueAtTime(f * 0.42, end);   // « la bande ralentit »
        const og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.11;
        o.connect(og).connect(shaper); o.start(T); o.stop(end + 0.1);
      });
    });
    // 4. une cloche métallique, dernier écho du temps
    [1, 2.76, 5.4, 8.9].forEach((h, k) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 587 * h;
      const g = ctx.createGain(); env(g, T, 0.004, 0.16 / (k + 1), 4.8 - k);
      o.connect(g); out(g, 1); o.start(T); o.stop(T + 5.3);
    });
  }

  /* Mort de l'ours : glas grave et lointain, note qui descend */
  function death() {
    if (!ok()) return;
    const t = ctx.currentTime;
    [[110, 0], [103.8, 1.4], [98, 2.8]].forEach(([f, d]) => {
      [1, 2.76, 5.4].forEach((h, k) => {            // partiels de cloche
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * h;
        const g = ctx.createGain(); env(g, t + d, 0.01, 0.22 / (k + 1), 3.2 - k * 0.8);
        o.connect(g); out(g, 0.9); o.start(t + d); o.stop(t + d + 3.5);
      });
    });
  }

  /* Clic d'interface : petit « tic » feutré, très discret */
  let lastUi = 0;
  function ui(kind = 'click') {
    if (!ok()) return;
    const t = ctx.currentTime;
    if (t - lastUi < 0.05) return;
    lastUi = t;
    const o = ctx.createOscillator(); o.type = 'sine';
    const f = kind === 'soft' ? 1500 : 880;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.05);
    const g = ctx.createGain(); env(g, t, 0.002, kind === 'soft' ? 0.012 : 0.05, 0.06);
    o.connect(g); out(g, 0.25); o.start(t); o.stop(t + 0.1);
  }

  /* Compte à rebours : un battement par seconde, de plus en plus aigu */
  const CB = { 5: 220, 4: 246.9, 3: 293.7, 2: 329.6, 1: 392, 0: 440 };
  function countBeat(n) {
    if (!ok()) return;
    const t = ctx.currentTime;
    const k = ctx.createOscillator(); k.type = 'sine';                 // grosse caisse douce
    k.frequency.setValueAtTime(120, t); k.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    const kg = ctx.createGain(); env(kg, t, 0.004, n === 0 ? 0.9 : 0.55, 0.35);
    k.connect(kg); out(kg, 0.3); k.start(t); k.stop(t + 0.5);
    const f = CB[n] || 440;
    [1, 1.5, 2].forEach((h, i) => {                                    // note claire en quinte
      const o = ctx.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f * h;
      const g = ctx.createGain(); env(g, t + 0.01, 0.01, (n === 0 ? 0.16 : 0.1) / (i + 1), n === 0 ? 2.2 : 0.9);
      o.connect(g); out(g, 0.8); o.start(t); o.stop(t + 2.5);
    });
  }
  /* Montée pendant le compte à rebours : souffle + nappe qui grimpe */
  function riser(sec = 5) {
    if (!ok()) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(sec + 0.5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(3500, t + sec);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + sec); g.gain.exponentialRampToValueAtTime(0.0001, t + sec + 0.4);
    n.connect(bp).connect(g); out(g, 0.6); n.start(t); n.stop(t + sec + 0.5);
    [110, 164.8].forEach((f) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + sec);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(1800, t + sec);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.05, t + sec * 0.9); og.gain.exponentialRampToValueAtTime(0.0001, t + sec + 0.3);
      o.connect(lp).connect(og); out(og, 0.7); o.start(t); o.stop(t + sec + 0.4);
    });
  }

  function setMuted(m) {
    muted = m;
    localStorage.setItem('tc-muted', m ? '1' : '0');
    if (master) master.gain.setTargetAtTime(m ? 0 : VOLUME * level, ctx.currentTime, 0.1);
  }

  function setLevel(v) {
    level = Math.max(0, Math.min(1, v));
    localStorage.setItem('tc-vol', level.toFixed(2));
    if (master && !muted) master.gain.setTargetAtTime(VOLUME * level, ctx.currentTime, 0.05);
  }

  return {
    setLevel, getLevel: () => level,
    init, death, voidSuck, startHit, ui, countBeat, riser, startDrone, setTension, stopDrone, tick, swell, crack, splash, alarm,
    setMuted, isMuted: () => muted, toggle: () => setMuted(!muted)
  };
})();
