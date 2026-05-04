from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
import base64
import hashlib
import hmac
import json
import urllib.parse
import binascii
import codecs
import html
import math
import os

# Crypto imports
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.asymmetric import rsa, padding as asym_padding
from cryptography.hazmat.primitives import serialization, hashes, padding as sym_padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend

app = FastAPI(title="CryptoForge API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── In-memory RSA key store (demo; use MongoDB for persistence) ───
rsa_keys = {}

class EncodeRequest(BaseModel):
    text: str
    algorithm: str
    key: Optional[str] = None
    extra: Optional[dict] = None

class DecodeRequest(BaseModel):
    text: str
    algorithm: str
    key: Optional[str] = None
    extra: Optional[dict] = None

# ─── Symmetric helpers ─────────────────────────────────────────────

def pad_key(key: str, length: int) -> bytes:
    k = key.encode()
    return (k * (length // len(k) + 1))[:length]

def aes_encrypt(text: str, key: str) -> str:
    k = pad_key(key, 32)
    iv = os.urandom(16)
    cipher = Cipher(algorithms.AES(k), modes.CBC(iv), backend=default_backend())
    enc = cipher.encryptor()
    padder = sym_padding.PKCS7(128).padder()
    padded = padder.update(text.encode()) + padder.finalize()
    ct = enc.update(padded) + enc.finalize()
    return base64.b64encode(iv + ct).decode()

def aes_decrypt(text: str, key: str) -> str:
    k = pad_key(key, 32)
    raw = base64.b64decode(text)
    iv, ct = raw[:16], raw[16:]
    cipher = Cipher(algorithms.AES(k), modes.CBC(iv), backend=default_backend())
    dec = cipher.decryptor()
    padded = dec.update(ct) + dec.finalize()
    unpadder = sym_padding.PKCS7(128).unpadder()
    return (unpadder.update(padded) + unpadder.finalize()).decode()

def des3_encrypt(text: str, key: str) -> str:
    k = pad_key(key, 24)
    iv = os.urandom(8)
    cipher = Cipher(algorithms.TripleDES(k), modes.CBC(iv), backend=default_backend())
    enc = cipher.encryptor()
    padder = sym_padding.PKCS7(64).padder()
    padded = padder.update(text.encode()) + padder.finalize()
    ct = enc.update(padded) + enc.finalize()
    return base64.b64encode(iv + ct).decode()

def des3_decrypt(text: str, key: str) -> str:
    k = pad_key(key, 24)
    raw = base64.b64decode(text)
    iv, ct = raw[:8], raw[8:]
    cipher = Cipher(algorithms.TripleDES(k), modes.CBC(iv), backend=default_backend())
    dec = cipher.decryptor()
    padded = dec.update(ct) + dec.finalize()
    unpadder = sym_padding.PKCS7(64).unpadder()
    return (unpadder.update(padded) + unpadder.finalize()).decode()

# ─── Classic ciphers ──────────────────────────────────────────────

def caesar_encrypt(text: str, shift: int) -> str:
    result = []
    for c in text:
        if c.isalpha():
            base = ord('A') if c.isupper() else ord('a')
            result.append(chr((ord(c) - base + shift) % 26 + base))
        else:
            result.append(c)
    return ''.join(result)

def caesar_decrypt(text: str, shift: int) -> str:
    return caesar_encrypt(text, -shift)

def vigenere_encrypt(text: str, key: str) -> str:
    key = key.upper()
    result, ki = [], 0
    for c in text:
        if c.isalpha():
            shift = ord(key[ki % len(key)]) - ord('A')
            base = ord('A') if c.isupper() else ord('a')
            result.append(chr((ord(c) - base + shift) % 26 + base))
            ki += 1
        else:
            result.append(c)
    return ''.join(result)

def vigenere_decrypt(text: str, key: str) -> str:
    key = key.upper()
    result, ki = [], 0
    for c in text:
        if c.isalpha():
            shift = ord(key[ki % len(key)]) - ord('A')
            base = ord('A') if c.isupper() else ord('a')
            result.append(chr((ord(c) - base - shift) % 26 + base))
            ki += 1
        else:
            result.append(c)
    return ''.join(result)

ATBASH = str.maketrans(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    'ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfedcba'
)

def rot13(text: str) -> str:
    return codecs.encode(text, 'rot_13')

MORSE = {
    'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....','I':'..','J':'.---',
    'K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-',
    'U':'..-','V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..',
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',
    ' ':'/'
}
MORSE_REV = {v: k for k, v in MORSE.items()}

def morse_encode(text: str) -> str:
    return ' '.join(MORSE.get(c.upper(), '?') for c in text)

def morse_decode(text: str) -> str:
    return ''.join(MORSE_REV.get(w, '?') for w in text.split(' '))

# ─── Hashing ──────────────────────────────────────────────────────

HASH_ALGOS = {
    'md5': hashlib.md5,
    'sha1': hashlib.sha1,
    'sha256': hashlib.sha256,
    'sha512': hashlib.sha512,
    'sha3_256': hashlib.sha3_256,
    'sha3_512': hashlib.sha3_512,
    'blake2b': hashlib.blake2b,
    'blake2s': hashlib.blake2s,
}

# ─── Encoding (not encryption) ───────────────────────────────────

def base32_encode(text: str) -> str:
    return base64.b32encode(text.encode()).decode()

def base32_decode(text: str) -> str:
    return base64.b32decode(text).decode()

def base85_encode(text: str) -> str:
    return base64.b85encode(text.encode()).decode()

def base85_decode(text: str) -> str:
    return base64.b85decode(text).decode()

def hex_encode(text: str) -> str:
    return text.encode().hex()

def hex_decode(text: str) -> str:
    return bytes.fromhex(text).decode()

def binary_encode(text: str) -> str:
    return ' '.join(format(ord(c), '08b') for c in text)

def binary_decode(text: str) -> str:
    return ''.join(chr(int(b, 2)) for b in text.split())

def octal_encode(text: str) -> str:
    return ' '.join(oct(ord(c))[2:] for c in text)

def octal_decode(text: str) -> str:
    return ''.join(chr(int(o, 8)) for o in text.split())

def unicode_encode(text: str) -> str:
    return ' '.join(f'U+{ord(c):04X}' for c in text)

def url_encode(text: str) -> str:
    return urllib.parse.quote(text)

def url_decode(text: str) -> str:
    return urllib.parse.unquote(text)

def html_encode(text: str) -> str:
    return html.escape(text)

def html_decode(text: str) -> str:
    return html.unescape(text)

def ascii_encode(text: str) -> str:
    return ' '.join(str(ord(c)) for c in text)

def ascii_decode(text: str) -> str:
    return ''.join(chr(int(n)) for n in text.split())

# ─── RSA key gen/encrypt/decrypt ─────────────────────────────────

def rsa_generate_keys() -> dict:
    priv = rsa.generate_private_key(public_exponent=65537, key_size=2048, backend=default_backend())
    pub = priv.public_key()
    priv_pem = priv.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption()).decode()
    pub_pem = pub.public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
    return {"private_key": priv_pem, "public_key": pub_pem}

def rsa_encrypt_text(text: str, public_key_pem: str) -> str:
    pub = serialization.load_pem_public_key(public_key_pem.encode(), backend=default_backend())
    ct = pub.encrypt(text.encode(), asym_padding.OAEP(mgf=asym_padding.MGF1(algorithm=hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    return base64.b64encode(ct).decode()

def rsa_decrypt_text(text: str, private_key_pem: str) -> str:
    priv = serialization.load_pem_private_key(private_key_pem.encode(), password=None, backend=default_backend())
    pt = priv.decrypt(base64.b64decode(text), asym_padding.OAEP(mgf=asym_padding.MGF1(algorithm=hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    return pt.decode()

def fernet_generate_key() -> str:
    return Fernet.generate_key().decode()

def fernet_encrypt(text: str, key: str) -> str:
    f = Fernet(key.encode())
    return f.encrypt(text.encode()).decode()

def fernet_decrypt(text: str, key: str) -> str:
    f = Fernet(key.encode())
    return f.decrypt(text.encode()).decode()

# ─── Routes ───────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "CryptoForge API running"}

@app.get("/algorithms")
def get_algorithms():
    return {
        "symmetric": [
            {"id": "aes", "name": "AES-256", "needsKey": True, "category": "symmetric", "description": "Advanced Encryption Standard, 256-bit key"},
            {"id": "3des", "name": "Triple DES", "needsKey": True, "category": "symmetric", "description": "Triple Data Encryption Standard"},
            {"id": "fernet", "name": "Fernet (AES-128)", "needsKey": True, "generateKey": True, "category": "symmetric", "description": "Symmetric authenticated encryption"},
            {"id": "caesar", "name": "Caesar Cipher", "needsKey": True, "keyType": "number", "category": "classic", "description": "Simple shift cipher, key = shift (1-25)"},
            {"id": "vigenere", "name": "Vigenère Cipher", "needsKey": True, "category": "classic", "description": "Polyalphabetic substitution cipher"},
            {"id": "atbash", "name": "Atbash Cipher", "needsKey": False, "category": "classic", "description": "Mirror of the alphabet"},
            {"id": "rot13", "name": "ROT13", "needsKey": False, "category": "classic", "description": "Rotates letters by 13 positions"},
            {"id": "morse", "name": "Morse Code", "needsKey": False, "category": "classic", "description": "Dots and dashes encoding"},
        ],
        "asymmetric": [
            {"id": "rsa", "name": "RSA-2048", "needsKey": True, "generateKey": True, "category": "asymmetric", "description": "RSA public-key encryption, 2048-bit"},
        ],
        "encoding": [
            {"id": "base64", "name": "Base64", "needsKey": False, "category": "encoding", "description": "Standard Base64 encoding"},
            {"id": "base32", "name": "Base32", "needsKey": False, "category": "encoding", "description": "Base32 encoding"},
            {"id": "base85", "name": "Base85", "needsKey": False, "category": "encoding", "description": "Base85 / Ascii85 encoding"},
            {"id": "hex", "name": "Hexadecimal", "needsKey": False, "category": "encoding", "description": "Hex encoding"},
            {"id": "binary", "name": "Binary", "needsKey": False, "category": "encoding", "description": "Binary (0/1) encoding"},
            {"id": "octal", "name": "Octal", "needsKey": False, "category": "encoding", "description": "Octal number encoding"},
            {"id": "unicode", "name": "Unicode Points", "needsKey": False, "category": "encoding", "encodeOnly": True, "description": "Unicode code point notation"},
            {"id": "url", "name": "URL Encoding", "needsKey": False, "category": "encoding", "description": "Percent-encoding for URLs"},
            {"id": "html", "name": "HTML Entities", "needsKey": False, "category": "encoding", "description": "HTML entity encoding"},
            {"id": "ascii", "name": "ASCII Decimal", "needsKey": False, "category": "encoding", "description": "ASCII decimal values"},
        ],
        "hashing": [
            {"id": "md5", "name": "MD5", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "128-bit hash (not secure, demo only)"},
            {"id": "sha1", "name": "SHA-1", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "160-bit hash"},
            {"id": "sha256", "name": "SHA-256", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "256-bit secure hash"},
            {"id": "sha512", "name": "SHA-512", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "512-bit secure hash"},
            {"id": "sha3_256", "name": "SHA3-256", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "SHA-3 family, 256-bit"},
            {"id": "sha3_512", "name": "SHA3-512", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "SHA-3 family, 512-bit"},
            {"id": "blake2b", "name": "BLAKE2b", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "Fast cryptographic hash"},
            {"id": "blake2s", "name": "BLAKE2s", "needsKey": False, "category": "hash", "encodeOnly": True, "description": "Fast cryptographic hash (32-bit)"},
        ]
    }

@app.post("/encode")
def encode(req: EncodeRequest):
    try:
        alg = req.algorithm
        text = req.text
        key = req.key or ""

        if alg == "base64":
            result = base64.b64encode(text.encode()).decode()
        elif alg == "base32":
            result = base32_encode(text)
        elif alg == "base85":
            result = base85_encode(text)
        elif alg == "hex":
            result = hex_encode(text)
        elif alg == "binary":
            result = binary_encode(text)
        elif alg == "octal":
            result = octal_encode(text)
        elif alg == "unicode":
            result = unicode_encode(text)
        elif alg == "url":
            result = url_encode(text)
        elif alg == "html":
            result = html_encode(text)
        elif alg == "ascii":
            result = ascii_encode(text)
        elif alg == "caesar":
            shift = int(key) if key.isdigit() else 3
            result = caesar_encrypt(text, shift)
        elif alg == "vigenere":
            if not key:
                raise HTTPException(400, "Vigenère requires a key")
            result = vigenere_encrypt(text, key)
        elif alg == "atbash":
            result = text.translate(ATBASH)
        elif alg == "rot13":
            result = rot13(text)
        elif alg == "morse":
            result = morse_encode(text)
        elif alg == "aes":
            if not key:
                raise HTTPException(400, "AES requires a key")
            result = aes_encrypt(text, key)
        elif alg == "3des":
            if not key:
                raise HTTPException(400, "3DES requires a key")
            result = des3_encrypt(text, key)
        elif alg == "fernet":
            if not key:
                raise HTTPException(400, "Fernet requires a key")
            result = fernet_encrypt(text, key)
        elif alg == "rsa":
            if not key:
                raise HTTPException(400, "RSA requires a public key")
            result = rsa_encrypt_text(text, key)
        elif alg in HASH_ALGOS:
            result = HASH_ALGOS[alg](text.encode()).hexdigest()
        else:
            raise HTTPException(400, f"Unknown algorithm: {alg}")

        return {"result": result, "algorithm": alg, "operation": "encode"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))

@app.post("/decode")
def decode(req: DecodeRequest):
    try:
        alg = req.algorithm
        text = req.text
        key = req.key or ""

        if alg == "base64":
            result = base64.b64decode(text).decode()
        elif alg == "base32":
            result = base32_decode(text)
        elif alg == "base85":
            result = base85_decode(text)
        elif alg == "hex":
            result = hex_decode(text)
        elif alg == "binary":
            result = binary_decode(text)
        elif alg == "octal":
            result = octal_decode(text)
        elif alg == "url":
            result = url_decode(text)
        elif alg == "html":
            result = html_decode(text)
        elif alg == "ascii":
            result = ascii_decode(text)
        elif alg == "caesar":
            shift = int(key) if key.isdigit() else 3
            result = caesar_decrypt(text, shift)
        elif alg == "vigenere":
            if not key:
                raise HTTPException(400, "Vigenère requires a key")
            result = vigenere_decrypt(text, key)
        elif alg == "atbash":
            result = text.translate(ATBASH)
        elif alg == "rot13":
            result = rot13(text)
        elif alg == "morse":
            result = morse_decode(text)
        elif alg == "aes":
            if not key:
                raise HTTPException(400, "AES requires a key")
            result = aes_decrypt(text, key)
        elif alg == "3des":
            if not key:
                raise HTTPException(400, "3DES requires a key")
            result = des3_decrypt(text, key)
        elif alg == "fernet":
            if not key:
                raise HTTPException(400, "Fernet requires a key")
            result = fernet_decrypt(text, key)
        elif alg == "rsa":
            if not key:
                raise HTTPException(400, "RSA requires a private key")
            result = rsa_decrypt_text(text, key)
        elif alg in HASH_ALGOS:
            raise HTTPException(400, "Hash functions are one-way and cannot be decoded")
        else:
            raise HTTPException(400, f"Unknown algorithm: {alg}")

        return {"result": result, "algorithm": alg, "operation": "decode"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))

@app.post("/generate-key/{algorithm}")
def generate_key(algorithm: str):
    if algorithm == "fernet":
        return {"key": fernet_generate_key(), "type": "symmetric"}
    elif algorithm == "rsa":
        keys = rsa_generate_keys()
        return {"public_key": keys["public_key"], "private_key": keys["private_key"], "type": "asymmetric"}
    elif algorithm == "aes":
        return {"key": base64.b64encode(os.urandom(32)).decode()[:32], "type": "symmetric"}
    elif algorithm == "3des":
        return {"key": base64.b64encode(os.urandom(24)).decode()[:24], "type": "symmetric"}
    else:
        raise HTTPException(400, f"No key generation for {algorithm}")

@app.post("/encode-file")
async def encode_file(file: UploadFile = File(...), algorithm: str = "base64"):
    content = await file.read()
    if algorithm == "base64":
        result = base64.b64encode(content).decode()
    elif algorithm == "hex":
        result = content.hex()
    elif algorithm == "binary":
        result = ' '.join(format(b, '08b') for b in content)
    else:
        raise HTTPException(400, "File encoding supports: base64, hex, binary")
    return {"result": result, "filename": file.filename, "algorithm": algorithm}
