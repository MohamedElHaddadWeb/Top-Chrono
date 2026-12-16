/* Trouve la bonne réponse : 5 questions sur ce qui a été vu dans le site, autant de joueurs que voulu. Le plus proche gagne la manche. */
(() => {
  const Q = [
    { q: 'Combien de tonnes de glace la Terre perd-elle chaque seconde (Groenland, Antarctique et glaciers) ?',
      hint: 'Réponse en tonnes, par seconde', unit: 'tonnes', answer: 21000,
      fact: 'Environ <b>21 000 tonnes par seconde</b>, soit près de 1,8 milliard de tonnes par jour.', src: 'NASA GRACE-FO ; GlaMBIE 2025',
      seen: 'Vu dans « Direct », dans le compteur « Glace perdue ».', go: () => document.getElementById('cv1').closest('.counter') },
    { q: 'Au Maroc, combien de m³ d’eau reste-t-il par habitant et par an aujourd’hui ?',
      hint: 'Réponse en m³ (il y en avait 2 560 en 1960)', unit: 'm³', answer: 600,
      fact: 'Environ <b>600 m³</b>, sous le seuil de pénurie (1 000 m³).', src: 'Banque mondiale',
      seen: 'Vu dans « Direct », dans le bloc « Et au Maroc ? ».', go: () => document.querySelector('.morocco') },
    { q: 'Un seul œuf pondu à Agbogbloshie (Ghana) dépasse la dose de dioxines tolérable de combien de fois ?',
      hint: 'Réponse en « fois »', unit: 'fois', answer: 220,
      fact: '<b>220 fois</b> la dose tolérable par jour selon l’Europe.', src: 'IPEN & BAN, 2019',
      seen: 'Vu dans « Monde », sur la carte du Ghana.', go: () => { if (typeof showCountry === 'function') showCountry('ghana'); return document.getElementById('countryCard'); } },
    { q: 'Combien de grammes de CO₂ pour 1 heure de vidéo ou de scroll ?',
      hint: 'Réponse en grammes', unit: 'g', answer: 36,
      fact: 'Environ <b>36 g</b> par heure. Multiplié par des milliards d’heures d’écran, cela devient énorme.', src: 'Agence internationale de l’énergie',
      seen: 'Vu dans « Scroll », sous le titre de la section.', go: () => document.querySelector('#scroll .lead') },
    { q: 'Combien d’éclairs frappent la Terre chaque seconde ?',
      hint: 'Réponse en éclairs par seconde', unit: 'éclairs', answer: 44,
      fact: 'Environ <b>44 par seconde</b>, soit près de 440 toutes les 10 secondes.', src: 'NASA',
      seen: 'Vu dans « Le saviez-vous ? : pendant ce temps, dans le ciel… ».', go: () => document.getElementById('ffBolts').closest('.fun-card') }
  ];
  if (typeof TC !== 'undefined') TC.registerQuiz(Q);   // questions modifiables dans l'espace administration
  // zone acceptée : ± 50 % autour de la réponse. Large en valeur pour un grand nombre (21 000 → 10 500 à 31 500),
  // étroite pour un petit (36 → 18 à 54) : la même marge d'erreur pour chaque question.
  const MARGIN = 0.5;
  const PALETTE = ['#FF7AB6', '#7CC4FA', '#7BD389', '#C9B6FF', '#FF8A3D', '#4FD1C5', '#FF5A5A', '#E6E6E6', '#A3E635', '#F0A6FF', '#6C8CFF', '#FFA8A8', '#D4A373', '#00B4D8', '#9D4EDD', '#9CA3AF', '#B5179E', '#2D6A4F'];
  // au-delà de la palette : nouvelles teintes (angle d'or), en évitant le jaune
  const col = (i) => {
    if (i < PALETTE.length) return PALETTE[i];
    let h = (i * 137.508 + 15) % 360;
    if (h > 35 && h < 70) h += 40;
    const l = i % 2 ? 90 : 40;   // plus foncé ou plus pâle que la palette, pour rester distinct
    return `hsl(${h.toFixed(0)} 78% ${l}%)`;
  };
  const $ = (id) => document.getElementById(id);
  const fmt = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let names = ['Joueur 1', 'Joueur 2'], round = 0;
  let typed = [], results = [];   // réponses tapées et résultats, par question
  const count = () => names.length;

  function renderNames() {
    $('estN').textContent = count();
    $('estMinus').disabled = count() <= 1;
    $('estNames').innerHTML = names.map((nm, i) =>
      `<label class="est-name" style="--c:${col(i)}"><i></i><input type="text" maxlength="16" value="${esc(nm)}" placeholder="Joueur ${i + 1}" data-i="${i}" aria-label="Nom du joueur ${i + 1}">${count() > 1 ? `<button type="button" class="est-del" data-del="${i}" aria-label="Supprimer ce joueur">×</button>` : ''}</label>`).join('');
  }
  $('estPlus').addEventListener('click', () => {
    names.push(`Joueur ${count() + 1}`); renderNames();
    const ins = $('estNames').querySelectorAll('input'); ins[ins.length - 1].select();
  });
  $('estMinus').addEventListener('click', () => { if (count() > 1) { names.pop(); renderNames(); } });
  $('estNames').addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]'); if (!d) return;
    e.preventDefault();
    names.splice(+d.dataset.del, 1);
    names = names.map((nm, i) => (/^Joueur \d+$/.test(nm) ? `Joueur ${i + 1}` : nm));
    renderNames();
  });
  $('estNames').addEventListener('input', (e) => { if (e.target.dataset.i) names[+e.target.dataset.i] = e.target.value; });

  const playerName = (i) => (names[i] || '').trim() || `Joueur ${i + 1}`;
  const scoreOf = (i) => results.reduce((n, r) => n + (r ? r.pts[i] || 0 : 0), 0);
  function renderScores() {
    $('estScores').innerHTML = names.map((_, i) =>
      `<span style="--c:${col(i)}"><i></i>${esc(playerName(i))} <b>${fmt(scoreOf(i))}</b></span>`).join('');
  }
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>';

  function renderRound() {
    const r = Q[round];
    typed[round] = typed[round] || [];
    $('estRound').textContent = `Question ${round + 1} / ${Q.length}`;
    $('estQ').textContent = r.q;
    $('estHint').textContent = r.hint;
    $('estInputs').innerHTML = names.map((_, i) =>
      `<label class="est-in" style="--c:${col(i)}"><span>${esc(playerName(i))}</span><input type="text" inputmode="decimal" placeholder="?" data-i="${i}" autocomplete="off" value="${esc(typed[round][i] || '')}"><em>${r.unit}</em></label>`).join('');
    $('estLine').hidden = true;
    $('estLine').querySelectorAll('.est-mark, .est-zone').forEach((m) => m.remove());
    $('estLine').style.removeProperty('--ax'); $('estLine').style.removeProperty('--h');
    $('estAnswer').innerHTML = '';
    $('estErr').textContent = '';
    $('estReveal').hidden = false; $('estNext').hidden = true;
    $('estPrev').textContent = round === 0 ? '‹ Joueurs' : '‹ Question précédente';
    renderScores();
    const first = $('estInputs').querySelector('input'); if (first) first.focus({ preventScroll: true });
  }
  $('estInputs').addEventListener('input', (e) => {
    const v = e.target.value.replace(/[^\d.,\s]/g, '');
    if (v !== e.target.value) e.target.value = v;
    if (e.target.dataset.i) typed[round][+e.target.dataset.i] = v;
  });
  $('estStart').addEventListener('click', () => {
    typed = []; results = []; round = 0;
    $('estSetup').hidden = true; $('estEnd').hidden = true; $('estPlay').hidden = false;
    renderRound();
    if (window.Sound) Sound.swell();
  });

  // retour : à la question précédente, ou aux joueurs depuis la première question
  $('estPrev').addEventListener('click', () => {
    results[round] = undefined;
    if (round === 0) { $('estPlay').hidden = true; $('estSetup').hidden = false; renderNames(); return; }
    round--; results[round] = undefined;
    renderRound();
  });

  $('estReveal').addEventListener('click', () => {
    const r = Q[round];
    const vals = [...$('estInputs').querySelectorAll('input')].map((inp) => parseFloat(inp.value.replace(/\s/g, '').replace(',', '.')));
    const missing = vals.map((v, i) => (isNaN(v) ? playerName(i) : null)).filter(Boolean);
    if (missing.length) { $('estErr').textContent = `Il manque la réponse de : ${missing.join(', ')}.`; return; }
    $('estErr').textContent = '';
    $('estInputs').querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
    // écart réel à la réponse : 230 et 210 pour 220, c'est le même écart, donc les deux marquent
    const zLo = r.lo != null ? r.lo : r.answer * (1 - MARGIN), zHi = r.hi != null ? r.hi : r.answer * (1 + MARGIN);   // réglable dans l'espace administration
    const diff = vals.map((v) => Math.abs(v - r.answer));
    const ok = vals.map((v) => v >= zLo - 1e-9 && v <= zHi + 1e-9);   // hors zone = ne compte pas
    const best = Math.min(...diff.filter((_, i) => ok[i]));
    const near = (d) => Math.abs(d - best) <= 1e-9 * Math.max(1, r.answer);
    const pts = vals.map((_, i) => (!ok[i] ? 0 : near(diff[i]) ? 1 : 0.5));   // le plus proche : 1 ; les autres dans la zone : 0,5
    const winners = pts.map((p, i) => (p === 1 ? i : -1)).filter((i) => i >= 0);
    const halves = pts.map((p, i) => (p === 0.5 ? i : -1)).filter((i) => i >= 0);
    results[round] = { pts };

    // ligne graduée : échelle logarithmique pour que tout tienne, avec la zone acceptée
    const all = [...vals.map((v) => Math.max(v, r.answer / 1000)), zLo, zHi];
    const lo = Math.log10(Math.min(...all)) - 0.25, hi = Math.log10(Math.max(...all)) + 0.25;
    const pos = (v) => ((Math.log10(Math.max(v, r.answer / 1000)) - lo) / (hi - lo)) * 100;
    const line = $('estLine'); line.hidden = false;
    const zone = document.createElement('div');
    zone.className = 'est-zone';
    zone.style.left = pos(zLo) + '%'; zone.style.width = (pos(zHi) - pos(zLo)) + '%';
    line.appendChild(zone);
    const mk = (cls, left, html, color, delay) => {
      const d = document.createElement('div');
      d.className = 'est-mark ' + cls; d.style.setProperty('--c', color); d.style.setProperty('--d', delay + 's');
      d.innerHTML = html; line.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.left = left + '%'; }));
      return d;
    };
    const marks = vals.map((v, i) => mk(`p${winners.includes(i) ? ' win' : ''}${ok[i] ? '' : ' out'}`, pos(v), `<s></s><i></i><span>${esc(playerName(i))}<b>${fmt(v)}</b></span>`, col(i), i * 0.15));
    mk('truth', pos(r.answer), `<i></i><span>Réponse<b>${fmt(r.answer)} ${r.unit}</b></span>`, '#fff', 0.9);

    // étiquettes rangées en étages : deux valeurs proches ne se chevauchent jamais
    const W = line.clientWidth, GAP = 12, LANE = 46;
    const items = marks.map((m, i) => ({ m, x: (pos(vals[i]) / 100) * W, w: m.querySelector('span').offsetWidth }))
      .sort((a, b) => a.x - b.x);
    const laneEnd = [];
    items.forEach((it) => {
      let k = laneEnd.findIndex((end) => it.x - it.w / 2 >= end + GAP);
      if (k < 0) { k = laneEnd.length; laneEnd.push(0); }
      laneEnd[k] = it.x + it.w / 2; it.k = k;
    });
    const A = Math.max(1, laneEnd.length), ax = A * LANE + 22;
    line.style.setProperty('--ax', ax + 'px'); line.style.setProperty('--h', (ax + 78) + 'px');
    items.forEach((it) => {
      const top = ax - 20 - LANE * (it.k + 1) + 4;
      it.m.querySelector('span').style.top = top + 'px';
      const stem = it.m.querySelector('s');
      stem.style.top = (top + 40) + 'px'; stem.style.height = Math.max(0, ax - 12 - (top + 40)) + 'px';
    });

    const names2 = (arr) => { const n = arr.map((i) => esc(playerName(i))); return n.length > 1 ? n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1] : n[0]; };
    const badge = !winners.length
      ? `<span class="est-win none">Trop loin : aucun point</span>`
      : `<span class="est-win">${winners.length > 1 ? 'Égalité : ' + names2(winners) + ' marquent' : names2(winners) + ' marque'} 1 point !</span>`;
    const half = halves.length ? `<span class="est-win half">${names2(halves)} : 0,5 point</span>` : '';
    const outN = ok.filter((x) => !x).length;
    const rule = `<span class="est-rule">Zone acceptée${r.custom ? '' : ` (± ${fmt(Math.round((r.margin || MARGIN) * 100))} %)`} : de ${fmt(zLo)} à ${fmt(zHi)} ${r.unit}.${outN ? ' Réponse hors zone : non comptée.' : ''}</span>`;
    $('estAnswer').innerHTML = `${badge}${half} ${r.fact} <span class="src">${r.src}</span>${rule}
      <span class="est-seen"><button type="button" class="est-eye" aria-label="Où cette information a-t-elle été vue ?" title="Où était-ce ?">${EYE}</button><span class="est-seen-txt" hidden>${r.seen} <em>Appuyer encore sur l’œil pour y aller.</em></span></span>`;
    $('estReveal').hidden = true; $('estNext').hidden = false;
    $('estNext').textContent = round < Q.length - 1 ? 'Question suivante' : 'Voir le podium';
    renderScores();
    if (window.Sound) Sound.tick(true);
  });

  // l'œil : 1er appui = la phrase, 2e appui = le site emmène à l'endroit exact
  $('estAnswer').addEventListener('click', (e) => {
    const eye = e.target.closest('.est-eye'); if (!eye) return;
    const txt = eye.nextElementSibling;
    if (txt.hidden) { txt.hidden = false; eye.classList.add('open'); return; }
    const el = Q[round].go();
    if (!el) return;
    goAndFlash(el, '‹ Retour au défi', $('est'));
  });

  $('estNext').addEventListener('click', () => {
    if (round < Q.length - 1) { round++; renderRound(); return; }
    $('estPlay').hidden = true;
    const scores = names.map((_, i) => scoreOf(i));
    const order = names.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
    const top = scores[order[0]];
    const rank = (i) => 1 + scores.filter((x) => x > scores[i]).length;
    const champs = order.filter((i) => scores[i] === top).map(playerName);
    $('estEnd').hidden = false;
    $('estEnd').innerHTML = `
      <p class="eyebrow pink">Résultat</p>
      <h3>${count() === 1 ? `Score : ${fmt(top)} / ${Q.length}` : champs.length > 1 ? 'Égalité en tête : ' + esc(champs.join(', ')) : esc(champs[0]) + ' remporte le défi !'}</h3>
      <div class="est-podium">${order.map((i, k) => `<div class="est-pl" style="--c:${col(i)};--h:${30 + (scores[i] / Q.length) * 70}%"><span>${esc(playerName(i))}</span><div><b>${fmt(scores[i])}</b></div><em>${rank(i)}<sup>${rank(i) > 1 ? 'e' : 'er'}</sup></em></div>`).join('')}</div>
      <p class="est-moral">Des chiffres souvent bien plus grands qu’on ne l’imagine : c’est tout le problème de la pollution « invisible ».</p>
      <div class="est-end-actions"><button type="button" id="estBackLast" class="btn-ghost">‹ Dernière question</button><button type="button" id="estAgain" class="btn-ghost">Rejouer</button></div>`;
    $('estAgain').addEventListener('click', () => { $('estEnd').hidden = true; $('estSetup').hidden = false; renderNames(); });
    $('estBackLast').addEventListener('click', () => { $('estEnd').hidden = true; $('estPlay').hidden = false; results[round] = undefined; renderRound(); });
    if (window.Sound) Sound.swell();
  });

  renderNames();
})();
