// Ein kleiner Ropert schwingt sich immer wieder durchs Bild: 3–4 Mal schießt er ein Seil schräg vor sich an die Decke,
// schwingt daran nach vorn, lässt los, holt das Seil ein und schießt es zum nächsten Punkt. Immer nur ein Seil.
// Bilder von der Ropert-Koordination (Streifen mit 8 Phasen in 320er-Zellen, Faust bei x 196, y 84; hier fest Phase 1).
// Die Flugstrecke zwischen zwei Schwüngen ist eine Hermite-Kurve mit passenden Geschwindigkeiten, dadurch ohne Ruck.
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

  function plan(w) {
    const A = rand(.55, .65), B = rand(.4, .5);       // Ausschlag beim Greifen (hinten) und Loslassen (vorn), rad
    const D = w / rand(3, 3.8);                        // Abstand der Deckenpunkte: 3–4 Schwünge pro Bildschirm
    const L = Math.max(120, Math.min(300, .75 * D / (Math.sin(A) + Math.sin(B))));
    const ts = rand(.65, .8), w0 = (A + B) / ts;       // Dauer eines Schwungs, Winkelgeschwindigkeit
    const v = L * w0, gap = D - L * (Math.sin(A) + Math.sin(B));
    const tf = Math.max(.18, gap / (v * .85));         // Flugzeit zwischen zwei Seilen
    return { A, B, D, L, ts, w0, tf };
  }

  // Lage der Faust und das Seil zur Zeit t
  function state(g, X0, t) {
    const { A, B, D, L, ts, w0, tf } = g, cycle = tf + ts;
    const k = Math.floor(t / cycle), r = t - k * cycle, Xk = X0 + k * D;
    const at = (X, th) => [X + L * Math.sin(th), L * Math.cos(th)];
    const vel = th => [L * w0 * Math.cos(th), -L * w0 * Math.sin(th)];
    if (r >= tf) {                                     // am Seil k
      const th = -A + w0 * (r - tf), h = at(Xk, th);
      return { h, top: [Xk, 0] };
    }
    const P0 = at(Xk - D, B), V0 = vel(B), P1 = at(Xk, -A), V1 = vel(-A), s = r / tf;
    const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
    const h = [0, 1].map(i => h00 * P0[i] + h10 * tf * V0[i] + h01 * P1[i] + h11 * tf * V1[i]);
    // erst das alte Seil einholen, dann das neue schießen
    const from = k > 0 ? [Xk - D, 0] : null, to = [Xk, 0];
    let top;
    if (s < .4) top = from ? from.map((c, i) => c + (h[i] - c) * ease(s / .4)) : h;
    else top = h.map((c, i) => c + (to[i] - c) * ease((s - .4) / .6));
    return { h, top };
  }

  async function run() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    try { await load(); } catch { busy = false; ready = null; return; }
    const w = innerWidth, s = TALL * rand(.9, 1.1) / BODY, g = plan(w), margin = CELL * s;
    const X0 = -margin * .5 + g.L * Math.sin(g.A);     // erster Deckenpunkt: er schwingt von links ins Bild
    const stage = document.createElement('div');
    stage.setAttribute('aria-hidden', 'true');
    stage.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50';
    const rope = document.createElement('div'), ropert = document.createElement('div');
    rope.style.cssText = `position:absolute;left:${-ROPE * s / 2}px;top:0;width:${ROPE * s}px;height:0;background:url("${here}seil.png") 0 100%/100% auto repeat-y;transform-origin:50% 0;will-change:transform,height`;
    ropert.style.cssText = `position:absolute;left:0;top:0;width:${CELL * s}px;height:${CELL * s}px;margin:${-HAND[1] * s}px 0 0 ${-HAND[0] * s}px;background:url("${here}ropert-seil-streifen.webp") 0 0/${FRAMES * 100}% 100%;clip-path:inset(${CLIP * s}px 0 0 0);transform-origin:${HAND[0] * s}px ${HAND[1] * s}px;will-change:transform`;
    stage.append(rope, ropert);
    document.body.append(stage);
    let began = 0;
    await new Promise(done => requestAnimationFrame(function frame(now) {
      began ||= now;
      const t = (now - began) / 1000 + g.tf * .35;     // beginnt im Flug, kurz bevor er das erste Seil greift
      const { h, top } = state(g, X0, t);
      if (h[0] > w + margin || calm.matches) { done(); return; }
      const a = state(g, X0, t - .01).h, b = state(g, X0, t + .01).h;
      const lean = .35 * Math.atan2(b[1] - a[1], b[0] - a[0]);
      const dx = h[0] - top[0], dy = h[1] - top[1], len = Math.hypot(dx, dy);
      rope.style.height = len + 'px';
      rope.style.transform = `translate(${top[0]}px,${top[1]}px) rotate(${-Math.atan2(dx, dy)}rad)`;
      ropert.style.transform = `translate(${h[0]}px,${h[1]}px) rotate(${lean}rad)`;
      requestAnimationFrame(frame);
    }));
    stage.remove();
    busy = false;
  }

  const later = ([a, b]) => setTimeout(async () => { await run(); later(PAUSE); }, rand(a, b) * 1000);
  later(FIRST);
  window.ropertHangelt = run;
})();
