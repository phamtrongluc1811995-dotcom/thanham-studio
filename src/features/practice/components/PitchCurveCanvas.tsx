import React, { useEffect, useRef } from 'react';
import type { AudioEngine } from '../../../core/audio/AudioEngine';
import { getTargetSemitones, hzToSemitones } from '../../../core/audio/pitchDetector';
import type { PitchGlideConfig } from '../../../core/types/voice';
import type { ActiveAccumulator } from '../hooks/usePracticeSession';

interface PitchCurveCanvasProps {
  config: PitchGlideConfig;
  basePitchHz: number;
  isRunning: boolean;
  isFallback: boolean;
  audioEngineRef: React.MutableRefObject<AudioEngine | null>;
  accRef: React.MutableRefObject<ActiveAccumulator>;
}

const MIN_ST = -7;
const MAX_ST = 7;
const MATCH_TOLERANCE_ST = 2.5;

export const PitchCurveCanvas: React.FC<PitchCurveCanvasProps> = ({
  config,
  basePitchHz,
  isRunning,
  isFallback,
  audioEngineRef,
  accRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hzLabelRef = useRef<HTMLSpanElement | null>(null);
  const matchLabelRef = useRef<HTMLSpanElement | null>(null);
  const repLabelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stToY = (st: number, height: number) => {
      const clamped = Math.max(MIN_ST, Math.min(MAX_ST, st));
      const norm = (clamped - MIN_ST) / (MAX_ST - MIN_ST);
      return height - 24 - norm * (height - 48);
    };

    const drawTargetCurve = (width: number, height: number) => {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      // Subtle center reference line (0 semitone = user's basePitchHz)
      const zeroY = stToY(0, height);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, zeroY);
      ctx.lineTo(width, zeroY);
      ctx.stroke();

      // Tolerance band (+-2.5 semitones)
      ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
      ctx.beginPath();
      const samples = 80;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = 16 + t * (width - 32);
        const y = stToY(getTargetSemitones(config.pattern, t) + MATCH_TOLERANCE_ST, height);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = samples; i >= 0; i--) {
        const t = i / samples;
        const x = 16 + t * (width - 32);
        const y = stToY(getTargetSemitones(config.pattern, t) - MATCH_TOLERANCE_ST, height);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      // Dashed target curve
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = 16 + t * (width - 32);
        const y = stToY(getTargetSemitones(config.pattern, t), height);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    if (!isRunning) {
      drawTargetCurve(canvas.width, canvas.height);
      if (hzLabelRef.current) hzLabelRef.current.textContent = `Giọng gốc: ${basePitchHz} Hz`;
      if (matchLabelRef.current) matchLabelRef.current.textContent = 'Bám chuẩn: --%';
      if (repLabelRef.current) repLabelRef.current.textContent = `Lượt 1 / ${config.reps}`;
      return;
    }

    let rafId = 0;
    const repMs = config.durationPerRepSec * 1000;
    const trail: { x: number; y: number; matched: boolean }[] = [];
    let lastRepIndex = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - accRef.current.startedAt;
      const repIndex = Math.floor(elapsed / repMs);
      if (repIndex !== lastRepIndex) {
        lastRepIndex = repIndex;
        trail.length = 0;
      }

      const progress = (elapsed % repMs) / repMs;
      const { width, height } = canvas;
      drawTargetCurve(width, height);

      const cursorX = 16 + progress * (width - 32);
      const targetSt = getTargetSemitones(config.pattern, progress);
      const targetY = stToY(targetSt, height);

      // Vertical playhead
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cursorX, 12);
      ctx.lineTo(cursorX, height - 12);
      ctx.stroke();

      // Target guide dot
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(cursorX, targetY, 5, 0, Math.PI * 2);
      ctx.fill();

      if (!isFallback && audioEngineRef.current) {
        const frame = audioEngineRef.current.getFrameMetrics(-45);
        if (frame.pitchHz !== null) {
          const st = hzToSemitones(frame.pitchHz, basePitchHz);
          const matched = Math.abs(st - targetSt) <= MATCH_TOLERANCE_ST;
          accRef.current.pitchSamples.push(frame.pitchHz);
          accRef.current.totalVoicedFrames += 1;
          if (matched) accRef.current.matchedPitchFrames += 1;

          const userY = stToY(st, height);
          trail.push({ x: cursorX, y: userY, matched });
          if (trail.length > 260) trail.shift();

          if (hzLabelRef.current) {
            hzLabelRef.current.textContent = `${Math.round(frame.pitchHz)} Hz (${st >= 0 ? '+' : ''}${st.toFixed(1)} st)`;
          }
        } else if (hzLabelRef.current) {
          hzLabelRef.current.textContent = 'Đang lắng nghe...';
        }
      } else if (hzLabelRef.current) {
        hzLabelRef.current.textContent = 'Chế độ hẹn giờ (bám theo chấm trắng)';
      }

      // Draw user pitch trail
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const curr = trail[i];
        if (curr.x < prev.x) continue;
        ctx.strokeStyle = curr.matched ? '#10B981' : '#F59E0B';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }

      // Draw live glowing head
      const last = trail[trail.length - 1];
      if (last) {
        ctx.fillStyle = last.matched ? '#34D399' : '#FBBF24';
        ctx.beginPath();
        ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (matchLabelRef.current) {
        const pct =
          accRef.current.totalVoicedFrames > 0
            ? Math.round((accRef.current.matchedPitchFrames / accRef.current.totalVoicedFrames) * 100)
            : 0;
        matchLabelRef.current.textContent = isFallback ? 'Đang chạy mẫu' : `Bám chuẩn: ${pct}%`;
      }

      if (repLabelRef.current) {
        repLabelRef.current.textContent = `Lượt ${Math.min(repIndex + 1, config.reps)} / ${config.reps}`;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRunning, isFallback, config, basePitchHz, audioEngineRef, accRef]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block px-3 py-1 rounded-full bg-pink-50 text-pink-700 text-xs font-semibold">
          Âm mẫu: {config.promptSound}
        </span>
        <span ref={repLabelRef} className="text-xs font-semibold text-slate-500">
          Lượt 1 / {config.reps}
        </span>
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-inner">
        <canvas
          ref={canvasRef}
          width={640}
          height={230}
          className="w-full h-56 sm:h-60 block"
        />
      </div>

      <div className="flex items-center justify-between text-xs px-1">
        <span ref={hzLabelRef} className="font-mono font-semibold text-slate-700">
          Giọng gốc: {basePitchHz} Hz
        </span>
        <span ref={matchLabelRef} className="font-semibold text-emerald-600">
          Bám chuẩn: --%
        </span>
      </div>
    </div>
  );
};
