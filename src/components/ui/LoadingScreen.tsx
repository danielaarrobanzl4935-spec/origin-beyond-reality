'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';

interface LoadingScreenProps {
  progress: number;
}

export function LoadingScreen({ progress }: LoadingScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const rafRef = useRef<number>();
  const particlesRef = useRef<Array<{
    x: number; y: number; vx: number; vy: number;
    size: number; color: string; life: number;
  }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctxRef.current = ctx;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 100; i++) {
      particlesRef.current.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: 1 + Math.random() * 2,
        color: Math.random() < 0.5 ? '#00ffff' : '#ff6600',
        life: Math.random(),
      });
    }

    const animate = () => {
      if (!ctx) return;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const maxRadius = Math.min(canvas.width, canvas.height) * 0.3;

      particlesRef.current.forEach(p => {
        const dx = p.x - centerX;
        const dy = p.y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
          const force = (maxRadius - dist) / maxRadius * 0.02;
          p.vx -= dx / dist * force;
          p.vy -= dy / dist * force;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.life += 0.01;

        const alpha = Math.sin(p.life) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.fill();
      });

      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, maxRadius * progress, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ff6600';
      ctx.lineWidth = 1;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, maxRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      rafRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [progress]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Space Grotesk, sans-serif',
      }}
      aria-busy="true"
      aria-label={`Carregando... ${Math.round(progress * 100)}%`}
    >
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0 }} />

      <motion.div
        style={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
        }}
        animate={{ opacity: [0, 1, 0], y: [20, 0, -20] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <motion.h1
          style={{
            fontFamily: 'Syne, sans-serif',
            fontSize: 'clamp(2rem, 8vw, 5rem)',
            fontWeight: 800,
            letterSpacing: '0.2em',
            background: 'linear-gradient(90deg, #00ffff, #ff6600, #00ffff)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            backgroundSize: '200% 100%',
            marginBottom: '2rem',
          }}
          animate={{
            backgroundPositionX: ['0%', '100%', '0%'],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        >
          ORIGIN
        </motion.h1>

        <motion.p
          style={{
            fontSize: '1rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'rgba(255,255,255,0.5)',
            marginBottom: '3rem',
          }}
        >
          Beyond the limits of reality
        </motion.p>

        <motion.div
          style={{
            width: '300px',
            height: '2px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '1px',
            overflow: 'hidden',
            marginBottom: '1rem',
          }}
        >
          <motion.div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #00ffff, #ff6600)',
              borderRadius: '1px',
            }}
            animate={{ scaleX: progress }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </motion.div>

        <motion.p
          style={{
            fontSize: '0.85rem',
            fontWeight: 500,
            color: '#00ffff',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {Math.round(progress * 100)}%
        </motion.p>

        {progress === 1 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
            style={{
              marginTop: '2rem',
              fontSize: '1rem',
              color: '#ff6600',
              letterSpacing: '0.05em',
            }}
          >
            Clique para começar
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}