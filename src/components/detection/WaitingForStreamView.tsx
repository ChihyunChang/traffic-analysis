import React, { useEffect, useRef } from 'react';
import { Box } from '@mantine/core';

interface WaitingForStreamViewProps {
  width: number;
  height: number;
}

export const WaitingForStreamView: React.FC<WaitingForStreamViewProps> = ({ width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Create gradient background
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#2e3440');
    gradient.addColorStop(1, '#1a1b1e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid pattern
    ctx.strokeStyle = 'rgba(88, 110, 117, 0.1)';
    ctx.lineWidth = 1;
    const gridSize = 40;

    for (let x = 0; x < canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw center content
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Draw icon background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY - 40, 40, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(88, 110, 117, 0.1)';
    ctx.fill();

    // Draw video icon
    ctx.fillStyle = '#586e75';
    ctx.font = '36px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📹', centerX, centerY - 40);

    // Draw main text
    ctx.fillStyle = '#d8dee9';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('視訊串流等待中', centerX, centerY + 20);

    // Draw subtext
    ctx.fillStyle = '#81a1c1';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('連線已建立，等待影像資料傳輸', centerX, centerY + 50);

    // Draw connection status
    ctx.fillStyle = '#a3be8c';
    ctx.font = '14px system-ui, -apple-system, sans-serif';
    ctx.fillText('● WebSocket 已連線', centerX, centerY + 80);

    // Draw animated loading indicator
    const time = Date.now() / 300;
    const dotCount = Math.floor(time % 4);
    const dots = ['⠋', '⠙', '⠹', '⠸'][dotCount];
    ctx.fillStyle = '#88c0d0';
    ctx.font = '24px system-ui, -apple-system, sans-serif';
    ctx.fillText(dots, centerX, centerY + 110);
  };

  useEffect(() => {
    const animate = () => {
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [width, height]);

  return (
    <Box style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </Box>
  );
};