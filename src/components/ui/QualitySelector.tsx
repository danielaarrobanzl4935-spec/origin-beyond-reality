'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/store';

export function QualitySelector() {
  const { quality, setQuality, reducedMotion } = useStore();
  const isOpenRef = useRef(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const qualities = [
    { value: 'low', label: 'Baixa', desc: 'Desempenho máximo' },
    { value: 'medium', label: 'Média', desc: 'Equilibrado' },
    { value: 'high', label: 'Alta', desc: 'Qualidade visual' },
    { value: 'ultra', label: 'Ultra', desc: 'Máxima qualidade' },
  ] as const;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        isOpenRef.current = false;
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = () => {
    isOpenRef.current = !isOpenRef.current;
  };

  const selectQuality = (q: 'low' | 'medium' | 'high' | 'ultra') => {
    setQuality(q);
    isOpenRef.current = false;
  };

  return (
    <div
      ref={dropdownRef}
      style={{
        position: 'fixed',
        bottom: '2rem',
        left: '2rem',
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
          border: '1px solid rgba(0, 255, 255, 0.3)',
          borderRadius: '4px',
          color: '#00ffff',
          fontSize: '0.75rem',
          fontWeight: 500,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.2s',
        }}
        whileHover={{ scale: 1.02, borderColor: '#00ffff' }}
        whileTap={{ scale: 0.98 }}
        className="magnetic"
        aria-label="Selecionar qualidade gráfica"
        aria-expanded={isOpenRef.current}
        aria-haspopup="listbox"
      >
        <span>Qualidade</span>
        <span style={{ opacity: 0.7 }}>{qualities.find(q => q.value === quality)?.label}</span>
        <motion.span
          animate={{ rotate: isOpenRef.current ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          style={{ display: 'block' }}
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
              left: 0,
              marginBottom: '0.5rem',
              background: 'rgba(0, 0, 0, 0.95)',
              border: '1px solid rgba(0, 255, 255, 0.3)',
              borderRadius: '4px',
              overflow: 'hidden',
              minWidth: '200px',
              backdropFilter: 'blur(10px)',
            }}
            role="listbox"
            aria-label="Opções de qualidade"
          >
            {qualities.map((q) => {
              const qValue = q.value as 'low' | 'medium' | 'high' | 'ultra';
              return (
              <motion.button
                key={q.value}
                onClick={() => selectQuality(qValue)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  width: '100%',
                  padding: '1rem',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  color: quality === qValue ? '#00ffff' : '#fff',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                whileHover={{ background: 'rgba(0, 255, 255, 0.1)', color: '#00ffff' }}
                role="option"
                aria-selected={quality === qValue}
                className="magnetic"
              >
                <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>{q.label}</span>
                <span style={{ fontSize: '0.65rem', opacity: 0.6, marginTop: '0.25rem' }}>{q.desc}</span>
                {quality === qValue && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    style={{ marginTop: '0.25rem', fontSize: '0.6rem', color: '#00ffff' }}
                  >
                    ✓ Selecionado
                  </motion.span>
                )}
              </motion.button>
              );
            })}

            <motion.div
              style={{
                padding: '1rem',
                borderTop: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#fff', fontSize: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => {
                    // This would need a setter in the store
                  }}
                  style={{
                    width: '16px',
                    height: '16px',
                    accentColor: '#00ffff',
                  }}
                />
                <span>Movimento reduzido</span>
              </label>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}