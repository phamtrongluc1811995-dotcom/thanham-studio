import React, { useEffect, useState } from 'react';
import type { BreathingConfig } from '../../../core/types/voice';
import type { ActiveAccumulator } from '../hooks/usePracticeSession';

interface BreathingCircleProps {
  config: BreathingConfig;
  isRunning: boolean;
  accRef: React.MutableRefObject<ActiveAccumulator>;
  onComplete: () => void;
}

type Phase = 'inhale' | 'hold' | 'exhale';

export const BreathingCircle: React.FC<BreathingCircleProps> = ({
  config,
  isRunning,
  accRef,
  onComplete,
}) => {
  const [cycle, setCycle] = useState(1);
  const [phase, setPhase] = useState<Phase>('inhale');
  const [secondsLeft, setSecondsLeft] = useState(config.inhaleSec);

  useEffect(() => {
    if (!isRunning) {
      setCycle(1);
      setPhase('inhale');
      setSecondsLeft(config.inhaleSec);
      return;
    }

    const phases: { name: Phase; sec: number }[] = [
      { name: 'inhale', sec: config.inhaleSec },
      ...(config.holdSec > 0 ? [{ name: 'hold' as Phase, sec: config.holdSec }] : []),
      { name: 'exhale', sec: config.exhaleSec },
    ];

    const cycleDurationMs = phases.reduce((sum, p) => sum + p.sec * 1000, 0);
    const totalDurationMs = cycleDurationMs * config.cycles;
    const startTs = performance.now();

    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startTs;
      if (elapsed >= totalDurationMs) {
        accRef.current.completedCycles = config.cycles;
        window.clearInterval(timer);
        onComplete();
        return;
      }

      const currentCycleIdx = Math.floor(elapsed / cycleDurationMs);
      accRef.current.completedCycles = currentCycleIdx;
      setCycle(currentCycleIdx + 1);

      let inCycleMs = elapsed % cycleDurationMs;
      for (const p of phases) {
        const pMs = p.sec * 1000;
        if (inCycleMs < pMs) {
          setPhase(p.name);
          setSecondsLeft(Math.max(1, Math.ceil((pMs - inCycleMs) / 1000)));
          break;
        }
        inCycleMs -= pMs;
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [isRunning, config, accRef, onComplete]);

  const phaseLabel =
    phase === 'inhale'
      ? config.customLabels?.inhale ?? 'Hít vào bằng mũi'
      : phase === 'hold'
      ? config.customLabels?.hold ?? 'Giữ hơi nhẹ'
      : config.customLabels?.exhale ?? 'Thở ra đều qua miệng';

  const circleScale =
    !isRunning
      ? 'scale-95 bg-teal-50 border-teal-200'
      : phase === 'inhale'
      ? 'scale-110 bg-teal-100/90 border-studio-primary shadow-lg shadow-teal-500/20'
      : phase === 'hold'
      ? 'scale-110 bg-amber-50 border-amber-400 shadow-md shadow-amber-500/15'
      : 'scale-90 bg-sky-50 border-sky-400';

  const transitionDuration =
    phase === 'inhale'
      ? `${config.inhaleSec}s`
      : phase === 'hold'
      ? '0.4s'
      : `${config.exhaleSec}s`;

  return (
    <div className="flex flex-col items-center justify-center py-6 space-y-6">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Chu kỳ {Math.min(cycle, config.cycles)} / {config.cycles}
      </div>

      <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
        <div
          className={`w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 flex flex-col items-center justify-center transition-all ease-in-out ${circleScale}`}
          style={{ transitionDuration }}
        >
          <span className="text-5xl font-bold text-slate-900 tabular-nums">
            {isRunning ? secondsLeft : config.inhaleSec}
          </span>
          <span className="text-sm font-semibold text-studio-primary mt-2 text-center px-4">
            {isRunning ? phaseLabel : 'Sẵn sàng'}
          </span>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-500 text-center max-w-sm">
        Thả lỏng hai vai và cổ. Để bụng phình ra tự nhiên khi hít vào, không căng ngực.
      </p>
    </div>
  );
};
