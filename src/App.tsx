'use client';

import { useEffect, useRef } from 'react';
import { SceneManager } from '@/components/core/SceneManager';
import { useStore } from '@/store';
import { motion } from 'framer-motion';

export default function App() {
  const { currentChapter, isLoading, setChapter, freeExploration, toggleChapterMenu } = useStore();
  const startBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        toggleChapterMenu();
      }
      if (e.key === 'f' || e.key === 'F') {
        // Toggle fullscreen would go here
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (currentChapter === 'entry' && !isLoading) {
          setChapter('awakening');
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [currentChapter, isLoading, toggleChapterMenu, setChapter]);

  const handleStart = () => {
    if (currentChapter === 'entry' && !isLoading) {
      setChapter('awakening');
    }
  };

  const chapterMessages: Record<string, string> = {
    entry: 'Tudo o que você conhece é apenas o começo.',
    awakening: 'Antes de existir uma resposta, existia uma pergunta.',
    ascension: 'Subindo... atravessando camadas da realidade.',
    universe: 'Bem-vindo ao cosmos. Explore os mundos.',
    blackhole: 'A gravidade tudo distorce. O tempo se curva.',
    beyond: 'Além do horizonte de eventos, uma nova realidade.',
    creation: 'Das partículas nascem mundos. Do caos, a ordem.',
    portal: 'O fim é apenas uma nova origem.',
    complete: 'A jornada termina. Ou recomeça?',
  };

  return (
    <>
      <SceneManager />

      {currentChapter === 'entry' && !isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1.5 }}
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            pointerEvents: 'none',
            fontFamily: 'Space Grotesk, sans-serif',
          }}
        >
          <motion.p
            style={{
              fontSize: 'clamp(1rem, 3vw, 1.5rem)',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.7)',
              marginBottom: '1rem',
              textAlign: 'center',
              maxWidth: '80%',
            }}
          >
            {chapterMessages.entry}
          </motion.p>

          <motion.button
            ref={startBtnRef}
            onClick={handleStart}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{
              padding: '1rem 3rem',
              background: 'linear-gradient(90deg, #00ffff, #0088ff)',
              border: 'none',
              borderRadius: '4px',
              color: '#000',
              fontSize: '0.85rem',
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              fontFamily: 'Space Grotesk, sans-serif',
              boxShadow: '0 0 40px rgba(0, 255, 255, 0.4), 0 0 80px rgba(0, 255, 255, 0.2)',
              transition: 'all 0.2s',
            }}
            className="magnetic"
            aria-label="Iniciar experiência"
          >
            Iniciar Experiência
          </motion.button>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ delay: 2, duration: 2, repeat: Infinity }}
            style={{
              marginTop: '2rem',
              fontSize: '0.7rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.4)',
            }}
          >
            Pressione ESPAÇO ou clique para começar
          </motion.p>
        </motion.div>
      )}

      {currentChapter === 'complete' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5 }}
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            pointerEvents: 'auto',
            fontFamily: 'Space Grotesk, sans-serif',
            background: 'radial-gradient(ellipse at center, rgba(10, 10, 30, 0.9), rgba(0, 0, 0, 0.95))',
          }}
        >
          <motion.h1
            style={{
              fontFamily: 'Syne, sans-serif',
              fontSize: 'clamp(2rem, 6vw, 4rem)',
              fontWeight: 800,
              letterSpacing: '0.1em',
              background: 'linear-gradient(90deg, #00ffff, #ff6600, #00ffff)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              backgroundSize: '200% 100%',
              marginBottom: '1rem',
              textAlign: 'center',
            }}
            animate={{ backgroundPositionX: ['0%', '100%', '0%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          >
            ORIGIN
          </motion.h1>

          <motion.p
            style={{
              fontSize: 'clamp(1rem, 3vw, 1.5rem)',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#ff6600',
              marginBottom: '2rem',
              textAlign: 'center',
              maxWidth: '80%',
            }}
          >
            {chapterMessages.complete}
          </motion.p>

          <motion.p
            style={{
              fontSize: '1rem',
              color: 'rgba(255,255,255,0.6)',
              marginBottom: '3rem',
              textAlign: 'center',
              maxWidth: '60%',
            }}
          >
            A jornada pelo desconhecido chegou ao seu fim.
            Mas toda origem carrega em si a semente de um novo começo.
          </motion.p>

          <motion.div
            style={{
              display: 'flex',
              gap: '1.5rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <motion.button
              onClick={() => setChapter('entry')}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                padding: '1rem 2.5rem',
                background: 'linear-gradient(90deg, #00ffff, #0088ff)',
                border: 'none',
                borderRadius: '4px',
                color: '#000',
                fontSize: '0.85rem',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                fontFamily: 'Space Grotesk, sans-serif',
                boxShadow: '0 0 40px rgba(0, 255, 255, 0.4)',
              }}
              className="magnetic"
            >
              Recomeçar Jornada
            </motion.button>

            <motion.button
              onClick={() => {
                // Toggle free exploration would be handled by store
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                padding: '1rem 2.5rem',
                background: 'transparent',
                border: '1px solid rgba(255, 102, 0, 0.5)',
                borderRadius: '4px',
                color: '#ff6600',
                fontSize: '0.85rem',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                fontFamily: 'Space Grotesk, sans-serif',
                transition: 'all 0.2s',
              }}
              className="magnetic"
            >
              Explorar Livremente
            </motion.button>
          </motion.div>
        </motion.div>
      )}

      <motion.div
        style={{
          position: 'fixed',
          top: '2rem',
          left: '2rem',
          zIndex: 1000,
          fontFamily: 'Syne, sans-serif',
          fontSize: '1.5rem',
          fontWeight: 700,
          letterSpacing: '0.1em',
          background: 'linear-gradient(90deg, #00ffff, #ff6600)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          pointerEvents: 'none',
          opacity: currentChapter === 'entry' || currentChapter === 'complete' ? 0 : 1,
          transition: 'opacity 0.5s',
        }}
      >
        ORIGIN
      </motion.div>

      <motion.div
        style={{
          position: 'fixed',
          top: '2rem',
          right: '2rem',
          zIndex: 1000,
          display: 'flex',
          gap: '0.5rem',
          pointerEvents: 'auto',
        }}
      >
        <motion.button
          onClick={toggleChapterMenu}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          style={{
            width: '44px',
            height: '44px',
            border: '1px solid rgba(0, 255, 255, 0.3)',
            background: 'rgba(0, 0, 0, 0.8)',
            borderRadius: '8px',
            color: '#00ffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(10px)',
            fontSize: '1.2rem',
          }}
          className="magnetic"
          aria-label="Menu de capítulos"
        >
          ≡
        </motion.button>
      </motion.div>

      <div
        style={{
          position: 'fixed',
          bottom: '2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          display: 'flex',
          gap: '0.5rem',
          pointerEvents: 'none',
        }}
        aria-label="Controles de navegação"
      >
        <span style={{
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: '0.65rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: 'rgba(255,255,255,0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          [M] Capítulos
          <span style={{ color: '#00ffff' }}>·</span>
          [F] Tela Cheia
          <span style={{ color: '#00ffff' }}>·</span>
          [ESPAÇO] Avançar
        </span>
      </div>
    </>
  );
}