'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useStore } from '@/store';

export function CustomCursor() {
  const { reducedMotion } = useStore();
  const cursorRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const rafRef = useRef<number>();
  const isVisibleRef = useRef(true);
  const isInteractingRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) return;

    const cursor = cursorRef.current;
    const follower = followerRef.current;
    if (!cursor || !follower) return;

    const updatePosition = () => {
      const ease = 0.15;
      positionRef.current.x += (positionRef.current.targetX - positionRef.current.x) * ease;
      positionRef.current.y += (positionRef.current.targetY - positionRef.current.y) * ease;

      if (cursor && follower) {
        cursor.style.transform = `translate3d(${positionRef.current.targetX}px, ${positionRef.current.targetY}px, 0)`;
        follower.style.transform = `translate3d(${positionRef.current.x}px, ${positionRef.current.y}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(updatePosition);
    };

    updatePosition();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      positionRef.current.targetX = e.clientX;
      positionRef.current.targetY = e.clientY;
    };

    const handleMouseDown = () => {
      if (cursorRef.current) {
        cursorRef.current.style.width = '30px';
        cursorRef.current.style.height = '30px';
        cursorRef.current.style.borderWidth = '1px';
      }
      if (followerRef.current) {
        followerRef.current.style.width = '50px';
        followerRef.current.style.height = '50px';
      }
    };

    const handleMouseUp = () => {
      if (cursorRef.current) {
        cursorRef.current.style.width = '20px';
        cursorRef.current.style.height = '20px';
        cursorRef.current.style.borderWidth = '2px';
      }
      if (followerRef.current) {
        followerRef.current.style.width = '30px';
        followerRef.current.style.height = '30px';
      }
    };

    const handleMouseLeave = () => {
      isVisibleRef.current = false;
      if (cursorRef.current) cursorRef.current.style.opacity = '0';
      if (followerRef.current) followerRef.current.style.opacity = '0';
    };

    const handleMouseEnter = () => {
      isVisibleRef.current = true;
      if (cursorRef.current) cursorRef.current.style.opacity = '1';
      if (followerRef.current) followerRef.current.style.opacity = '1';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, []);

  useEffect(() => {
    const handleInteraction = (e: Event) => {
      const target = e.target as HTMLElement;
      const isInteractive = target.matches('button, a, [role="button"], input, select, textarea, .magnetic');
      isInteractingRef.current = isInteractive;

      if (cursorRef.current) {
        cursorRef.current.style.mixBlendMode = isInteractive ? 'difference' : 'screen';
        cursorRef.current.style.borderColor = isInteractive ? '#ff6600' : '#00ffff';
        cursorRef.current.style.width = isInteractive ? '40px' : '20px';
        cursorRef.current.style.height = isInteractive ? '40px' : '20px';
      }
      if (followerRef.current) {
        followerRef.current.style.width = isInteractive ? '60px' : '30px';
        followerRef.current.style.height = isInteractive ? '60px' : '30px';
        followerRef.current.style.borderColor = isInteractive ? '#ff6600' : '#0088ff';
      }
    };

    document.addEventListener('mouseover', handleInteraction, true);
    document.addEventListener('mouseout', handleInteraction, true);

    return () => {
      document.removeEventListener('mouseover', handleInteraction, true);
      document.removeEventListener('mouseout', handleInteraction, true);
    };
  }, []);

  if (reducedMotion) return null;

  return (
    <>
      <div
        ref={cursorRef}
        className="origin-cursor"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '20px',
          height: '20px',
          border: '2px solid #00ffff',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 9999,
          transform: 'translate(-50%, -50%)',
          transition: 'width 0.2s, height 0.2s, border-width 0.2s, border-color 0.2s',
          mixBlendMode: 'screen',
          boxShadow: '0 0 20px #00ffff, inset 0 0 10px #00ffff',
        }}
        aria-hidden="true"
      />
      <div
        ref={followerRef}
        className="origin-cursor-follower"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '30px',
          height: '30px',
          border: '1px solid #0088ff',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 9998,
          transform: 'translate(-50%, -50%)',
          transition: 'width 0.3s, height 0.3s, border-color 0.3s',
          opacity: 0.5,
          boxShadow: '0 0 30px #0088ff',
        }}
        aria-hidden="true"
      />
      <style>{`
        .origin-cursor,
        .origin-cursor-follower {
          will-change: transform;
        }
      `}</style>
    </>
  );
}