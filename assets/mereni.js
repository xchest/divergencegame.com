// Spolecne mereni webu AZIM Games (azimgame.com, chronotowngame.com, divergencegame.com).
// Bez cookies a bez zapisu do prohlizece. Jeden ucet GoatCounter, weby rozlisuje domena pred cestou.
(() => {
  const web = location.host.replace(/^www\./, '');
  window.goatcounter = { path: p => web + p };
  document.addEventListener('click', e => {
    const odkaz = e.target.closest?.('a[href]');
    if (!odkaz || !window.goatcounter.count) return;
    const cil = new URL(odkaz.href, location.href), kam = cil.host.replace(/^www\./, '');
    let popis = '';
    if (cil.protocol === 'mailto:') popis = 'e-mail';
    else if (/^https?:$/.test(cil.protocol) && kam !== web) popis = kam + cil.pathname.replace(/\/$/, '');
    if (!popis) return;
    const jmeno = `klik ${web} > ${popis}`;
    window.goatcounter.count({ path: jmeno, title: jmeno, event: true });
  }, true);
  const s = document.createElement('script');
  s.async = true;
  s.dataset.goatcounter = 'https://azimgames.goatcounter.com/count';
  s.src = 'https://gc.zgo.at/count.js';
  document.head.append(s);
})();
