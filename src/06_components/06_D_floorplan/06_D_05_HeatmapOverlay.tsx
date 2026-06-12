import { useEffect, useRef } from 'react';

export interface HeatPoint {
  x: number; // 0-1 normalized
  y: number;
  value: number; // 0-100
  radius?: number;
  status?: 'normal' | 'warning' | 'critical';
}

interface HeatmapOverlayProps {
  points: HeatPoint[];
  width: number;
  height: number;
  opacity?: number;
}

function pointToColor(point: HeatPoint): { r: number; g: number; b: number } {
  if (point.status) {
    if (point.status === 'critical') {
      // Critical: red #EF4444
      return { r: 239, g: 68, b: 68 };
    }
    if (point.status === 'warning') {
      // Warning: orange #F59E0B
      return { r: 245, g: 158, b: 11 };
    }
    // Normal: green #10B981
    return { r: 16, g: 185, b: 129 };
  }

  // Fallback to value-based logic
  const value = point.value;
  if (value < 0 || value > 100) {
    return { r: 239, g: 68, b: 68 };
  }
  if (value === 0 || value === 100) {
    return { r: 245, g: 158, b: 11 };
  }
  return { r: 16, g: 185, b: 129 };
}

export function HeatmapOverlay({ points, width, height, opacity = 0.55 }: HeatmapOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // Draw each heat point
    points.forEach((point) => {
      const px = point.x * width;
      const py = point.y * height;
      const radius = (point.radius || 0.15) * Math.min(width, height);
      const { r, g, b } = pointToColor(point);

      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.7)`);
      gradient.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, 0.35)`);
      gradient.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.12)`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gradient;
      ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    });
  }, [points, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        opacity,
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
}
