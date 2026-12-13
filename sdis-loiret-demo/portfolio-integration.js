// The site contains the compiled Angular portfolio. Keep this link outside its hydration data.
(() => {
  const root = document.querySelector('amn-root');
  if (!root) return;
  let queued = false;
  function link(parent, inDialog = false) {
    if (!parent) return;
    let element = parent.querySelector(':scope > .loiret-demo-link');
    if (!element) {
      element = document.createElement('a');
      element.href = new URL('sdis-loiret-demo/#/projects', document.baseURI);
      element.target = '_blank';
      element.rel = 'noopener noreferrer';
      element.className = 'button primary loiret-demo-link';
      if (inDialog) parent.append(element);
      else {
        const details = parent.querySelector('.project-action');
        if (details) details.after(element);
        else parent.append(element);
      }
    }
    const label = document.documentElement.lang.startsWith('en') ? 'Try the demo' : 'Tester la démo';
    if (element.textContent !== label) element.textContent = label;
  }
  function update() {
    queued = false;
    link(root.querySelector('[data-project="ai-agent-api"] .project-body'));
    const title = root.querySelector('dialog[open] #case-study-title');
    if (title?.textContent?.includes('SDIS Loiret')) link(title.closest('.dialog-content') || title.parentElement,true);
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  function start() {
    const observer = new MutationObserver(schedule);
    observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    schedule();
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load',start,{once:true});
})();
