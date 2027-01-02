// Ein kleiner Ropert hangelt sich immer wieder oben an der Decke durchs Bild.
// Bilder von der Ropert-Koordination (Phasen 1–8 eines Schwungs, Faust bei x 196, y 84 in 320er-Zellen).
// Gleichmäßige Fahrt plus weiches Pendeln; die Phase des Pendels wählt das passende Einzelbild.
// Bei „Bewegung reduzieren“ bleibt er weg. Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = [2, 4], PAUSE = [3, 7];      // Sekunden bis zum ersten und zwischen den weiteren Malen
  const TALL = 70;                             // so hoch ist Ropert auf der Seite, in px (± 10 %)
  const CELL = 320, BODY = 230, HAND = [196, 84], CLIP = 70, FRAMES = 8, ROPE = 16;
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  let busy = false, ready = null;

  const load = () => ready ||= Promise.all(['ropert-seil-streifen.webp', 'seil.png'].map(n => {
    const i = new Image(); i.src = here + n; return i.decode();
  }));

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    try { await load(); } catch { busy = false; ready = null; return; }
    const s = TALL * rand(.9, 1.1) / BODY;          // Maßstab der Bilder
    const length = rand(34, 58);                    // Seil von der Decke bis zur Faust
    const sway = rand(.2, .32);                     // Ausschlag in rad
    const period = rand(1.05, 1.35);                // Sekunden pro Schwung
    const speed = rand(150, 210) * Math.min(1, innerWidth / 900 + .4);  // px pro Sekunde
    const margin = CELL * s, from = -margin, to = innerWidth + margin;
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50';
    const rope = document.createElement('div'), ropert = document.createElement('div');
    rope.style.cssText = `position:absolute;left:${-ROPE * s / 2}px;top:0;width:${ROPE * s}px;height:${length}px;background:url("${here}seil.png") 0 100%/100% auto repeat-y;transform-origin:50% 0;will-change:transform`;
    ropert.style.cssText = `position:absolute;left:0;top:0;width:${CELL * s}px;height:${CELL * s}px;margin:${-HAND[1] * s}px 0 0 ${-HAND[0] * s}px;background:url("${here}ropert-seil-streifen.webp") 0 0/${FRAMES * 100}% 100%;clip-path:inset(${CLIP * s}px 0 0 0);transform-origin:${HAND[0] * s}px ${HAND[1] * s}px;will-change:transform`;
    stage.append(rope, ropert);
    document.body.append(stage);
    const phase0 = rand(0, 2 * Math.PI);
    let began = 0;
    await new Promise(done => requestAnimationFrame(function step(now) {
      began ||= now;
      const t = (now - began) / 1000, x = from + speed * t;
      if (x > to || calm.matches) { done(); return; }
      const phase = phase0 + 2 * Math.PI * t / period, a = sway * Math.sin(phase);
      const hx = x + length * Math.sin(a), hy = length * Math.cos(a);
      // Phase 0 = tiefster Punkt nach rechts (Bild 1), π/2 = ganz rechts (Bild 3), π = Bild 5, 3π/2 = Bild 7
      const frame = ((Math.round(phase / (2 * Math.PI) * FRAMES) % FRAMES) + FRAMES) % FRAMES;
      rope.style.transform = `translate(${x}px,0) rotate(${-a}rad)`;
      ropert.style.transform = `translate(${hx}px,${hy}px) rotate(${-a * .8}rad)`;
      ropert.style.backgroundPositionX = frame / (FRAMES - 1) * 100 + '%';
      requestAnimationFrame(step);
    }));
    stage.remove();
    busy = false;
  }

  const plan = ([a, b]) => setTimeout(async () => { await run(); plan(PAUSE); }, rand(a, b) * 1000);
  plan(FIRST);
  window.ropertHangelt = run;
})();
