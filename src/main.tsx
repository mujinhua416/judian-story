import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/index.css';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import './styles.css';
import App from './App';
import { ToastProvider } from './components/Toast';
import { primeSpeechVoices } from './lib/speech';
import { initTheme } from './lib/theme';
import { installTapFeedback } from './lib/motion';

primeSpeechVoices();
initTheme();
installTapFeedback();

// Android 壳自带本地资源服务，不需要 Service Worker；
// 更新 APK 时主动移除旧版缓存的 SW 与 hashed 资源，避免旧 index 指向已经不存在的 JS/CSS 而 404。
const nativeShell = typeof window !== 'undefined' && Boolean(window.JudianNative);
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    if (nativeShell) {
      navigator.serviceWorker.getRegistrations().then((registrations) => registrations.forEach((registration) => { void registration.unregister(); })).catch(() => undefined);
      if ('caches' in window) {
        caches.keys().then((keys) => keys.filter((key) => key.startsWith('judian-')).forEach((key) => { void caches.delete(key); })).catch(() => undefined);
      }
      return;
    }
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
      /* 离线缓存不可用不影响在线学习 */
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
);
