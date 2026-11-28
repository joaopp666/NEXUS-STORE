import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

configure({ asyncUtilTimeout: 4000 });

// jsdom não implementa estas APIs; a loja e o Recharts as utilizam.
window.scrollTo = vi.fn();
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

afterEach(() => {
  cleanup();
  localStorage.clear();
});
