import { useEffect, useRef } from "react";
import type { ModelRecord } from "../types";

export type ContestScene = "arcade" | "neon" | "ui";

interface GraphicsContestCanvasProps {
  model: ModelRecord;
  scene: ContestScene;
  accentHex: string;
  cornerLabel: string;
}

export function GraphicsContestCanvas({
  model,
  scene,
  accentHex,
  cornerLabel,
}: GraphicsContestCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const craftScore = Math.round(
    model.benchmarks.coding * 0.62 +
      Math.max(model.benchmarks.video, model.benchmarks.reasoning * 0.78) * 0.38
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let frame = 0;

    // Normalized quality factor 0.15 -> 1.0 based on craftScore (45 -> 99)
    const quality = Math.min(1, Math.max(0.15, (craftScore - 45) / 53));
    const targetSkip = quality > 0.78 ? 1 : quality > 0.5 ? 2 : 4;

    // Arcade particles & balls
    const ballCount = quality > 0.8 ? 4 : quality > 0.55 ? 2 : 1;
    const balls = Array.from({ length: ballCount }, (_, i) => ({
      x: 70 + i * 55,
      y: 60 + i * 24,
      vx: (1.8 + i * 0.45) * (i % 2 === 0 ? 1 : -1),
      vy: 1.7 + i * 0.35,
      trail: [] as { x: number; y: number }[],
    }));

    const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      frame++;
      if (frame % targetSkip !== 0) return;

      const W = canvas.width;
      const H = canvas.height;
      const t = frame * 0.03;

      // Background
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);

      if (scene === "arcade") {
        // Subtle perspective grid for high craft
        if (quality > 0.55) {
          ctx.strokeStyle = "rgba(255,255,255,0.05)";
          ctx.lineWidth = 1;
          for (let x = 0; x < W; x += 28) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, H);
            ctx.stroke();
          }
          for (let y = 0; y < H; y += 28) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
          }
        }

        // Bricks / targets
        const cols = quality > 0.7 ? 7 : 4;
        const bw = (W - 36) / cols;
        for (let c = 0; c < cols; c++) {
          const pulse = Math.sin(t * 2 + c) * 0.25 + 0.75;
          ctx.fillStyle = quality > 0.65 ? accentHex : "#71717a";
          ctx.globalAlpha = 0.25 + pulse * 0.55;
          ctx.fillRect(18 + c * bw + 3, 20, bw - 6, 12);
        }
        ctx.globalAlpha = 1;

        // AI-controlled paddle tracking closest ball
        const leadBall = balls[0];
        const paddleW = quality > 0.75 ? 66 : 46;
        const jitter = quality < 0.55 ? Math.sin(frame * 0.7) * 14 : 0;
        const px = Math.max(
          10,
          Math.min(W - paddleW - 10, leadBall.x - paddleW / 2 + jitter)
        );
        ctx.fillStyle = accentHex;
        if (quality > 0.75) {
          ctx.shadowBlur = 14;
          ctx.shadowColor = accentHex;
        }
        ctx.fillRect(px, H - 22, paddleW, 8);
        ctx.shadowBlur = 0;

        // Update & render balls
        for (const b of balls) {
          b.x += b.vx * (0.7 + quality * 0.5);
          b.y += b.vy * (0.7 + quality * 0.5);

          let bounced = false;
          if (b.x < 10 || b.x > W - 10) {
            b.vx *= -1;
            bounced = true;
          }
          if (b.y < 36) {
            b.vy = Math.abs(b.vy);
            bounced = true;
          }
          if (b.y > H - 28) {
            b.vy = -Math.abs(b.vy);
            bounced = true;
          }

          if (bounced && quality > 0.65) {
            const count = quality > 0.85 ? 8 : 3;
            for (let s = 0; s < count; s++) {
              sparks.push({
                x: b.x,
                y: b.y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 1,
              });
            }
          }

          b.trail.push({ x: b.x, y: b.y });
          const maxTrail = quality > 0.8 ? 14 : quality > 0.55 ? 6 : 1;
          while (b.trail.length > maxTrail) b.trail.shift();

          // Draw trail
          for (let i = 0; i < b.trail.length; i++) {
            const pt = b.trail[i];
            const ratio = (i + 1) / b.trail.length;
            ctx.beginPath();
            ctx.fillStyle = accentHex;
            ctx.globalAlpha = ratio * 0.65;
            ctx.arc(pt.x, pt.y, 2 + ratio * 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.fillStyle = "#ffffff";
          ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Render sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 0.06;
          if (sp.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = sp.life;
          ctx.fillRect(sp.x, sp.y, 2.5, 2.5);
        }
        ctx.globalAlpha = 1;
      } else if (scene === "neon") {
        // Procedural generative shader / geometric art contest
        const cx = W / 2;
        const cy = H / 2;
        const layers = quality > 0.8 ? 6 : quality > 0.55 ? 3 : 2;
        const steps = quality > 0.8 ? 90 : quality > 0.55 ? 32 : 10;

        for (let l = 0; l < layers; l++) {
          ctx.beginPath();
          const baseR = 26 + l * 13;
          for (let i = 0; i <= steps; i++) {
            const ang = (i / steps) * Math.PI * 2;
            const wave =
              Math.sin(ang * (3 + l) + t * (1 + l * 0.25)) *
              (6 + quality * 8);
            const r = baseR + wave;
            const x = cx + Math.cos(ang) * r;
            const y = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle = l % 2 === 0 ? accentHex : "#a855f7";
          ctx.globalAlpha = 0.35 + (l / layers) * 0.6;
          ctx.lineWidth = quality > 0.75 ? 2 : 1.5;
          if (quality > 0.8) {
            ctx.shadowBlur = 12;
            ctx.shadowColor = accentHex;
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      } else {
        // Dashboard UI Craft preview
        const pad = 16;
        // Top 3 KPI boxes
        for (let i = 0; i < 3; i++) {
          const bx = pad + i * ((W - pad * 2 - 16) / 3 + 8);
          const bw = (W - pad * 2 - 16) / 3;
          const wobble = quality < 0.55 ? (i % 2 === 0 ? 3 : -2) : 0;
          ctx.fillStyle = "#18181b";
          ctx.strokeStyle = quality > 0.7 ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.06)";
          ctx.fillRect(bx, pad + wobble, bw, 38);
          ctx.strokeRect(bx, pad + wobble, bw, 38);
          ctx.fillStyle = accentHex;
          ctx.fillRect(bx + 8, pad + 10 + wobble, bw * (0.4 + quality * 0.35), 5);
          ctx.fillStyle = "#e4e4e7";
          ctx.fillRect(bx + 8, pad + 22 + wobble, bw * 0.5, 7);
        }

        // Smooth area chart vs jagged bar chart
        const chartTop = 70;
        const chartH = H - chartTop - 18;
        ctx.fillStyle = "#18181b";
        ctx.fillRect(pad, chartTop, W - pad * 2, chartH);

        const pts = quality > 0.75 ? 26 : 8;
        ctx.beginPath();
        for (let i = 0; i < pts; i++) {
          const x = pad + 10 + (i / (pts - 1)) * (W - pad * 2 - 20);
          const val =
            0.5 +
            Math.sin(i * 0.45 + t * 1.4) * 0.25 +
            Math.cos(i * 0.2 - t) * 0.15;
          const y = chartTop + chartH - 12 - val * (chartH - 24);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = quality > 0.75 ? 2.5 : 1.5;
        ctx.stroke();

        if (quality > 0.7) {
          ctx.lineTo(W - pad - 10, chartTop + chartH - 8);
          ctx.lineTo(pad + 10, chartTop + chartH - 8);
          ctx.closePath();
          ctx.fillStyle = accentHex;
          ctx.globalAlpha = 0.16;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [accentHex, craftScore, scene]);

  const tierLabel =
    craftScore >= 92
      ? "60fps · Shaders + FX"
      : craftScore >= 80
      ? "60fps · Clean 2D/UI"
      : craftScore >= 68
      ? "30fps · Basic Geometry"
      : "15fps · Retro Wireframe";

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5 text-[11px]">
        <span className="font-semibold text-zinc-200 truncate">
          {cornerLabel}: {model.name}
        </span>
        <span className="font-mono text-zinc-400 shrink-0">{tierLabel}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={380}
        height={195}
        className="block w-full h-[185px]"
      />
      <div className="flex items-center justify-between border-t border-zinc-800 px-3 py-1.5 text-[11px] font-mono text-zinc-400">
        <span>Visual Craft: <strong className="text-zinc-100">{craftScore}/100</strong></span>
        <span>Code {model.benchmarks.coding} · Vision {model.benchmarks.video || "—"}</span>
      </div>
    </div>
  );
}
