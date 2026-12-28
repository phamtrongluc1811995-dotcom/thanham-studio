import React, { useEffect, useRef, useState } from 'react';
import { Wind, Plus, Minus } from 'lucide-react';
import type { AudioEngine } from '../../../core/audio/AudioEngine';
import type { ReadingKaraokeConfig, ScriptLine } from '../../../core/types/voice';
import type { ActiveAccumulator } from '../hooks/usePracticeSession';

interface KaraokeReaderProps {
  config: ReadingKaraokeConfig;
  isRunning: boolean;
  isFallback: boolean;
  fillerCount: number;
  onChangeFillerCount: (next: number) => void;
  audioEngineRef: React.MutableRefObject<AudioEngine | null>;
  accRef: React.MutableRefObject<ActiveAccumulator>;
}

const SPEED_OPTIONS = [0.8, 1.0, 1.2] as const;

function renderFormattedLine(line: ScriptLine): React.ReactNode {
  const emphasisSet = (line.emphasisWords ?? []).map((w) => w.toLowerCase());
  // Split by //, /, or **bold**
  const tokens = line.text.split(/(\/\/|\/|\*\*[^*]+\*\*)/g);

  return tokens.map((token, idx) => {
    if (token === '//') {
      return (
        <span
          key={idx}
          className="inline-flex items-center gap-0.5 mx-1.5 px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-700 text-sm font-bold align-middle"
          title="Nghỉ lấy hơi 0.7s"
        >
          <Wind className="w-3.5 h-3.5" />
          //
        </span>
      );
    }
    if (token === '/') {
      return (
        <span
          key={idx}
          className="mx-1 text-slate-400 font-bold select-none"
          title="Ngắt ngắn 0.3s"
        >
          /
        </span>
      );
    }
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      return (
        <strong
          key={idx}
          className="font-bold text-studio-primary bg-teal-50 px-1 rounded underline decoration-teal-400 decoration-2 underline-offset-4"
        >
          {inner}
        </strong>
      );
    }

    // Highlight emphasisWords if not already wrapped in **
    if (emphasisSet.length > 0 && token.trim().length > 0) {
      const escaped = (line.emphasisWords ?? [])
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|');
      if (escaped) {
        const parts = token.split(new RegExp(`(${escaped})`, 'gi'));
        return (
          <React.Fragment key={idx}>
            {parts.map((part, pIdx) =>
              emphasisSet.includes(part.toLowerCase()) ? (
                <strong
                  key={pIdx}
                  className="font-bold text-studio-primary bg-teal-50 px-1 rounded underline decoration-teal-400 decoration-2 underline-offset-4"
                >
                  {part}
                </strong>
              ) : (
                <React.Fragment key={pIdx}>{part}</React.Fragment>
              )
            )}
          </React.Fragment>
        );
      }
    }

    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export const KaraokeReader: React.FC<KaraokeReaderProps> = ({
  config,
  isRunning,
  isFallback,
  fillerCount,
  onChangeFillerCount,
  audioEngineRef,
  accRef,
}) => {
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [impromptuLeftSec, setImpromptuLeftSec] = useState<number>(60);
  const meterCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Advance highlighted karaoke line according to targetWpm * speedMultiplier
  useEffect(() => {
    if (!isRunning) {
      setActiveLineIdx(0);
      setImpromptuLeftSec(60);
      return;
    }

    if (config.isImpromptu) {
      const start = performance.now();
      const timer = window.setInterval(() => {
        const left = Math.max(0, 60 - Math.floor((performance.now() - start) / 1000));
        setImpromptuLeftSec(left);
      }, 250);
      return () => window.clearInterval(timer);
    }

    const lineDurationsMs = config.scriptLines.map((line) => {
      const words = line.text.split(/\s+/).filter(Boolean).length;
      const wpm = Math.max(60, config.targetWpm * speedMultiplier);
      return Math.max(2500, (words / wpm) * 60 * 1000);
    });

    const start = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      let acc = 0;
      let foundIdx = config.scriptLines.length - 1;
      for (let i = 0; i < lineDurationsMs.length; i++) {
        acc += lineDurationsMs[i];
        if (elapsed < acc) {
          foundIdx = i;
          break;
        }
      }
      setActiveLineIdx(foundIdx);
    }, 150);

    return () => window.clearInterval(timer);
  }, [isRunning, config, speedMultiplier]);

  // 60fps compact audio meter + metrics sampling (no React state updates per frame)
  useEffect(() => {
    const canvas = meterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawIdle = () => {
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    if (!isRunning || isFallback) {
      drawIdle();
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const historyBars: number[] = new Array(48).fill(0.05);

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;
      accRef.current.totalMs += dt;

      if (audioEngineRef.current) {
        const frame = audioEngineRef.current.getFrameMetrics(-44);
        if (frame.isVoiceActive) {
          accRef.current.activeMs += dt;
          accRef.current.dbSamples.push(frame.db);
          if (frame.pitchHz !== null) {
            accRef.current.pitchSamples.push(frame.pitchHz);
          }
        }
        const norm = Math.max(0.06, Math.min(1, (frame.db + 65) / 55));
        historyBars.shift();
        historyBars.push(norm);
      }

      const { width, height } = canvas;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      const barW = width / historyBars.length;
      for (let i = 0; i < historyBars.length; i++) {
        const h = historyBars[i] * (height - 8);
        const y = (height - h) / 2;
        ctx.fillStyle = historyBars[i] > 0.3 ? '#0F766E' : '#94A3B8';
        ctx.fillRect(i * barW + 2, y, Math.max(2, barW - 4), h);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRunning, isFallback, audioEngineRef, accRef]);

  return (
    <div className="space-y-4">
      {/* Top bar: Legend + Speed / Impromptu timer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-slate-500">
          <span>
            <strong className="text-slate-600">/</strong> ngắt ngắn
          </span>
          <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
            <Wind className="w-3.5 h-3.5" /> // lấy hơi
          </span>
          <span className="text-studio-primary font-semibold">Chữ đậm: nhấn</span>
        </div>

        {config.isImpromptu ? (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 font-bold tabular-nums">
            Còn lại: {impromptuLeftSec}s
          </div>
        ) : (
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeedMultiplier(sp)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  speedMultiplier === sp
                    ? 'bg-white text-studio-primary shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Karaoke Reading Box (20px-24px, line-height 1.7 per AGENTS.md) */}
      <div className="bg-white border border-studio-border rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
        {config.scriptLines.map((line, idx) => {
          const isHighlighted = !isRunning || config.isImpromptu || idx === activeLineIdx;
          return (
            <div
              key={idx}
              className={`transition-opacity duration-300 ${
                isHighlighted ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <p className="text-[20px] sm:text-[23px] leading-[1.7] font-medium text-slate-900">
                {renderFormattedLine(line)}
              </p>
              {line.pauseHint && (
                <p className="text-xs font-medium text-teal-700 mt-1">
                  Gợi ý: {line.pauseHint}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Impromptu filler word counter */}
      {config.isImpromptu && isRunning && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50 border border-amber-200">
          <div>
            <p className="text-xs font-bold text-amber-900">Đếm từ đệm ("à, ờ, ừm")</p>
            <p className="text-[11px] text-amber-700">Bấm + mỗi khi bạn lỡ dùng từ đệm</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeFillerCount(Math.max(0, fillerCount - 1))}
              className="w-8 h-8 rounded-lg bg-white border border-amber-300 flex items-center justify-center text-amber-800"
              aria-label="Giảm số từ đệm"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-7 text-center font-bold text-amber-900 tabular-nums">
              {fillerCount}
            </span>
            <button
              type="button"
              onClick={() => onChangeFillerCount(fillerCount + 1)}
              className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center"
              aria-label="Tăng số từ đệm"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Compact live audio meter */}
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
        <canvas ref={meterCanvasRef} width={600} height={44} className="w-full h-11 block" />
      </div>
    </div>
  );
};
