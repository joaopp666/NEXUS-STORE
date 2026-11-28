// Mini-implementação da API do Vitest (describe/it/expect/hooks) usada APENAS por `npm run test:logic`,
// para rodar os testes de lógica só com Node, sem instalar dependências. Os testes oficiais usam o Vitest de verdade.
import { isDeepStrictEqual, inspect } from 'node:util';

const makeSuite = (name, parent) => ({ name, parent, tests: [], before: [], after: [], children: [] });
const root = makeSuite('', null);
let current = root;
export const globalAfterEach = [];

// Cada arquivo de teste vira uma suíte própria: hooks de nível de arquivo não vazam para outros arquivos (como no Vitest).
export function beginFile(name) {
  const suite = makeSuite(name, root);
  root.children.push(suite);
  current = suite;
  return suite;
}

export function describe(name, fn) {
  const suite = makeSuite(name, current);
  current.children.push(suite);
  const prev = current; current = suite; fn(); current = prev;
}
export const it = (name, fn) => current.tests.push({ name, fn });
export const test = it;
export const beforeEach = (fn) => current.before.push(fn);
export const afterEach = (fn) => current.after.push(fn);
export const vi = { fn: () => () => {} };

const fmt = (v) => inspect(v, { depth: 4, breakLength: 100 });
const subset = (actual, expected) => (expected && typeof expected === 'object'
  ? actual && typeof actual === 'object' && Object.keys(expected).every((k) => subset(actual[k], expected[k]))
  : Object.is(actual, expected));

function matchers(actual, negate) {
  const check = (pass, msg) => { if (negate ? pass : !pass) throw new Error(`${negate ? 'NOT ' : ''}${msg}`); };
  return {
    toBe: (e) => check(Object.is(actual, e), `esperado ${fmt(e)}, recebido ${fmt(actual)}`),
    toEqual: (e) => check(isDeepStrictEqual(actual, e), `esperado ${fmt(e)}, recebido ${fmt(actual)}`),
    toMatchObject: (e) => check(subset(actual, e), `esperado conter ${fmt(e)}, recebido ${fmt(actual)}`),
    toBeNull: () => check(actual === null, `esperado null, recebido ${fmt(actual)}`),
    toBeUndefined: () => check(actual === undefined, `esperado undefined, recebido ${fmt(actual)}`),
    toBeDefined: () => check(actual !== undefined, 'esperado definido'),
    toBeTruthy: () => check(Boolean(actual), `esperado truthy, recebido ${fmt(actual)}`),
    toBeFalsy: () => check(!actual, `esperado falsy, recebido ${fmt(actual)}`),
    toBeGreaterThan: (e) => check(actual > e, `esperado ${fmt(actual)} > ${e}`),
    toBeGreaterThanOrEqual: (e) => check(actual >= e, `esperado ${fmt(actual)} >= ${e}`),
    toBeLessThan: (e) => check(actual < e, `esperado ${fmt(actual)} < ${e}`),
    toBeLessThanOrEqual: (e) => check(actual <= e, `esperado ${fmt(actual)} <= ${e}`),
    toBeCloseTo: (e, d = 2) => check(Math.abs(actual - e) < 10 ** -d / 2, `esperado ~${e}, recebido ${actual}`),
    toHaveLength: (n) => check(actual?.length === n, `esperado tamanho ${n}, recebido ${actual?.length}`),
    toContain: (e) => check(actual?.includes?.(e), `esperado conter ${fmt(e)} em ${fmt(actual)}`),
    toMatch: (e) => check(e instanceof RegExp ? e.test(actual) : String(actual).includes(e), `esperado casar ${fmt(e)}, recebido ${fmt(actual)}`),
    toThrow: (e) => {
      let err = null; try { actual(); } catch (x) { err = x; }
      check(err !== null && (e === undefined || String(err.message).includes(e)), `esperado erro ${fmt(e)}, recebido ${fmt(err?.message)}`);
    },
  };
}

export function expect(actual) {
  const api = matchers(actual, false);
  api.not = matchers(actual, true);
  api.rejects = {
    toThrow: async (e) => {
      let err = null; try { await actual; } catch (x) { err = x; }
      if (!err) throw new Error('esperado que a promessa fosse rejeitada');
      if (e !== undefined && !String(err.message).includes(e)) throw new Error(`mensagem esperada ${fmt(e)}, recebida ${fmt(err.message)}`);
    },
  };
  return api;
}

export async function runAll(only) {
  let passed = 0; const failed = [];
  const chain = (s) => { const c = []; for (let x = s; x; x = x.parent) c.unshift(x); return c; };
  async function runSuite(suite) {
    const path = chain(suite);
    for (const t of suite.tests) {
      const full = [...path.map((s) => s.name), t.name].filter(Boolean).join(' › ');
      try {
        for (const s of path) for (const h of s.before) await h();
        await t.fn();
        passed += 1; console.log(`  ✓ ${full}`);
      } catch (e) {
        failed.push(full); console.log(`  ✗ ${full}\n      ${e.message}`);
      } finally {
        for (const s of [...path].reverse()) for (const h of s.after) await h();
        for (const h of globalAfterEach) h();
      }
    }
    for (const c of suite.children) await runSuite(c);
  }
  for (const fileSuite of (only ? [only] : root.children)) { console.log(`\n${fileSuite.name}`); await runSuite(fileSuite); }
  return { passed, failed };
}
