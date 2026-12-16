window.halfLook = function (v) {
  if (v !== 'C') return;
  const t = [...document.querySelectorAll('#pricingPage *')].find(e => !e.children.length && e.textContent.trim() === 'Pricing');
  if (t) t.insertAdjacentHTML('beforebegin', '<button class="hl-burger" title="Menu">☰</button>');
};
