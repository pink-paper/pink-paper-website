// Ein Toneling hüpft ab und zu unten durchs Bild und lässt eine Note zurück.
// Nach dem Beispiel der Tracks-Koordination (02.01.2027). Nicht spiegeln, umfärben oder drehen.
// Bei „Bewegung reduzieren“ bleibt er weg. Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = 3, PAUSE = [45, 90];   // Sekunden bis zum ersten und zwischen den weiteren Malen
  const SIZE = 84, HOP = 620, STEP = 130, HEIGHT = 70;
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.createElement('div');
  stage.className = 'tn-stage';
  stage.setAttribute('aria-hidden', 'true');
  let busy = false;

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    if (!stage.isConnected) document.body.append(stage);
    const x = document.createElement('div');
    x.className = 'tn-x';
    x.innerHTML = `<span class="tn-y"><span class="tn-pose"><img src="${here}toneling.webp" alt=""><img class="tn-happy" src="${here}toneling-froh.webp" alt=""></span></span>`;
    const note = document.createElement('img');
    note.className = 'tn-note'; note.src = here + 'note.svg'; note.alt = '';
    stage.append(note, x);
    const y = x.firstChild, pose = y.firstChild, [idle, happy] = pose.children;
    const width = stage.clientWidth, hops = Math.ceil((width + 2 * SIZE) / STEP), total = hops * HOP;
    try {
      await Promise.all([idle, happy, note].map(i => i.decode()));
      const go = (el, frames, o) => el.animate(frames, { duration: HOP, iterations: hops, ...o });
      const path = [];
      for (let i = 0; i < hops; i++) for (const [t, d] of [[0, 0], [.2, 0], [.82, 1], [1, 1]])
        path.push({ offset: Math.min(1, (i + t) / hops), transform: `translateX(${-SIZE + (i + d) * STEP}px)` });
      x.animate(path, { duration: total, fill: 'forwards' });
      go(y, [
        { offset: 0, transform: 'translateY(0)' },
        { offset: .2, transform: 'translateY(0)', easing: 'cubic-bezier(.2,.6,.4,1)' },
        { offset: .51, transform: `translateY(-${HEIGHT}px)`, easing: 'cubic-bezier(.6,0,.8,.4)' },
        { offset: .82, transform: 'translateY(0)' }, { offset: 1, transform: 'translateY(0)' }]);
      go(pose, [
        { offset: 0, transform: 'scale(1,1)' }, { offset: .14, transform: 'scale(1.09,.86)' },
        { offset: .28, transform: 'scale(.94,1.09)' }, { offset: .51, transform: 'scale(1,1)' },
        { offset: .78, transform: 'scale(.96,1.06)' }, { offset: .88, transform: 'scale(1.1,.84)' },
        { offset: 1, transform: 'scale(1,1)' }]);
      const face = on => [{ offset: 0, opacity: +!on }, { offset: .42, opacity: +!on }, { offset: .43, opacity: +on },
        { offset: .93, opacity: +on }, { offset: .94, opacity: +!on }, { offset: 1, opacity: +!on }];
      go(happy, face(true)); go(idle, face(false));
      const k = Math.max(1, Math.floor(hops / 2));
      note.style.left = `${Math.min(width - 34, -SIZE + k * STEP + SIZE / 2 - 15)}px`;
      note.animate([
        { opacity: 0, transform: 'translateY(0) scale(.3)' },
        { offset: .12, opacity: 1, transform: 'translateY(-14px) scale(1.1)' },
        { offset: .2, opacity: 1, transform: 'translateY(-10px) scale(1)' },
        { offset: .7, opacity: 1, transform: 'translateY(-16px) scale(1)' },
        { opacity: 0, transform: 'translateY(-46px) scale(.95)' }],
        { duration: 2600, delay: (k + .25) * HOP, fill: 'both' });
      await Promise.all(stage.getAnimations({ subtree: true }).map(a => a.finished));
    } catch { /* Bild fehlt oder Ablauf abgebrochen: still beenden */ }
    finally { stage.replaceChildren(); busy = false; }
  }

  calm.addEventListener('change', () => { if (calm.matches) stage.getAnimations({ subtree: true }).forEach(a => a.cancel()); });
  const plan = s => setTimeout(async () => { await run(); plan(PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0])); }, s * 1000);
  plan(FIRST);
  window.tonelingHuepft = run;
})();
