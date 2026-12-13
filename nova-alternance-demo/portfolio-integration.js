// Independent enhancement of the built Angular portfolio; no hydration markup changes.
(() => {
  const root = document.querySelector('amn-root');
  if (!root) return;
  const links = [
    { path: 'nova-alternance-demo/', fr: 'Tester la démo interactive', en: 'Try the interactive demo' },
    { path: 'https://github.com/abdelbasirmn/abdelbasir.github.io/tree/main/nova-alternance-demo', fr: 'Voir le code source de la démo', en: 'View demo source code' },
    { path: 'nova-alternance-demo/#architecture', fr: 'Découvrir l’architecture', en: 'Explore the architecture' }
  ];
  let pending = false;
  function sync() {
    if (!root.hasAttribute('ng-version')) return;
    const body = root.querySelector('[data-project="career"] .project-body');
    if (!body) return;
    let group = body.querySelector('.nova-career-actions');
    if (!group) {
      group = document.createElement('div');
      group.className = 'nova-career-actions';
      links.forEach((item, i) => {
        const link = document.createElement('a');
        link.className = 'project-action nova-career-action' + (i === 0 ? ' nova-career-primary' : '');
        link.href = new URL(item.path, document.baseURI).href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const label = document.createElement('span');
        label.className = 'nova-career-label';
        const arrow = document.createElement('span');
        arrow.textContent = '↗';
        arrow.setAttribute('aria-hidden', 'true');
        link.append(label, arrow);
        group.append(link);
      });
      body.append(group);
    }
    const isEnglish = document.documentElement.lang.toLowerCase().startsWith('en');
    group.querySelectorAll('.nova-career-label').forEach((el, i) => {
      const label = links[i][isEnglish ? 'en' : 'fr'];
      if (el.textContent !== label) el.textContent = label;
    });
  }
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
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
