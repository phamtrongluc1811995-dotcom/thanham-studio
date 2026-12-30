import React, { useMemo, useRef, useState } from 'react';
import { Flame, Clock, Award, CalendarCheck, TrendingUp, Download, Upload } from 'lucide-react';
import { Card } from '../../shared/Card';
import { Button } from '../../shared/Button';
import { useProgressStore } from '../../core/storage/progressStore';
import { EXERCISES, PILLARS } from '../../data/seedData';

interface DataPoint {
  label: string;
  value: number;
}

const SimpleLineChart: React.FC<{
  title: string;
  unit: string;
  color: string;
  points: DataPoint[];
  emptyText: string;
}> = ({ title, unit, color, points, emptyText }) => {
  if (points.length === 0) {
    return (
      <Card className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 py-8 text-center">{emptyText}</p>
      </Card>
    );
  }

  const width = 480;
  const height = 160;
  const padX = 28;
  const padY = 22;

  const maxVal = Math.max(...points.map((p) => p.value), 10);
  const minVal = Math.min(...points.map((p) => p.value), 0);
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.value - minVal) / range) * (height - padY * 2);
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const latest = points[points.length - 1];

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
          Gần nhất: {latest.value}
          {unit}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible">
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="4 4"
            />
          );
        })}

        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r={4.5} fill="#FFFFFF" stroke={color} strokeWidth={2.5} />
            <text
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </Card>
  );
};

export const ProgressPage: React.FC = () => {
  const {
    streak,
    totalPracticeSec,
    completedDays,
    bestScores,
    history,
    baseline,
    exportProgressJson,
    importProgressJson,
  } = useProgressStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thanham-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Đã tải file sao lưu tiến độ về máy!');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importProgressJson(text);
    setBackupMessage(
      ok
        ? 'Khôi phục tiến độ thành công!'
        : 'File sao lưu không hợp lệ. Vui lòng chọn đúng file JSON của ThanhÂm Studio.'
    );
    e.target.value = '';
  };

  const avgScore = useMemo(() => {
    if (history.length === 0) return 0;
    const sum = history.reduce((acc, h) => acc + h.score, 0);
    return Math.round(sum / history.length);
  }, [history]);

  const breathPoints = useMemo<DataPoint[]>(() => {
    const pts: DataPoint[] = [];
    if (baseline) {
      pts.push({ label: 'N1', value: baseline.breathDurationSec });
    }
    const breathSessions = [...history]
      .filter((h) => h.breathDurationSec !== undefined)
      .reverse()
      .slice(-9);
    breathSessions.forEach((s, idx) => {
      pts.push({
        label: `#${idx + 1}`,
        value: s.breathDurationSec ?? 0,
      });
    });
    return pts;
  }, [history, baseline]);

  const scorePoints = useMemo<DataPoint[]>(() => {
    return [...history]
      .reverse()
      .slice(-10)
      .map((s, idx) => ({
        label: `#${idx + 1}`,
        value: s.score,
      }));
  }, [history]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-studio-primary">
          Thống kê cá nhân
        </p>
        <h2 className="text-2xl font-bold text-slate-900 mt-0.5">Tiến bộ luyện tập</h2>
      </header>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Chuỗi ngày</p>
            <p className="text-lg font-bold text-slate-900">{streak} ngày</p>
          </div>
        </Card>

        <Card padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-studio-primary flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Tổng thời gian</p>
            <p className="text-lg font-bold text-slate-900">
              {Math.round(totalPracticeSec / 60)} phút
            </p>
          </div>
        </Card>

        <Card padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Lộ trình 14 ngày</p>
            <p className="text-lg font-bold text-slate-900">{completedDays.length} / 14</p>
          </div>
        </Card>

        <Card padding="sm" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Điểm trung bình</p>
            <p className="text-lg font-bold text-slate-900">
              {avgScore > 0 ? `${avgScore}/100` : '--'}
            </p>
          </div>
        </Card>
      </div>

      {/* 2 Core Progress Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SimpleLineChart
          title="Sức bền hơi thở (giây)"
          unit="s"
          color="#0EA5E9"
          points={breathPoints}
          emptyText="Hoàn thành bài Test đầu vào hoặc bài Xì hơi 'Sss' để vẽ biểu đồ sức bền hơi thở."
        />
        <SimpleLineChart
          title="Điểm luyện tập theo phiên (0–100)"
          unit=" đ"
          color="#0F766E"
          points={scorePoints}
          emptyText="Hoàn thành phiên luyện tập đầu tiên để theo dõi biểu đồ điểm số tại đây."
        />
      </div>

      {/* 5 Pillars Mastery */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-studio-primary" />
          <h3 className="text-base font-bold text-slate-900">Độ phủ 5 trụ cột kỹ thuật</h3>
        </div>

        <div className="space-y-3.5">
          {PILLARS.map((pillar) => {
            const pillarExercises = EXERCISES.filter((e) => e.pillar === pillar.id);
            const practicedCount = pillarExercises.filter(
              (e) => bestScores[e.id] !== undefined
            ).length;
            const pct =
              pillarExercises.length > 0
                ? Math.round((practicedCount / pillarExercises.length) * 100)
                : 0;

            return (
              <div key={pillar.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{pillar.name}</span>
                  <span className="text-slate-500 font-medium">
                    {practicedCount}/{pillarExercises.length} bài ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: pillar.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Backup & Device Transfer */}
      <Card padding="lg" className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">Sao lưu & Chuyển tiến độ</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Tiến độ được tự động lưu trên trình duyệt của thiết bị này (kèm sao lưu dự phòng trong
          IndexedDB). Bạn có thể xuất file JSON để chuyển tiến độ giữa máy tính và điện thoại.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Button variant="secondary" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4" />
            <span>Tải file sao lưu</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4" />
            <span>Khôi phục từ file</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
        {backupMessage && (
          <p className="text-xs font-semibold text-studio-primary pt-1">{backupMessage}</p>
        )}
      </Card>
    </div>
  );
};
