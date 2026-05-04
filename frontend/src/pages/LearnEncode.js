import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight } from 'lucide-react';

const lessons = [
  {
    category: '💻 Encoding Schemes',
    color: '#22c55e',
    items: [
      {
        name: 'Base64',
        overview: 'Base64 encodes binary data into 64 printable ASCII characters. Widely used for embedding images in HTML/CSS, email attachments, and data URIs.',
        how: [
          'Take 3 bytes (24 bits) of input at a time.',
          'Split into four 6-bit groups.',
          'Map each 6-bit value to a character in the Base64 alphabet (A-Z, a-z, 0-9, +, /).',
          'Pad with = if the input length is not a multiple of 3.',
        ],
        example: { input: 'Man', output: 'TWFu' },
        useCases: ['Email attachments (MIME)', 'Data URIs', 'JWT tokens', 'Basic Auth headers'],
      },
      {
        name: 'Hexadecimal',
        overview: 'Represents binary data as base-16 numbers using digits 0-9 and letters A-F. Very common in low-level computing and debugging.',
        how: [
          'Take each byte (8 bits) of the input.',
          'Convert to two hex digits: high nibble then low nibble.',
          'Concatenate the pairs.',
        ],
        example: { input: 'Hi', output: '4869' },
        useCases: ['Color codes in CSS (#FF5733)', 'Memory addresses', 'Hash digests', 'Network protocols'],
      },
      {
        name: 'Binary',
        overview: 'Represents data as sequences of 0s and 1s — the native language of computers.',
        how: ['Convert each character to its ASCII value.', 'Represent that decimal value as an 8-bit binary string.'],
        example: { input: 'A', output: '01000001' },
        useCases: ['Teaching fundamentals', 'Low-level debugging', 'Bitwise operations'],
      },
      {
        name: 'URL Encoding',
        overview: 'Encodes special characters in URLs using percent-encoding so they are transmitted correctly.',
        how: ['Identify characters not allowed in URLs (spaces, &, = etc.).', 'Replace each with % followed by two hex digits of its ASCII value.'],
        example: { input: 'hello world', output: 'hello%20world' },
        useCases: ['Query strings', 'Form submissions', 'REST API parameters'],
      },
      {
        name: 'HTML Entities',
        overview: 'Escapes characters that have special meaning in HTML so they display as text rather than markup.',
        how: ['Find reserved HTML characters: <, >, &, ", \'.', 'Replace with their entity equivalents.'],
        example: { input: '<b>', output: '&lt;b&gt;' },
        useCases: ['Preventing XSS', 'Displaying code in HTML', 'Internationalization'],
      },
    ],
  },
  {
    category: '🔒 Symmetric Encryption',
    color: '#4f9cf9',
    items: [
      {
        name: 'AES-256 (Advanced Encryption Standard)',
        overview: 'The gold standard for symmetric encryption. Uses a single 256-bit secret key for both encryption and decryption. Extremely fast and secure.',
        how: [
          'A 256-bit key is expanded into a key schedule.',
          'The plaintext is arranged into a 4×4 byte matrix (state).',
          'Repeated rounds of: SubBytes → ShiftRows → MixColumns → AddRoundKey.',
          'AES-256 performs 14 rounds.',
          'The result is the ciphertext.',
        ],
        example: { input: 'Secret message', output: 'Base64-encoded ciphertext (depends on key & IV)' },
        useCases: ['File encryption', 'HTTPS/TLS', 'VPNs', 'Disk encryption'],
      },
      {
        name: 'Triple DES (3DES)',
        overview: 'Applies the older DES cipher three times to each data block. Slower than AES but still used in legacy systems.',
        how: ['Encrypt with Key1 → Decrypt with Key2 → Encrypt with Key3.', 'Effective key length: 112 bits.'],
        example: { input: 'Hello', output: 'Encrypted ciphertext' },
        useCases: ['Legacy banking systems', 'EMV payment cards'],
      },
      {
        name: 'Fernet (AES-128-CBC + HMAC)',
        overview: 'A high-level symmetric encryption scheme that handles IV generation, authentication, and key management automatically.',
        how: ['Generates a random 128-bit IV.', 'Encrypts with AES-128-CBC.', 'Appends an HMAC-SHA256 signature for authenticity.', 'Encodes everything as URL-safe Base64.'],
        example: { input: 'My secret', output: 'gAAAAAB...' },
        useCases: ['Application-level encryption', 'Secure token storage', 'Config file encryption'],
      },
    ],
  },
  {
    category: '🔑 Asymmetric Encryption',
    color: '#a855f7',
    items: [
      {
        name: 'RSA-2048',
        overview: 'Uses a pair of mathematically linked keys — a public key to encrypt and a private key to decrypt. Anyone can encrypt; only the key holder can decrypt.',
        how: [
          'Generate two large prime numbers p and q.',
          'Compute n = p × q (the modulus).',
          'Choose public exponent e (usually 65537).',
          'Compute private exponent d such that e × d ≡ 1 (mod λ(n)).',
          'Encrypt: C = M^e mod n. Decrypt: M = C^d mod n.',
        ],
        example: { input: 'Hello', output: 'Base64-encoded ciphertext (2048-bit)' },
        useCases: ['SSL/TLS certificates', 'SSH key authentication', 'Email encryption (PGP)', 'Digital signatures'],
      },
    ],
  },
  {
    category: '📜 Classical Ciphers',
    color: '#eab308',
    items: [
      {
        name: 'Caesar Cipher',
        overview: 'One of the oldest encryption techniques. Each letter is shifted by a fixed number of positions in the alphabet. Named after Julius Caesar who used shift=3.',
        how: ['Choose a shift value (e.g. 3).', 'For each letter, move forward by shift in the alphabet.', 'Wrap around after Z.'],
        example: { input: 'HELLO (shift 3)', output: 'KHOOR' },
        useCases: ['Education', 'Puzzle games', 'ROT13 (shift 13) for text spoilers'],
      },
      {
        name: 'Vigenère Cipher',
        overview: 'A polyalphabetic cipher that uses a repeating keyword to apply different Caesar shifts to each letter, making frequency analysis harder.',
        how: ['Repeat the key to match the message length.', 'For each letter, shift by the value of the corresponding key letter.'],
        example: { input: 'HELLO, key: KEY', output: 'RIJVS' },
        useCases: ['Historical military communications', 'Introduction to polyalphabetic ciphers'],
      },
      {
        name: 'Morse Code',
        overview: 'Encodes characters as sequences of dots and dashes, originally used for telegraph communication.',
        how: ['Look up each character in the Morse table.', 'Separate letters with spaces, words with /.'],
        example: { input: 'SOS', output: '... --- ...' },
        useCases: ['Emergency signals', 'Ham radio', 'Historical communication'],
      },
    ],
  },
  {
    category: '#️⃣ Hash Functions',
    color: '#f97316',
    items: [
      {
        name: 'SHA-256 / SHA-512',
        overview: 'Cryptographic one-way hash functions. Given any input, produce a fixed-length digest. Even a tiny change in input produces a completely different hash (avalanche effect).',
        how: [
          'Input is padded to a multiple of 512 bits.',
          'Processed in chunks through complex bitwise operations and compression rounds.',
          'SHA-256 → 256-bit (64 hex chars). SHA-512 → 512-bit (128 hex chars).',
        ],
        example: { input: 'hello', output: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824' },
        useCases: ['Password storage', 'File integrity verification', 'Digital signatures', 'Blockchain'],
      },
      {
        name: 'MD5 (legacy)',
        overview: 'Produces a 128-bit hash. Fast but cryptographically broken — vulnerable to collision attacks. Do not use for security.',
        how: ['Processes data in 512-bit blocks through 4 rounds of 16 operations.'],
        example: { input: 'hello', output: '5d41402abc4b2a76b9719d911017c592' },
        useCases: ['File checksum (non-security)', 'Legacy systems only'],
      },
    ],
  },
];

function AccordionItem({ item }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`accordion-item ${open ? 'open' : ''}`}>
      <button className="accordion-header" onClick={() => setOpen(o => !o)}>
        <span>{item.name}</span>
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {open && (
        <div className="accordion-body">
          <p className="learn-overview">{item.overview}</p>
          <h4>How It Works</h4>
          <ol className="learn-steps">
            {item.how.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
          <h4>Example</h4>
          <div className="learn-example">
            <div className="ex-row"><span className="ex-label">Input:</span><code>{item.example.input}</code></div>
            <div className="ex-row"><span className="ex-label">Output:</span><code>{item.example.output}</code></div>
          </div>
          <h4>Common Use Cases</h4>
          <div className="use-cases">
            {item.useCases.map((u, i) => <span key={i} className="tag">{u}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LearnEncode() {
  return (
    <div className="page learn-page">
      <div className="page-header">
        <div className="page-title-row">
          <BookOpen size={24} />
          <h1>Learn to Encode</h1>
        </div>
        <p className="page-subtitle">
          Deep-dive into every encoding and encryption technique — how they work, where they're used, and when to choose them.
        </p>
      </div>

      <div className="learn-content">
        {lessons.map(section => (
          <div key={section.category} className="learn-section" style={{ '--sec-color': section.color }}>
            <div className="learn-section-header">
              <div className="sec-dot" />
              <h2>{section.category}</h2>
            </div>
            <div className="accordion">
              {section.items.map(item => (
                <AccordionItem key={item.name} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
