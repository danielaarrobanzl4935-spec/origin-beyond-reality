'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { useStore, chapterLabels, chapterOrder, Chapter } from '@/store';

export function ChapterIndicator() {
  const { currentChapter, progress, freeExploration } = useStore();
  const currentIndex = chapterOrder.indexOf(currentChapter);
  const prevChapterRef = useRef(currentChapter);

  useEffect(() => {
    if (prevChapterRef.current !== currentChapter) {
      prevChapterRef.current = currentChapter;
    }
  }, [currentChapter]);

  if (currentChapter === 'entry' || currentChapter === 'complete') return null;

  const getProgressForChapter = (chapter: Chapter) => {
    const idx = chapterOrder.indexOf(chapter);
    if (idx === -1) return 0;
    if (idx < currentIndex) return 1;
    if (idx === currentIndex) return progress;
    return 0;
  };

  return (
    <div
      style={{
        position: 'fixed',
        right: '2rem',
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        pointerEvents: 'none',
      }}
      aria-label="Progresso dos capítulos"
    >
      <AnimatePresence mode="popLayout">
        {chapterOrder
          .filter(c => c !== 'entry' && c !== 'complete')
          .map((chapter, i) => (
            <motion.div
              key={chapter}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              style={{
                display: 'flex',
                flexDirection: 'row-reverse',
                alignItems: 'center',
                gap: '1rem',
                pointerEvents: 'auto',
              }}
              onClick={() => {
                if (freeExploration) {
                  // scrollToChapter would be called here
                }
              }}
            >
              <motion.span
                style={{
                  fontFamily: 'Syne, sans-serif',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: i === currentIndex ? '#00ffff' : '#444',
                  whiteSpace: 'nowrap',
                  opacity: i <= currentIndex ? 1 : 0.3,
                  transition: 'all 0.3s',
                }}
              >
                {chapterLabels[chapter as keyof typeof chapterLabels]}
              </motion.span>

              <motion.div
                style={{
                  width: '60px',
                  height: '2px',
                  background: 'rgba(255,255,255,0.1)',
                  borderRadius: '1px',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <motion.div
                  style={{
                    width: `${getProgressForChapter(chapter) * 100}%`,
                    height: '100%',
                    background: i === currentIndex
                      ? 'linear-gradient(90deg, #00ffff, #ff6600)'
                      : i < currentIndex
                      ? 'linear-gradient(90deg, #00ffff, #00ffff)'
                      : 'transparent',
                    borderRadius: '1px',
                    transformOrigin: 'left center',
                  }}
                  animate={{ scaleX: getProgressForChapter(chapter) }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </motion.div>

              <motion.div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  background: i === currentIndex ? '#00ffff' : i < currentIndex ? '#00ffff' : 'rgba(255,255,255,0.1)',
                  border: i === currentIndex ? '2px solid #00ffff' : 'none',
                  boxShadow: i === currentIndex ? '0 0 20px #00ffff' : 'none',
                  transition: 'all 0.3s',
                }}
                animate={{
                  scale: i === currentIndex ? 1.5 : 1,
                  boxShadow: i === currentIndex ? '0 0 20px #00ffff' : 'none',
                }}
                transition={{ duration: 0.3 }}
              />
            </motion.div>
          ))}
      </AnimatePresence>
    </div>
  );
}