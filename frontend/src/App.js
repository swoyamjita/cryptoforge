import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import EncoderDecoder from './pages/EncoderDecoder';
import LearnEncode from './pages/LearnEncode';
import LearnDecode from './pages/LearnDecode';
import './App.css';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/encode" element={<EncoderDecoder mode="encode" />} />
              <Route path="/decode" element={<EncoderDecoder mode="decode" />} />
              <Route path="/learn-encode" element={<LearnEncode />} />
              <Route path="/learn-decode" element={<LearnDecode />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ThemeProvider>
  );
}
