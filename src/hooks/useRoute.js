import { useSyncExternalStore } from 'react';
const subscribe = callback => {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
};
const getRoute = () => window.location.pathname + window.location.search;
export const useRoute = () => useSyncExternalStore(subscribe, getRoute);
export function navigate(path, replace = false) {
  window.history[replace ? 'replaceState' : 'pushState']({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
