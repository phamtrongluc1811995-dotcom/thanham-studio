import React, { useEffect, useState } from 'react';
import { Volume2, RotateCcw, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../shared/Button';
import type { SelfCheckCriteria } from '../../../core/types/voice';

interface AudioPlayerCardProps {
  blob: Blob | null;
  durationSec?: number;
  showSelfCheck?: boolean;
  selfCheck?: SelfCheckCriteria;
  onChangeSelfCheck?: (next: SelfCheckCriteria) => void;
  onRetry?: () => void;
  onSave?: () => void;
  title?: string;
}

export const AudioPlayerCard: React.FC<AudioPlayerCardProps> = ({
  blob,
  durationSec,
  showSelfCheck = false,
  selfCheck,
  onChangeSelfCheck,
  onRetry,
  onSave,
  title = 'Nghe lại bản thu của bạn',
}) => {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setAudioUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    return () => {
      // Mandatory memory cleanup per AGENTS.md
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  return (
    <div className="bg-white border border-studio-border rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-studio-primary" />
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        {durationSec !== undefined && (
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {durationSec.toFixed(1)}s
          </span>
        )}
      </div>

      {audioUrl ? (
        <audio controls src={audioUrl} className="w-full h-11" preload="metadata" />
      ) : (
        <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
          Không có bản ghi âm (bạn đang luyện ở chế độ không dùng Micro).
        </p>
      )}

      {showSelfCheck && selfCheck && onChangeSelfCheck && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-semibold text-slate-600">
            Tự đánh giá nhanh (Vòng lặp Thu – Nghe – Sửa):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['clearArticulation', 'Rõ chữ, không nuốt âm'],
                ['goodPausing', 'Đúng nhịp ngắt nghỉ'],
                ['expressiveTone', 'Có nhấn nhá cảm xúc'],
              ] as const
            ).map(([key, label]) => {
              const checked = selfCheck[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    onChangeSelfCheck({
                      ...selfCheck,
                      [key]: !checked,
                    })
                  }
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-left flex items-center gap-2 transition-colors ${
                    checked
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      checked ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(onRetry || onSave) && (
        <div className="flex items-center gap-3 pt-2">
          {onRetry && (
            <Button variant="outline" size="md" onClick={onRetry} className="flex-1">
              <RotateCcw className="w-4 h-4" />
              <span>Tập lại</span>
            </Button>
          )}
          {onSave && (
            <Button variant="primary" size="md" onClick={onSave} className="flex-1">
              <span>Lưu & Xem điểm</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
