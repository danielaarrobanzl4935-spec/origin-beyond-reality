'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, useAudioStore } from '@/store';

export function AudioController() {
  const { enabled, volume, muted, toggleEnabled, setVolume, toggleMute } = useAudioStore();
  const isOpenRef = useRef(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.loop = true;
    audioRef.current.volume = muted ? 0 : volume;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        isOpenRef.current = false;
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
      if (enabled && !muted) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    }
  }, [enabled, volume, muted]);

  const toggleDropdown = () => {
    isOpenRef.current = !isOpenRef.current;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
  };

  return (
    <div
      ref={dropdownRef}
      style={{
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        zIndex: 1000,
        fontFamily: 'Space Grotesk, sans-serif',
      }}
    >
      <motion.button
        onClick={toggleDropdown}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.75rem 1rem',
          background: 'rgba(0, 0, 0, 0.8)',
          border: `1px solid ${enabled ? 'rgba(0, 255, 255, 0.3)' : 'rgba(255, 102, 0, 0.3)'}`,
          borderRadius: '4px',
          color: enabled ? '#00ffff' : '#ff6600',
          fontSize: '0.75rem',
          fontWeight: 500,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.2s',
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="magnetic"
        aria-label={enabled ? 'Desativar áudio' : 'Ativar áudio'}
        aria-expanded={isOpenRef.current}
        aria-haspopup="listbox"
      >
        <span>{enabled ? '🔊 Áudio Ativo' : '🔇 Áudio Desativado'}</span>
        <motion.span
          animate={{ rotate: isOpenRef.current ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          ▼
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpenRef.current && (
          <motion.div
            initial={{ opacity: 0, y: -10, scaleY: 0.8 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -10, scaleY: 0.8 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'absolute',
              bottom: '100%',
              right: 0,
              marginBottom: '0.5rem',
              background: 'rgba(0, 0, 0, 0.95)',
              border: '1px solid rgba(0, 255, 255, 0.3)',
              borderRadius: '4px',
              overflow: 'hidden',
              minWidth: '240px',
              backdropFilter: 'blur(10px)',
            }}
            role="listbox"
            aria-label="Controles de áudio"
          >
            <motion.div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', color: '#fff', fontSize: '0.8rem' }}>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => toggleEnabled()}
                  style={{ width: '18px', height: '18px', accentColor: '#00ffff' }}
                />
                <span>{enabled ? 'Ativar trilha sonora' : 'Desativar trilha sonora'}</span>
              </label>
            </motion.div>

            <motion.div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', color: '#fff', fontSize: '0.8rem' }}>
                <input
                  type="checkbox"
                  checked={muted}
                  onChange={(e) => toggleMute()}
                  style={{ width: '18px', height: '18px', accentColor: '#ff6600' }}
                />
                <span>{muted ? 'Silenciado' : 'Com som'}</span>
              </label>
            </motion.div>

            <motion.div style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#fff', fontSize: '0.75rem' }}>
                <span style={{ minWidth: '40px' }}>Volume</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={handleVolumeChange}
                  style={{
                    flex: 1,
                    accentColor: '#00ffff',
                    cursor: 'pointer',
                  }}
                  aria-label="Volume"
                />
                <span style={{ minWidth: '35px', textAlign: 'right' }}>{Math.round(volume * 100)}%</span>
              </div>
            </motion.div>

            <motion.div style={{ padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.65rem', opacity: 0.5, color: '#fff' }}>
              Trilha sonora procedural • Espaço profundo
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}