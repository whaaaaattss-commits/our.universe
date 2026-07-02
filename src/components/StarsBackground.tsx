/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';

interface StarsBackgroundProps {
  warmTheme?: boolean;
  fastShootingStars?: boolean;
}

export default function StarsBackground({ warmTheme = false, fastShootingStars = false }: StarsBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let stars: { x: number; y: number; size: number; alpha: number; speed: number; phase: number }[] = [];
    let fallingStars: { x: number; y: number; size: number; speedX: number; speedY: number; length: number; alpha: number }[] = [];

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
      initStars();
    };

    const initStars = () => {
      stars = [];
      const density = 80; // Number of stars
      for (let i = 0; i < density; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 1.5 + 0.5,
          alpha: Math.random(),
          speed: Math.random() * 0.05 + 0.01,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const spawnFallingStar = () => {
      const isGold = warmTheme;
      fallingStars.push({
        x: Math.random() * canvas.width * 0.8,
        y: 0,
        size: Math.random() * 1.5 + 1.2,
        speedX: Math.random() * 4 + 4,
        speedY: Math.random() * 4 + 4,
        length: Math.random() * 80 + 50,
        alpha: 1,
      });
    };

    const draw = () => {
      // Background Trail Effect
      ctx.fillStyle = warmTheme ? 'rgba(8, 4, 15, 0.2)' : 'rgba(3, 7, 18, 0.2)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw standard starfield
      stars.forEach((star) => {
        star.phase += star.speed;
        const currentAlpha = Math.abs(Math.sin(star.phase));

        // Draw glowing background for stars
        ctx.shadowBlur = star.size * 2;
        ctx.shadowColor = warmTheme ? '#f59e0b' : '#38bdf8'; // Warm amber or Cool sky blue glow

        ctx.fillStyle = warmTheme 
          ? `rgba(253, 186, 116, ${currentAlpha * 0.8 + 0.2})` 
          : `rgba(255, 255, 255, ${currentAlpha * 0.8 + 0.2})`;
          
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        // Slow drift upwards/leftwards
        star.y -= star.speed * 2;
        if (star.y < 0) {
          star.y = canvas.height;
          star.x = Math.random() * canvas.width;
        }
      });

      // Randomly spawn shooting stars/comets
      const spawnChance = fastShootingStars ? 0.015 : 0.002; // significantly higher frequency on special dates
      if (Math.random() < spawnChance && fallingStars.length < 5) {
        spawnFallingStar();
      }

      // Draw and update falling stars
      fallingStars.forEach((fs, idx) => {
        ctx.beginPath();
        const gradient = ctx.createLinearGradient(fs.x, fs.y, fs.x - fs.length, fs.y - fs.length);
        
        if (warmTheme) {
          gradient.addColorStop(0, `rgba(251, 191, 36, ${fs.alpha})`); // gold tip
          gradient.addColorStop(0.5, `rgba(236, 72, 153, ${fs.alpha * 0.5})`); // pink body
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          gradient.addColorStop(0, `rgba(255, 255, 255, ${fs.alpha})`);
          gradient.addColorStop(0.4, `rgba(56, 189, 248, ${fs.alpha * 0.4})`); // blue tail
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }

        ctx.strokeStyle = gradient;
        ctx.lineWidth = fs.size;
        ctx.lineCap = 'round';
        ctx.moveTo(fs.x, fs.y);
        ctx.lineTo(fs.x - fs.length, fs.y - fs.length);
        ctx.stroke();

        // Update position and alpha
        fs.x += fs.speedX;
        fs.y += fs.speedY;
        fs.alpha -= 0.015;

        // Cleanup
        if (fs.alpha <= 0 || fs.x > canvas.width || fs.y > canvas.height) {
          fallingStars.splice(idx, 1);
        }
      });

      ctx.shadowBlur = 0; // Reset shadow
      animationFrameId = requestAnimationFrame(draw);
    };

    // Use ResizeObserver for accurate sizing inside containers
    const parent = canvas.parentElement;
    const observer = new ResizeObserver(() => {
      resizeCanvas();
    });
    if (parent) observer.observe(parent);

    resizeCanvas();
    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
    };
  }, [warmTheme, fastShootingStars]);

  return (
    <canvas
      id="stars-canvas"
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0 block"
    />
  );
}
