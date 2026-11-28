// Executa os testes de lógica (src/__tests__/*.test.js) usando somente o Node. Uso: npm run test:logic
// Não substitui o Vitest: os testes de interface (src/__tests__/ui) exigem `npm test`.
import { register } from 'node:module';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
register('./node-loader.mjs', import.meta.url);

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
// Object.keys(localStorage) é usado em um teste; expõe as chaves do Map.
globalThis.localStorage = new Proxy(globalThis.localStorage, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: (t, k) => (store.has(k) ? { enumerable: true, configurable: true, value: store.get(k) } : Reflect.getOwnPropertyDescriptor(t, k)) });
globalThis.__NEXUS_FAST__ = true;

const shim = await import(pathToFileURL(path.join(here, 'vitest-shim.mjs')).href);
shim.globalAfterEach.push(() => store.clear());

const dir = path.join(here, '..', 'src', '__tests__');
const files = readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
for (const f of files) {
  shim.beginFile(f);
  await import(pathToFileURL(path.join(dir, f)).href);
}
const { passed, failed } = await shim.runAll();
console.log(`\n${passed} testes passaram, ${failed.length} falharam (${files.length} arquivos)`);
if (failed.length) { console.log(failed.map((f) => ` - ${f}`).join('\n')); process.exit(1); }
