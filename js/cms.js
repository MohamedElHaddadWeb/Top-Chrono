/* ===== Top Chrono — contenu modifiable depuis l'espace administration =====
   Les réglages (sections affichées, textes, classes, durée) sont stockés dans Supabase,
   dans une seule ligne de la table « site_content ». Tout le monde peut les lire,
   seul le compte administrateur connecté peut les modifier (règles RLS côté Supabase).
   La clé ci-dessous est la clé « publishable » : elle est publique par nature. */
const TC = (() => {
  const SB_URL = 'https://cqvlthioxytgdajgcihk.supabase.co';
  const SB_KEY = 'sb_publishable_0qCdg1qM6U0H-VhyTJG0Sw_FlbLxDLO';
  const CACHE = 'tc-content', SESS = 'tc-sess';
  const qa = (s) => [...document.querySelectorAll(s)];
  const one = (s) => document.querySelector(s);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- Ce qui peut être affiché ou retiré ---------- */
  const SECTIONS = [
    { id: 'canva', name: 'Intro', title: 'Présentation Canva', parts: [] },
    { id: 'direct', name: 'Direct', title: 'En direct : les compteurs', parts: [
      { k: 'direct.counters', label: 'Compteurs en temps réel', sel: '#counters' },
      { k: 'direct.maroc', label: 'Et au Maroc ? (eau par habitant)', sel: '#direct .morocco' }] },
    { id: 'monde', name: 'Monde', title: 'Cinq pays, cinq réalités', parts: [] },
    { id: 'toxique', name: 'Toxique', title: 'Pollution toxique', parts: [
      { k: 'tox.hero', label: 'Chiffre clé : 9 millions de décès', sel: '#toxique .tox-hero' },
      { k: 'tox.vf', label: 'Vrai ou faux ?', sel: '#toxique .flip-intro, #toxique .flips' },
      { k: 'tox.trip', label: 'Étude de cas : le trajet du smartphone', sel: '#toxique .duel-head:not(.small), #toxique .trip' },
      { k: 'tox.duel', label: 'Le duel Ghana contre Islande', sel: '#toxique .duel-head.small, #duel' }] },
    { id: 'jeu', name: 'Jeu', title: 'Jeu des 8 différences', parts: [
      { k: 'jeu.game', label: 'Le jeu des différences', sel: '#diffGame' },
      { k: 'jeu.fun', label: 'Le saviez-vous ? · naissances et décès', sel: '#funLife' }] },
    { id: 'scroll', name: 'Scroll', title: 'Calculateur du scroll', parts: [
      { k: 'scroll.country', label: 'Projection pour tout le Maroc', sel: '#scroll .country' }] },
    { id: 'banquise', name: 'Banquise', title: 'La glace n\'attend pas', parts: [
      { k: 'ice.line', label: 'Phrases qui défilent sous la scène', sel: '#iceLine' }] },
    { id: 'arbre', name: 'Arbre', title: 'Le vieux cèdre', parts: [
      { k: 'tree.scene', label: 'La scène du cèdre', sel: '#arbre .ice-layout, #arbre .scene-btns, #treeLine' },
      { k: 'tree.fun', label: 'Le saviez-vous ? · dans le ciel', sel: '#funSky' }] },
    { id: 'defi', name: 'Défi', title: 'Trouve la bonne réponse', parts: [] },
    { id: 'conclusion', name: 'Conclusion', title: 'Conclusion', parts: [
      { k: 'concl.cycle', label: 'Le cycle d\'un smartphone', sel: '#concl' },
      { k: 'concl.words', label: 'Les quatre mots', sel: '#words .words-title, #words .words-grid' },
      { k: 'concl.tips', label: 'Trois réflexes (prisme 3D)', sel: '#tips' },
      { k: 'concl.end', label: 'Phrase finale', sel: '#words .words-end' }] },
    { id: 'fin', name: 'Fin', title: 'Écran de fin', note: 'Les sources restent toujours affichées.', parts: [
      { k: 'fin.counters', label: 'Bilan des compteurs', sel: '#endTitle, #endCounters' },
      { k: 'fin.breath', label: 'Respirations en temps réel', sel: '#fin .breath' },
      { k: 'fin.text', label: 'Message final', sel: '#fin .end-text' },
      { k: 'fin.q', label: 'Bouton « Des questions ? »', sel: '#qBtn' }] }
  ];
  const UI_PARTS = [
    { k: 'ui.gauge', label: 'Jauge verticale du temps (à gauche)', sel: '#gauge' },
    { k: 'ui.controls', label: 'Boutons du chrono (pause, ×20, ±10 s…)', sel: '#topbar .controls' },
    { k: 'ui.dock', label: 'Petit carré d\'outils (dessin, admin)', sel: '#dock' }
  ];

  /* ---------- Textes modifiables ---------- */
  const TEXTS = [
    { g: 'Accueil', items: [
      { k: 'hero.kicker', label: 'Phrase tapée sur l\'écran d\'accueil', def: 'Chaque minute, le monde change.' }] },
    { g: 'Intro · Canva', items: [
      { k: 'canva.title', label: 'Titre', sel: '#canva h2' },
      { k: 'canva.url', label: 'Lien de la présentation (lien « /view » uniquement)', def: '', url: true }] },
    { g: 'Direct', items: [
      { k: 'direct.eyebrow', label: 'Sur-titre', sel: '#direct .section-head .eyebrow' },
      { k: 'direct.title', label: 'Titre', sel: '#direct h2' },
      { k: 'maroc.title', label: 'Et au Maroc ? · titre', sel: '#direct .morocco h3' },
      { k: 'maroc.text', label: 'Et au Maroc ? · texte', sel: '#direct .morocco-text p:nth-of-type(2)', long: true }] },
    { g: 'Monde', items: [
      { k: 'monde.eyebrow', label: 'Sur-titre', sel: '#monde .eyebrow' },
      { k: 'monde.title', label: 'Titre', sel: '#monde h2' },
      { k: 'monde.empty', label: 'Texte avant le choix d\'un pays', sel: '#monde .cc-empty p', long: true }] },
    { g: 'Toxique', items: [
      { k: 'tox.eyebrow', label: 'Sur-titre', sel: '#toxique .section-head .eyebrow' },
      { k: 'tox.title', label: 'Titre', sel: '#toxique h2' }] },
    { g: 'Jeu', items: [
      { k: 'jeu.eyebrow', label: 'Sur-titre', sel: '#jeu .eyebrow' },
      { k: 'jeu.title', label: 'Titre', sel: '#jeu h2' },
      { k: 'jeu.sub', label: 'Sous-titre', sel: '#jeu .section-head .sub' }] },
    { g: 'Scroll', items: [
      { k: 'scroll.eyebrow', label: 'Sur-titre', sel: '#scroll .eyebrow' },
      { k: 'scroll.title', label: 'Titre', sel: '#scroll h2' },
      { k: 'scroll.lead', label: 'Phrase d\'introduction', sel: '#scroll .lead', long: true }] },
    { g: 'Banquise', items: [
      { k: 'ice.eyebrow', label: 'Sur-titre', sel: '#banquise .eyebrow' },
      { k: 'ice.title', label: 'Titre', sel: '#banquise h2' }] },
    { g: 'Arbre', items: [
      { k: 'tree.eyebrow', label: 'Sur-titre', sel: '#arbre .eyebrow' },
      { k: 'tree.title', label: 'Titre', sel: '#arbre h2' }] },
    { g: 'Défi', items: [
      { k: 'defi.eyebrow', label: 'Sur-titre', sel: '#defi .eyebrow' },
      { k: 'defi.sub', label: 'Règles du jeu', sel: '#defi .section-head .sub', long: true }] },
    { g: 'Conclusion', items: [
      { k: 'concl.lead', label: 'Texte du cycle', sel: '#concl .concl-lead', long: true },
      { k: 'concl.break', label: 'Phrase avant les trois gestes', sel: '#concl .concl-break' },
      { k: 'concl.wordsTitle', label: 'Titre des quatre mots', sel: '#words .words-title' },
      { k: 'concl.tipsTag', label: 'Titre des trois réflexes', sel: '#tips .tips-tag' }] },
    { g: 'Fin', items: [
      { k: 'fin.endtext', label: 'Message final', sel: '#fin .end-text', long: true },
      { k: 'qa.sub', label: 'Fenêtre des questions · phrase', sel: '#qa .qa-sub' }] }
  ];
  const TEXT_BY_KEY = {};
  TEXTS.forEach((g) => g.items.forEach((it) => {
    TEXT_BY_KEY[it.k] = it;
    if (it.sel) { const el = one(it.sel); it.def = el ? el.textContent.trim() : ''; }
  }));

  /* ---------- Vrai ou faux (section Toxique) ---------- */
  const VF = qa('#toxique .flips .flip').map((f) => {
    const back = f.querySelector('.flip-back');
    const txt = [...back.children].find((c) => c.tagName === 'SPAN' && !c.classList.contains('vf-res') && !c.classList.contains('vf-ans'));
    return { el: f, txt, def: { q: f.querySelector('.flip-front p').textContent.trim(), a: f.dataset.answer,
      big: back.querySelector('b').textContent.trim(), text: txt ? txt.textContent.trim() : '', src: back.querySelector('small').textContent.trim() } };
  });

  /* ---------- Ordre : sections et blocs ---------- */
  // Chaque bloc a une « place » (repère invisible) : changer l'ordre = changer qui occupe quelle place.
  const DEF_SEC = SECTIONS.map((s) => s.id);
  SECTIONS.forEach((s) => {
    if (s.parts.length < 2) return;
    s.parts.forEach((p) => {
      p.els = qa(p.sel);
      p.slot = document.createComment('place ' + p.k);
      if (p.els[0]) p.els[0].before(p.slot);
    });
  });
  function merge(def, saved) {
    const out = (Array.isArray(saved) ? saved : []).filter((x, i, a) => def.includes(x) && a.indexOf(x) === i);
    def.forEach((x, i) => { if (!out.includes(x)) out.splice(Math.min(i, out.length), 0, x); });
    return out;
  }
  const sectionOrder = (c) => merge(DEF_SEC, c.order.sections);
  const partOrder = (c, s) => merge(s.parts.map((p) => p.k), c.order.parts[s.id]);
  function applyOrder() {
    const main = document.getElementById('content'), nav = one('.nav');
    sectionOrder(content).forEach((id) => {
      const sec = document.getElementById(id);
      if (sec) main.appendChild(sec);
      const a = nav && nav.querySelector(`a[data-section="${id}"]`);
      if (a) nav.appendChild(a);
    });
    SECTIONS.forEach((s) => {
      if (s.parts.length < 2) return;
      const ord = partOrder(content, s).map((k) => s.parts.find((p) => p.k === k));
      s.parts.forEach((p) => p.els.forEach((el) => el.remove()));
      s.parts.forEach((slotOwner, i) => { const p = ord[i]; p.els.forEach((el) => slotOwner.slot.before(el)); });
    });
  }

  /* ---------- Où une question du défi emmène ---------- */
  function resolveTarget(t) {
    if (!t) return null;
    if (t.country && typeof showCountry === 'function') showCountry(t.country);
    const a = t.anchor ? one(t.anchor) : document.body;
    if (!a) return null;
    if (!t.sel) return a;
    const list = a.querySelectorAll(t.sel);
    return list[t.idx] || list[0] || a;
  }
  const sectionName = (id) => { const s = SECTIONS.find((x) => x.id === id); return s ? s.name : ''; };
  const partLabel = (k) => { for (const s of SECTIONS) { const p = s.parts.find((x) => x.k === k); if (p) return p.label; } return ''; };
  function seenText(o) {
    if (!o.cat) return '';
    const [sec, part] = o.cat.split('|');
    let t = `Vu dans « ${sectionName(sec)} »`;
    if (part) t += `, dans « ${partLabel(part)} »`;
    if ((o.precise || '').trim()) t += ', ' + o.precise.trim().replace(/[.\s]+$/, '');
    return t + '.';
  }

  const BLANK = { v: 1, minutes: 10, off: [], text: {}, quiz: {}, vf: {}, order: { sections: [], parts: {} }, classes: [] };
  const normalize = (c) => {
    const o = Object.assign(clone(BLANK), c && typeof c === 'object' ? c : {});
    o.minutes = Math.max(2, Math.min(60, Math.round(+o.minutes || 10)));
    if (!Array.isArray(o.off)) o.off = [];
    if (!Array.isArray(o.classes)) o.classes = [];
    if (!o.text || typeof o.text !== 'object') o.text = {};
    if (!o.quiz || typeof o.quiz !== 'object') o.quiz = {};
    if (!o.vf || typeof o.vf !== 'object') o.vf = {};
    if (!o.order || typeof o.order !== 'object') o.order = { sections: [], parts: {} };
    if (!Array.isArray(o.order.sections)) o.order.sections = [];
    if (!o.order.parts || typeof o.order.parts !== 'object') o.order.parts = {};
    return o;
  };

  let content = BLANK;
  try { content = normalize(JSON.parse(localStorage.getItem(CACHE) || 'null')); } catch (e) { content = normalize(null); }
  const subs = [];

  /* ---------- Application sur la page ---------- */
  let quiz = null, quizDefaults = null;
  function applyQuiz() {
    if (!quiz) return;
    quiz.forEach((item, i) => {
      const d = quizDefaults[i], o = content.quiz[i] || {};
      item.q = o.q || d.q;
      item.hint = o.hint || d.hint;
      item.unit = o.unit || d.unit;
      item.answer = o.answer > 0 ? +o.answer : d.answer;
      item.fact = o.fact ? esc(o.fact) : d.fact;
      item.src = o.src != null && o.src !== '' ? esc(o.src) : d.src;
      item.margin = o.margin > 0 ? o.margin / 100 : 0.5;
      // intervalle : bornes choisies à la main, sinon ± l'écart autour de la réponse
      item.lo = o.lo !== undefined && o.lo !== '' ? +o.lo : item.answer * (1 - item.margin);
      item.hi = o.hi !== undefined && o.hi !== '' ? +o.hi : item.answer * (1 + item.margin);
      item.custom = (o.lo !== undefined && o.lo !== '') || (o.hi !== undefined && o.hi !== '');
      item.seen = seenText(o) || d.seen;
      item.go = o.target ? () => resolveTarget(o.target) || d.go() : d.go;
    });
  }
  function applyVF() {
    VF.forEach((v, i) => {
      const o = Object.assign({}, v.def, content.vf[i] || {});
      const f = v.el, back = f.querySelector('.flip-back');
      f.dataset.answer = o.a === 'faux' ? 'faux' : 'vrai';
      f.querySelector('.flip-front p').textContent = o.q || v.def.q;
      back.querySelector('.vf-ans').textContent = f.dataset.answer.toUpperCase();
      back.querySelector('b').textContent = o.big;
      if (v.txt) v.txt.textContent = o.text;
      back.querySelector('small').textContent = o.src;
      f.classList.toggle('tc-off', content.off.includes('vf.' + i));
    });
  }
  function apply() {
    const off = new Set(content.off);
    SECTIONS.forEach((s) => {
      const sec = document.getElementById(s.id);
      if (sec) sec.classList.toggle('tc-off', off.has(s.id));
      qa(`.nav a[data-section="${s.id}"]`).forEach((a) => a.classList.toggle('tc-off', off.has(s.id)));
      s.parts.forEach((p) => qa(p.sel).forEach((el) => el.classList.toggle('tc-off', off.has(p.k))));
    });
    UI_PARTS.forEach((p) => qa(p.sel).forEach((el) => el.classList.toggle('tc-off', off.has(p.k))));
    Object.values(TEXT_BY_KEY).forEach((it) => {
      if (!it.sel) return;
      const el = one(it.sel);
      if (el) el.textContent = (content.text[it.k] || '').trim() || it.def;
    });
    applyQuiz();
    applyVF();
    applyOrder();
    subs.forEach((fn) => { try { fn(content); } catch (e) { console.error(e); } });
  }
  function setContent(c, cache = true) {
    content = normalize(c);
    if (cache) try { localStorage.setItem(CACHE, JSON.stringify(content)); } catch (e) { /* stockage plein */ }
    apply();
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ---------- Supabase : lecture publique ---------- */
  let lastLoad = 0, online = null, updatedAt = null;
  async function load() {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 9000);
    try {
      const r = await fetch(`${SB_URL}/rest/v1/site_content?id=eq.1&select=data,updated_at`, {
        headers: { apikey: SB_KEY }, cache: 'no-store', signal: ctrl.signal
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rows = await r.json();
      lastLoad = Date.now(); online = true;
      if (rows[0] && rows[0].updated_at) updatedAt = rows[0].updated_at;
      const data = rows[0] ? rows[0].data : null;
      if (data && JSON.stringify(normalize(data)) !== JSON.stringify(content)) setContent(data);
      return content;
    } catch (e) {
      online = false;
      return null;
    } finally { clearTimeout(to); }
  }

  /* ---------- Supabase : connexion de l'administrateur ---------- */
  const getSess = () => { try { return JSON.parse(localStorage.getItem(SESS) || 'null'); } catch (e) { return null; } };
  const putSess = (s) => {
    if (!s) { localStorage.removeItem(SESS); return null; }
    const v = { access_token: s.access_token, refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600),
      email: (s.user && s.user.email) || (getSess() || {}).email || '' };
    localStorage.setItem(SESS, JSON.stringify(v));
    return v;
  };
  async function authCall(grant, body) {
    let r;
    try {
      r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${grant}`, {
        method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
    } catch (e) { throw new Error('reseau'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (j.error_description || j.msg || j.message || j.error || '').toLowerCase();
      if (msg.includes('invalid') || r.status === 400) throw new Error('identifiants');
      if (r.status === 429) throw new Error('trop');
      throw new Error('serveur');
    }
    return putSess(j);
  }
  const login = (email, password) => authCall('password', { email: email.trim(), password });
  async function validSession() {
    const s = getSess();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    try { return await authCall('refresh_token', { refresh_token: s.refresh_token }); } catch (e) {
      if (e.message === 'reseau') throw e;
      putSess(null); return null;
    }
  }
  async function logout() {
    const s = getSess();
    putSess(null);
    if (s) fetch(`${SB_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token } }).catch(() => {});
  }

  /* ---------- Supabase : enregistrement ---------- */
  async function save(next, retry = true) {
    const s = await validSession();
    if (!s) throw new Error('session');
    const data = normalize(next);
    let r;
    try {
      r = await fetch(`${SB_URL}/rest/v1/site_content?on_conflict=id`, {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ id: 1, data, updated_at: new Date().toISOString() })
      });
    } catch (e) { throw new Error('reseau'); }
    if (r.status === 401 && retry) {
      const s2 = getSess();
      if (s2) { s2.expires_at = 0; localStorage.setItem(SESS, JSON.stringify(s2)); }
      return save(next, false);
    }
    if (r.status === 401 || r.status === 403) throw new Error('droits');
    if (r.status === 404) throw new Error('table');
    if (!r.ok) throw new Error('serveur');
    const rows = await r.json().catch(() => []);
    if (!rows.length) throw new Error('droits');      // la règle RLS a refusé l'écriture
    if (rows[0].updated_at) updatedAt = rows[0].updated_at;
    setContent(rows[0].data);
    return content;
  }

  /* Actualisation automatique : au retour sur l'onglet et toutes les 3 minutes */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastLoad > 30000) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 3 * 60 * 1000);

  apply();
  load();

  return {
    SECTIONS, UI_PARTS, TEXTS, BLANK,
    get content() { return content; },
    get online() { return online; },
    get updatedAt() { return updatedAt; },
    VF: VF.map((v) => v.def), sectionOrder, partOrder, sectionName, partLabel, seenText,
    pick: /[?&]pick=1/.test(location.search),
    normalize, clone, load, save, login, logout, validSession,
    session: getSess,
    isOff: (k) => content.off.includes(k),
    minutes: () => content.minutes,
    text: (k) => ((content.text[k] || '').trim() || (TEXT_BY_KEY[k] ? TEXT_BY_KEY[k].def : '')),
    textDef: (k) => (TEXT_BY_KEY[k] ? TEXT_BY_KEY[k].def : ''),
    on(fn) { subs.push(fn); try { fn(content); } catch (e) { console.error(e); } },
    registerQuiz(Q) {
      quiz = Q;
      quizDefaults = Q.map((x) => ({ q: x.q, hint: x.hint, answer: x.answer, fact: x.fact, unit: x.unit, src: x.src, seen: x.seen, go: x.go }));
      applyQuiz();
    },
    get quizDefaults() { return quizDefaults || []; }
  };
})();
