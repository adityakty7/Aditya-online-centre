import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-devanagari/700.css';
import App from './App.tsx';
import { readRoute, routeUrl } from './utils/routes';
import './index.css';
import './paper-studio.css';
import './home.css';
import './centre.css';
import './motion.css';
import './studio.css';
import './components/launch-banners.css';

const root = createRoot(document.getElementById('root')!);
const verification = /^#bill=([a-f0-9]{48})$/.exec(location.hash);
window.addEventListener('hashchange', () => {
  if (verification || location.hash.startsWith('#bill=')) location.reload();
});
// Resolve old catalogue bookmarks to the new, pre-rendered HTML on slow networks.
function legacyCatalogueUrl() {
  if (location.pathname !== '/') return;
  const query = new URLSearchParams(location.search);
  if (!['service-detail', 'services'].includes(query.get('view') || '')) return;
  const route = readRoute(location.search);
  let hindi = false;
  try {
    hindi = localStorage.getItem('aoc_lang') === 'hi';
  } catch {
    /* storage disabled */
  }
  const path = routeUrl(route.view, route.serviceId, route.category, hindi ? 'hi' : 'en');
  if (path.startsWith('/?')) return;
  const url = new URL(path, location.origin);
  for (const [key, value] of query) {
    if (!['view', 'service', 'category'].includes(key)) url.searchParams.append(key, value);
  }
  url.hash = location.hash;
  return url;
}
// Both aliases use the existing bilingual tools section, including direct visits.
const toolsPath = /^\/(hi\/)?tools\/?$/.exec(location.pathname);
const legacy = legacyCatalogueUrl();
if (verification) {
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex,nofollow';
  document.head.append(robots);
  document.title = 'Invoice verification | Aditya Online Centre';
  import('./components/OrderBill').then(({ VerifyInvoice }) =>
    root.render(<VerifyInvoice token={verification[1]} />),
  );
} else if (toolsPath) {
  location.replace((toolsPath[1] ? '/hi' : '/') + '#free-tools');
} else if (legacy) {
  location.replace(legacy.href);
} else {
  const el = document.getElementById('catalogue-seed');
  const seed =
    el && el.dataset.path === location.pathname.replace(/\/$/, '') && !new URLSearchParams(location.search).has('view')
      ? JSON.parse(el.textContent || 'null')
      : undefined;
  el?.remove();
  root.render(<App seed={seed} />);
}
import './audit.css';

import './business.css';
import './components/smart-finder.css';
import './components/cinematic.css';
