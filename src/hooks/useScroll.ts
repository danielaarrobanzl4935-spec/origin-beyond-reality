import { useEffect, useRef, useState, useCallback } from 'react';
import { useStore } from '@/store';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useScrollSystem() {
  const lenisRef = useRef<Lenis | null>(null);
  const scrollProgressRef = useRef(0);
  const { setProgress, currentChapter, setChapter } = useStore();
  const [isInitialized, setIsInitialized] = useState(false);
  const chapterRefs = useRef<Map<string, HTMLElement>>(new Map());

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.5,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 2,
    });

    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  const registerChapter = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      chapterRefs.current.set(id, element);
    } else {
      chapterRefs.current.delete(id);
    }
  }, []);

  const scrollToChapter = useCallback((chapterId: string) => {
    const element = chapterRefs.current.get(chapterId);
    if (element && lenisRef.current) {
      lenisRef.current.scrollTo(element, {
        duration: 2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    }
  }, []);

  const updateScrollProgress = useCallback(() => {
    if (!lenisRef.current) return;

    const { scroll, limit } = lenisRef.current;
    const progress = limit > 0 ? scroll / limit : 0;
    scrollProgressRef.current = progress;
    setProgress(progress);
  }, [setProgress]);

  useEffect(() => {
    if (!lenisRef.current) return;

    const checkChapter = () => {
      if (!lenisRef.current) return;
      const { scroll, limit } = lenisRef.current;
      const progress = limit > 0 ? scroll / limit : 0;

      const chapters = Array.from(chapterRefs.current.entries());
      for (const [id, element] of chapters) {
        const rect = element.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        if (rect.top <= viewportHeight * 0.5 && rect.bottom >= viewportHeight * 0.5) {
          if (id !== currentChapter) {
            setChapter(id as any);
          }
          break;
        }
      }
    };

    lenisRef.current.on('scroll', checkChapter);

    return () => {
      lenisRef.current?.off('scroll', checkChapter);
    };
  }, [currentChapter, setChapter]);

  return {
    lenis: lenisRef.current,
    registerChapter,
    scrollToChapter,
    scrollProgress: scrollProgressRef.current,
    isInitialized,
  };
}

export function useScrollTrigger(
  trigger: string | Element,
  onEnter?: () => void,
  onLeave?: () => void,
  onEnterBack?: () => void,
  onLeaveBack?: () => void,
  scrub?: number | boolean
) {
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
    if (!element) return;

    triggerRef.current = element as HTMLElement;

    const st = ScrollTrigger.create({
      trigger: element,
      start: 'top bottom',
      end: 'bottom top',
      scrub,
      onEnter,
      onLeave,
      onEnterBack,
      onLeaveBack,
    });

    return () => st.kill();
  }, [trigger, onEnter, onLeave, onEnterBack, onLeaveBack, scrub]);

  return triggerRef;
}

export function useParallax(speed: number = 0.5) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollProgress } = useStore();

  useEffect(() => {
    if (!ref.current) return;

    const update = () => {
      if (!ref.current) return;
      const y = scrollProgress * speed * window.innerHeight;
      ref.current.style.transform = `translate3d(0, ${y}px, 0)`;
    };

    update();
  }, [scrollProgress, speed]);

  return ref;
}