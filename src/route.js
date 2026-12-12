import { useEffect, useState } from 'react';

// The selected team, country and player live in the URL hash (e.g. #team=EDM&player=8478402),
// so a view survives reloads and can be shared. GitHub Pages has no SPA fallback, hence the hash.

export function parseRoute(hash = '') {
  const params = new URLSearchParams(hash.replace(/^#\/?/, ''));
  const player = Number(params.get('player'));
  return {
    team: params.get('team') || null,
    country: params.get('country') || null,
    player: Number.isInteger(player) && player > 0 ? player : null,
  };
}

export function formatRoute({ team, country, player }) {
  const params = new URLSearchParams();
  if (team) params.set('team', team);
  if (country) params.set('country', country);
  if (player) params.set('player', String(player));
  const s = params.toString();
  return s ? `#${s}` : '';
}

// [route, navigate]: navigate(patch) adds a history entry, so the browser back button works.
export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigate = (patch) => {
    const next = { ...route, ...patch };
    const hash = formatRoute(next);
    if (hash !== window.location.hash) {
      const { pathname, search } = window.location;
      window.history.pushState(null, '', hash || pathname + search);
    }
    setRoute(next);
  };

  return [route, navigate];
}
