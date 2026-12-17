import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initMonitoring } from './lib/monitoring';
import './index.css';

initMonitoring();

if (
  typeof window !== 'undefined' &&
  import.meta.env.PROD &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration failure is non-fatal
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
