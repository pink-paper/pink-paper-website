// Ein kleiner Ropert schwingt sich immer wieder von Seil zu Seil durchs Bild, etwa drei lange Schwünge pro Bildschirmbreite.
// Bilder von der Ropert-Koordination (Streifen mit 8 Phasen in 320er-Zellen, Faust bei x 196, y 84; hier fest Phase 1).
// Jeder Schwung ist ein halbes Pendel: am Umkehrpunkt greift Ropert das nächste Seil. Das neue Seil schwingt ihm entgegen,
// das alte pendelt aus und verblasst. Der Körper neigt sich nur mit der Geschwindigkeit, dadurch gibt es beim Umgreifen keinen Sprung.
// Bei „Bewegung reduzieren“ bleibt er weg. Keine Speicherung, keine Netzwerkzugriffe außer den eigenen Bildern.
(() => {
  const FIRST = [2, 4], PAUSE = [3, 7];      // Sekunden bis zum ersten und zwischen den weiteren Malen
  const TALL = 70;                             // so hoch ist Ropert auf der Seite, in px (± 10 %)
  const CELL = 320, BODY = 230, HAND = [196, 84], CLIP = 70, FRAMES = 8, ROPE = 16;
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a, b) => a + Math.random() * (b - a);
  const ease = t => t * t * (3 - 2 * t);
  let busy = false, ready = null;

  const load = () => ready ||= Promise.all(['ropert-seil-streifen.webp', 'seil.png'].map(n => {
    const i = new Image(); i.src = here + n; return i.decode();
  }));

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    try { await load(); } catch { busy = false; ready = null; return; }
    const s = TALL * rand(.9, 1.1) / BODY;            // Maßstab der Bilder
    const A = rand(.52, .62);                          // größter Ausschlag in rad
    const w = innerWidth, stride = w / rand(2.8, 3.2); // etwa drei Schwünge pro Bildschirm
    const L = Math.max(110, Math.min(330, stride / (2 * Math.sin(A))));
    const step = 2 * L * Math.sin(A);                  // Abstand der Seile
    const swing = rand(.85, 1.05);                     // Sekunden pro Schwung
    const margin = CELL * s, first = -margin - L * Math.sin(A) + rand(0, step * .3);
    const count = Math.ceil((w + 2 * margin) / step) + 1;
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50';
    const ropes = [];
    const rope = x => {
      const r = document.createElement('div');
      r.style.cssText = `position:absolute;left:${-ROPE * s / 2}px;top:0;width:${ROPE * s}px;height:${L}px;background:url("${here}seil.png") 0 100%/100% auto repeat-y;transform-origin:50% 0;opacity:0;will-change:transform,opacity`;
      r.x = x; stage.append(r); return r;
    };
    for (let k = 0; k <= count; k++) ropes.push(rope(first + k * step));
    const ropert = document.createElement('div');
    ropert.style.cssText = `position:absolute;left:0;top:0;width:${CELL * s}px;height:${CELL * s}px;margin:${-HAND[1] * s}px 0 0 ${-HAND[0] * s}px;background:url("${here}ropert-seil-streifen.webp") 0 0/${FRAMES * 100}% 100%;clip-path:inset(${CLIP * s}px 0 0 0);transform-origin:${HAND[0] * s}px ${HAND[1] * s}px;will-change:transform`;
    stage.append(ropert);
    document.body.append(stage);
    const place = (r, angle, alpha) => { r.style.transform = `translate(${r.x}px,0) rotate(${-angle}rad)`; r.style.opacity = alpha; };
    let began = 0;
    await new Promise(done => requestAnimationFrame(function frame(now) {
      began ||= now;
      const time = (now - began) / 1000 / swing, k = Math.floor(time), p = time - k;
      if (k >= count || calm.matches) { done(); return; }
      const a = -A * Math.cos(Math.PI * p);            // von −A nach +A, am Umkehrpunkt ohne Tempo
      const held = ropes[k], hx = held.x + L * Math.sin(a), hy = L * Math.cos(a);
      place(held, a, 1);
      // nächstes Seil: erscheint und schwingt ihm in der zweiten Hälfte entgegen
      const q = ease(Math.max(0, (p - .45) / .55));
      if (ropes[k + 1]) place(ropes[k + 1], -A * q, q);
      // voriges Seil: pendelt gedämpft zurück und verblasst
      if (k > 0) { const t = p * swing; place(ropes[k - 1], A * Math.exp(-2.2 * t) * Math.cos(3.2 * t), Math.max(0, 1 - p * 1.6)); }
      if (k > 1) ropes[k - 2].style.opacity = 0;
      const lean = .3 * A * Math.sin(Math.PI * p);      // nach vorn geneigt, wenn er am schnellsten ist
      ropert.style.transform = `translate(${hx}px,${hy}px) rotate(${-lean}rad)`;
      requestAnimationFrame(frame);
    }));
    stage.remove();
    busy = false;
  }

  const plan = ([a, b]) => setTimeout(async () => { await run(); plan(PAUSE); }, rand(a, b) * 1000);
  plan(FIRST);
  window.ropertHangelt = run;
})();
