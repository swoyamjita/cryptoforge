import React, { useState } from 'react';
import { Unlock, ChevronDown, ChevronRight } from 'lucide-react';

const lessons = [
  {
    category: '💻 Decoding Encodings',
    color: '#22c55e',
    items: [
      {
        name: 'Decoding Base64',
        overview: 'Base64 decoding reverses the encoding: every 4 Base64 characters map back to 3 original bytes. Padding characters (=) indicate how many bytes were added.',
        how: [
          'Map each Base64 character back to its 6-bit value.',
          'Combine every 4 groups of 6 bits into 3 bytes (24 bits).',
          'Strip any padding added during encoding.',
          'Interpret bytes as the original data (text, image, etc.).',
        ],
        tip: 'Look for the trailing = or == to confirm it is Base64.',
        example: { input: 'SGVsbG8=', output: 'Hello' },
        pitfalls: ['Corrupted padding breaks decoding.', 'URL-safe Base64 uses - and _ instead of + and /.'],
      },
      {
        name: 'Decoding Hexadecimal',
        overview: 'Each pair of hex digits represents one byte. Walk the string two characters at a time and convert each pair from base-16 to a character.',
        how: [
          'Take two hex characters at a time (e.g. 48).',
          'Convert from hex to decimal: 4×16 + 8 = 72.',
          'Map decimal to ASCII: 72 → H.',
          'Repeat for all pairs.',
        ],
        tip: 'Hex strings are always even in length. An odd length suggests corruption.',
        example: { input: '48656c6c6f', output: 'Hello' },
        pitfalls: ['Case insensitive, but be consistent.', 'Spaces between pairs are common in dumps but must be stripped first.'],
      },
      {
        name: 'Decoding Binary',
        overview: 'Groups of 8 bits (a byte) each represent one character. Convert each 8-bit group from base-2 to a decimal value, then look up the ASCII character.',
        how: ['Split the binary string into 8-bit chunks.', 'Convert each chunk: 01001000 → 72.', 'Map 72 to ASCII: H.'],
        example: { input: '01001000 01101001', output: 'Hi' },
        pitfalls: ['Missing leading zeros will shift all subsequent bytes.'],
      },
      {
        name: 'URL Decoding',
        overview: 'URL decoding converts percent-encoded sequences back to their original characters. %20 → space, %3D → = etc.',
        how: ['Find sequences starting with %.', 'Read the two hex digits after.', 'Convert to the ASCII character.'],
        example: { input: 'hello%20world%21', output: 'hello world!' },
        pitfalls: ['+ may mean a space in query strings but not in path segments.'],
      },
    ],
  },
  {
    category: '🔒 Decrypting Symmetric Ciphers',
    color: '#4f9cf9',
    items: [
      {
        name: 'Decrypting AES',
        overview: 'AES decryption is the mirror of encryption — it requires exactly the same key and mode. Without the key, AES-256 is computationally infeasible to break.',
        how: [
          'Extract the IV from the beginning of the ciphertext (usually first 16 bytes).',
          'Initialize the AES cipher in the same mode (CBC, GCM…) with the same key and IV.',
          'Run the inverse AES rounds: InvAddRoundKey → InvMixColumns → InvShiftRows → InvSubBytes.',
          'Remove PKCS7 padding from the final block.',
        ],
        tip: 'If the output is garbled, the key or IV is wrong — never the algorithm.',
        example: { input: 'Base64 ciphertext + key', output: 'Original plaintext' },
        pitfalls: ['Losing the key means the data is permanently inaccessible.', 'IV must match the one used during encryption.'],
      },
      {
        name: 'Decrypting Classical Ciphers',
        overview: 'Classical ciphers like Caesar and Vigenère can often be broken without the key using frequency analysis, since English letters have known statistical distributions.',
        how: [
          'Count letter frequencies in the ciphertext.',
          'Compare to English: E (~12.7%), T (~9.1%), A (~8.2%), etc.',
          'Deduce the shift (Caesar) or key (Vigenère) from the offset between most-frequent letters.',
          'Apply the reverse shift to recover plaintext.',
        ],
        tip: 'Caesar has only 25 possible shifts — brute force works in seconds.',
        example: { input: 'KHOOR (shift 3)', output: 'HELLO' },
        pitfalls: ['Short ciphertexts may not have reliable frequencies.', 'Polyalphabetic ciphers (Vigenère) require finding key length first (Kasiski test).'],
      },
      {
        name: 'Morse Code Decoding',
        overview: 'Each word in Morse is separated by / and each letter by a space. Map each dot-dash pattern back to the corresponding letter.',
        how: ['Split on / to get words.', 'Split on space to get individual letter codes.', 'Look each code up in the reverse Morse table.'],
        example: { input: '.... . .-.. .-.. ---', output: 'HELLO' },
        pitfalls: ['Ambiguous spacing causes misreads.', 'Numbers and punctuation have their own codes.'],
      },
    ],
  },
  {
    category: '🔑 Decrypting Asymmetric Ciphers',
    color: '#a855f7',
    items: [
      {
        name: 'Decrypting RSA',
        overview: 'RSA decryption requires the private key. The ciphertext C is raised to the private exponent d modulo n: M = C^d mod n.',
        how: [
          'Load the private key (PEM or DER format).',
          'Decode the ciphertext from Base64 to raw bytes.',
          'Apply RSA-OAEP decryption with SHA-256.',
          'The result is the original plaintext bytes.',
        ],
        tip: 'Never share your private key. If it leaks, all past messages encrypted with the corresponding public key are compromised.',
        example: { input: 'Ciphertext + private key', output: 'Original plaintext' },
        pitfalls: ['RSA can only encrypt small messages (< key size − padding). Larger data uses hybrid encryption.', 'Old padding (PKCS1v15) is vulnerable; prefer OAEP.'],
      },
    ],
  },
  {
    category: '#️⃣ Hash Functions — Why You Cannot Decode Them',
    color: '#f97316',
    items: [
      {
        name: 'Why Hashes Are One-Way',
        overview: 'Hash functions are designed to be irreversible. Given a hash, it is computationally infeasible to recover the original input — this is by design.',
        how: [
          'Hashes compress arbitrary-length input to a fixed-size output.',
          'Many inputs could theoretically produce the same hash (collision), so the reverse is ambiguous.',
          'The mathematical operations (modular addition, XOR, bitwise rotation) discard information.',
          '"Cracking" a hash means finding any input with the same hash, not recovering the original.',
        ],
        tip: 'Rainbow tables precompute hash→input mappings for common passwords. Salting defeats rainbow tables.',
        example: { input: '5d41402abc4b2a76b9719d911017c592 (MD5)', output: '❌ Cannot decode — one-way function' },
        pitfalls: ['MD5 and SHA-1 are collision-broken but still one-way in practice.', 'Weak passwords can be "cracked" by dictionary attacks, not true decoding.'],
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
          <h4>Step-by-Step</h4>
          <ol className="learn-steps">
            {item.how.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
          {item.tip && (
            <div className="tip-box">
              💡 <strong>Pro Tip:</strong> {item.tip}
            </div>
          )}
          <h4>Example</h4>
          <div className="learn-example">
            <div className="ex-row"><span className="ex-label">Input:</span><code>{item.example.input}</code></div>
            <div className="ex-row"><span className="ex-label">Output:</span><code>{item.example.output}</code></div>
          </div>
          {item.pitfalls && (
            <>
              <h4>Common Pitfalls</h4>
              <ul className="pitfall-list">
                {item.pitfalls.map((p, i) => <li key={i}>⚠️ {p}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function LearnDecode() {
  return (
    <div className="page learn-page">
      <div className="page-header">
        <div className="page-title-row">
          <Unlock size={24} />
          <h1>Learn to Decode</h1>
        </div>
        <p className="page-subtitle">
          Understand the reverse process — how encoded or encrypted data is transformed back to its original form, and what can go wrong.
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
