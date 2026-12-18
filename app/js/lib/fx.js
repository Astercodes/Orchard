// Motion layer: cursor spotlight on cards and count-up for headline numbers.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function countUp(el) {
  if (reduce || el.dataset.fx) return;
  el.dataset.fx = '1';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && !/\d/.test(node.nodeValue)) node = walker.nextNode();
  if (!node) return;
  const m = node.nodeValue.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/s);
  if (!m) return;
  const [, pre, num, post] = m, end = parseFloat(num), dec = (num.split('.')[1] || '').length;
  if (!(end > 0)) return;
  const t0 = performance.now(), dur = 900 + Math.min(700, end * 4);
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    node.nodeValue = pre + (end * e).toFixed(dec) + post;
    if (p < 1) requestAnimationFrame(step); else node.nodeValue = pre + num + post;
  };
  requestAnimationFrame(step);
}

export function installFx() {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
  const scan = root => root.querySelectorAll && root.querySelectorAll('.stat .v, .hero-meta b').forEach(countUp);
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && (scan(n), n.matches && n.matches('.stat .v, .hero-meta b') && countUp(n)))))
    .observe(document.getElementById('app'), { childList: true, subtree: true });
}
