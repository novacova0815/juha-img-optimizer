import React, { useRef, useEffect, forwardRef } from 'react';
import { TextPosition } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../constants';

interface PreviewProps {
  backgroundImage: File | null;
  title: string;
  subtitle: string;
  textPosition: TextPosition;
  textColor: string;
  brightness: number;
}

const adjustColorBrightness = (hex: string, percent: number): string => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#000000';

  let r = parseInt(hex.substring(1, 3), 16);
  let g = parseInt(hex.substring(3, 5), 16);
  let b = parseInt(hex.substring(5, 7), 16);
  
  const factor = 1 + percent / 100;

  r = Math.round(Math.min(255, Math.max(0, r * factor)));
  g = Math.round(Math.min(255, Math.max(0, g * factor)));
  b = Math.round(Math.min(255, Math.max(0, b * factor)));

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};

export const Preview = forwardRef<HTMLCanvasElement, PreviewProps>(({
  backgroundImage, title, subtitle, textPosition, textColor, brightness
}, ref) => {
    const internalCanvasRef = useRef<HTMLCanvasElement>(null);
    const canvasRef = (ref || internalCanvasRef) as React.RefObject<HTMLCanvasElement>;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear canvas
        ctx.fillStyle = '#0f172a'; // Default dark background (slate-900)
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        const draw = (img: HTMLImageElement | null) => {
            // Draw background color or image
            ctx.fillStyle = '#1e293b'; // slate-800
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

            if (img) {
                const canvasAspect = CANVAS_WIDTH / CANVAS_HEIGHT;
                const imgAspect = img.width / img.height;
                let sx, sy, sWidth, sHeight;

                if (imgAspect > canvasAspect) { // image wider than canvas
                    sHeight = img.height;
                    sWidth = sHeight * canvasAspect;
                    sx = (img.width - sWidth) / 2;
                    sy = 0;
                } else { // image taller than canvas
                    sWidth = img.width;
                    sHeight = sWidth / canvasAspect;
                    sx = 0;
                    sy = (img.height - sHeight) / 2;
                }
                ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            }

            // Apply brightness overlay
            if (brightness > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
                ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            }

            // --- Text Drawing ---
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // Calculate Y position
            const lineSpacing = 20;
            const titleHeight = 90;
            const subtitleHeight = 45;
            const totalTextHeight = titleHeight + subtitleHeight + lineSpacing;
            
            let titleY: number;
            
            switch (textPosition) {
                case TextPosition.Top:
                    titleY = 150;
                    break;
                case TextPosition.Center:
                    titleY = CANVAS_HEIGHT / 2 - totalTextHeight / 2 + titleHeight / 2;
                    break;
                case TextPosition.Bottom:
                default:
                    titleY = CANVAS_HEIGHT - 150 - totalTextHeight + titleHeight / 2;
                    break;
            }

            const subtitleY = titleY + titleHeight / 2 + lineSpacing + subtitleHeight / 2;

            // Draw Title with outline and shadow
            ctx.font = 'bold 90px "Pretendard", "Noto Sans KR", sans-serif';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
            ctx.shadowBlur = 15;
            ctx.shadowOffsetX = 5;
            ctx.shadowOffsetY = 5;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 12;
            ctx.lineJoin = 'round';
            ctx.strokeText(title, CANVAS_WIDTH / 2, titleY);
            ctx.fillStyle = textColor;
            ctx.fillText(title, CANVAS_WIDTH / 2, titleY);

            // Draw Subtitle with outline and shadow
            const subtitleColor = adjustColorBrightness(textColor, -10); // 10% darker
            ctx.font = '500 45px "Pretendard", "Noto Sans KR", sans-serif'; // Medium weight
            ctx.lineWidth = 8;
            ctx.strokeText(subtitle, CANVAS_WIDTH / 2, subtitleY);
            ctx.fillStyle = subtitleColor;
            ctx.fillText(subtitle, CANVAS_WIDTH / 2, subtitleY);
            
            // Reset shadow for subsequent draws
            ctx.shadowColor = 'transparent';
        };

        if (backgroundImage) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => draw(img);
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(backgroundImage);
        } else {
            draw(null);
        }
    }, [backgroundImage, title, subtitle, textPosition, textColor, brightness, canvasRef]);
    
    return <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="rounded-lg shadow-2xl w-full aspect-square" />;
});