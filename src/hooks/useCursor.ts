import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export interface CursorPosition {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

export function useCustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CursorPosition>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });
  const [isVisible, setIsVisible] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const rafRef = useRef<number>();

  useEffect(() => {
    const cursor = cursorRef.current;
    const follower = followerRef.current;
    if (!cursor || !follower) return;

    const updatePosition = () => {
      const ease = 0.15;
      position.x += (position.targetX - position.x) * ease;
      position.y += (position.targetY - position.y) * ease;

      cursor.style.transform = `translate3d(${position.targetX}px, ${position.targetY}px, 0)`;
      follower.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;

      rafRef.current = requestAnimationFrame(updatePosition);
    };

    updatePosition();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [position]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      position.targetX = e.clientX;
      position.targetY = e.clientY;
      setPosition({ ...position });
    };

    const handleMouseDown = () => setIsClicking(true);
    const handleMouseUp = () => setIsClicking(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [position]);

  const setInteracting = (interacting: boolean) => {
    setIsInteracting(interacting);
    if (cursorRef.current) {
      cursorRef.current.style.width = interacting ? '40px' : '20px';
      cursorRef.current.style.height = interacting ? '40px' : '20px';
      cursorRef.current.style.borderWidth = interacting ? '1px' : '2px';
    }
    if (followerRef.current) {
      followerRef.current.style.width = interacting ? '60px' : '30px';
      followerRef.current.style.height = interacting ? '60px' : '30px';
    }
  };

  const hide = () => setIsVisible(false);
  const show = () => setIsVisible(true);

  return {
    cursorRef,
    followerRef,
    position,
    isVisible,
    isInteracting,
    isClicking,
    setInteracting,
    hide,
    show,
  };
}

export function useMagneticCursor(elements: HTMLElement[]) {
  const { position } = useCustomCursor();

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const distanceX = e.clientX - centerX;
        const distanceY = e.clientY - centerY;
        const distance = Math.sqrt(distanceX ** 2 + distanceY ** 2);
        const maxDistance = 150;

        if (distance < maxDistance) {
          const force = (maxDistance - distance) / maxDistance;
          const moveX = distanceX * force * 0.3;
          const moveY = distanceY * force * 0.3;

          gsap.to(el, {
            x: moveX,
            y: moveY,
            duration: 0.6,
            ease: 'power3.out',
          });
        } else {
          gsap.to(el, {
            x: 0,
            y: 0,
            duration: 0.8,
            ease: 'elastic.out(1, 0.5)',
          });
        }
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [elements, position]);
}