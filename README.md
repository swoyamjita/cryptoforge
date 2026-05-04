# 🔐 CryptoForge

A full-stack cryptography playground built with **React** + **Python (FastAPI)**. Encode, encrypt, decode, and decrypt using 20+ algorithms — all in a polished, dark/light-mode web app.

---

## ✨ Features

- **20+ algorithms** across 5 categories:
  - 🔒 Symmetric: AES-256, Triple DES, Fernet
  - 🔑 Asymmetric: RSA-2048
  - 📜 Classical: Caesar, Vigenère, Atbash, ROT13, Morse Code
  - 💻 Encoding: Base64, Base32, Base85, Hex, Binary, Octal, URL, HTML Entities, ASCII, Unicode
  - #️⃣ Hashing: MD5, SHA-1, SHA-256, SHA-512, SHA3-256, SHA3-512, BLAKE2b, BLAKE2s

- **Text & File input** — paste text or drag-and-drop files
- **Key generation** — auto-generate keys for AES, Fernet, RSA
- **Learn pages** — detailed explanations for every algorithm
- **Dark / Light mode** — toggle in the sidebar
- **MongoDB-ready** — pluggable history/storage layer
- **Responsive** — works on desktop and tablet

---

## 🚀 Quick Start

### Backend (Python / FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`

### Frontend (React)

```bash
cd frontend
npm install
npm start
```

App will open at `http://localhost:3000`.

---

## 📁 Project Structure

```
cryptoforge/
├── backend/
│   ├── main.py              # FastAPI app with all encode/decode endpoints
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Sidebar.js   # Global navigation sidebar
    │   ├── context/
    │   │   └── ThemeContext.js  # Dark/light mode state
    │   ├── pages/
    │   │   ├── Home.js          # Landing page
    │   │   ├── EncoderDecoder.js # Encode & Decode workspace
    │   │   ├── LearnEncode.js   # Learn to Encode reference
    │   │   └── LearnDecode.js   # Learn to Decode reference
    │   ├── utils/
    │   │   └── api.js           # API client functions
    │   ├── App.js
    │   └── App.css              # Complete design system
    └── package.json
```

---

## 🔌 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/algorithms` | List all supported algorithms |
| POST | `/encode` | Encode/encrypt text |
| POST | `/decode` | Decode/decrypt text |
| POST | `/generate-key/{algorithm}` | Generate a key for an algorithm |
| POST | `/encode-file` | Encode an uploaded file |

### Example: Encode with AES

```bash
curl -X POST http://localhost:8000/encode \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello World", "algorithm": "aes", "key": "mysecretkey"}'
```

---

## 🗄️ MongoDB Integration (Optional)

To persist encode/decode history, add a MongoDB URI to your environment and connect in `main.py`:

```python
from motor.motor_asyncio import AsyncIOMotorClient

client = AsyncIOMotorClient(os.environ["MONGO_URI"])
db = client.cryptoforge

# Save history
await db.history.insert_one({
    "algorithm": req.algorithm,
    "operation": "encode",
    "timestamp": datetime.utcnow(),
    # never store plaintext or keys in production!
})
```

---

## 🛡️ Security Notes

- AES uses CBC mode with a random IV per operation — safe for demo use.
- For production, prefer GCM mode (authenticated encryption).
- **Never store private keys or plaintext** in databases.
- Hash functions (MD5, SHA-*) are **one-way** and cannot be reversed.
- RSA-OAEP with SHA-256 is used (more secure than PKCS1v1.5).

---

## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router, react-dropzone |
| Styling | Custom CSS design system (no UI lib) |
| Backend | Python 3.10+, FastAPI, Uvicorn |
| Crypto | `cryptography` library (Rust-backed) |
| Database | MongoDB (via Motor async driver) |
| Fonts | Syne + Space Mono (Google Fonts) |
