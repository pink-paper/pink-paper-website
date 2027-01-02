// Immer wieder schwebt eines der fünf Pentamaze-Elemente gerade durchs Bild, mit leichten Abweichungen.
// Symbole von der Pentamaze-Koordination (02.01.2027). Bei „Bewegung reduzieren“ bleibt es still.
// Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = [2, 4], PAUSE = [3, 7];   // Sekunden bis zum ersten und zwischen den weiteren Malen
  const SIZE = 48;                          // px (± 15 %)
  const ELEMENTS = ['fire', 'water', 'nature', 'air', 'metal'];
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  let busy = false, last = -1;

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    let pick = Math.floor(Math.random() * ELEMENTS.length);
    if (pick === last) pick = (pick + 1) % ELEMENTS.length;
    last = pick;
    const size = SIZE * rand(.85, 1.15);
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50';
    const spark = document.createElement('img');
    spark.alt = '';
    spark.src = `${here}pentamaze-element-${ELEMENTS[pick]}-128.webp`;
    spark.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;filter:drop-shadow(0 0 8px #ffd58a88);will-change:transform,opacity`;
    stage.append(spark);
    try {
      await spark.decode();
      document.body.append(stage);
      const w = innerWidth, h = innerHeight, ltr = Math.random() < .5;
      const y0 = h * rand(.12, .85), y1 = y0 + h * rand(-.08, .08);
      const wobble = rand(2, 5), spin = rand(-25, 25), duration = (w + 2 * size) / rand(180, 260) * 1000;
      const frames = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = ltr ? -size + t * (w + 2 * size) : w + size - t * (w + 2 * size);
        const y = y0 + (y1 - y0) * t + wobble * Math.sin(4 * Math.PI * t);
        frames.push({ offset: t, opacity: Math.min(1, t * 8, (1 - t) * 8), transform: `translate(${x}px,${y}px) rotate(${spin * t}deg)` });
      }
      await spark.animate(frames, { duration, fill: 'forwards' }).finished;
    } catch { /* Bild fehlt oder Ablauf abgebrochen: still beenden */ }
    finally { stage.remove(); busy = false; }
  }

  const plan = ([a, b]) => setTimeout(async () => { await run(); plan(PAUSE); }, rand(a, b) * 1000);
  plan(FIRST);
  window.pentamazeFunke = run;
})();
