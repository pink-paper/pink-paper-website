// Ropert hangelt sich ab und zu am Seil durch den Bildschirm.
// Einbinden: <script src="/pfad/ropert-seil/ropert-seil.js" defer></script>
// Sofort zeigen: window.ropertSchwingt()
(() => {
  const FIRST = 4, PAUSE = [40, 80];   // Sekunden bis zum ersten und zwischen den weiteren Malen
  const HEIGHT = 256;                  // so hoch ist das Bildfeld auf der Seite, Ropert etwa drei Viertel davon
  const CELL = 320, HAND = [196, 84], ROPE = 16, FRAMES = 8;  // Maße in den Bildern
  const WIDEST = 36 * Math.PI / 180, SWING = 1.25;            // Ausschlag und Dauer eines Schwungs in Sekunden

  const here = document.currentScript.src.replace(/[^/]*$/, "");
  const pictures = window.ROPERT_SEIL || {strip: here + "ropert-seil-streifen-2x.webp", rope: here + "seil-2x.png"};
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let busy = false;

  async function swing() {
    if (busy || calm.matches || document.hidden) return;
    busy = true;
    const size = Math.min(1, innerWidth / 900 + 0.35) * HEIGHT / CELL;
    const stage = document.createElement("div");
    stage.setAttribute("aria-hidden", "true");
    stage.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:50";
    const rope = document.createElement("div"), ropert = document.createElement("div");
    rope.style.cssText = `position:absolute;left:${-ROPE * size / 2}px;top:0;width:${ROPE * size}px;background:url("${pictures.rope}") 0 100%/100% auto repeat-y;transform-origin:50% 0;will-change:transform`;
    // Das Seilstück im Bild bleibt verdeckt, denn das Seil wird eigens gezeichnet.
    ropert.style.cssText = `position:absolute;left:0;top:0;width:${CELL * size}px;height:${CELL * size}px;margin:${-HAND[1] * size}px 0 0 ${-HAND[0] * size}px;background:url("${pictures.strip}") 0 0/${FRAMES * 100}% 100%;clip-path:inset(${70 * size}px 0 0 0);transform-origin:${HAND[0] * size}px ${HAND[1] * size}px;will-change:transform`;
    stage.append(rope, ropert);
    await Promise.all(Object.values(pictures).map(url => { const image = new Image(); image.src = url; return image.decode(); })).catch(() => {});
    document.body.append(stage);

    const length = Math.max(260, Math.min(innerHeight * 0.62, 560)), top = -length * 0.45;
    const stride = 2 * length * Math.sin(WIDEST), margin = CELL * size;
    const count = Math.ceil((innerWidth + 2 * margin) / stride);
    const start = (innerWidth - count * stride) / 2;
    rope.style.height = length + "px";
    let began = 0, before = 0, lean = -WIDEST;
    requestAnimationFrame(function step(now) {
      began ||= now;
      before ||= now;
      const time = (now - began) / 1000 / SWING, turn = Math.floor(time), part = time - turn;
      if (turn >= count) { stage.remove(); busy = false; return; }
      const angle = -WIDEST * Math.cos(Math.PI * part);
      const tied = start + (turn + 0.5) * stride;
      const x = tied + length * Math.sin(angle), y = top + length * Math.cos(angle);
      // Beim Griff zum nächsten Seil dreht sich Ropert weich mit.
      lean += (angle - lean) * (1 - Math.exp((before - now) / 90));
      before = now;
      const frame = Math.round((part * 0.5 + 0.75) * FRAMES) % FRAMES;
      rope.style.transform = `translate(${tied}px,${top}px) rotate(${-angle}rad)`;
      ropert.style.transform = `translate(${x}px,${y}px) rotate(${-lean}rad)`;
      ropert.style.backgroundPositionX = frame / (FRAMES - 1) * 100 + "%";
      requestAnimationFrame(step);
    });
  }

  const later = seconds => setTimeout(() => { swing(); later(PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0])); }, seconds * 1000);
  later(FIRST);
  window.ropertSchwingt = swing;
})();
