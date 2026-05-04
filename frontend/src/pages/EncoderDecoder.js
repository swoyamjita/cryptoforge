import React, { useEffect, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Lock, Unlock, Copy, Download, RefreshCw, Upload, Key, Check, AlertCircle, Loader, Wifi, WifiOff } from 'lucide-react';
import { getAlgorithms, encode, decode, generateKey, encodeFile, FALLBACK_ALGORITHMS } from '../utils/api';

const ALL_CATEGORIES = ['symmetric', 'asymmetric', 'encoding', 'hashing', 'classic'];
const catLabel = c => ({ symmetric: '🔒 Symmetric', asymmetric: '🔑 Asymmetric', encoding: '💻 Encoding', hashing: '#️⃣ Hashing', classic: '📜 Classic' }[c] || c);

// ─── Client-side encoding (works without backend) ────────────────
function clientEncode(text, algorithm, key) {
  switch (algorithm) {
    case 'base64': return btoa(unescape(encodeURIComponent(text)));
    case 'hex': return Array.from(new TextEncoder().encode(text)).map(b => b.toString(16).padStart(2,'0')).join('');
    case 'binary': return Array.from(new TextEncoder().encode(text)).map(b => b.toString(2).padStart(8,'0')).join(' ');
    case 'octal': return Array.from(new TextEncoder().encode(text)).map(b => b.toString(8)).join(' ');
    case 'url': return encodeURIComponent(text);
    case 'html': return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    case 'ascii': return Array.from(text).map(c => c.charCodeAt(0)).join(' ');
    case 'unicode': return Array.from(text).map(c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}`).join(' ');
    case 'rot13': return text.replace(/[a-zA-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13)));
    case 'atbash': return text.replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); });
    case 'caesar': {
      const shift = parseInt(key) || 3;
      return text.replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + shift + 26) % 26 + b); });
    }
    case 'vigenere': {
      if (!key) throw new Error('Vigenère requires a key');
      const k = key.toUpperCase();
      let ki = 0;
      return text.replace(/[a-zA-Z]/g, c => {
        const b = c <= 'Z' ? 65 : 97;
        const shift = k.charCodeAt(ki++ % k.length) - 65;
        return String.fromCharCode((c.charCodeAt(0) - b + shift + 26) % 26 + b);
      });
    }
    case 'morse': {
      const M = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.',' ':'/'};
      return text.toUpperCase().split('').map(c => M[c] || '?').join(' ');
    }
    default: return null; // needs backend
  }
}

function clientDecode(text, algorithm, key) {
  switch (algorithm) {
    case 'base64': return decodeURIComponent(escape(atob(text)));
    case 'hex': { const b = text.match(/.{1,2}/g)||[]; return new TextDecoder().decode(new Uint8Array(b.map(h=>parseInt(h,16)))); }
    case 'binary': return text.trim().split(/\s+/).map(b => String.fromCharCode(parseInt(b,2))).join('');
    case 'octal': return text.trim().split(/\s+/).map(o => String.fromCharCode(parseInt(o,8))).join('');
    case 'url': return decodeURIComponent(text);
    case 'html': return text.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    case 'ascii': return text.trim().split(/\s+/).map(n => String.fromCharCode(parseInt(n))).join('');
    case 'rot13': return text.replace(/[a-zA-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13)));
    case 'atbash': return text.replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(b + 25 - (c.charCodeAt(0) - b)); });
    case 'caesar': {
      const shift = parseInt(key) || 3;
      return text.replace(/[a-zA-Z]/g, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b - shift + 26) % 26 + b); });
    }
    case 'vigenere': {
      if (!key) throw new Error('Vigenère requires a key');
      const k = key.toUpperCase();
      let ki = 0;
      return text.replace(/[a-zA-Z]/g, c => {
        const b = c <= 'Z' ? 65 : 97;
        const shift = k.charCodeAt(ki++ % k.length) - 65;
        return String.fromCharCode((c.charCodeAt(0) - b - shift + 26) % 26 + b);
      });
    }
    case 'morse': {
      const M = {'.-':'A','-...':'B','-.-.':'C','-..':'D','.':'E','..-.':'F','--.':'G','....':'H','..':'I','.---':'J','-.-':'K','.-..':'L','--':'M','-.':'N','---':'O','.--.':'P','--.-':'Q','.-.':'R','...':'S','-':'T','..-':'U','...-':'V','.--':'W','-..-':'X','-.--':'Y','--..':'Z','-----':'0','.----':'1','..---':'2','...--':'3','....-':'4','.....':'5','-....':'6','--...':'7','---..':'8','----.':'9','/':' '};
      return text.split(' ').map(c => M[c] || '?').join('');
    }
    default: return null;
  }
}

function clientEncodeFile(file, algorithm) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const bytes = new Uint8Array(e.target.result);
        let result;
        if (algorithm === 'base64') {
          result = btoa(Array.from(bytes).map(b => String.fromCharCode(b)).join(''));
        } else if (algorithm === 'hex') {
          result = Array.from(bytes).map(b => b.toString(16).padStart(2,'0')).join('');
        } else if (algorithm === 'binary') {
          result = Array.from(bytes).map(b => b.toString(2).padStart(8,'0')).join(' ');
        } else {
          reject(new Error('File encoding supports: base64, hex, binary'));
          return;
        }
        resolve({ result, filename: file.name, algorithm });
      } catch(err) { reject(err); }
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsArrayBuffer(file);
  });
}

export default function EncoderDecoder({ mode = 'encode' }) {
  const [algos, setAlgos] = useState({});
  const [flat, setFlat] = useState([]);
  const [selected, setSelected] = useState(null);
  const [inputText, setInputText] = useState('');
  const [key, setKey] = useState('');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState('all');
  const [file, setFile] = useState(null);
  const [inputMode, setInputMode] = useState('text');
  const [backendOnline, setBackendOnline] = useState(null);

  useEffect(() => {
    getAlgorithms().then(data => {
      // normalize: merge classic into symmetric category for display if needed
      const normalized = { ...FALLBACK_ALGORITHMS, ...data };
      setAlgos(normalized);
      const all = Object.values(normalized).flat();
      setFlat(all);
      setSelected(all[0]);
      // check if backend responded with real data
      setBackendOnline(data !== FALLBACK_ALGORITHMS);
    });
  }, []);

  // Filter from the correct category map
  const filteredAlgos = filter === 'all'
    ? flat
    : (algos[filter] || []);

  const onDrop = useCallback(files => { if (files[0]) setFile(files[0]); }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false });

  const handleGenKey = async () => {
    if (!selected) return;
    try {
      const data = await generateKey(selected.id);
      if (data.type === 'asymmetric') { setPublicKey(data.public_key); setPrivateKey(data.private_key); }
      else setKey(data.key || '');
    } catch { setError('Key generation requires the backend to be running.'); }
  };

  const handleRun = async () => {
    setError(''); setResult(''); setLoading(true);
    try {
      // File mode
      if (inputMode === 'file' && file && mode === 'encode') {
        try {
          const data = await clientEncodeFile(file, selected?.id || 'base64');
          setResult(data.result);
        } catch(clientErr) {
          // try backend
          try {
            const data = await encodeFile(file, selected?.id || 'base64');
            setResult(data.result);
          } catch { throw clientErr; }
        }
        return;
      }

      // Text mode — try client-side first
      const keyToUse = selected?.category === 'asymmetric'
        ? (mode === 'encode' ? publicKey : privateKey)
        : key;

      const clientFn = mode === 'encode' ? clientEncode : clientDecode;
      const clientResult = clientFn(inputText, selected?.id, keyToUse);

      if (clientResult !== null) {
        setResult(clientResult);
        return;
      }

      // Needs backend (AES, 3DES, Fernet, RSA, hashing)
      const payload = { text: inputText, algorithm: selected?.id, key: keyToUse };
      const fn = mode === 'encode' ? encode : decode;
      const data = await fn(payload);
      setResult(data.result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => { navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const handleDownload = () => {
    const blob = new Blob([result], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `cryptoforge-${mode}-result.txt`; a.click();
  };

  const isEncodeOnly = selected?.encodeOnly && mode === 'decode';
  const needsKey = selected?.needsKey;
  const isAsymmetric = selected?.category === 'asymmetric';
  const needsBackend = ['aes','3des','fernet','rsa','md5','sha1','sha256','sha512','sha3_256','sha3_512','blake2b','blake2s'].includes(selected?.id);

  return (
    <div className="page codec-page">
      <div className="page-header">
        <div className="page-title-row">
          {mode === 'encode' ? <Lock size={24} /> : <Unlock size={24} />}
          <h1>{mode === 'encode' ? 'Encode & Encrypt' : 'Decode & Decrypt'}</h1>
        </div>
        <p className="page-subtitle">
          {mode === 'encode' ? 'Transform your text or file using any supported algorithm.' : 'Reverse any encoding or decrypt ciphertext with the correct key.'}
        </p>
      </div>

      <div className="codec-layout">
        {/* Left: algo selector */}
        <div className="algo-panel">
          <div className="algo-filters">
            {['all', ...ALL_CATEGORIES].map(c => (
              <button key={c} className={`filter-chip ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>
                {c === 'all' ? '⚡ All' : catLabel(c)}
              </button>
            ))}
          </div>
          <div className="algo-list">
            {filteredAlgos.length === 0 && (
              <p style={{padding:'12px',fontSize:'0.78rem',color:'var(--text3)'}}>No algorithms in this category.</p>
            )}
            {filteredAlgos.map(a => (
              <button
                key={a.id}
                className={`algo-item ${selected?.id === a.id ? 'active' : ''} ${a.encodeOnly && mode === 'decode' ? 'disabled' : ''}`}
                onClick={() => { if (!(a.encodeOnly && mode === 'decode')) { setSelected(a); setResult(''); setError(''); } }}
              >
                <div className="algo-info">
                  <span className="algo-name">{a.name}</span>
                  <span className="algo-cat">{a.category}</span>
                </div>
                {a.encodeOnly && <span className="one-way-badge">one-way</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Right: workspace */}
        <div className="workspace">
          {selected && (
            <div className="algo-badge-bar">
              <span className="algo-badge-name">{selected.name}</span>
              <span className="algo-badge-desc">{selected.description}</span>
              {needsBackend && (
                <span className="backend-badge" title={backendOnline ? 'Backend connected' : 'Run backend for this algorithm'}>
                  {backendOnline ? <Wifi size={13}/> : <WifiOff size={13}/>}
                  {backendOnline ? 'backend' : 'needs backend'}
                </span>
              )}
            </div>
          )}

          {isEncodeOnly && (
            <div className="info-box warning"><AlertCircle size={16}/><span>{selected?.name} is a one-way function — decoding is not possible.</span></div>
          )}

          {needsBackend && !backendOnline && !isEncodeOnly && (
            <div className="info-box warning">
              <AlertCircle size={16}/>
              <span>This algorithm needs the Python backend. Run: <code style={{fontFamily:'monospace',fontSize:'0.8em'}}>python -m uvicorn main:app --reload --port 8000</code></span>
            </div>
          )}

          <div className="input-tabs">
            <button className={`tab ${inputMode === 'text' ? 'active' : ''}`} onClick={() => setInputMode('text')}>✏️ Text / Paste</button>
            <button className={`tab ${inputMode === 'file' ? 'active' : ''}`} onClick={() => setInputMode('file')}>📁 Upload File</button>
          </div>

          {inputMode === 'text' ? (
            <textarea className="main-textarea" placeholder={mode === 'encode' ? 'Enter text to encode/encrypt…' : 'Paste encoded/encrypted text…'} value={inputText} onChange={e => setInputText(e.target.value)} rows={6}/>
          ) : (
            <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''} ${file ? 'has-file' : ''}`}>
              <input {...getInputProps()} />
              {file ? (
                <div className="file-info">
                  <Upload size={20}/><span>{file.name}</span>
                  <span className="file-size">({(file.size/1024).toFixed(1)} KB)</span>
                  <button className="clear-file" onClick={e => { e.stopPropagation(); setFile(null); }}>✕</button>
                </div>
              ) : (
                <div className="dropzone-inner">
                  <Upload size={32}/>
                  <p>Drop a file here, or <strong>click to browse</strong></p>
                  <p className="drop-hint">Works client-side for Base64, Hex, Binary — other encodings need the backend</p>
                </div>
              )}
            </div>
          )}

          {needsKey && !isEncodeOnly && (
            <div className="key-section">
              {isAsymmetric ? (
                <>
                  <div className="key-row">
                    <label>Public Key (for encrypt)</label>
                    <textarea className="key-textarea" placeholder="-----BEGIN PUBLIC KEY-----&#10;..." value={publicKey} onChange={e => setPublicKey(e.target.value)} rows={4}/>
                  </div>
                  <div className="key-row">
                    <label>Private Key (for decrypt)</label>
                    <textarea className="key-textarea" placeholder="-----BEGIN RSA PRIVATE KEY-----&#10;..." value={privateKey} onChange={e => setPrivateKey(e.target.value)} rows={4}/>
                  </div>
                  <button className="gen-key-btn" onClick={handleGenKey}><Key size={14}/> Generate RSA Key Pair</button>
                </>
              ) : (
                <div className="key-row horizontal">
                  <label>{selected?.keyType === 'number' ? 'Shift (1-25)' : 'Secret Key'}</label>
                  <input type={selected?.keyType === 'number' ? 'number' : 'text'} className="key-input" placeholder={selected?.keyType === 'number' ? 'e.g. 3' : 'Enter secret key…'} value={key} onChange={e => setKey(e.target.value)} min={1} max={25}/>
                  {selected?.generateKey && (
                    <button className="gen-key-btn small" onClick={handleGenKey}><RefreshCw size={13}/> Generate</button>
                  )}
                </div>
              )}
            </div>
          )}

          <button className="run-btn" onClick={handleRun} disabled={loading || isEncodeOnly || (!inputText && !file)}>
            {loading ? <Loader size={18} className="spin"/> : (mode === 'encode' ? <Lock size={18}/> : <Unlock size={18}/>)}
            {loading ? 'Processing…' : (mode === 'encode' ? 'Encode / Encrypt' : 'Decode / Decrypt')}
          </button>

          {error && <div className="info-box error"><AlertCircle size={16}/><span>{error}</span></div>}

          {result && (
            <div className="result-box">
              <div className="result-header">
                <span>Result</span>
                <div className="result-actions">
                  <button onClick={handleCopy} className="icon-btn">{copied ? <Check size={15}/> : <Copy size={15}/>}{copied ? 'Copied!' : 'Copy'}</button>
                  <button onClick={handleDownload} className="icon-btn"><Download size={15}/> Download</button>
                </div>
              </div>
              <pre className="result-text">{result}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
