import React, { useMemo, useState } from 'react';
import { Clock, Play, Info, Trophy, AlertCircle, CheckCircle } from 'lucide-react';
import { Card } from '../../shared/Card';
import { Badge } from '../../shared/Badge';
import { Button } from '../../shared/Button';
import { Modal } from '../../shared/Modal';
import { EXERCISES, PILLARS, getPillarById } from '../../data/seedData';
import { useProgressStore } from '../../core/storage/progressStore';
import type { Exercise, PillarId } from '../../core/types/voice';

interface LibraryPageProps {
  onStartExercise: (exerciseId: string) => void;
}

const TYPE_LABELS: Record<Exercise['type'], string> = {
  breathing_timer: 'Nhịp thở / Cơ miệng',
  sustained_sound: 'Giữ hơi & Âm lượng',
  pitch_glide: 'Trầm bổng (Pitch)',
  reading_karaoke: 'Đọc Karaoke & Thu âm',
};

export const LibraryPage: React.FC<LibraryPageProps> = ({ onStartExercise }) => {
  const [selectedPillar, setSelectedPillar] = useState<PillarId | 'all'>('all');
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const bestScores = useProgressStore((s) => s.bestScores);

  const filteredExercises = useMemo(() => {
    if (selectedPillar === 'all') return EXERCISES;
    return EXERCISES.filter((ex) => ex.pillar === selectedPillar);
  }, [selectedPillar]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-studio-primary">
          5 Trụ cột kỹ thuật
        </p>
        <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
          Thư viện bài tập ({EXERCISES.length})
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Chọn bất kỳ bài tập nào để luyện tập trung theo kỹ năng bạn muốn cải thiện.
        </p>
      </header>

      {/* Pillar Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedPillar('all')}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
            selectedPillar === 'all'
              ? 'bg-studio-primary text-white border-studio-primary'
              : 'bg-white text-slate-600 border-studio-border hover:bg-slate-50'
          }`}
        >
          Tất cả ({EXERCISES.length})
        </button>
        {PILLARS.map((pillar) => {
          const isActive = selectedPillar === pillar.id;
          const count = EXERCISES.filter((e) => e.pillar === pillar.id).length;
          return (
            <button
              key={pillar.id}
              type="button"
              onClick={() => setSelectedPillar(pillar.id)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                isActive
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-white text-slate-700 border-studio-border hover:bg-slate-50'
              }`}
              style={isActive ? { backgroundColor: pillar.color } : undefined}
            >
              {!isActive && (
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: pillar.color }}
                />
              )}
              <span>{pillar.name}</span>
              <span className="opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Exercise Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredExercises.map((ex) => {
          const pillar = getPillarById(ex.pillar);
          const best = bestScores[ex.id];
          return (
            <Card key={ex.id} className="flex flex-col justify-between gap-4 hover:border-teal-300 transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {pillar && <Badge color={pillar.color}>{pillar.name}</Badge>}
                  <div className="flex items-center gap-1" title={`Độ khó ${ex.difficulty}/3`}>
                    {[1, 2, 3].map((level) => (
                      <span
                        key={level}
                        className={`w-2 h-2 rounded-full ${
                          level <= ex.difficulty ? 'bg-studio-primary' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{ex.title}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                    {ex.goal}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {ex.durationSec}s
                  </span>
                  <span>·</span>
                  <span>{TYPE_LABELS[ex.type]}</span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                  <span className="text-slate-400 font-medium">{ex.sourceInspiration}</span>
                  {best !== undefined ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                      <Trophy className="w-3.5 h-3.5" />
                      {best}/100
                    </span>
                  ) : (
                    <span className="text-slate-400">Chưa tập</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1"
                  onClick={() => onStartExercise(ex.id)}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Luyện ngay</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewExercise(ex)}
                  aria-label="Xem hướng dẫn bài tập"
                >
                  <Info className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Exercise Detail Preview Modal */}
      <Modal
        isOpen={previewExercise !== null}
        onClose={() => setPreviewExercise(null)}
        title={previewExercise?.title}
      >
        {previewExercise && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">{previewExercise.goal}</p>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-studio-primary" />
                Các bước thực hiện
              </h4>
              <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                {previewExercise.steps.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Lỗi sai cần tránh
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-600 list-disc list-inside">
                {previewExercise.commonMistakes.map((mistake, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {mistake}
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => {
                  const id = previewExercise.id;
                  setPreviewExercise(null);
                  onStartExercise(id);
                }}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Vào phòng tập ngay</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
