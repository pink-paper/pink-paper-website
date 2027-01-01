// Ab und zu schwebt eines der fünf Pentamaze-Elemente in einem flachen Bogen durchs Bild.
// Symbole von der Pentamaze-Koordination (02.01.2027). Bei „Bewegung reduzieren“ bleibt es still.
// Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = 4, PAUSE = [45, 90];   // Sekunden bis zum ersten und zwischen den weiteren Malen
  const SIZE = 56, DURATION = 5200;    // Größe in px, Dauer in ms
  const ELEMENTS = ['fire', 'water', 'nature', 'air', 'metal'];
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false, last = -1;

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    let pick = Math.floor(Math.random() * ELEMENTS.length);
    if (pick === last) pick = (pick + 1) % ELEMENTS.length;
    last = pick;
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50';
    const spark = document.createElement('img');
    spark.alt = '';
    spark.src = `${here}pentamaze-element-${ELEMENTS[pick]}-128.webp`;
    spark.style.cssText = `position:absolute;left:0;top:0;width:${SIZE}px;height:${SIZE}px;filter:drop-shadow(0 0 10px #ffd58a99);will-change:transform,opacity`;
    stage.append(spark);
    try {
      await spark.decode();
      document.body.append(stage);
      const w = innerWidth, h = innerHeight, fromLeft = Math.random() < .5;
      const y0 = h * (.25 + Math.random() * .4), rise = h * (.12 + Math.random() * .12);
      const x = t => fromLeft ? -SIZE + t * (w + 2 * SIZE) : w + SIZE - t * (w + 2 * SIZE);
      const frames = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20, y = y0 - rise * Math.sin(Math.PI * t) + 8 * Math.sin(6 * Math.PI * t);
        frames.push({ offset: t, opacity: Math.min(1, t * 6, (1 - t) * 6),
          transform: `translate(${x(t)}px,${y}px) rotate(${(fromLeft ? 1 : -1) * 40 * t}deg) scale(${.9 + .15 * Math.sin(Math.PI * t)})` });
      }
      await spark.animate(frames, { duration: DURATION, easing: 'ease-in-out', fill: 'forwards' }).finished;
    } catch { /* Bild fehlt oder Ablauf abgebrochen: still beenden */ }
    finally { stage.remove(); busy = false; }
  }

  const plan = s => setTimeout(async () => { await run(); plan(PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0])); }, s * 1000);
  plan(FIRST);
  window.pentamazeFunke = run;
})();
