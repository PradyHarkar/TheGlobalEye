import { useRef, useEffect } from 'react';
import type { Detection } from '../lib/sagemaker/client';
import { confidenceColor, classLabel } from '../lib/sagemaker/client';

interface Props {
  src: string;           // object URL or data URL of the image
  detections: Detection[];
  className?: string;
}

/**
 * Renders an image with colour-coded bounding boxes overlaid via canvas.
 * Red ≥ 0.75, amber ≥ 0.50, gray < 0.50
 */
export function BoundingBoxOverlay({ src, detections, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      detections.forEach((det) => {
        const [x1, y1, x2, y2] = det.bbox;
        const w = x2 - x1;
        const h = y2 - y1;
        const color = confidenceColor(det.confidence);

        // Box
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, img.naturalWidth / 300);
        ctx.strokeRect(x1, y1, w, h);

        // Label background
        const label = `${classLabel(det.class)} ${(det.confidence * 100).toFixed(0)}%`;
        const fontSize = Math.max(12, img.naturalWidth / 50);
        ctx.font = `bold ${fontSize}px sans-serif`;
        const textWidth = ctx.measureText(label).width;
        const padX = 6;
        const padY = 4;
        const labelH = fontSize + padY * 2;
        const labelY = y1 - labelH < 0 ? y1 : y1 - labelH;

        ctx.fillStyle = color;
        ctx.fillRect(x1, labelY, textWidth + padX * 2, labelH);

        // Label text
        ctx.fillStyle = '#fff';
        ctx.fillText(label, x1 + padX, labelY + fontSize + padY - 2);
      });
    };
    img.src = src;
  }, [src, detections]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ maxWidth: '100%', display: 'block' }}
    />
  );
}
