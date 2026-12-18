import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-devanagari/700.css';
import App from './App.tsx';
import './index.css';
import './paper-studio.css';
import './home.css';
import './centre.css';
import './motion.css';
import './studio.css';

const root = createRoot(document.getElementById('root')!);
const verification = /^#bill=([a-f0-9]{48})$/.exec(location.hash);
window.addEventListener('hashchange', () => {
  if (verification || location.hash.startsWith('#bill=')) location.reload();
});
if (verification) {
  import('./components/OrderBill').then(({ VerifyInvoice }) =>
    root.render(<VerifyInvoice token={verification[1]} />),
  );
} else root.render(<App />);
import './audit.css';

import './business.css';
import './admin.css';
