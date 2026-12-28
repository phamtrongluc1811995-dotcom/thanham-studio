import React, { useEffect, useRef } from 'react';
import { computeStabilityPct, type AudioEngine } from '../../../core/audio/AudioEngine';
import type { SustainedSoundConfig } from '../../../core/types/voice';
import type { ActiveAccumulator } from '../hooks/usePracticeSession';

interface WaveformCanvasProps {
  config: SustainedSoundConfig;
  isRunning: boolean;
  isFallback: boolean;
  audioEngineRef: React.MutableRefObject<AudioEngine | null>;
  accRef: React.MutableRefObject<ActiveAccumulator>;
}

export const WaveformCanvas: React.FC<WaveformCanvasProps> = ({
  config,
  isRunning,
  isFallback,
  audioEngineRef,
  accRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const dbTextRef = useRef<HTMLSpanElement | null>(null);
  const statusTextRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let currentHoldMs = 0;
    let silenceGapMs = 0;

    const drawIdle = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();
    };

    if (!isRunning) {
      drawIdle();
      if (timerTextRef.current) timerTextRef.current.textContent = '00.0s';
      if (dbTextRef.current) dbTextRef.current.textContent = '-- dB';
      if (statusTextRef.current) statusTextRef.current.textContent = 'Sẵn sàng';
      return;
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;
      accRef.current.totalMs += dt;

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      if (isFallback || !audioEngineRef.current) {
        const elapsedSec = (now - accRef.current.startedAt) / 1000;
        accRef.current.bestHoldSec = elapsedSec;
        if (timerTextRef.current) {
          timerTextRef.current.textContent = `${elapsedSec.toFixed(1).padStart(4, '0')}s`;
        }
        if (dbTextRef.current) {
          dbTextRef.current.textContent = 'Chế độ hẹn giờ';
        }
        if (statusTextRef.current) {
          statusTextRef.current.textContent =
            elapsedSec >= config.targetDurationSec ? 'Đã đạt mục tiêu!' : 'Giữ luồng hơi đều...';
        }

        // Subtle progress bar in fallback mode
        const progress = Math.min(1, elapsedSec / config.targetDurationSec);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(20, height / 2 - 12, width - 40, 24);
        ctx.fillStyle = progress >= 1 ? '#10B981' : '#0EA5E9';
        ctx.fillRect(20, height / 2 - 12, (width - 40) * progress, 24);

        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      const frame = audioEngineRef.current.getFrameMetrics(config.minDbThreshold);
      const db = frame.db;
      const inTargetZone = frame.isVoiceActive && db <= -6;

      if (frame.isVoiceActive) {
        silenceGapMs = 0;
        currentHoldMs += dt;
        accRef.current.activeMs += dt;
        accRef.current.dbSamples.push(db);
        const holdSec = currentHoldMs / 1000;
        if (holdSec > accRef.current.bestHoldSec) {
          accRef.current.bestHoldSec = holdSec;
        }
        if (accRef.current.dbSamples.length >= 5) {
          accRef.current.stabilityPct = computeStabilityPct(accRef.current.dbSamples);
        }
      } else {
        silenceGapMs += dt;
        if (silenceGapMs > 450) {
          currentHoldMs = 0;
        }
      }

      // Draw target dB bar at top of canvas
      const barTop = 14;
      const barH = 14;
      const barX = 16;
      const barW = width - 32;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(barX, barTop, barW, barH);

      // Green target zone highlight (minDbThreshold .. -8 dB)
      const normMin = Math.max(0, Math.min(1, (config.minDbThreshold + 70) / 70));
      const normMax = Math.max(0, Math.min(1, (-8 + 70) / 70));
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fillRect(barX + barW * normMin, barTop, barW * (normMax - normMin), barH);

      const normDb = Math.max(0, Math.min(1, (db + 70) / 70));
      ctx.fillStyle = inTargetZone ? '#10B981' : db > -6 ? '#E11D48' : '#F59E0B';
      ctx.fillRect(barX, barTop, barW * normDb, barH);

      // Draw 60fps real-time waveform
      const wf = frame.waveform;
      const midY = (height + 36) / 2;
      const amp = (height - 56) * 0.48;

      ctx.strokeStyle = inTargetZone ? '#34D399' : '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(wf.length / width));
      let x = 0;
      for (let i = 0; i < wf.length; i += step) {
        const y = midY + wf[i] * amp * 2.2;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += width / (wf.length / step);
      }
      ctx.stroke();

      // Update lightweight DOM text refs directly (no React re-render per frame)
      if (timerTextRef.current) {
        timerTextRef.current.textContent = `${(currentHoldMs / 1000).toFixed(1).padStart(4, '0')}s`;
      }
      if (dbTextRef.current) {
        dbTextRef.current.textContent = `${Math.round(db)} dBFS`;
      }
      if (statusTextRef.current) {
        statusTextRef.current.textContent = inTargetZone
          ? 'Trong vùng xanh chuẩn'
          : db > -6
          ? 'Hơi quá lớn'
          : 'Đẩy luồng hơi rõ hơn';
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRunning, isFallback, config, audioEngineRef, accRef]);

  return (
    <div className="space-y-5">
      <div className="text-center space-y-1">
        <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-studio-primary text-xs font-semibold">
          Âm mẫu: {config.promptSound}
        </span>
        <div className="pt-2">
          <span
            ref={timerTextRef}
            className="text-5xl sm:text-6xl font-bold text-slate-900 tabular-nums tracking-tight"
          >
            00.0s
          </span>
        </div>
        <p className="text-xs font-medium text-slate-500">
          Mục tiêu: <strong className="text-slate-800">{config.targetDurationSec} giây</strong> ·{' '}
          <span ref={statusTextRef} className="text-studio-primary font-semibold">
            Sẵn sàng
          </span>
        </p>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-inner">
        <canvas
          ref={canvasRef}
          width={640}
          height={180}
          className="w-full h-44 sm:h-48 block"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Vùng xanh: {config.minDbThreshold} dB → -8 dB</span>
        <span ref={dbTextRef} className="font-mono font-semibold text-slate-700">
          -- dB
        </span>
      </div>
    </div>
  );
};
