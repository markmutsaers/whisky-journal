// Minimal hash router: #/path?query. Hash routing works on GitHub Pages without server config.
function parse() {
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  return { path, params: Object.fromEntries(new URLSearchParams(qs || '')) };
}

export const route = $state(parse());

window.addEventListener('hashchange', () => {
  Object.assign(route, parse());
  window.scrollTo(0, 0);
});

export const go = (hash) => (location.hash = hash);
export const back = (fallback = '#/') => (history.length > 1 ? history.back() : go(fallback));
