// Is this really from Nova's owner? Fights go straight between browsers, so a message that says "I'm the owner" proves
// nothing. Nova's server signs the real ones (server/battleground-owner.mjs) and this checks the signature.
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// ask(data) = a call to Nova's server, now() = the server's clock
export function createTrust({ ask, now }) {
  let key = null, retry = 0; const used = new Map();
  const getKey = () => {
    if (key) return key; if (Date.now() < retry) return Promise.reject(Error('No key yet'));
    return key = (async () => { const { key: k } = await ask({ op: 'ownerKey' }); return crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.x, y: k.y }, EC, false, ['verify']); })().catch((e) => { key = null; retry = Date.now() + 8000; throw e; });
  };
  // what the token says, or null when it isn't signed by Nova, is too old, or came from somebody else than it was made for
  async function read(tok, kind, from) {
    if (typeof tok !== 'string' || tok.length > 4000) return null; const [p, s] = tok.split('.'); if (!p || !s) return null;
    try {
      if (!await crypto.subtle.verify(SIG, await getKey(), bytes(s), new TextEncoder().encode(p))) return null;
      const b = JSON.parse(new TextDecoder().decode(bytes(p))); return b.k === kind && b.from === from && b.exp > now() ? b : null;
    } catch { return null; }
  }
  return {
    pass: (tok, from) => read(tok, 'bgpass', from),
    // each command works once
    async cmd(tok, from) {
      const c = await read(tok, 'bgcmd', from); if (!c || !c.n || used.has(c.n)) return null; used.set(c.n, c.exp); for (const [n, e] of used) if (e < now() - 60000) used.delete(n); return c;
    },
  };
}
