import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const clearAppCachesAndReload = async () => {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (err) {
    console.warn('Falha ao limpar caches:', err);
  }
  window.location.reload();
};

// Recuperação automática única caso o navegador tente carregar um arquivo antigo após atualização
if (typeof window !== 'undefined') {
  const CHUNK_RELOAD_KEY = 'icm_chunk_reload_once';

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    if (!sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
      void clearAppCachesAndReload();
    }
  });

  window.addEventListener('load', () => {
    window.setTimeout(() => {
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // ignore
      }
    }, 5000);
  });
}

// Em desenvolvimento/preview, limpa Service Workers antigos para evitar cache travado.
// Em produção, o registro é feito apenas pelo script oficial gerado pelo VitePWA (/registerSW.js).
if ('serviceWorker' in navigator) {
  const isDevOrPreview =
    import.meta.env.DEV ||
    window.location.hostname.includes('run.app') ||
    window.location.hostname === 'localhost' ||
    window.self !== window.top;

  if (isDevOrPreview) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      const hadController = !!navigator.serviceWorker.controller;
      if (registrations.length > 0) {
        Promise.all(registrations.map((r) => r.unregister())).then(() => {
          if ('caches' in window) {
            caches.keys().then((keys) => {
              Promise.all(keys.map((k) => caches.delete(k))).then(() => {
                if (hadController && !sessionStorage.getItem('sw_cleaned_reload')) {
                  sessionStorage.setItem('sw_cleaned_reload', 'true');
                  window.location.reload();
                }
              });
            });
          }
        });
      }
    });
  } else {
    // Garante que uma nova versão do Service Worker assuma rapidamente após atualizar via GitHub
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }
}

const renderRecoveryScreen = (message: string) => {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;

  rootEl.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'min-height:100vh;background:#0f172a;color:#f1f5f9;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Outfit,system-ui,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;background:#1e293b;border:1px solid #334155;border-radius:20px;padding:24px;text-align:center;';

  const title = document.createElement('h1');
  title.textContent = 'Não foi possível abrir o app';
  title.style.cssText = 'font-size:18px;font-weight:800;margin:0 0 8px;';

  const desc = document.createElement('p');
  desc.textContent =
    'Isso costuma acontecer quando o navegador mantém arquivos antigos em cache após uma atualização. Seus dados salvos no aparelho continuam seguros.';
  desc.style.cssText = 'font-size:13px;color:#cbd5e1;line-height:1.5;margin:0 0 12px;';

  const errBox = document.createElement('p');
  errBox.textContent = message || 'Erro inesperado ao carregar o aplicativo.';
  errBox.style.cssText =
    'font-size:11px;color:#fda4af;background:#0f172a;border-radius:10px;padding:10px;margin:0 0 16px;word-break:break-word;';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Atualizar e recarregar';
  btn.style.cssText =
    'width:100%;background:#4f46e5;color:#fff;font-weight:800;font-size:13px;padding:12px 16px;border-radius:12px;border:none;cursor:pointer;';
  btn.onclick = () => {
    void clearAppCachesAndReload();
  };

  card.append(title, desc, errBox, btn);
  wrap.appendChild(card);
  rootEl.appendChild(wrap);
};

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    const rootEl = document.getElementById('root');
    if (rootEl && rootEl.childElementCount === 0) {
      const msg =
        event.error?.message ||
        event.message ||
        'Falha ao carregar um arquivo da nova versão.';
      renderRecoveryScreen(msg);
    }
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

try {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (err: any) {
  renderRecoveryScreen(err?.message || 'Erro ao iniciar a interface.');
}
