import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  if (typeof localStorage !== 'undefined') localStorage.clear();
  // the app keeps its view in the URL hash
  if (typeof window !== 'undefined') window.history.replaceState(null, '', '/');
});

// jsdom has no matchMedia; default to a light system theme.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = vi.fn((query) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}
