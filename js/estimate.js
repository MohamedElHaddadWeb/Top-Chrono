/* Le juste chiffre : 4 questions, 1 à 4 joueurs (ou équipes). Le plus proche gagne la manche. */
(() => {
  const Q = [
    { q: 'Combien de kilos de matières premières faut-il extraire pour fabriquer un seul smartphone de 150 g ?',
      hint: 'Réponse en kilos', unit: 'kg', answer: 70,
      fact: 'Environ <b>70 kg</b> de matières (métaux, minerais, plastiques…) pour un téléphone de 150 g : près de 470 fois son poids.', src: 'Insee ; CEA' },
    { q: 'Combien de smartphones neufs ont été vendus dans le monde en 2024 ?',
      hint: 'Réponse en millions', unit: 'millions', answer: 1239,
      fact: 'Environ <b>1,24 milliard</b> de smartphones neufs en une seule année, soit près de 40 par seconde.', src: 'IDC, 2025' },
    { q: 'Combien d’e-mails sont envoyés et reçus chaque jour dans le monde ?',
      hint: 'Réponse en milliards', unit: 'milliards', answer: 376,
      fact: 'Environ <b>376 milliards</b> d’e-mails par jour. Chacun passe par des data centers qui tournent jour et nuit.', src: 'The Radicati Group, 2024' },
    { q: 'Combien de litres d’eau faut-il pour fabriquer un seul jean ?',
      hint: 'Réponse en litres', unit: 'litres', answer: 7500,
      fact: 'Environ <b>7 500 litres</b> : ce qu’une personne boit en environ 10 ans (2 litres par jour). La mode est l’une des industries les plus polluantes.', src: 'PNUE, 2019' }
  ];
  const COLORS = ['#FF7AB6', '#7CC4FA', '#FFC14D', '#7BD389'];
  const $ = (id) => document.getElementById(id);
  const fmt = (x) => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let n = 4, names = ['Joueur 1', 'Joueur 2', 'Joueur 3', 'Joueur 4'], scores = [], round = 0;

  function renderNames() {
    $('estNames').innerHTML = Array.from({ length: n }, (_, i) =>
      `<label class="est-name" style="--c:${COLORS[i]}"><i></i><input type="text" maxlength="16" value="${esc(names[i])}" data-i="${i}" aria-label="Nom du joueur ${i + 1}"></label>`).join('');
  }
  $('estCount').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    n = +b.dataset.n;
    $('estCount').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    renderNames();
  });
  $('estNames').addEventListener('input', (e) => { if (e.target.dataset.i) names[+e.target.dataset.i] = e.target.value; });

  const playerName = (i) => (names[i] || '').trim() || `Joueur ${i + 1}`;
  function renderScores() {
    $('estScores').innerHTML = Array.from({ length: n }, (_, i) =>
      `<span style="--c:${COLORS[i]}"><i></i>${esc(playerName(i))} <b>${scores[i]}</b></span>`).join('');
  }
  function renderRound() {
    const r = Q[round];
    $('estRound').textContent = `Question ${round + 1} / ${Q.length}`;
    $('estQ').textContent = r.q;
    $('estHint').textContent = r.hint;
    $('estInputs').innerHTML = Array.from({ length: n }, (_, i) =>
      `<label class="est-in" style="--c:${COLORS[i]}"><span>${esc(playerName(i))}</span><input type="text" inputmode="decimal" placeholder="?" data-i="${i}" autocomplete="off"><em>${r.unit}</em></label>`).join('');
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
    scores = Array(n).fill(0); round = 0;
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
    vals.forEach((v, i) => mk(`p${winners.includes(i) ? ' win' : ''}`, pos(v), `<i></i><span>${esc(playerName(i))}<b>${fmt(v)}</b></span>`, COLORS[i], i * 0.15));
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
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => scores[b] - scores[a]);
    const top = scores[order[0]];
    const champs = order.filter((i) => scores[i] === top).map(playerName);
    $('estEnd').hidden = false;
    $('estEnd').innerHTML = `
      <p class="eyebrow pink">Résultat</p>
      <h3>${n === 1 ? `Score : ${top} / ${Q.length}` : champs.length > 1 ? 'Égalité en tête : ' + esc(champs.join(', ')) : esc(champs[0]) + ' remporte le défi !'}</h3>
      <div class="est-podium">${order.map((i, k) => `<div class="est-pl" style="--c:${COLORS[i]};--h:${30 + (scores[i] / Q.length) * 70}%"><span>${esc(playerName(i))}</span><div><b>${scores[i]}</b></div><em>${k + 1}<sup>${k ? 'e' : 'er'}</sup></em></div>`).join('')}</div>
      <p class="est-moral">Des chiffres souvent bien plus grands qu’on ne l’imagine : c’est tout le problème de la pollution « invisible ».</p>
      <button type="button" id="estAgain" class="btn-ghost">Rejouer</button>`;
    $('estAgain').addEventListener('click', () => { $('estEnd').hidden = true; $('estSetup').hidden = false; });
    if (window.Sound) Sound.swell();
  });

  renderNames();
})();
