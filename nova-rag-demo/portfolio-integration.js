// NOVA demo link: keeps the compiled Angular portfolio and its hydration metadata intact.
(() => {
  const root = document.querySelector('amn-root');
  if (!root) return;

  const id = 'assistant-rag-demo-link';
  const linkText = () => document.documentElement.lang.toLowerCase().startsWith('en')
    ? 'Try the interactive demo'
    : 'Tester la démo interactive';

  function sync() {
    // Wait for Angular initialization; do not change the server-rendered hydration tree.
    if (!root.hasAttribute('ng-version')) return;
    const body = root.querySelector('[data-project="assistant-rag"] .project-body');
    if (!body) return;
    let link = body.querySelector('#' + id);
    if (!link) {
      link = document.createElement('a');
      link.id = id;
      link.className = 'project-action nova-demo-action';
      link.href = new URL('nova-rag-demo/', document.baseURI).href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = 'Démonstration sans LLM / Interactive simulation without LLM';
      const label = document.createElement('span');
      label.className = 'nova-demo-label';
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.append(label, arrow);
      body.append(link);
    }
    const label = link.querySelector('.nova-demo-label');
    if (label.textContent !== linkText()) label.textContent = linkText();
  }

  // A change of filter, profile or language may recreate the card.
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; sync(); });
  }
  function start() {
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['ng-version'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    schedule();
  }
  // Run outside the initial render/hydration pass. Angular's module is already loaded at window load.
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
