'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, chapterLabels, chapterOrder } from '@/store';

export function ChapterMenu() {
  const { showChapterMenu, toggleChapterMenu, currentChapter, freeExploration, setChapter } = useStore();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        toggleChapterMenu();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toggleChapterMenu]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        toggleChapterMenu();
      }
    };

    if (showChapterMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showChapterMenu, toggleChapterMenu]);

  const chapters = chapterOrder.filter(c => c !== 'entry' && c !== 'complete');

  return (
    <AnimatePresence>
      {showChapterMenu && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0, 0, 0, 0.9)',
            backdropFilter: 'blur(20px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de capítulos"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            style={{
              width: '90%',
              maxWidth: '500px',
              background: 'linear-gradient(135deg, rgba(10, 10, 30, 0.95), rgba(0, 0, 0, 0.95))',
              border: '1px solid rgba(0, 255, 255, 0.2)',
              borderRadius: '12px',
              overflow: 'hidden',
              fontFamily: 'Space Grotesk, sans-serif',
            }}
          >
            <motion.div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.5rem 2rem',
                borderBottom: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <h2 style={{
                fontFamily: 'Syne, sans-serif',
                fontSize: '1.5rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                background: 'linear-gradient(90deg, #00ffff, #ff6600)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                Capítulos
              </h2>
              <motion.button
                onClick={toggleChapterMenu}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                style={{
                  width: '32px',
                  height: '32px',
                  border: 'none',
                  background: 'transparent',
                  color: '#fff',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  transition: 'background 0.2s',
                }}
                className="magnetic"
                aria-label="Fechar menu"
              >
                ×
              </motion.button>
            </motion.div>

            <motion.div
              style={{
                maxHeight: '60vh',
                overflowY: 'auto',
                padding: '1rem',
              }}
            >
              {chapters.map((chapter, i) => {
                const isCurrent = chapter === currentChapter;
                const isUnlocked = freeExploration || chapterOrder.indexOf(chapter) <= chapterOrder.indexOf(currentChapter);
                return (
                  <motion.button
                    key={chapter}
                    onClick={() => {
                      if (isUnlocked) {
                        setChapter(chapter);
                        toggleChapterMenu();
                      }
                    }}
                    disabled={!isUnlocked}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      padding: '1rem 1.5rem',
                      margin: '0.5rem 0',
                      background: isCurrent
                        ? 'rgba(0, 255, 255, 0.1)'
                        : 'rgba(255,255,255,0.02)',
                      border: isCurrent
                        ? '1px solid rgba(0, 255, 255, 0.3)'
                        : '1px solid rgba(255,255,255,0.05)',
                      borderRadius: '8px',
                      color: isUnlocked ? '#fff' : 'rgba(255,255,255,0.3)',
                      textAlign: 'left',
                      cursor: isUnlocked ? 'pointer' : 'not-allowed',
                      transition: 'all 0.2s',
                      opacity: isUnlocked ? 1 : 0.5,
                    }}
                    whileHover={isUnlocked ? { background: 'rgba(0, 255, 255, 0.15)', x: 4 } : {}}
                    whileTap={isUnlocked ? { scale: 0.98 } : {}}
                    className={isUnlocked ? 'magnetic' : ''}
                    aria-current={isCurrent ? 'true' : 'false'}
                    aria-disabled={!isUnlocked}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <span style={{
                        fontFamily: 'Syne, sans-serif',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: isCurrent ? '#00ffff' : isUnlocked ? '#888' : '#444',
                      }}>
                        {chapterLabels[chapter as keyof typeof chapterLabels]}
                      </span>
                      <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        color: isCurrent ? '#00ffff' : isUnlocked ? '#fff' : '#555',
                      }}>
                        {getChapterTitle(chapter)}
                      </span>
                    </div>

                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: isCurrent ? 1 : 0 }}
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: isCurrent ? '#00ffff' : 'transparent',
                        border: isCurrent ? 'none' : '1px solid rgba(255,255,255,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#000',
                        fontSize: '0.7rem',
                        fontWeight: 'bold',
                      }}
                    >
                      ✓
                    </motion.div>
                  </motion.button>
                );
              })}

              <motion.div
                style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  background: 'rgba(255, 102, 0, 0.1)',
                  border: '1px solid rgba(255, 102, 0, 0.2)',
                  borderRadius: '8px',
                  color: '#ff6600',
                  fontSize: '0.75rem',
                  textAlign: 'center',
                }}
              >
                {freeExploration ? (
                  '✓ Modo de exploração livre ativo — todos os capítulos desbloqueados'
                ) : (
                  'Complete a jornada para desbloquear o modo de exploração livre'
                )}
              </motion.div>
            </motion.div>

            <motion.div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '1rem',
                padding: '1.5rem 2rem',
                borderTop: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <motion.button
                onClick={() => toggleChapterMenu()}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  padding: '0.75rem 2rem',
                  background: 'transparent',
                  border: '1px solid rgba(0, 255, 255, 0.3)',
                  borderRadius: '4px',
                  color: '#00ffff',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                className="magnetic"
              >
                Continuar
              </motion.button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function getChapterTitle(chapter: string): string {
  const titles: Record<string, string> = {
    awakening: 'O Despertar',
    ascension: 'A Ascensão',
    universe: 'O Universo',
    blackhole: 'O Buraco Negro',
    beyond: 'Além da Realidade',
    creation: 'A Criação',
    portal: 'O Portal',
  };
  return titles[chapter] || chapter;
}