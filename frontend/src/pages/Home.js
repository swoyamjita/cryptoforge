import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Unlock, BookOpen, Zap, Key, Hash, Code2 } from 'lucide-react';
import { getAlgorithms } from '../utils/api';

const categoryColors = {
  symmetric: '#4f9cf9',
  asymmetric: '#a855f7',
  encoding: '#22c55e',
  hashing: '#f97316',
  classic: '#eab308',
};

const categoryIcons = {
  symmetric: Lock,
  asymmetric: Key,
  encoding: Code2,
  hashing: Hash,
  classic: Zap,
};

export default function Home() {
  const navigate = useNavigate();
  const [algos, setAlgos] = useState(null);

  useEffect(() => {
    getAlgorithms().then(setAlgos).catch(() => {});
  }, []);

  const totalAlgos = algos
    ? Object.values(algos).reduce((s, arr) => s + arr.length, 0)
    : 0;

  return (
    <div className="page home-page">
      {/* Hero */}
      <section className="hero">
        <div className="hero-badge">
          <Shield size={14} />
          <span>Cryptography Playground</span>
        </div>
        <h1 className="hero-title">
          <span>Encrypt. Encode.</span>
          <br />
          <span className="gradient-text">Understand.</span>
        </h1>
        <p className="hero-desc">
          A full-stack cryptography toolkit covering symmetric &amp; asymmetric encryption,
          classical ciphers, encoding schemes, and hash functions — all in one place.
        </p>
        <div className="hero-actions">
          <button className="btn-primary" onClick={() => navigate('/encode')}>
            <Lock size={16} /> Start Encoding
          </button>
          <button className="btn-secondary" onClick={() => navigate('/learn-encode')}>
            <BookOpen size={16} /> Learn First
          </button>
        </div>

        {/* Stats */}
        <div className="stats-row">
          <div className="stat">
            <span className="stat-num">{totalAlgos || '20+'}</span>
            <span className="stat-label">Algorithms</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-num">5</span>
            <span className="stat-label">Categories</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-num">∞</span>
            <span className="stat-label">Possibilities</span>
          </div>
        </div>
      </section>

      {/* Category cards */}
      <section className="categories-section">
        <h2 className="section-title">Explore by Category</h2>
        <div className="category-grid">
          {algos && Object.entries(algos).map(([cat, list]) => {
            const color = categoryColors[cat] || '#4f9cf9';
            const Icon = categoryIcons[cat] || Shield;
            return (
              <div
                key={cat}
                className="category-card"
                style={{ '--cat-color': color }}
                onClick={() => navigate('/encode')}
              >
                <div className="cat-icon-wrap">
                  <Icon size={22} />
                </div>
                <h3>{cat.charAt(0).toUpperCase() + cat.slice(1)}</h3>
                <p>{list.length} algorithm{list.length !== 1 ? 's' : ''}</p>
                <div className="cat-samples">
                  {list.slice(0, 3).map(a => (
                    <span key={a.id} className="tag">{a.name}</span>
                  ))}
                  {list.length > 3 && <span className="tag muted">+{list.length - 3}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature cards */}
      <section className="features-section">
        <h2 className="section-title">What You Can Do</h2>
        <div className="features-grid">
          {[
            { icon: Lock, title: 'Encode & Encrypt', desc: 'Transform text or files using any supported algorithm instantly.', action: () => navigate('/encode'), cta: 'Go Encode' },
            { icon: Unlock, title: 'Decode & Decrypt', desc: 'Reverse any supported encoding or decrypt with the right key.', action: () => navigate('/decode'), cta: 'Go Decode' },
            { icon: BookOpen, title: 'Learn Encoding', desc: 'Understand how each encoding technique works with examples.', action: () => navigate('/learn-encode'), cta: 'Learn More' },
            { icon: BookOpen, title: 'Learn Decoding', desc: 'Grasp decoding concepts and when to use each method.', action: () => navigate('/learn-decode'), cta: 'Learn More' },
          ].map(({ icon: Icon, title, desc, action, cta }) => (
            <div key={title} className="feature-card">
              <div className="feature-icon"><Icon size={20} /></div>
              <h3>{title}</h3>
              <p>{desc}</p>
              <button className="feature-link" onClick={action}>{cta} →</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
