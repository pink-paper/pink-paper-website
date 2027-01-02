// Ein Toneling schwebt immer wieder unten gerade durchs Bild, wie im Spiel.
// Unterwegs lässt er eine Note fallen und zwinkert dabei. Nicht spiegeln, umfärben oder drehen: immer von links nach rechts.
// Figur und Note von der Tracks-Koordination (02.01.2027). Bei „Bewegung reduzieren“ bleibt er weg.
// Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = [2, 4], PAUSE = [3, 7];   // Sekunden bis zum ersten und zwischen den weiteren Malen
  const SIZE = 71;                          // px (± 8 %)
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  const stage = document.createElement('div');
  stage.className = 'tn-stage';
  stage.setAttribute('aria-hidden', 'true');
  let busy = false;

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    if (!stage.isConnected) document.body.append(stage);
    const size = SIZE * rand(.92, 1.08), lift = rand(10, 90), speed = rand(170, 240);
    const x = document.createElement('div');
    x.className = 'tn-x';
    x.style.cssText = `bottom:${lift}px;width:${size}px;height:${size}px`;
    x.innerHTML = `<span class="tn-pose"><img src="${here}toneling.webp" alt=""><img class="tn-happy" src="${here}toneling-froh.webp" alt=""></span>`;
    const note = document.createElement('img');
    note.className = 'tn-note'; note.src = here + 'note.svg'; note.alt = '';
    stage.append(note, x);
    const pose = x.firstChild, [idle, happy] = pose.children;
    const width = stage.clientWidth, distance = width + 2 * size, total = distance / speed * 1000;
    try {
      await Promise.all([idle, happy, note].map(i => i.decode()));
      const bob = rand(3, 6), waves = Math.max(2, Math.round(total / 900));
      const path = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        path.push({ offset: t, transform: `translate(${-size + t * distance}px,${-bob * Math.sin(2 * Math.PI * waves * t)}px)` });
      }
      x.animate(path, { duration: total, fill: 'forwards' });
      // Bei etwa 35–65 % der Strecke: zwinkern und eine Note fallen lassen
      const at = rand(.35, .65), wink = total * at, hold = 700;
      const face = on => [{ offset: 0, opacity: +!on }, { offset: wink / total, opacity: +!on },
        { offset: Math.min(1, (wink + 60) / total), opacity: +on }, { offset: Math.min(1, (wink + hold) / total), opacity: +on },
        { offset: Math.min(1, (wink + hold + 60) / total), opacity: +!on }, { offset: 1, opacity: +!on }];
      happy.animate(face(true), { duration: total, fill: 'both' });
      idle.animate(face(false), { duration: total, fill: 'both' });
      pose.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.94)' }, { transform: 'scale(1,1)' }],
        { duration: 320, delay: wink, easing: 'ease-out' });
      note.style.left = `${-size + at * distance + size * .35}px`;
      note.style.bottom = `${lift + size * .1}px`;
      note.animate([
        { opacity: 0, transform: 'translateY(0) scale(.4)' },
        { offset: .12, opacity: 1, transform: 'translateY(6px) scale(1)' },
        { offset: .65, opacity: 1, transform: `translateY(${Math.min(lift, 40)}px) rotate(-6deg)` },
        { opacity: 0, transform: `translateY(${Math.min(lift, 40) + 6}px) rotate(-8deg)` }],
        { duration: 1800, delay: wink + 80, easing: 'ease-in', fill: 'both' });
      await Promise.all(stage.getAnimations({ subtree: true }).map(a => a.finished));
    } catch { /* Bild fehlt oder Ablauf abgebrochen: still beenden */ }
    finally { stage.replaceChildren(); busy = false; }
  }

  calm.addEventListener('change', () => { if (calm.matches) stage.getAnimations({ subtree: true }).forEach(a => a.cancel()); });
  const plan = ([a, b]) => setTimeout(async () => { await run(); plan(PAUSE); }, rand(a, b) * 1000);
  plan(FIRST);
  window.tonelingSchwebt = run;
})();
