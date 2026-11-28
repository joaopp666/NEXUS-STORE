// Hook de resolução de módulos para o executor Node: aceita imports sem extensão e redireciona "vitest" ao shim.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const shim = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'vitest-shim.mjs')).href;

export async function resolve(spec, ctx, next) {
  if (spec === 'vitest') return { url: shim, shortCircuit: true };
  if (spec.startsWith('.') && !path.extname(spec) && ctx.parentURL) {
    const candidate = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), `${spec}.js`);
    if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
  }
  return next(spec, ctx);
}
