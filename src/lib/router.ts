import { useSyncExternalStore } from 'react';

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function snapshot(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw || '/home';
}

export function useRoutePath(): string {
  return useSyncExternalStore(subscribe, snapshot, () => '/home');
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  const next = path.startsWith('#') ? path : `#${path}`;
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  if (options.replace) window.location.replace(next);
  else window.location.hash = next;
}

export function splitRoute(path: string): string[] {
  const [pathname, queryString] = path.split('?');
  return [pathname.replace(/^\//, '').replace(/\/$/, ''), ...(queryString ? [queryString] : [])].filter(Boolean);
}

export function routeQuery(path: string): URLSearchParams {
  const index = path.indexOf('?');
  return new URLSearchParams(index >= 0 ? path.slice(index + 1) : '');
}
