import React from 'react';
import { Lightbulb, ArrowRight, RotateCcw, Home } from 'lucide-react';
import { Card } from '../../../shared/Card';
import { Button } from '../../../shared/Button';
import { ProgressRing } from '../../../shared/ProgressRing';
import type { SessionMetrics } from '../../../core/types/voice';

interface SessionSummaryProps {
  exerciseTitle: string;
  metrics: SessionMetrics;
  hasNextExercise: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  exerciseTitle,
  metrics,
  hasNextExercise,
  onNext,
  onRetry,
  onExit,
}) => {
  const statItems: { label: string; value: string }[] = [
    { label: 'Thời lượng', value: `${metrics.durationSec.toFixed(1)}s` },
  ];

  if (metrics.stabilityPct !== undefined) {
    statItems.push({ label: 'Độ ổn định hơi', value: `${metrics.stabilityPct}%` });
  }
  if (metrics.pitchMatchPct !== undefined) {
    statItems.push({ label: 'Độ bám cao độ', value: `${metrics.pitchMatchPct}%` });
  }
  if (metrics.estimatedWpm !== undefined) {
    statItems.push({ label: 'Tốc độ đọc', value: `${metrics.estimatedWpm} WPM` });
  }
  if (metrics.dynamicRangeDb !== undefined) {
    statItems.push({ label: 'Độ nhấn nhá', value: `+${metrics.dynamicRangeDb} dB` });
  }
  if (metrics.pauseRatioPct !== undefined && statItems.length < 3) {
    statItems.push({ label: 'Tỷ lệ ngắt nghỉ', value: `${metrics.pauseRatioPct}%` });
  }
  if (metrics.pitchRangeSemitones !== undefined && statItems.length < 3) {
    statItems.push({ label: 'Biên độ giọng', value: `${metrics.pitchRangeSemitones} st` });
  }

  return (
    <Card padding="lg" className="space-y-6">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-studio-primary">
          Tổng kết bài tập
        </p>
        <h3 className="text-xl font-bold text-slate-900">{exerciseTitle}</h3>
        <div className="pt-2">
          <ProgressRing value={metrics.score} size={136} strokeWidth={11} label="điểm" />
        </div>
      </div>

      {/* 2-3 Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {statItems.slice(0, 3).map((item) => (
          <div
            key={item.label}
            className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center"
          >
            <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
            <p className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Single Actionable Tip */}
      <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
        <Lightbulb className="w-5 h-5 text-studio-primary shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-teal-800">
            Gợi ý cải thiện
          </p>
          <p className="text-sm text-teal-950 mt-1 leading-relaxed">{metrics.actionableTip}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5">
        {hasNextExercise ? (
          <Button variant="primary" size="lg" fullWidth onClick={onNext}>
            <span>Sang bài tiếp theo</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button variant="primary" size="lg" fullWidth onClick={onExit}>
            <Home className="w-4 h-4" />
            <span>Hoàn thành & Về trang chính</span>
          </Button>
        )}

        <Button variant="outline" size="md" fullWidth onClick={onRetry}>
          <RotateCcw className="w-4 h-4" />
          <span>Tập lại bài này</span>
        </Button>
      </div>
    </Card>
  );
};
