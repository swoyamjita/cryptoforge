const BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const FALLBACK_ALGORITHMS = {
  symmetric: [
    { id: 'aes', name: 'AES-256', needsKey: true, category: 'symmetric', description: 'Advanced Encryption Standard, 256-bit key' },
    { id: '3des', name: 'Triple DES', needsKey: true, category: 'symmetric', description: 'Triple Data Encryption Standard' },
    { id: 'fernet', name: 'Fernet (AES-128)', needsKey: true, generateKey: true, category: 'symmetric', description: 'Symmetric authenticated encryption' },
  ],
  asymmetric: [
    { id: 'rsa', name: 'RSA-2048', needsKey: true, generateKey: true, category: 'asymmetric', description: 'RSA public-key encryption, 2048-bit' },
  ],
  encoding: [
    { id: 'base64', name: 'Base64', needsKey: false, category: 'encoding', description: 'Standard Base64 encoding' },
    { id: 'base32', name: 'Base32', needsKey: false, category: 'encoding', description: 'Base32 encoding' },
    { id: 'base85', name: 'Base85', needsKey: false, category: 'encoding', description: 'Base85 / Ascii85 encoding' },
    { id: 'hex', name: 'Hexadecimal', needsKey: false, category: 'encoding', description: 'Hex encoding' },
    { id: 'binary', name: 'Binary', needsKey: false, category: 'encoding', description: 'Binary (0/1) encoding' },
    { id: 'octal', name: 'Octal', needsKey: false, category: 'encoding', description: 'Octal number encoding' },
    { id: 'unicode', name: 'Unicode Points', needsKey: false, category: 'encoding', encodeOnly: true, description: 'Unicode code point notation' },
    { id: 'url', name: 'URL Encoding', needsKey: false, category: 'encoding', description: 'Percent-encoding for URLs' },
    { id: 'html', name: 'HTML Entities', needsKey: false, category: 'encoding', description: 'HTML entity encoding' },
    { id: 'ascii', name: 'ASCII Decimal', needsKey: false, category: 'encoding', description: 'ASCII decimal values' },
  ],
  hashing: [
    { id: 'sha256', name: 'SHA-256', needsKey: false, category: 'hash', encodeOnly: true, description: '256-bit secure hash' },
    { id: 'sha512', name: 'SHA-512', needsKey: false, category: 'hash', encodeOnly: true, description: '512-bit secure hash' },
    { id: 'sha3_256', name: 'SHA3-256', needsKey: false, category: 'hash', encodeOnly: true, description: 'SHA-3 family, 256-bit' },
    { id: 'md5', name: 'MD5', needsKey: false, category: 'hash', encodeOnly: true, description: '128-bit hash (legacy)' },
    { id: 'sha1', name: 'SHA-1', needsKey: false, category: 'hash', encodeOnly: true, description: '160-bit hash' },
  ],
  classic: [
    { id: 'caesar', name: 'Caesar Cipher', needsKey: true, keyType: 'number', category: 'classic', description: 'Simple shift cipher, key = shift (1-25)' },
    { id: 'vigenere', name: 'Vigenère Cipher', needsKey: true, category: 'classic', description: 'Polyalphabetic substitution cipher' },
    { id: 'atbash', name: 'Atbash Cipher', needsKey: false, category: 'classic', description: 'Mirror of the alphabet' },
    { id: 'rot13', name: 'ROT13', needsKey: false, category: 'classic', description: 'Rotates letters by 13 positions' },
    { id: 'morse', name: 'Morse Code', needsKey: false, category: 'classic', description: 'Dots and dashes encoding' },
  ],
};

export async function getAlgorithms() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${BASE}/algorithms`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error('bad response');
    return res.json();
  } catch {
    return FALLBACK_ALGORITHMS;
  }
}

export async function encode(payload) {
  const res = await fetch(`${BASE}/encode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Encode failed');
  return data;
}

export async function decode(payload) {
  const res = await fetch(`${BASE}/decode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Decode failed');
  return data;
}

export async function generateKey(algorithm) {
  const res = await fetch(`${BASE}/generate-key/${algorithm}`, { method: 'POST' });
  return res.json();
}

export async function encodeFile(file, algorithm) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${BASE}/encode-file?algorithm=${algorithm}`, {
    method: 'POST',
    body: form,
  });
  return res.json();
}
