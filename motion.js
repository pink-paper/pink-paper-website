/* pink-paper: sanftes Einblenden der App-Karten. Keine Speicherung, keine Netzwerkzugriffe. */
(function () {
  'use strict';
  var cards = document.querySelectorAll('.app-card');
  if (!cards.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('motion');
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      seen.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  Array.prototype.forEach.call(cards, function (card) { seen.observe(card); });
}());
