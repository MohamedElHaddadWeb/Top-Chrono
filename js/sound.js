/* ===== Top Chrono — sons générés en direct (Web Audio API, aucun fichier) ===== */
const Sound = (() => {
  let ctx = null, master = null, reverb = null, drone = null;
  let muted = localStorage.getItem('tc-muted') === '1';
  const VOLUME = 1.6;   // volume général (le compresseur évite la saturation)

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
    master.gain.value = muted ? 0 : VOLUME;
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

  /* Nappe grave continue, de plus en plus tendue quand le temps passe */
  function startDrone() {
    if (!ctx || drone) return;
    const t = ctx.currentTime;
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 6);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 90;
    lfo.connect(lfoGain).connect(lp.frequency); lfo.start();
    const oscs = [55, 55.35, 82.4].map((f, i) => {
      const o = ctx.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f;
      o.connect(lp); o.start(); return o;
    });
    lp.connect(gain); out(gain, 0.5);
    drone = { gain, lp, oscs, lfo };
  }
  function setTension(p) {               // p : 0 → 1 au fil des 10 minutes
    if (!drone) return;
    const t = ctx.currentTime;
    drone.lp.frequency.setTargetAtTime(220 + p * 520, t, 0.5);
    drone.oscs[1].frequency.setTargetAtTime(55.35 + p * 1.6, t, 0.5);   // battement plus inquiétant
  }
  function stopDrone(fade = 3) {
    if (!drone) return;
    const t = ctx.currentTime, d = drone;
    d.gain.gain.setTargetAtTime(0.0001, t, fade / 4);
    setTimeout(() => { d.oscs.forEach((o) => o.stop()); d.lfo.stop(); }, fade * 1000 + 200);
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

  /* Fin du chrono : montée inversée → deux « BRAAAM » de cinéma → battements de cœur → sifflement d'oreille */
  function distortion(amount) {
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = (1 + amount) * x / (1 + amount * Math.abs(x)); }
    const w = ctx.createWaveShaper(); w.curve = c; w.oversample = '4x'; return w;
  }
  function braam(t, dur) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(120, t);
    lp.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
    lp.frequency.exponentialRampToValueAtTime(200, t + dur);
    const dist = distortion(6);
    const g = ctx.createGain(); env(g, t, 0.06, 0.5, dur);
    lp.connect(dist).connect(g); out(g, 0.8);
    [[43.65, 'sawtooth'], [43.9, 'sawtooth'], [87.3, 'sawtooth'], [130.8, 'square'], [21.8, 'sine']].forEach(([f, type]) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      o.frequency.setValueAtTime(f, t + dur * 0.6);
      o.frequency.exponentialRampToValueAtTime(f * 0.94, t + dur);   // le son s'affaisse
      o.connect(lp); o.start(t); o.stop(t + dur + 0.2);
    });
  }
  function heartbeat(t, vol) {
    [0, 0.22].forEach((d, k) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + 0.18);
      const g = ctx.createGain(); env(g, t + d, 0.008, vol * (k ? 0.7 : 1), 0.25);
      o.connect(g); out(g, 0.2); o.start(t + d); o.stop(t + d + 0.35);
    });
  }
  function alarm() {
    if (!ok()) return;
    stopDrone(1.2);
    const t = ctx.currentTime;
    // 1. montée inversée (souffle aspiré de plus en plus fort)
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(2);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(4000, t + 1.6);
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.6, t + 1.6); ng.gain.linearRampToValueAtTime(0, t + 1.65);
    n.connect(bp).connect(ng); out(ng, 0.5); n.start(t); n.stop(t + 1.7);
    // 2. deux impacts massifs
    braam(t + 1.65, 3.2);
    braam(t + 5.2, 4.2);
    // 3. un cœur qui ralentit puis s'arrête
    [9.8, 11, 12.5, 14.4].forEach((d, k) => heartbeat(t + d, 0.9 - k * 0.18));
    // 4. sifflement aigu, comme après une explosion, qui s'éteint
    const s1 = ctx.createOscillator(); s1.type = 'sine'; s1.frequency.value = 6200;
    const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t + 9.5);
    sg.gain.exponentialRampToValueAtTime(0.03, t + 10.5); sg.gain.exponentialRampToValueAtTime(0.0001, t + 17);
    s1.connect(sg); out(sg, 0.3); s1.start(t + 9.5); s1.stop(t + 17.2);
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

  function setMuted(m) {
    muted = m;
    localStorage.setItem('tc-muted', m ? '1' : '0');
    if (master) master.gain.setTargetAtTime(m ? 0 : VOLUME, ctx.currentTime, 0.1);
  }

  return {
    init, death, voidSuck, startHit, startDrone, setTension, stopDrone, tick, swell, crack, splash, alarm,
    setMuted, isMuted: () => muted, toggle: () => setMuted(!muted)
  };
})();
