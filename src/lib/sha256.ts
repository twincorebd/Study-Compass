/**
 * Plain-JavaScript SHA-256 and PBKDF2-HMAC-SHA-256.
 *
 * Browsers only offer WebCrypto (`crypto.subtle`) on https:// and localhost.
 * When the app is opened from another device at http://<PC's IP>:5173 it is
 * missing, so password.ts and resetEmail.ts fall back to these. The results
 * are identical to WebCrypto's, so hashes made either way check either way.
 */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

const W = new Uint32Array(64);

/** Runs one 64-byte block (as 16 big-endian words in W[0..15]) through the state. */
function compress(state: Uint32Array): void {
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15], b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = state[0], b = state[1], c = state[2], d = state[3], e = state[4], f = state[5], g = state[6], h = state[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  state[0] += a; state[1] += b; state[2] += c; state[3] += d;
  state[4] += e; state[5] += f; state[6] += g; state[7] += h;
}

/** Hashes `data`, starting from `state` that has already taken in `prefixBytes` bytes (a multiple of 64). */
function finish(state: Uint32Array, data: Uint8Array, prefixBytes = 0): Uint32Array {
  const total = prefixBytes + data.length;
  const padded = new Uint8Array(Math.ceil((data.length + 9) / 64) * 64);
  padded.set(data);
  padded[data.length] = 0x80;
  const bits = total * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bits / 2 ** 32));
  view.setUint32(padded.length - 4, bits >>> 0);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4);
    compress(state);
  }
  return state;
}

function wordsToBytes(words: Uint32Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(words.length * 4));
  const view = new DataView(out.buffer);
  words.forEach((w, i) => view.setUint32(i * 4, w));
  return out;
}

export function sha256Bytes(data: Uint8Array): Uint8Array<ArrayBuffer> {
  return wordsToBytes(finish(new Uint32Array(IV), data));
}

/** PBKDF2-HMAC-SHA-256 giving 32 bytes (one block), the same as WebCrypto's deriveBits(…, 256). */
export function pbkdf2Sha256(password: Uint8Array, salt: Uint8Array, iterations: number): Uint8Array<ArrayBuffer> {
  let key = password.length > 64 ? sha256Bytes(password) : password;
  const block = new Uint8Array(64);
  block.set(key);
  key = block;

  // HMAC's inner and outer states after the padded key, worked out once.
  const keyState = (pad: number) => {
    const state = new Uint32Array(IV);
    const view = new DataView(new Uint8Array(key.map((byte) => byte ^ pad)).buffer);
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(i * 4);
    compress(state);
    return state;
  };
  const inner = keyState(0x36);
  const outer = keyState(0x5c);
  const hmac = (message: Uint8Array) => {
    const innerHash = wordsToBytes(finish(new Uint32Array(inner), message, 64));
    return finish(new Uint32Array(outer), innerHash, 64);
  };

  // U1 = HMAC(salt || 0x00000001); later Us take the previous 32-byte U.
  const first = new Uint8Array(salt.length + 4);
  first.set(salt);
  first[first.length - 1] = 1;
  let u = hmac(first);
  const result = new Uint32Array(u);

  // Each later round hashes exactly 32 bytes, so the padded block is fixed: fill W directly.
  const round = (from: Uint32Array, words: Uint32Array) => {
    const state = new Uint32Array(from);
    for (let i = 0; i < 8; i++) W[i] = words[i];
    W[8] = 0x80000000;
    for (let i = 9; i < 15; i++) W[i] = 0;
    W[15] = (64 + 32) * 8;
    compress(state);
    return state;
  };
  for (let n = 1; n < iterations; n++) {
    u = round(outer, round(inner, u));
    for (let i = 0; i < 8; i++) result[i] ^= u[i];
  }
  return wordsToBytes(result);
}

/** True when the browser offers WebCrypto here (https:// or localhost). */
export const hasSubtle = (): boolean => typeof crypto !== "undefined" && Boolean(crypto.subtle);
