/* Le juste chiffre : 5 questions sur ce qui a été vu dans le site, autant de joueurs que voulu. Le plus proche gagne la manche. */
(() => {
  const Q = [
    { q: 'Combien de tonnes de glace la Terre perd-elle chaque seconde (Groenland, Antarctique et glaciers) ?',
      hint: 'Réponse en tonnes, par seconde', unit: 'tonnes', answer: 21000,
      fact: 'Environ <b>21 000 tonnes par seconde</b>, soit près de 1,8 milliard de tonnes par jour. Vu dans « En direct » et « Banquise ».', src: 'NASA GRACE-FO ; GlaMBIE 2025' },
    { q: 'Au Maroc, combien de m³ d’eau reste-t-il par habitant et par an aujourd’hui ?',
      hint: 'Réponse en m³ (il y en avait 2 560 en 1960)', unit: 'm³', answer: 600,
      fact: 'Environ <b>600 m³</b>, sous le seuil de pénurie (1 000 m³). Vu dans « Et au Maroc ? ».', src: 'Banque mondiale' },
    { q: 'Un seul œuf pondu à Agbogbloshie (Ghana) dépasse la dose de dioxines tolérable de combien de fois ?',
      hint: 'Réponse en « fois »', unit: 'fois', answer: 220,
      fact: '<b>220 fois</b> la dose tolérable par jour selon l’Europe. Vu dans « Toxique » et sur le globe.', src: 'IPEN & BAN, 2019' },
    { q: 'Combien de grammes de CO₂ pour 1 heure de vidéo ou de scroll ?',
      hint: 'Réponse en grammes', unit: 'g', answer: 36,
      fact: 'Environ <b>36 g</b> par heure. Multiplié par des milliards d’heures d’écran, cela devient énorme. Vu dans « Scroll ».', src: 'Agence internationale de l’énergie' },
    { q: 'Combien d’éclairs frappent la Terre chaque seconde ?',
      hint: 'Réponse en éclairs par seconde', unit: 'éclairs', answer: 44,
      fact: 'Environ <b>44 par seconde</b>, soit près de 440 toutes les 10 secondes. Vu dans « Le saviez-vous ? » après le cèdre.', src: 'NASA' }
  ];
  const PALETTE = ['#FF7AB6', '#7CC4FA', '#FFC14D', '#7BD389', '#C9B6FF', '#FF8A3D', '#4FD1C5', '#FF5A5A', '#E6E6E6', '#A3E635'];
    const col = (i) => PALETTE[i % PALETTE.length];
  const $ = (id) => document.getElementById(id);
  const fmt = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let names = ['Joueur 1', 'Joueur 2'], scores = [], round = 0;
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
  function renderScores() {
    $('estScores').innerHTML = names.map((_, i) =>
      `<span style="--c:${col(i)}"><i></i>${esc(playerName(i))} <b>${scores[i]}</b></span>`).join('');
  }
  function renderRound() {
    const r = Q[round];
    $('estRound').textContent = `Question ${round + 1} / ${Q.length}`;
    $('estQ').textContent = r.q;
    $('estHint').textContent = r.hint;
    $('estInputs').innerHTML = names.map((_, i) =>
      `<label class="est-in" style="--c:${col(i)}"><span>${esc(playerName(i))}</span><input type="text" inputmode="decimal" placeholder="?" data-i="${i}" autocomplete="off"><em>${r.unit}</em></label>`).join('');
    $('estLine').hidden = true;
    $('estLine').querySelectorAll('.est-mark').forEach((m) => m.remove());
    $('estAnswer').innerHTML = '';
    $('estErr').textContent = '';
    $('estReveal').hidden = false; $('estNext').hidden = true;
    renderScores();
    const first = $('estInputs').querySelector('input'); if (first) first.focus({ preventScroll: true });
  }
  $('estInputs').addEventListener('input', (e) => {
    const v = e.target.value.replace(/[^\d.,\s]/g, '');
    if (v !== e.target.value) e.target.value = v;
  });
  $('estStart').addEventListener('click', () => {
    scores = Array(count()).fill(0); round = 0;
    $('estSetup').hidden = true; $('estEnd').hidden = true; $('estPlay').hidden = false;
    renderRound();
    if (window.Sound) Sound.swell();
  });

  $('estReveal').addEventListener('click', () => {
    const r = Q[round];
    const vals = [...$('estInputs').querySelectorAll('input')].map((inp) => parseFloat(inp.value.replace(/\s/g, '').replace(',', '.')));
    const missing = vals.map((v, i) => (isNaN(v) ? playerName(i) : null)).filter(Boolean);
    if (missing.length) { $('estErr').textContent = `Il manque la réponse de : ${missing.join(', ')}.`; return; }
    $('estErr').textContent = '';
    $('estInputs').querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
    // écart en « fois » (log) : 2 fois trop ou 2 fois trop peu = même erreur
    const err = vals.map((v) => Math.abs(Math.log(Math.max(v, 1e-6) / r.answer)));
    const best = Math.min(...err);
    const winners = err.map((e, i) => (e - best < 1e-9 ? i : -1)).filter((i) => i >= 0);
    winners.forEach((i) => { scores[i]++; });

    // ligne graduée : échelle logarithmique pour que tout tienne
    const all = [...vals.map((v) => Math.max(v, r.answer / 1000)), r.answer];
    const lo = Math.log10(Math.min(...all)) - 0.25, hi = Math.log10(Math.max(...all)) + 0.25;
    const pos = (v) => ((Math.log10(Math.max(v, r.answer / 1000)) - lo) / (hi - lo)) * 100;
    const line = $('estLine'); line.hidden = false;
    const mk = (cls, left, html, color, delay) => {
      const d = document.createElement('div');
      d.className = 'est-mark ' + cls; d.style.setProperty('--c', color); d.style.setProperty('--d', delay + 's');
      d.innerHTML = html; line.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.style.left = left + '%'; }));
    };
    vals.forEach((v, i) => mk(`p${winners.includes(i) ? ' win' : ''}`, pos(v), `<i></i><span>${esc(playerName(i))}<b>${fmt(v)}</b></span>`, col(i), i * 0.15));
    mk('truth', pos(r.answer), `<i></i><span>Réponse<b>${fmt(r.answer)} ${r.unit}</b></span>`, '#fff', 0.9);

    const wn = winners.map(playerName).join(' et ');
    $('estAnswer').innerHTML = `<span class="est-win">${winners.length > 1 ? 'Égalité : ' + esc(wn) + ' marquent' : esc(wn) + ' marque'} 1 point !</span> ${r.fact} <span class="src">${r.src}</span>`;
    $('estReveal').hidden = true; $('estNext').hidden = false;
    $('estNext').textContent = round < Q.length - 1 ? 'Question suivante' : 'Voir le podium';
    renderScores();
    if (window.Sound) Sound.tick(true);
  });

  $('estNext').addEventListener('click', () => {
    if (round < Q.length - 1) { round++; renderRound(); return; }
    $('estPlay').hidden = true;
    const order = names.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
    const top = scores[order[0]];
    const rank = (i) => 1 + scores.filter((x) => x > scores[i]).length;
    const champs = order.filter((i) => scores[i] === top).map(playerName);
    $('estEnd').hidden = false;
    $('estEnd').innerHTML = `
      <p class="eyebrow pink">Résultat</p>
      <h3>${count() === 1 ? `Score : ${top} / ${Q.length}` : champs.length > 1 ? 'Égalité en tête : ' + esc(champs.join(', ')) : esc(champs[0]) + ' remporte le défi !'}</h3>
      <div class="est-podium">${order.map((i, k) => `<div class="est-pl" style="--c:${col(i)};--h:${30 + (scores[i] / Q.length) * 70}%"><span>${esc(playerName(i))}</span><div><b>${scores[i]}</b></div><em>${rank(i)}<sup>${rank(i) > 1 ? 'e' : 'er'}</sup></em></div>`).join('')}</div>
      <p class="est-moral">Des chiffres souvent bien plus grands qu’on ne l’imagine : c’est tout le problème de la pollution « invisible ».</p>
      <button type="button" id="estAgain" class="btn-ghost">Rejouer</button>`;
    $('estAgain').addEventListener('click', () => { $('estEnd').hidden = true; $('estSetup').hidden = false; });
    if (window.Sound) Sound.swell();
  });

  renderNames();
})();
