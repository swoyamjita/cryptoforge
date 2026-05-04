import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import {
  Home, BookOpen, Unlock, Sun, Moon, Shield, ChevronRight
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/encode', label: 'Encode', icon: Shield },
  { path: '/decode', label: 'Decode', icon: Unlock },
  { path: '/learn-encode', label: 'Learn to Encode', icon: BookOpen },
  { path: '/learn-decode', label: 'Learn to Decode', icon: BookOpen },
];

export default function Sidebar() {
  const { isDark, toggle } = useTheme();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Shield size={22} />
        </div>
        <span className="logo-text">CryptoForge</span>
      </div>

      <nav className="sidebar-nav">
        <p className="nav-label">Navigation</p>
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
            <ChevronRight size={14} className="nav-arrow" />
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="theme-info">
          <span>{isDark ? 'Dark' : 'Light'} Mode</span>
        </div>
        <button className="theme-toggle" onClick={toggle} aria-label="Toggle theme">
          <div className={`toggle-track ${isDark ? 'dark' : ''}`}>
            <div className="toggle-thumb">
              {isDark ? <Moon size={12} /> : <Sun size={12} />}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
