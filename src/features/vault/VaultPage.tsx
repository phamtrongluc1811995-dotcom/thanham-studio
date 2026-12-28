import React, { useCallback, useEffect, useState } from 'react';
import { Trash2, HardDrive, Sparkles, Mic, Calendar, ArrowLeftRight } from 'lucide-react';
import { Card } from '../../shared/Card';
import { Button } from '../../shared/Button';
import { Badge } from '../../shared/Badge';
import {
  deleteRecording,
  formatBytes,
  getBaselineRecording,
  getLatestRecording,
  getStorageUsageBytes,
  listRecordings,
} from '../../core/storage/audioVault';
import type { SavedRecording } from '../../core/types/voice';

interface VaultPageProps {
  onStartBaseline: () => void;
}

const InlineBlobPlayer: React.FC<{ blob: Blob }> = ({ blob }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      // Mandatory cleanup per AGENTS.md
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  if (!url) return null;
  return <audio controls src={url} className="w-full h-10" preload="metadata" />;
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const VaultPage: React.FC<VaultPageProps> = ({ onStartBaseline }) => {
  const [recordings, setRecordings] = useState<SavedRecording[]>([]);
  const [baselineRec, setBaselineRec] = useState<SavedRecording | undefined>(undefined);
  const [latestRec, setLatestRec] = useState<SavedRecording | undefined>(undefined);
  const [storageBytes, setStorageBytes] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const loadVault = useCallback(async () => {
    setLoading(true);
    try {
      const [all, base, bytes] = await Promise.all([
        listRecordings(),
        getBaselineRecording(),
        getStorageUsageBytes(),
      ]);
      const latest = await getLatestRecording(base?.id);
      setRecordings(all);
      setBaselineRec(base);
      setLatestRec(latest);
      setStorageBytes(bytes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const handleDelete = async (id: string) => {
    await deleteRecording(id);
    await loadVault();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-studio-primary">
            Lưu trữ cục bộ (IndexedDB)
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-0.5">Kho thu âm</h2>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-studio-border text-xs font-semibold text-slate-600">
          <HardDrive className="w-3.5 h-3.5 text-slate-400" />
          <span>Dung lượng: {formatBytes(storageBytes)}</span>
        </div>
      </header>

      {/* Before / After Comparison Card */}
      <Card padding="lg" className="border-teal-200/80 bg-gradient-to-b from-teal-50/40 to-white space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-studio-primary" />
            <h3 className="text-base font-bold text-slate-900">
              So sánh Trước – Sau (Ngày 1 vs Hiện tại)
            </h3>
          </div>
          {!baselineRec && (
            <Button variant="secondary" size="sm" onClick={onStartBaseline}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tạo bản ghi Ngày 1</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Day 1 Baseline */}
          <div className="p-4 rounded-2xl bg-white border border-studio-border space-y-2.5">
            <div className="flex items-center justify-between">
              <Badge color="#0F766E" variant="solid">
                Ngày 1 · Bản ghi gốc
              </Badge>
              {baselineRec && (
                <span className="text-xs text-slate-500">
                  {formatDateTime(baselineRec.createdAt)}
                </span>
              )}
            </div>
            {baselineRec ? (
              <>
                <p className="text-sm font-semibold text-slate-800">{baselineRec.exerciseTitle}</p>
                <InlineBlobPlayer blob={baselineRec.blob} />
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>Điểm: {baselineRec.metrics.score}/100</span>
                  {baselineRec.metrics.estimatedWpm && (
                    <span>· {baselineRec.metrics.estimatedWpm} WPM</span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-3">
                Chưa có bản ghi Ngày 1. Hãy làm bài Test giọng đầu vào 90 giây để lưu mốc so sánh!
              </p>
            )}
          </div>

          {/* Latest Recording */}
          <div className="p-4 rounded-2xl bg-white border border-studio-border space-y-2.5">
            <div className="flex items-center justify-between">
              <Badge color="#10B981" variant="solid">
                Bản ghi gần nhất
              </Badge>
              {latestRec && (
                <span className="text-xs text-slate-500">
                  {formatDateTime(latestRec.createdAt)}
                </span>
              )}
            </div>
            {latestRec ? (
              <>
                <p className="text-sm font-semibold text-slate-800">{latestRec.exerciseTitle}</p>
                <InlineBlobPlayer blob={latestRec.blob} />
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>Điểm: {latestRec.metrics.score}/100</span>
                  {latestRec.metrics.estimatedWpm && (
                    <span>· {latestRec.metrics.estimatedWpm} WPM</span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-3">
                Hãy hoàn thành ít nhất 1 bài tập có thu âm trong Phòng luyện tập để so sánh với Ngày 1.
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Full History List */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">
          Lịch sử thu âm ({recordings.length})
        </h3>

        {loading ? (
          <Card>
            <p className="text-sm text-slate-500">Đang tải danh sách bản ghi...</p>
          </Card>
        ) : recordings.length === 0 ? (
          <Card className="text-center py-10 space-y-3">
            <Mic className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Chưa có bản ghi âm nào</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Các bản ghi từ bài Test đầu vào và bài đọc Karaoke sẽ tự động lưu riêng tư tại đây.
            </p>
            <Button variant="primary" size="sm" onClick={onStartBaseline}>
              Làm Test giọng đầu vào (90s)
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {recordings.map((rec) => (
              <Card key={rec.id} padding="sm" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {rec.exerciseTitle}
                      </p>
                      {rec.isBaseline && <Badge color="#0F766E">Baseline</Badge>}
                      <Badge color="#10B981">{rec.metrics.score}/100</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateTime(rec.createdAt)}
                      </span>
                      <span>· {rec.durationSec.toFixed(1)}s</span>
                      <span>· {formatBytes(rec.blob.size)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                    aria-label="Xóa bản ghi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <InlineBlobPlayer blob={rec.blob} />
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
