/* ===== Top Chrono — geste secret, connexion, espace administration, outils (dessin) ===== */
(() => {
  const $ = (id) => document.getElementById(id);
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stripTags = (h) => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent; };
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="e-open" d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle class="e-open" cx="12" cy="12" r="3"/><path class="e-shut" d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  // les raccourcis du chrono (espace, flèches) ne doivent pas agir dans nos fenêtres
  const shield = (el) => el.addEventListener('keydown', (e) => e.stopPropagation());

  /* =====================================================================
     0. Mini site (ouvert dans l'espace admin) : on clique sur l'endroit où
        une question du défi doit emmener.
     ===================================================================== */
  if (TC.pick) {
    document.documentElement.classList.add('tc-pickmode');
    if ($('gate')) $('gate').remove();
    $('hero').hidden = true;
    document.body.classList.remove('locked');
    const box = make('<div class="pick-box"><span></span></div>');
    document.body.append(make('<div class="pick-banner">Survoler le site, puis cliquer sur l\'endroit où la question doit emmener.</div>'), box);
    const TRANSIENT = /^(visible|reveal|play|on|open|win|lose|active|pop|flash|seen-flash|tc-off|paused|voted|right|veiled)$/;
    const sectionOf = (el) => el.closest('#content > section');
    function candidate(el) {
      while (el && el.ownerSVGElement) el = el.ownerSVGElement;     // pas l'intérieur d'un dessin
      while (el && el.id !== 'content' && el.closest('#content')) {
        const r = el.getBoundingClientRect(), disp = getComputedStyle(el).display;
        if ((!disp.startsWith('inline') || el.matches('.pin, button, a')) && r.height >= 26 && r.width >= 40) return el;
        el = el.parentElement;
      }
      return null;
    }
    function info(el) {
      const sec = sectionOf(el), sid = sec ? sec.id : '';
      const s = TC.SECTIONS.find((x) => x.id === sid);
      const part = s && s.parts.find((p) => [...document.querySelectorAll(p.sel)].some((x) => x.contains(el)));
      const snip = (el.matches('.pin') ? 'carte : ' + el.dataset.country : (el.innerText || el.textContent || el.getAttribute('aria-label') || '')).replace(/\s+/g, ' ').trim().slice(0, 60);
      return { sid, part: part ? part.k : '', label: [s ? s.name : '', part ? part.label : '', snip ? '« ' + snip + (snip.length >= 60 ? '…' : '') + ' »' : ''].filter(Boolean).join(' › ') };
    }
    function describe(el) {
      if (el.matches('.pin[data-country]')) return { anchor: '#countryCard', sel: '', idx: 0, country: el.dataset.country };
      if (el.id) return { anchor: '#' + CSS.escape(el.id), sel: '', idx: 0 };
      const anc = el.parentElement.closest('[id]');
      const sig = el.tagName.toLowerCase() + [...el.classList].filter((c) => !TRANSIENT.test(c)).map((c) => '.' + CSS.escape(c)).join('');
      return { anchor: '#' + CSS.escape(anc.id), sel: sig, idx: Math.max(0, [...anc.querySelectorAll(sig)].indexOf(el)) };
    }
    let cur = null;
    document.addEventListener('mousemove', (e) => {
      cur = candidate(e.target);
      box.hidden = !cur;
      if (!cur) return;
      const r = cur.getBoundingClientRect();
      Object.assign(box.style, { left: r.left - 4 + 'px', top: r.top - 4 + 'px', width: r.width + 8 + 'px', height: r.height + 8 + 'px' });
      box.querySelector('span').textContent = info(cur).label || 'Cet endroit';
      box.classList.toggle('below', r.top < 70);
    });
    window.addEventListener('scroll', () => { box.hidden = true; }, { passive: true });
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((t) => window.addEventListener(t, (e) => { e.stopImmediatePropagation(); }, true));
    window.addEventListener('click', (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      const el = candidate(e.target);
      if (!el) return;
      const i = info(el);
      parent.postMessage({ type: 'tc-pick', target: { ...describe(el), label: i.label }, sid: i.sid, part: i.part }, '*');
      box.classList.add('chosen');
    }, true);
    return;
  }

  /* =====================================================================
     1. Geste secret sur « Entrer » : moitié droite vers la droite, puis
        moitié gauche vers la gauche → un petit bouton apparaît entre les deux.
     ===================================================================== */
  (() => {
    const btn = $('enterBtn'), key = $('admKey');
    if (!btn || !key) return;
    const A = btn.querySelector('.gate-a'), B = btn.querySelector('.gate-b');
    const OPEN = 78, MAX = 160;
    const st = { a: 0, b: 0 };
    let drag = null;
    const paint = (animate) => {
      [A, B].forEach((el) => el.classList.toggle('no-anim', !animate));
      A.style.translate = `${st.a}px 0`;
      B.style.translate = `${st.b}px 0`;
      btn.classList.toggle('split', st.a !== 0 || st.b !== 0);
    };
    const sync = () => {
      const show = st.a <= -OPEN && st.b >= OPEN;
      if (show && key.hidden) { key.hidden = false; key.classList.remove('pop'); void key.offsetWidth; key.classList.add('pop'); }
      if (!show) key.hidden = true;
    };
    const busy = () => btn.classList.contains('broken') || btn.classList.contains('broken-right');
    btn.addEventListener('pointerdown', (e) => {
      if (busy() || e.button > 0) return;
      const r = btn.getBoundingClientRect();
      drag = { side: e.clientX > r.left + r.width * 0.515 ? 'b' : 'a', x0: e.clientX, base: 0, moved: false, id: e.pointerId };
      drag.base = st[drag.side];
    });
    btn.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        drag.moved = true;
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ }
      }
      let v = drag.base + dx;
      if (drag.side === 'b') v = Math.max(0, Math.min(MAX, v));
      else v = Math.min(0, Math.max(st.b > 0 ? -MAX : -12, v));   // la gauche ne s'ouvre qu'après la droite
      st[drag.side] = v;
      paint(false);
    });
    const end = (e) => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      window.gateDragged = true;                           // le clic qui suit n'ouvre pas le site
      setTimeout(() => { window.gateDragged = false; }, 350);
      if (d.side === 'b') st.b = st.b > OPEN / 2 ? OPEN : 0;
      else st.a = st.a < -OPEN / 2 ? -OPEN : 0;
      if (st.b === 0) st.a = 0;                            // les deux moitiés se recollent
      paint(true);
      sync();
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('click', () => { if (!window.gateDragged) key.hidden = true; }, true);
    key.addEventListener('click', (e) => { e.stopPropagation(); openAdmin(); });
  })();

  /* =====================================================================
     2. Connexion
     ===================================================================== */
  const login = make(`
  <div id="admLogin" class="adm-login" hidden role="dialog" aria-modal="true" aria-labelledby="admLoginT">
    <form class="adm-lcard" novalidate autocomplete="on">
      <button type="button" class="adm-x" data-close aria-label="Fermer">×</button>
      <div class="adm-lico"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.3"/></svg></div>
      <h2 id="admLoginT">Espace administration</h2>
      <p class="adm-lsub">Accès réservé à l'équipe Top Chrono.</p>
      <label class="adm-field"><span>Identifiant (adresse e-mail)</span>
        <span class="adm-inp"><input id="admUser" name="username" type="password" autocomplete="username" spellcheck="false" autocapitalize="off" required>
        <button type="button" class="adm-eye" data-eye="admUser" data-type="email" aria-label="Afficher l'identifiant" aria-pressed="false">${EYE}</button></span></label>
      <label class="adm-field"><span>Mot de passe</span>
        <span class="adm-inp"><input id="admPass" name="password" type="password" autocomplete="current-password" required>
        <button type="button" class="adm-eye" data-eye="admPass" data-type="text" aria-label="Afficher le mot de passe" aria-pressed="false">${EYE}</button></span></label>
      <p class="adm-lerr" id="admLErr" role="alert"></p>
      <button type="submit" class="adm-btn save wide" id="admLGo"><span>Se connecter</span></button>
    </form>
  </div>`);
  document.body.appendChild(login);
  shield(login);
  let afterLogin = null;
  login.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
    const inp = $(b.dataset.eye), show = inp.type === 'password';
    inp.type = show ? b.dataset.type : 'password';
    b.classList.toggle('shown', show);
    b.setAttribute('aria-pressed', show);
    b.setAttribute('aria-label', (show ? 'Masquer ' : 'Afficher ') + (b.dataset.eye === 'admUser' ? 'l\'identifiant' : 'le mot de passe'));
    inp.focus();
  }));
  const LOGIN_ERR = {
    identifiants: 'Identifiant ou mot de passe incorrect.',
    reseau: 'Connexion impossible : vérifier la connexion Internet.',
    trop: 'Trop de tentatives. Réessayer dans quelques minutes.',
    serveur: 'Le serveur ne répond pas correctement. Réessayer plus tard.'
  };
  function showLogin(then) {
    afterLogin = then || null;
    $('admLErr').textContent = '';
    $('admPass').value = '';
    login.hidden = false;
    document.documentElement.classList.add('adm-lock');
    requestAnimationFrame(() => login.classList.add('in'));
    setTimeout(() => ($('admUser').value ? $('admPass') : $('admUser')).focus(), 60);
  }
  function hideLogin() {
    login.classList.remove('in');
    login.hidden = true;
    if (adm.hidden) document.documentElement.classList.remove('adm-lock');
  }
  login.querySelector('[data-close]').addEventListener('click', () => { afterLogin = null; hideLogin(); });
  login.addEventListener('keydown', (e) => { if (e.key === 'Escape') { afterLogin = null; hideLogin(); } });
  login.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = $('admUser').value.trim(), p = $('admPass').value;
    if (!u || !p) { $('admLErr').textContent = 'Remplir l\'identifiant et le mot de passe.'; return; }
    const go = $('admLGo');
    go.disabled = true; go.classList.add('wait');
    try {
      await TC.login(u, p);
      $('admPass').value = '';
      hideLogin();
      const next = afterLogin; afterLogin = null;
      if (next) next(); else showAdmin();
    } catch (err) {
      $('admLErr').textContent = LOGIN_ERR[err.message] || LOGIN_ERR.serveur;
      login.querySelector('.adm-lcard').classList.remove('shake'); void login.offsetWidth;
      login.querySelector('.adm-lcard').classList.add('shake');
    } finally { go.disabled = false; go.classList.remove('wait'); }
  });

  /* =====================================================================
     3. Espace administration
     ===================================================================== */
  const ICONS = {
    aff: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="16" cy="12" r="3.4"/></svg>',
    txt: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',
    quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.2" r=".6"/></svg>',
    cls: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16.5 14.6c2.4.2 4 1.8 4.5 4.4"/></svg>',
    chr: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.6 2M10 2h4M19 5l1.5 1.5"/></svg>'
  };
  const TABS = [
    ['aff', 'Affichage', 'Sections et blocs'],
    ['txt', 'Textes', 'Titres et phrases'],
    ['quiz', 'Défi', 'Les 5 questions'],
    ['cls', 'Classes', 'Calculateur du scroll'],
    ['chr', 'Chrono', 'Durée et données']
  ];
  const adm = make(`
  <div id="adm" class="adm" hidden role="dialog" aria-modal="true" aria-label="Espace administration">
    <header class="adm-top">
      <div class="adm-brand"><span class="adm-logo">${ICONS.chr}</span><div><b>Top Chrono</b><small>Espace administration</small></div></div>
      <div class="adm-state" id="admState"><i></i><span>Tout est enregistré</span></div>
      <div class="adm-topacts">
        <button type="button" class="adm-btn ghost" id="admBack"><span aria-hidden="true">←</span> Retour au site</button>
        <button type="button" class="adm-btn ghost" id="admOut">Déconnexion</button>
        <button type="button" class="adm-btn save" id="admSave" title="Enregistrer (Ctrl + S)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg><span>Enregistrer</span></button>
      </div>
    </header>
    <div class="adm-body">
      <nav class="adm-tabs" role="tablist">
        ${TABS.map(([id, t, s], i) => `<button type="button" role="tab" data-tab="${id}" class="${i ? '' : 'on'}"><span class="adm-tico">${ICONS[id]}</span><span><b>${t}</b><small>${s}</small></span></button>`).join('')}
        <div class="adm-who" id="admWho"></div>
      </nav>
      <main class="adm-main" id="admMain"></main>
    </div>
    <div class="adm-toast" id="admToast" role="status"></div>
  </div>`);
  document.body.appendChild(adm);
  shield(adm);

  let draft = null, savedJSON = '', tab = 'aff', returnY = 0, selClass = null, saving = false;
  const dirty = () => draft && JSON.stringify(TC.normalize(draft)) !== savedJSON;
  function setState(kind, text) {
    const s = $('admState');
    s.className = 'adm-state ' + kind;
    s.querySelector('span').textContent = text;
  }
  // Heures affichées à la minute, toujours à l'heure du Maroc (quel que soit le réglage de l'ordinateur)
  const MA = { timeZone: 'Africa/Casablanca' };
  const maWhen = (d) => {
    const x = new Date(d);
    return `le ${x.toLocaleDateString('fr-FR', { ...MA, day: 'numeric', month: 'long' })} à ${x.toLocaleTimeString('fr-FR', { ...MA, hour: '2-digit', minute: '2-digit' })}`;
  };
  function refreshState() {
    if (saving) return;
    if (dirty()) setState('dirty', 'Modifications non enregistrées');
    else if (TC.online === false) setState('ok', 'Hors ligne · copie locale');
    else setState('ok', TC.updatedAt ? `Dernière modification ${maWhen(TC.updatedAt)} (heure du Maroc)` : 'Tout est enregistré');
  }
  let toastT = null;
  function toast(msg, kind = '') {
    const t = $('admToast');
    t.textContent = msg; t.className = 'adm-toast show ' + kind;
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'adm-toast ' + kind; }, 3600);
  }

  async function openAdmin() {
    let s = null;
    try { s = await TC.validSession(); } catch (e) { s = TC.session(); }   // hors ligne : on garde la session locale
    if (!s) { showLogin(); return; }
    showAdmin();
  }
  window.openAdmin = openAdmin;

  async function showAdmin() {
    returnY = window.scrollY;
    document.documentElement.classList.add('adm-lock');
    adm.hidden = false;
    requestAnimationFrame(() => adm.classList.add('in'));
    const s = TC.session();
    $('admWho').innerHTML = s && s.email ? `<span>Connecté</span><b>${esc(s.email)}</b>` : '';
    draft = TC.clone(TC.content); savedJSON = JSON.stringify(TC.normalize(draft));
    render();
    setState('wait', 'Lecture des données…');
    await TC.load();
    if (!dirty()) { draft = TC.clone(TC.content); savedJSON = JSON.stringify(TC.normalize(draft)); render(); }
    else savedJSON = JSON.stringify(TC.content);
    refreshState();
  }
  function closeAdmin(force) {
    if (!force && dirty() && !confirm('Des modifications ne sont pas enregistrées. Quitter quand même ?')) return;
    adm.classList.remove('in');
    adm.hidden = true;
    document.documentElement.classList.remove('adm-lock');
    window.scrollTo({ top: returnY, behavior: 'instant' });   // retour exactement au même endroit du site
    draft = null;
  }
  $('admBack').addEventListener('click', () => closeAdmin(false));
  $('admOut').addEventListener('click', async () => {
    if (dirty() && !confirm('Des modifications ne sont pas enregistrées. Se déconnecter quand même ?')) return;
    await TC.logout();
    closeAdmin(true);
    flash('Déconnexion effectuée');
  });
  adm.querySelector('.adm-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab;
    adm.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
    render();
    $('admMain').scrollTop = 0;
  });
  document.addEventListener('keydown', (e) => {
    if (adm.hidden || !login.hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); e.stopPropagation(); save(); }
  }, true);

  /* ---------- Enregistrement ---------- */
  const SAVE_ERR = {
    reseau: 'Impossible de joindre Supabase. Vérifier la connexion Internet.',
    droits: 'Enregistrement refusé : vérifier que le script SQL a bien été exécuté dans Supabase.',
    table: 'Table introuvable : exécuter le script SQL dans Supabase (SQL Editor).',
    serveur: 'Supabase a renvoyé une erreur. Réessayer dans un instant.'
  };
  function validate() {
    const url = (draft.text['canva.url'] || '').trim();
    if (url && /\/edit\b/.test(url)) return 'Lien Canva refusé : c\'est un lien de modification. Utiliser le lien « /view ».';
    if (url && !/^https:\/\//.test(url)) return 'Le lien Canva doit commencer par https://';
    for (const c of draft.classes) {
      for (const p of c.people) {
        if (p.hours === '' || p.hours == null) continue;
        if (!(p.hours >= 0 && p.hours <= 24)) return `Classe « ${c.name || 'sans nom'} » : ${p.name || 'une personne'} a un temps d'écran impossible (0 à 24 h).`;
      }
    }
    return '';
  }
  async function save() {
    if (saving || !draft) return;
    const err = validate();
    if (err) { toast(err, 'bad'); return; }
    saving = true;
    $('admSave').classList.add('wait');
    setState('wait', 'Enregistrement…');
    try {
      await TC.save(draft);
      draft = TC.clone(TC.content);
      savedJSON = JSON.stringify(TC.normalize(draft));
      saving = false;
      setState('ok', `Enregistré ${maWhen(TC.updatedAt || Date.now())} (heure du Maroc) · en ligne partout`);
      toast('Enregistré. Le site est à jour partout.', 'good');
      $('admSave').classList.add('done'); setTimeout(() => $('admSave').classList.remove('done'), 1400);
    } catch (e) {
      saving = false;
      if (e.message === 'session') { setState('dirty', 'Session expirée'); showLogin(save); }
      else { toast(SAVE_ERR[e.message] || SAVE_ERR.serveur, 'bad'); refreshState(); }
    } finally { saving = false; $('admSave').classList.remove('wait'); }
  }
  $('admSave').addEventListener('click', save);

  /* ---------- Rendu des panneaux ---------- */
  const sw = (k, on, label) => `<label class="sw" title="${on ? 'Affiché' : 'Retiré'}"><input type="checkbox" data-off="${k}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><i></i></label>`;
  const isOn = (k) => !draft.off.includes(k);
  function render() {
    if (!draft) return;
    const m = $('admMain');
    m.innerHTML = ({ aff: panelAff, txt: panelTxt, quiz: panelQuiz, cls: panelCls, chr: panelChr })[tab]();
    m.dataset.panel = tab;
    refreshState();
  }

  const arrows = (kind, id, n, total, sec) => `<span class="adm-arrows">
      <button type="button" data-mv="${kind}" data-id="${id}" ${sec ? `data-sec="${sec}"` : ''} data-d="-1" ${n === 1 ? 'disabled' : ''} title="Placer avant" aria-label="Placer avant">↑</button>
      <button type="button" data-mv="${kind}" data-id="${id}" ${sec ? `data-sec="${sec}"` : ''} data-d="1" ${n === total ? 'disabled' : ''} title="Placer après" aria-label="Placer après">↓</button></span>`;
  const customOrder = () => draft.order.sections.length > 0 || Object.keys(draft.order.parts).length > 0;
  function panelAff() {
    const secOrd = TC.sectionOrder(draft);
    const card = (s, n) => {
      const on = isOn(s.id);
      const parts = (s.parts.length > 1 ? TC.partOrder(draft, s) : s.parts.map((p) => p.k)).map((k) => s.parts.find((p) => p.k === k));
      return `<article class="adm-card sec ${on ? '' : 'is-off'}">
        <div class="adm-sechead">
          <div class="adm-ord"><span class="adm-num" title="Place dans le site">${n}</span>${arrows('sec', s.id, n, secOrd.length)}</div>
          <div class="adm-secname"><span class="adm-pill">${esc(s.name)}</span><b>${esc(s.title)}</b><small>${on ? 'Section affichée' : 'Section retirée du site et du menu'}</small></div>
          ${sw(s.id, on, 'Section ' + s.name)}
        </div>
        ${parts.length ? `<ul class="adm-parts">${parts.map((p, j) => `<li>${parts.length > 1 ? `<span class="adm-pn">${j + 1}</span>${arrows('part', p.k, j + 1, parts.length, s.id)}` : ''}<span class="adm-plabel">${esc(p.label)}</span>${sw(p.k, isOn(p.k), p.label)}</li>`).join('')}</ul>` : '<p class="adm-mini">Section d\'un seul bloc.</p>'}
        ${s.note ? `<p class="adm-mini">${esc(s.note)}</p>` : ''}
        ${s.id === 'canva' ? '<p class="adm-mini">Retirée seulement du site vitrine : l\'entrée « Canva seul » (moitié droite) la garde toujours.</p>' : ''}
      </article>`;
    };
    const offN = draft.off.filter((k) => !k.startsWith('vf.')).length;
    return `<div class="adm-head"><div><h2>Affichage</h2><p>Interrupteur : affiché ou retiré (une section retirée disparaît aussi du menu). Chiffres et flèches : place dans le site, de haut en bas.</p></div>
      <div class="adm-row-acts"><button type="button" class="adm-btn ghost sm" data-act="orderdef" ${customOrder() ? '' : 'disabled'}>Ordre d'origine</button>
      <button type="button" class="adm-btn ghost sm" data-act="allon" ${offN ? '' : 'disabled'}>Tout réactiver${offN ? ` (${offN})` : ''}</button></div></div>
      <div class="adm-grid">${secOrd.map((id, i) => card(TC.SECTIONS.find((x) => x.id === id), i + 1)).join('')}
      <article class="adm-card sec"><div class="adm-sechead"><div class="adm-secname"><span class="adm-pill alt">Interface</span><b>Éléments fixes</b><small>Barre du haut, jauge, outils</small></div></div>
        <ul class="adm-parts">${TC.UI_PARTS.map((p) => `<li><span class="adm-plabel">${esc(p.label)}</span>${sw(p.k, isOn(p.k), p.label)}</li>`).join('')}</ul></article>
      </div>`;
  }

  function panelTxt() {
    const field = (it) => {
      const def = it.url ? (typeof CANVA_URL === 'string' ? CANVA_URL : '') : it.def;
      const val = draft.text[it.k] != null && draft.text[it.k] !== '' ? draft.text[it.k] : (it.url ? '' : def);
      const changed = draft.text[it.k] != null && draft.text[it.k] !== '' && draft.text[it.k] !== def;
      const tag = it.long
        ? `<textarea data-text="${it.k}" rows="3" placeholder="${esc(def)}">${esc(val)}</textarea>`
        : `<input type="${it.url ? 'url' : 'text'}" data-text="${it.k}" value="${esc(val)}" placeholder="${esc(def)}" spellcheck="${it.url ? 'false' : 'true'}">`;
      return `<div class="adm-f ${changed ? 'changed' : ''}"><label><span>${esc(it.label)}</span>${changed ? '<em>modifié</em>' : ''}</label>
        <div class="adm-fi">${tag}<button type="button" class="adm-reset" data-reset="${it.k}" title="Revenir au texte d'origine" aria-label="Revenir au texte d'origine">↺</button></div>
        ${it.url ? '<small class="adm-help">Lien « Partager → Afficher » qui contient /view. Jamais un lien /edit.</small>' : ''}</div>`;
    };
    return `<div class="adm-head"><div><h2>Textes</h2><p>Chaque champ remplace le texte d'origine. ↺ remet le texte d'origine. Les textes qui contiennent la durée se mettent à jour seuls (onglet Chrono).</p></div></div>
      <div class="adm-grid two">${TC.TEXTS.map((g) => `<article class="adm-card"><h3>${esc(g.g)}</h3>${g.items.map(field).join('')}</article>`).join('')}</div>`;
  }

  const num = (x) => (x === '' || x == null || isNaN(x) ? '' : Math.round(x * 1000) / 1000);
  const fmtN = (x) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  function zoneOf(i) {
    const d = TC.quizDefaults[i], o = draft.quiz[i] || {};
    const a = o.answer > 0 ? +o.answer : d.answer, m = (o.margin > 0 ? o.margin : 50) / 100;
    return { a, m, lo: o.lo !== undefined && o.lo !== '' ? +o.lo : a * (1 - m), hi: o.hi !== undefined && o.hi !== '' ? +o.hi : a * (1 + m), unit: o.unit || d.unit };
  }
  const zoneText = (i) => { const z = zoneOf(i); return `Réponses comptées : de ${fmtN(z.lo)} à ${fmtN(z.hi)} ${z.unit}. Le plus proche gagne 1 point, les autres dans la zone 0,5.`; };
  const seenPrev = (i) => TC.seenText(draft.quiz[i] || {}) || TC.quizDefaults[i].seen;
  function catOptions(cur) {
    let h = `<option value="">Phrase d'origine</option>`;
    TC.sectionOrder(draft).forEach((id) => {
      const s = TC.SECTIONS.find((x) => x.id === id);
      h += `<optgroup label="${esc(s.name)}"><option value="${s.id}" ${cur === s.id ? 'selected' : ''}>${esc(s.name)} (toute la section)</option>`;
      s.parts.forEach((p) => { const v = s.id + '|' + p.k; h += `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(s.name)} › ${esc(p.label)}</option>`; });
      h += '</optgroup>';
    });
    return h;
  }
  function panelQuiz() {
    const defs = TC.quizDefaults;
    if (!defs.length) return '<p class="adm-mini">Le défi n\'est pas chargé.</p>';
    const quiz = defs.map((d, i) => {
      const o = draft.quiz[i] || {}, z = zoneOf(i);
      const v = (f, def) => (o[f] != null && o[f] !== '' ? o[f] : def);
      const fld = (label, inner, cls = '') => `<div class="adm-f ${cls}"><label><span>${label}</span></label><div class="adm-fi">${inner}</div></div>`;
      return `<article class="adm-card quiz"><h3><span class="adm-qn">${i + 1}</span>Question ${i + 1}<button type="button" class="adm-btn ghost sm adm-right" data-qreset="${i}">↺ D'origine</button></h3>
        ${fld('Question', `<textarea rows="2" data-q="${i}" data-f="q">${esc(v('q', d.q))}</textarea>`)}
        ${fld('Indice affiché sous la question', `<input type="text" data-q="${i}" data-f="hint" value="${esc(v('hint', d.hint))}">`)}
        <div class="adm-cols">
          ${fld('Bonne réponse', `<input type="number" min="0" step="any" data-q="${i}" data-f="answer" value="${esc(v('answer', d.answer))}">`)}
          ${fld('Unité', `<input type="text" data-q="${i}" data-f="unit" value="${esc(v('unit', d.unit))}">`)}
        </div>
        <div class="adm-zone">
          <div class="adm-cols three">
            ${fld('Écart accepté (±)', `<span class="adm-suffix"><input type="number" min="1" max="500" step="any" data-q="${i}" data-f="margin" value="${esc(v('margin', 50))}"><em>%</em></span>`)}
            ${fld('Compté à partir de', `<input type="number" step="any" data-q="${i}" data-f="lo" value="${esc(num(o.lo))}" placeholder="${esc(num(z.a * (1 - z.m)))}">`)}
            ${fld('Jusqu\'à', `<input type="number" step="any" data-q="${i}" data-f="hi" value="${esc(num(o.hi))}" placeholder="${esc(num(z.a * (1 + z.m)))}">`)}
          </div>
          <p class="adm-zonetxt" data-zone="${i}">${esc(zoneText(i))}</p>
        </div>
        ${fld('Explication après la réponse', `<textarea rows="2" data-q="${i}" data-f="fact">${esc(v('fact', stripTags(d.fact)))}</textarea>`)}
        ${fld('Source', `<input type="text" data-q="${i}" data-f="src" value="${esc(v('src', stripTags(d.src)))}">`)}
        <div class="adm-seen">
          <p class="adm-seen-t">Œil « Vu où ? »</p>
          <div class="adm-cols">
            ${fld('Catégorie', `<select data-q="${i}" data-f="cat">${catOptions(o.cat || '')}</select>`)}
            ${fld('Précision (facultatif)', `<input type="text" data-q="${i}" data-f="precise" value="${esc(o.precise || '')}" placeholder="ex. dans le compteur « Glace perdue »" ${o.cat ? '' : 'disabled'}>`)}
          </div>
          <p class="adm-seenprev" data-seenprev="${i}">${esc(seenPrev(i))}</p>
          <div class="adm-target">
            <span class="adm-tgt-ico" aria-hidden="true">📍</span>
            <span class="adm-tgt-txt">${o.target ? `<b>Endroit choisi</b> ${esc(o.target.label || '')}` : '<b>Endroit d\'origine</b> l\'œil emmène à l\'endroit prévu au départ'}</span>
            <button type="button" class="adm-btn save sm" data-pick="${i}">Choisir sur le site</button>
            ${o.target ? `<button type="button" class="adm-btn ghost sm" data-treset="${i}" title="Revenir à l'endroit d'origine">↺</button>` : ''}
          </div>
        </div>
      </article>`;
    }).join('');
    const vf = TC.VF.map((d, i) => {
      const o = Object.assign({}, d, draft.vf[i] || {}), on = isOn('vf.' + i);
      return `<article class="adm-card vf ${on ? '' : 'is-off'}"><h3><span class="adm-qn vfq">${i + 1}</span>Vrai ou faux ${i + 1}<span class="adm-right">${sw('vf.' + i, on, 'Vrai ou faux ' + (i + 1))}</span></h3>
        <div class="adm-f"><label><span>Affirmation</span></label><div class="adm-fi"><textarea rows="2" data-vf="${i}" data-f="q">${esc(o.q)}</textarea></div></div>
        <div class="adm-f"><label><span>Bonne réponse</span></label><div class="adm-seg">
          <button type="button" data-vfa="${i}" data-v="vrai" class="${o.a === 'vrai' ? 'on' : ''}">Vrai</button><button type="button" data-vfa="${i}" data-v="faux" class="${o.a === 'faux' ? 'on' : ''}">Faux</button></div></div>
        <div class="adm-cols">
          <div class="adm-f"><label><span>Chiffre au dos</span></label><div class="adm-fi"><input type="text" data-vf="${i}" data-f="big" value="${esc(o.big)}"></div></div>
          <div class="adm-f"><label><span>Source</span></label><div class="adm-fi"><input type="text" data-vf="${i}" data-f="src" value="${esc(o.src)}"></div></div>
        </div>
        <div class="adm-f"><label><span>Explication au dos</span></label><div class="adm-fi"><textarea rows="2" data-vf="${i}" data-f="text">${esc(o.text)}</textarea></div></div>
        <button type="button" class="adm-btn ghost sm" data-vfreset="${i}">↺ D'origine</button>
      </article>`;
    }).join('');
    return `<div class="adm-head"><div><h2>Défi : Trouve la bonne réponse</h2><p>Les 5 questions du jeu : réponse, zone de points, explication, et l'endroit où l'œil emmène.</p></div></div>
      <div class="adm-grid two">${quiz}</div>
      <div class="adm-head sub"><div><h2>Vrai ou faux ?</h2><p>Les cartes à retourner de la section Toxique.</p></div></div>
      <div class="adm-grid two">${vf}</div>`;
  }

  const hoursOut = (h) => (h === '' || h == null ? '' : String(h).replace('.', ','));
  function panelCls() {
    const list = draft.classes;
    if (!list.some((c) => c.id === selClass)) selClass = list.length ? list[0].id : null;
    const c = list.find((x) => x.id === selClass);
    const total = (cl) => cl.people.reduce((n, p) => n + (+p.hours || 0), 0);
    return `<div class="adm-head"><div><h2>Classes</h2><p>Sur le site, dans « Combien de temps passé à scroller ? », un menu « Classe » remplit la liste d'un clic. Sans classe, tout fonctionne comme avant, et tout reste modifiable.</p></div>
      <button type="button" class="adm-btn save sm" data-act="newclass">+ Nouvelle classe</button></div>
      ${list.length ? `<div class="adm-cls">
        <aside class="adm-clist">${list.map((x) => `<button type="button" data-cls="${esc(x.id)}" class="${x.id === selClass ? 'on' : ''}"><b>${esc(x.name || 'Classe sans nom')}</b><small>${x.people.length} personne${x.people.length > 1 ? 's' : ''} · ${hoursOut(Math.round(total(x) * 10) / 10)} h/jour</small></button>`).join('')}</aside>
        <article class="adm-card">
          <div class="adm-f"><label><span>Nom de la classe</span></label><div class="adm-fi"><input type="text" data-cname maxlength="40" value="${esc(c.name)}" placeholder="Ex. 2e année Bac SVT 3"></div></div>
          <div class="adm-ptable">
            <div class="adm-prow head"><span>#</span><span>Prénom</span><span>Écran / jour</span><span></span></div>
            ${c.people.map((p, i) => `<div class="adm-prow" data-pi="${i}"><span>${i + 1}</span>
              <input type="text" data-pf="name" maxlength="20" value="${esc(p.name)}" placeholder="Personne ${i + 1}">
              <span class="adm-hrs"><input type="text" inputmode="decimal" data-pf="hours" value="${esc(hoursOut(p.hours))}" placeholder="0"><em>h</em></span>
              <button type="button" class="adm-del" data-pdel="${i}" aria-label="Supprimer">×</button></div>`).join('')}
            ${c.people.length ? '' : '<p class="adm-mini">Aucune personne : ajouter des personnes ci-dessous.</p>'}
          </div>
          <div class="adm-row-acts">
            <button type="button" class="adm-btn ghost sm" data-act="p1">+ 1 personne</button>
            <button type="button" class="adm-btn ghost sm" data-act="p5">+ 5 personnes</button>
            <span class="adm-spacer"></span>
            <button type="button" class="adm-btn danger sm" data-act="delclass">Supprimer la classe</button>
          </div>
        </article></div>`
      : '<div class="adm-empty"><b>Aucune classe pour le moment.</b><span>Créer une classe, lui donner un nom, puis ajouter les élèves et leur temps d\'écran.</span></div>'}`;
  }

  function panelChr() {
    const m = draft.minutes;
    const st = TC.online === null ? 'Vérification…' : TC.online ? 'Connectée' : 'Injoignable (copie locale utilisée)';
    return `<div class="adm-head"><div><h2>Chrono</h2><p>La durée se met à jour partout : chrono, barre du haut, jauge, boutons, titres, compte à rebours et écran de fin.</p></div></div>
      <div class="adm-grid two">
        <article class="adm-card chr">
          <h3>Durée du chrono</h3>
          <div class="adm-dur">
            <button type="button" class="adm-round" data-dm="-1" aria-label="Une minute de moins" ${m <= 2 ? 'disabled' : ''}>−</button>
            <div class="adm-durv"><b>${String(m).padStart(2, '0')}:00</b><small>${m} minutes</small></div>
            <button type="button" class="adm-round" data-dm="1" aria-label="Une minute de plus" ${m >= 60 ? 'disabled' : ''}>+</button>
          </div>
          <div class="adm-chips">${[5, 10, 15, 20, 30].map((v) => `<button type="button" data-dset="${v}" class="${v === m ? 'on' : ''}">${v} min${v === 10 ? ' · par défaut' : ''}</button>`).join('')}</div>
          <p class="adm-mini">Entre 2 et 60 minutes. Si le chrono tourne déjà, la nouvelle durée s'applique au prochain lancement.</p>
        </article>
        <article class="adm-card">
          <h3>Données et connexion</h3>
          <ul class="adm-info">
            <li><span>Base de données</span><b class="${TC.online ? 'good' : TC.online === false ? 'bad' : ''}">${st}</b></li>
            <li><span>Sections retirées</span><b>${draft.off.length}</b></li>
            <li><span>Textes modifiés</span><b>${Object.keys(draft.text).filter((k) => draft.text[k]).length}</b></li>
            <li><span>Classes</span><b>${draft.classes.length}</b></li>
          </ul>
          <div class="adm-row-acts">
            <button type="button" class="adm-btn ghost sm" data-act="reload">Recharger depuis la base</button>
            <button type="button" class="adm-btn danger sm" data-act="factory">Tout remettre par défaut</button>
          </div>
          <p class="adm-mini">« Tout remettre par défaut » ne touche pas aux classes. Rien n'est envoyé avant « Enregistrer ».</p>
        </article>
      </div>`;
  }

  /* ---------- Modifications ---------- */
  const main = $('admMain');
  const after = () => refreshState();
  main.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-off]')) {
      const k = t.dataset.off;
      draft.off = draft.off.filter((x) => x !== k);
      if (!t.checked) draft.off.push(k);
      const card = t.closest('.adm-card');
      if (card && card.querySelector('.adm-sechead [data-off]') === t) {
        card.classList.toggle('is-off', !t.checked);
        card.querySelector('.adm-sechead small').textContent = t.checked ? 'Section affichée' : 'Section retirée du site et du menu';
      }
      t.closest('.sw').title = t.checked ? 'Affiché' : 'Retiré';
      const all = main.querySelector('[data-act="allon"]');
      if (all) { all.disabled = !draft.off.length; all.textContent = 'Tout réactiver' + (draft.off.length ? ` (${draft.off.length})` : ''); }
      after();
    }
  });
  main.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-text]')) {
      const k = t.dataset.text, v = t.value;
      const def = t.type === 'url' ? '' : TC.textDef(k);
      if (v.trim() === '' || v.trim() === def) delete draft.text[k]; else draft.text[k] = v;
      const f = t.closest('.adm-f'), ch = draft.text[k] != null && (t.type !== 'url' || v.trim() !== '');
      f.classList.toggle('changed', ch);
      const lab = f.querySelector('label');
      if (ch && !lab.querySelector('em')) lab.insertAdjacentHTML('beforeend', '<em>modifié</em>');
      if (!ch && lab.querySelector('em')) lab.querySelector('em').remove();
      if (t.type === 'url') f.classList.toggle('bad', /\/edit\b/.test(v));
    } else if (t.matches('[data-q]')) {
      const i = t.dataset.q, f = t.dataset.f, d = TC.quizDefaults[i];
      const o = draft.quiz[i] = draft.quiz[i] || {};
      let v = t.value;
      const DEF = { fact: stripTags(d.fact), src: stripTags(d.src), margin: 50, lo: '', hi: '', cat: '', precise: '' };
      const def = f in DEF ? DEF[f] : d[f];
      if (['answer', 'margin', 'lo', 'hi'].includes(f)) v = v === '' || isNaN(+v) ? '' : +v;
      if (v === '' || String(v).trim() === String(def).trim()) delete o[f]; else o[f] = v;
      if (f === 'cat') {
        const pr = t.closest('.adm-seen').querySelector('[data-f="precise"]');
        pr.disabled = !o.cat;
        if (!o.cat) { delete o.precise; pr.value = ''; }
      }
      if (!Object.keys(o).length) delete draft.quiz[i];
      const card = t.closest('.adm-card'), z = zoneOf(i);
      card.querySelector(`[data-zone="${i}"]`).textContent = zoneText(i);
      card.querySelector('[data-f="lo"]').placeholder = num(z.a * (1 - z.m));
      card.querySelector('[data-f="hi"]').placeholder = num(z.a * (1 + z.m));
      card.querySelector(`[data-seenprev="${i}"]`).textContent = seenPrev(i);
    } else if (t.matches('[data-vf]')) {
      const i = t.dataset.vf, f = t.dataset.f, d = TC.VF[i];
      const o = draft.vf[i] = draft.vf[i] || {};
      if (t.value.trim() === '' || t.value.trim() === d[f]) delete o[f]; else o[f] = t.value;
      if (!Object.keys(o).length) delete draft.vf[i];
    } else if (t.matches('[data-cname]')) {
      const c = draft.classes.find((x) => x.id === selClass);
      c.name = t.value;
      const b = main.querySelector(`[data-cls="${CSS.escape(selClass)}"] b`);
      if (b) b.textContent = t.value || 'Classe sans nom';
    } else if (t.matches('[data-pf]')) {
      const c = draft.classes.find((x) => x.id === selClass);
      const i = +t.closest('[data-pi]').dataset.pi, p = c.people[i];
      if (t.dataset.pf === 'name') p.name = t.value;
      else {
        t.value = t.value.replace(/[^\d.,]/g, '').replace('.', ',').replace(/,(?=.*,)/g, '');
        const h = t.value === '' ? '' : parseFloat(t.value.replace(',', '.'));
        p.hours = h === '' || isNaN(h) ? '' : h;
        t.closest('.adm-hrs').classList.toggle('bad', h !== '' && h > 24);
      }
      const total = c.people.reduce((n, q) => n + (+q.hours || 0), 0);
      const sm = main.querySelector(`[data-cls="${CSS.escape(selClass)}"] small`);
      if (sm) sm.textContent = `${c.people.length} personne${c.people.length > 1 ? 's' : ''} · ${hoursOut(Math.round(total * 10) / 10)} h/jour`;
    }
    after();
  });
  const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  main.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const c = draft.classes.find((x) => x.id === selClass);
    if (t.dataset.reset) {
      delete draft.text[t.dataset.reset];
      render();
    } else if (t.dataset.qreset != null) {
      delete draft.quiz[t.dataset.qreset];
      render();
    } else if (t.dataset.vfreset != null) {
      delete draft.vf[t.dataset.vfreset];
      render();
    } else if (t.dataset.vfa != null) {
      const i = t.dataset.vfa, o = draft.vf[i] = draft.vf[i] || {};
      if (t.dataset.v === TC.VF[i].a) delete o.a; else o.a = t.dataset.v;
      if (!Object.keys(o).length) delete draft.vf[i];
      t.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === t));
    } else if (t.dataset.pick != null) {
      openPicker(+t.dataset.pick);
    } else if (t.dataset.treset != null) {
      const o = draft.quiz[t.dataset.treset];
      if (o) { delete o.target; if (!Object.keys(o).length) delete draft.quiz[t.dataset.treset]; }
      render();
    } else if (t.dataset.mv) {
      const d = +t.dataset.d, id = t.dataset.id;
      const sec = t.dataset.sec && TC.SECTIONS.find((x) => x.id === t.dataset.sec);
      const arr = sec ? TC.partOrder(draft, sec) : TC.sectionOrder(draft);
      const def = sec ? sec.parts.map((p) => p.k) : TC.SECTIONS.map((x) => x.id);
      const i = arr.indexOf(id), j = i + d;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      const same = arr.join() === def.join();
      if (sec) { if (same) delete draft.order.parts[sec.id]; else draft.order.parts[sec.id] = arr; }
      else draft.order.sections = same ? [] : arr;
      const keep = main.scrollTop;
      render();
      main.scrollTop = keep;
      const again = main.querySelector(`[data-mv="${t.dataset.mv}"][data-id="${id}"][data-d="${d}"]`);
      if (again && !again.disabled) again.focus({ preventScroll: true });
      else { const other = main.querySelector(`[data-mv="${t.dataset.mv}"][data-id="${id}"][data-d="${-d}"]`); if (other) other.focus({ preventScroll: true }); }
    } else if (t.dataset.cls) {
      selClass = t.dataset.cls; render();
    } else if (t.dataset.pdel != null) {
      c.people.splice(+t.dataset.pdel, 1); render();
    } else if (t.dataset.dm || t.dataset.dset) {
      draft.minutes = Math.max(2, Math.min(60, t.dataset.dset ? +t.dataset.dset : draft.minutes + +t.dataset.dm));
      render();
    } else {
      switch (t.dataset.act) {
        case 'allon': draft.off = draft.off.filter((k) => k.startsWith('vf.')); render(); break;
        case 'orderdef': draft.order = { sections: [], parts: {} }; render(); break;
        case 'newclass': {
          const id = newId();
          draft.classes.push({ id, name: `Classe ${draft.classes.length + 1}`, people: [{ name: '', hours: '' }] });
          selClass = id; render();
          const inp = main.querySelector('[data-cname]'); if (inp) { inp.focus(); inp.select(); }
          break;
        }
        case 'p1': case 'p5': {
          const n = t.dataset.act === 'p1' ? 1 : 5;
          for (let i = 0; i < n; i++) c.people.push({ name: '', hours: '' });
          render();
          const rows = main.querySelectorAll('[data-pf="name"]');
          if (rows.length) rows[rows.length - n].focus();
          break;
        }
        case 'delclass':
          if (confirm(`Supprimer la classe « ${c.name || 'sans nom'} » et ses ${c.people.length} personne(s) ?`)) {
            draft.classes = draft.classes.filter((x) => x.id !== selClass); selClass = null; render();
          }
          break;
        case 'reload':
          if (dirty() && !confirm('Remplacer les modifications non enregistrées par les données de la base ?')) break;
          setState('wait', 'Lecture des données…');
          TC.load().then((r) => {
            draft = TC.clone(TC.content); savedJSON = JSON.stringify(TC.normalize(draft)); render();
            toast(r ? 'Données rechargées depuis la base.' : 'Base injoignable : copie locale affichée.', r ? 'good' : 'bad');
          });
          break;
        case 'factory':
          if (confirm('Remettre l\'affichage, l\'ordre, les textes, le défi, le vrai ou faux et la durée par défaut ? (Les classes sont gardées.)')) {
            draft = Object.assign(TC.clone(TC.BLANK), { classes: draft.classes }); render();
            toast('Valeurs par défaut prêtes. Cliquer sur « Enregistrer » pour les appliquer.');
          }
          break;
        default: return;
      }
    }
    after();
  });
  main.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-pf="hours"]')) {      // Entrée : ligne suivante
      const rows = [...main.querySelectorAll('[data-pf="name"]')];
      const i = +e.target.closest('[data-pi]').dataset.pi;
      if (rows[i + 1]) rows[i + 1].focus(); else main.querySelector('[data-act="p1"]').click();
    }
  });
  window.addEventListener('beforeunload', (e) => { if (!adm.hidden && dirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Fenêtre « mini site » pour choisir l'endroit d'une question ---------- */
  const picker = make(`
  <div class="adm-picker" hidden role="dialog" aria-modal="true" aria-label="Choisir l'endroit sur le site">
    <div class="adm-pickwin">
      <header><div><b>Choisir l'endroit</b><small id="admPickSub"></small></div><button type="button" class="adm-x" aria-label="Fermer">×</button></header>
      <iframe title="Mini site" id="admPickFrame"></iframe>
    </div>
  </div>`);
  adm.appendChild(picker);
  let pickFor = null;
  function openPicker(i) {
    pickFor = i;
    $('admPickSub').textContent = `Question ${i + 1} : survoler le site puis cliquer sur l'endroit où l'œil doit emmener.`;
    $('admPickFrame').src = location.href.split(/[?#]/)[0] + '?pick=1';
    picker.hidden = false;
  }
  const closePicker = () => { picker.hidden = true; $('admPickFrame').src = 'about:blank'; pickFor = null; };
  picker.querySelector('.adm-x').addEventListener('click', closePicker);
  picker.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePicker(); });
  window.addEventListener('message', (e) => {
    if (pickFor === null || e.source !== $('admPickFrame').contentWindow || !e.data || e.data.type !== 'tc-pick') return;
    const i = pickFor, o = draft.quiz[i] = draft.quiz[i] || {};
    o.target = e.data.target;
    if (e.data.sid) o.cat = e.data.sid + (e.data.part ? '|' + e.data.part : '');
    setTimeout(() => { closePicker(); render(); toast('Endroit choisi : ' + (e.data.target.label || ''), 'good'); }, 350);
  });

  /* =====================================================================
     4. Petit carré d'outils en bas au milieu
     ===================================================================== */
  const dock = $('dock');
  window.addEventListener('tc:start', () => { dock.hidden = false; });
  window.addEventListener('tc:canva', () => { dock.hidden = false; });   // aussi dans l'entrée « Canva seul »
  const setDock = (open) => { dock.classList.toggle('open', open); $('dockSq').setAttribute('aria-expanded', open); };
  $('dockSq').addEventListener('click', () => setDock(!dock.classList.contains('open')));
  document.addEventListener('pointerdown', (e) => { if (!dock.contains(e.target)) setDock(false); });
  $('dockBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]'); if (!b) return;
    setDock(false);
    if (b.dataset.tool === 'draw') openBoard();
    else openAdmin();
  });
  function flash(msg) {
    const f = make(`<div class="tc-flash">${esc(msg)}</div>`);
    document.body.appendChild(f);
    setTimeout(() => f.classList.add('out'), 1800);
    setTimeout(() => f.remove(), 2400);
  }

  /* =====================================================================
     5. Tableau à dessin : déplaçable, redimensionnable, souris et tactile
     ===================================================================== */
  const T_ICONS = {
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    hl: '<path d="M6 15l7-7 4 4-7 7H6z"/><path d="M4 21h9"/>',
    line: '<rect x="2.5" y="9" width="19" height="6" rx="1"/><path d="M6 9v3M9.5 9v2M13 9v3M16.5 9v2"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
    eraser: '<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8z"/><path d="M9 11l5 5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    clear: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${T_ICONS[n]}</svg>`;
  const TOOLS = [['pen', 'Stylo'], ['hl', 'Surligneur'], ['line', 'Règle (trait droit)'], ['rect', 'Rectangle'], ['ellipse', 'Cercle'], ['eraser', 'Gomme']];
  const COLORS = [['#111827', 'Noir'], ['#E11D48', 'Rouge'], ['#2563EB', 'Bleu'], ['#16A34A', 'Vert'], ['#F59E0B', 'Orange'], ['#7C3AED', 'Violet']];
  const SIZES = [2, 5, 10];
  const board = make(`
  <div id="board" class="board" hidden role="dialog" aria-label="Tableau à dessin">
    <div class="board-head" data-move>
      <span class="board-grip" aria-hidden="true"><i></i><i></i><i></i></span>
      <b>Tableau</b>
      <span class="board-hint">Glisser ici pour déplacer</span>
      <button type="button" class="board-x" aria-label="Fermer le tableau">×</button>
    </div>
    <div class="board-tools">
      <div class="bt-group">${TOOLS.map(([t, l], i) => `<button type="button" data-t="${t}" class="${i ? '' : 'on'}" title="${l}" aria-label="${l}">${ic(t)}</button>`).join('')}</div>
      <div class="bt-group colors">${COLORS.map(([c, l], i) => `<button type="button" data-c="${c}" class="${i ? '' : 'on'}" style="--c:${c}" title="${l}" aria-label="Couleur ${l}"></button>`).join('')}
        <label class="bt-custom" title="Autre couleur"><input type="color" value="#0EA5E9" aria-label="Autre couleur"></label></div>
      <div class="bt-group sizes">${SIZES.map((s, i) => `<button type="button" data-s="${s}" class="${i === 1 ? 'on' : ''}" title="Épaisseur ${s}" aria-label="Épaisseur ${s}"><i style="--s:${Math.max(3, s * 1.4)}px"></i></button>`).join('')}</div>
      <div class="bt-group">
        <button type="button" data-a="undo" title="Annuler (Ctrl + Z)" aria-label="Annuler">${ic('undo')}</button>
        <button type="button" data-a="redo" title="Rétablir (Ctrl + Y)" aria-label="Rétablir">${ic('redo')}</button>
        <button type="button" data-a="clear" title="Tout effacer" aria-label="Tout effacer">${ic('clear')}</button>
      </div>
    </div>
    <div class="board-area"><canvas class="b-base"></canvas><canvas class="b-live"></canvas></div>
    ${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<span class="rz rz-${d}" data-rz="${d}" aria-hidden="true"></span>`).join('')}
  </div>`);
  document.body.appendChild(board);
  shield(board);
  const area = board.querySelector('.board-area');
  const base = board.querySelector('.b-base'), live = board.querySelector('.b-live');
  const bctx = base.getContext('2d'), lctx = live.getContext('2d');
  let tool = 'pen', color = COLORS[0][0], size = 5, strokes = [], redoStack = [], cur = null, W = 0, H = 0, dpr = 1;

  function place(r) {
    const vw = window.innerWidth, vh = window.innerHeight;
    r.w = Math.max(300, Math.min(r.w, vw)); r.h = Math.max(240, Math.min(r.h, vh));
    r.x = Math.max(-r.w + 120, Math.min(vw - 120, r.x)); r.y = Math.max(0, Math.min(vh - 48, r.y));
    Object.assign(board.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  }
  const rect = () => { const b = board.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  let placed = false;
  function openBoard() {
    board.hidden = false;
    if (!placed) {
      placed = true;
      const w = Math.min(820, window.innerWidth - 40), h = Math.min(540, window.innerHeight - 140);
      place({ x: (window.innerWidth - w) / 2, y: Math.max(70, (window.innerHeight - h) / 2), w, h });
    } else place(rect());
    requestAnimationFrame(() => board.classList.add('in'));
    sizeCanvas();
  }
  board.querySelector('.board-x').addEventListener('click', () => { board.classList.remove('in'); board.hidden = true; });

  function sizeCanvas() {
    const r = area.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = window.devicePixelRatio || 1;
    W = r.width; H = r.height;
    [base, live].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; });
    [bctx, lctx].forEach((x) => x.setTransform(dpr, 0, 0, dpr, 0, 0));
    redrawBase();
  }
  new ResizeObserver(() => { if (!board.hidden) sizeCanvas(); }).observe(area);
  window.addEventListener('resize', () => { if (!board.hidden) place(rect()); });

  function paint(ctx, s) {
    if (s.t === 'clear') { ctx.clearRect(0, 0, W, H); return; }
    const p = s.p;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = s.c; ctx.lineWidth = s.s;
    if (s.t === 'hl') { ctx.globalAlpha = 0.32; ctx.lineWidth = s.s * 3.4; ctx.lineCap = 'square'; }
    if (s.t === 'eraser') { ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = s.s * 4 + 6; ctx.strokeStyle = '#000'; }
    ctx.beginPath();
    if (s.t === 'line') { ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); }
    else if (s.t === 'rect') ctx.rect(Math.min(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.abs(p[1][0] - p[0][0]), Math.abs(p[1][1] - p[0][1]));
    else if (s.t === 'ellipse') ctx.ellipse((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, Math.abs(p[1][0] - p[0][0]) / 2, Math.abs(p[1][1] - p[0][1]) / 2, 0, 0, Math.PI * 2);
    else {
      ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.01, p[0][1]);
      for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    }
    ctx.stroke();
    ctx.restore();
  }
  function redrawBase() {
    bctx.clearRect(0, 0, W, H);
    strokes.forEach((s) => paint(bctx, s));
    syncBtns();
  }
  function syncBtns() {
    board.querySelector('[data-a="undo"]').disabled = !strokes.length;
    board.querySelector('[data-a="redo"]').disabled = !redoStack.length;
    board.querySelector('[data-a="clear"]').disabled = !strokes.length || strokes[strokes.length - 1].t === 'clear';
  }
  const pt = (e) => { const r = live.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // règle : le trait se cale sur l'horizontale, la verticale et les diagonales quand on en est proche
  function snapLine(a, b, force) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx), step = Math.PI / 4;
    const near = Math.round(ang / step) * step;
    if (force || Math.abs(ang - near) < 0.07) return [a[0] + Math.cos(near) * len, a[1] + Math.sin(near) * len];
    return b;
  }
  live.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    live.setPointerCapture(e.pointerId);
    const p = pt(e);
    cur = { t: tool, c: color, s: size, p: ['line', 'rect', 'ellipse'].includes(tool) ? [p, p] : [p] };
    if (tool === 'eraser') paint(bctx, cur);
    else { lctx.clearRect(0, 0, W, H); paint(lctx, cur); }
  });
  live.addEventListener('pointermove', (e) => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    if (cur.p.length === 2 && cur.t !== 'pen' && cur.t !== 'hl' && cur.t !== 'eraser') {
      cur.p[1] = cur.t === 'line' ? snapLine(cur.p[0], pt(e), e.shiftKey) : pt(e);
    } else {
      evs.forEach((ev) => {
        const q = pt(ev), last = cur.p[cur.p.length - 1];
        if (Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.8) cur.p.push(q);
      });
    }
    if (cur.t === 'eraser') {
      const n = cur.p.length;
      if (n > 1) paint(bctx, { ...cur, p: cur.p.slice(Math.max(0, n - 3)) });
    } else { lctx.clearRect(0, 0, W, H); paint(lctx, cur); }
  });
  const finish = () => {
    if (!cur) return;
    lctx.clearRect(0, 0, W, H);
    strokes.push(cur); redoStack = [];
    cur = null;
    redrawBase();
  };
  live.addEventListener('pointerup', finish);
  live.addEventListener('pointercancel', finish);
  function act(a) {
    if (a === 'undo' && strokes.length) { redoStack.push(strokes.pop()); redrawBase(); }
    if (a === 'redo' && redoStack.length) { strokes.push(redoStack.pop()); redrawBase(); }
    if (a === 'clear' && strokes.length && strokes[strokes.length - 1].t !== 'clear') { strokes.push({ t: 'clear' }); redoStack = []; redrawBase(); }
  }
  board.querySelector('.board-tools').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { tool = b.dataset.t; board.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); area.dataset.tool = tool; }
    if (b.dataset.c) { color = b.dataset.c; board.querySelectorAll('[data-c], .bt-custom').forEach((x) => x.classList.toggle('on', x === b)); if (tool === 'eraser') board.querySelector('[data-t="pen"]').click(); }
    if (b.dataset.s) { size = +b.dataset.s; board.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); }
    if (b.dataset.a) act(b.dataset.a);
  });
  board.querySelector('.bt-custom input').addEventListener('input', (e) => {
    color = e.target.value;
    const lab = e.target.closest('.bt-custom');
    lab.style.setProperty('--c', color);
    board.querySelectorAll('[data-c], .bt-custom').forEach((x) => x.classList.toggle('on', x === lab));
    if (tool === 'eraser') board.querySelector('[data-t="pen"]').click();
  });
  document.addEventListener('keydown', (e) => {
    if (board.hidden || !adm.hidden || !(e.ctrlKey || e.metaKey) || e.target.matches('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); act('undo'); }
    if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); act('redo'); }
  });
  board.tabIndex = -1;
  board.addEventListener('pointerdown', () => { if (!board.contains(document.activeElement)) board.focus({ preventScroll: true }); });

  // Déplacer (barre du haut) et redimensionner (bords et coins)
  let mv = null;
  board.addEventListener('pointerdown', (e) => {
    const rz = e.target.closest('[data-rz]');
    const head = e.target.closest('[data-move]');
    if (!rz && (!head || e.target.closest('button'))) return;
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    mv = { d: rz ? rz.dataset.rz : 'move', x: e.clientX, y: e.clientY, r: rect(), id: e.pointerId };
    board.classList.add('moving');
  });
  board.addEventListener('pointermove', (e) => {
    if (!mv || e.pointerId !== mv.id) return;
    const dx = e.clientX - mv.x, dy = e.clientY - mv.y, r = { ...mv.r };
    if (mv.d === 'move') { r.x += dx; r.y += dy; }
    else {
      if (mv.d.includes('e')) r.w = Math.max(300, mv.r.w + dx);
      if (mv.d.includes('s')) r.h = Math.max(240, mv.r.h + dy);
      if (mv.d.includes('w')) { r.w = Math.max(300, mv.r.w - dx); r.x = mv.r.x + mv.r.w - r.w; }
      if (mv.d.includes('n')) { r.h = Math.max(240, mv.r.h - dy); r.y = mv.r.y + mv.r.h - r.h; }
    }
    place(r);
  });
  const stopMv = () => { mv = null; board.classList.remove('moving'); };
  board.addEventListener('pointerup', stopMv);
  board.addEventListener('pointercancel', stopMv);
})();
