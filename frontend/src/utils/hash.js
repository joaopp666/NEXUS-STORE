// ATENÇÃO: hash FNV-1a apenas para que as senhas fictícias não fiquem em texto puro no localStorage.
// NÃO é seguro. Em produção, o backend (FastAPI) deve usar bcrypt/argon2 e a senha nunca deve ficar no navegador.
export function demoHash(text) {
  let h = 0x811c9dc5;
  const s = `nexus-demo:${text}`;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
