const prefix = '#project-';
const workflowAnchors = new Set(['#workflow', '#workflow-title', '#workflow-panel']);
const returnKey = 'solus.portfolio.atlas.return.v1';

/** @param {Element} panel */
function loadCover(panel) {
  const template = panel.querySelector('template');
  if (template) template.replaceWith(template.content.cloneNode(true));
}

function initializeCatalogue() {
  const catalog = document.querySelector('[data-catalog]');
  const tablist = catalog?.querySelector('[data-industries]');
  const select = catalog?.querySelector('select');
  const languageLink = document.querySelector('.nav a[hreflang]');
  if (!catalog || !tablist || !select || !(languageLink instanceof HTMLAnchorElement)) return false;

  const languagePath = languageLink.pathname;
  const tabs = Array.from(tablist.querySelectorAll('a'));
  const options = new Set(Array.from(select.options, option => option.value));
  if (!tabs.length || options.size !== tabs.length) return false;

  /** @type {Map<string, {tab: HTMLAnchorElement, panel: HTMLElement}>} */
  const entries = new Map();
  for (const tab of tabs) {
    const id = tab.hash.slice(prefix.length);
    const panel = document.getElementById(tab.hash.slice(1));
    if (!tab.hash.startsWith(prefix) || !options.has(id) || entries.has(id) || !panel) return false;
    entries.set(id, { tab, panel });
  }
  if (!entries.has('forma')) return false;

  let returnProject = 'forma';
  try {
    const saved = sessionStorage.getItem(returnKey);
    if (saved && entries.has(saved)) returnProject = saved;
    sessionStorage.removeItem(returnKey);
  } catch { /* The catalogue also works with browser storage disabled. */ }

  const currentProject = () => {
    if (workflowAnchors.has(location.hash)) return 'flowpilot';
    const id = location.hash.slice(prefix.length);
    return location.hash.startsWith(prefix) && entries.has(id) ? id : returnProject;
  };

  /** @param {string} id */
  const present = id => {
    for (const [slug, {tab, panel}] of entries) {
      const active = slug === id;
      panel.hidden = !active;
      if (active) loadCover(panel);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    select.value = id;
    languageLink.href = languagePath + (id === 'forma' ? '' : prefix + id);
  };

  /** @param {string} id */
  const choose = id => {
    if (!entries.has(id)) return;
    if (location.hash !== prefix + id) history.pushState(null, '', prefix + id);
    present(id);
  };

  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-orientation', 'vertical');
  for (const [id, {tab, panel}] of entries) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || (link.target && link.target !== '_self')) return;
      try { sessionStorage.setItem(returnKey, id); } catch { /* Navigation is independent of storage. */ }
    });
    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      choose(id);
    });
    tab.addEventListener('keydown', event => {
      const index = tabs.indexOf(tab);
      const destinations = new Map([
        ['ArrowDown', (index + 1) % tabs.length],
        ['ArrowUp', (index + tabs.length - 1) % tabs.length],
        ['Home', 0],
        ['End', tabs.length - 1]
      ]);
      const position = destinations.get(event.key);
      if (position === undefined) return;
      event.preventDefault();
      const next = tabs[position];
      next.focus();
      choose(next.hash.slice(prefix.length));
    });
  }
  select.addEventListener('change', () => choose(select.value));
  window.addEventListener('popstate', () => present(currentProject()));
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith(prefix) || workflowAnchors.has(location.hash)) present(currentProject());
  });
  present(currentProject());
  catalog.classList.add('interactive');
  return true;
}

if (!initializeCatalogue()) document.querySelectorAll('.project').forEach(loadCover);
