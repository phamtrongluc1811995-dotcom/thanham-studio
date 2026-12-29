import React from 'react';
import {
  Flame,
  Clock,
  Play,
  CheckCircle2,
  Circle,
  Sparkles,
  Lightbulb,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { Card } from '../../shared/Card';
import { Button } from '../../shared/Button';
import { Badge } from '../../shared/Badge';
import { useProgressStore } from '../../core/storage/progressStore';
import {
  ROADMAP_14_DAYS,
  getDayPlan,
  getExerciseById,
  getPillarById,
} from '../../data/seedData';
import type { Exercise } from '../../core/types/voice';

interface HomePageProps {
  onStartDaySession: (dayNumber: number, exerciseIds: string[]) => void;
  onStartSingleExercise: (exerciseId: string, dayNumber?: number) => void;
  onStartBaseline: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export const HomePage: React.FC<HomePageProps> = ({
  onStartDaySession,
  onStartSingleExercise,
  onStartBaseline,
}) => {
  const {
    selectedDay,
    currentDay,
    completedDays,
    completedDaySteps,
    streak,
    totalPracticeSec,
    todayPracticeSec,
    todayPracticeDate,
    vocalSafetyDismissedDate,
    baseline,
    setSelectedDay,
    dismissVocalSafetyForToday,
  } = useProgressStore();

  const dayPlan = getDayPlan(selectedDay);
  const focusPillar = getPillarById(dayPlan.focusPillar);

  const stageItems: { stageLabel: string; exercise: Exercise | undefined }[] = [
    { stageLabel: 'Chặng 1 · Khởi động', exercise: getExerciseById(dayPlan.warmupId) },
    { stageLabel: 'Chặng 2 · Kỹ thuật lõi', exercise: getExerciseById(dayPlan.coreId) },
    { stageLabel: 'Chặng 3 · Thực hành', exercise: getExerciseById(dayPlan.practiceId) },
  ];

  const completedStepsForDay = completedDaySteps[selectedDay] ?? [];
  const totalDayDurationMin = Math.max(
    5,
    Math.round(
      stageItems.reduce((sum, item) => sum + (item.exercise?.durationSec ?? 0), 0) / 60
    )
  );
  const totalMinutes = Math.round(totalPracticeSec / 60);

  // Vocal safety reminder after 20 minutes of practice today
  const showVocalSafetyBanner =
    todayPracticeSec >= 20 * 60 && vocalSafetyDismissedDate !== todayPracticeDate;

  // Baseline shortcut prompt if not completed or older than 7 days
  const daysSinceBaseline = baseline
    ? Math.floor((Date.now() - new Date(baseline.completedAt).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const shouldHighlightBaseline = !baseline || (daysSinceBaseline !== null && daysSinceBaseline >= 7);

  const dayExerciseIds = [dayPlan.warmupId, dayPlan.coreId, dayPlan.practiceId];

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-studio-primary">
            {getGreeting()}
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-0.5">Lộ trình 14 ngày</h2>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
            <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
            <span>{streak} ngày</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-studio-border text-slate-700 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{totalMinutes} phút</span>
          </div>
        </div>
      </header>

      {/* Vocal Safety Banner (>20 mins today) */}
      {showVocalSafetyBanner && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <p className="font-semibold">Nhắc bảo vệ dây thanh quản</p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Bạn đã luyện hơn 20 phút hôm nay. Hãy uống một ngụm nước ấm và để cổ họng nghỉ ngơi trước khi tập tiếp nhé!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissVocalSafetyForToday}
            className="text-xs font-semibold text-amber-700 hover:underline shrink-0"
          >
            Đã hiểu
          </button>
        </div>
      )}

      {/* 14-day progress grid (7x2 on mobile so all 14 days are immediately visible, single row on desktop) */}
      <section aria-label="Tiến độ 14 ngày">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-500">
            Tiến độ hoàn thành: {completedDays.length}/14 ngày
          </span>
          <span className="text-xs text-slate-500">Ngày hiện tại: Ngày {currentDay}</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 lg:grid-cols-[repeat(14,minmax(0,1fr))]">
          {ROADMAP_14_DAYS.map((d) => {
            const isSelected = d.day === selectedDay;
            const isCompleted = completedDays.includes(d.day);
            const isCurrent = d.day === currentDay;
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => setSelectedDay(d.day)}
                className={`h-11 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center border text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-studio-primary text-white border-studio-primary shadow-sm scale-[1.03]'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : isCurrent
                    ? 'bg-teal-50 text-studio-primary border-teal-300'
                    : 'bg-white text-slate-600 border-studio-border hover:bg-slate-50'
                }`}
                aria-label={`Ngày ${d.day}: ${d.theme}`}
              >
                <span className="text-[10px] font-medium opacity-75 leading-none">N</span>
                <span className="leading-tight">{d.day}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Hero Card: Today's Plan */}
      <Card padding="lg" className="relative overflow-hidden border-teal-200/80">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Badge color="#0F766E" variant="solid">
                Ngày {dayPlan.day} / 14
              </Badge>
              {focusPillar && <Badge color={focusPillar.color}>{focusPillar.name}</Badge>}
              {completedDays.includes(dayPlan.day) && (
                <Badge color="#10B981">Đã hoàn thành</Badge>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">{dayPlan.theme}</h3>
          </div>
        </div>

        {/* Daily Tip */}
        <div className="mt-4 p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-studio-primary shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-teal-950 leading-relaxed">
            <span className="font-semibold">Mẹo hôm nay: </span>
            {dayPlan.dailyTip}
          </p>
        </div>

        {/* 3 Stages */}
        <div className="mt-5 space-y-2.5">
          {stageItems.map(({ stageLabel, exercise }) => {
            if (!exercise) return null;
            const isDone = completedStepsForDay.includes(exercise.id);
            return (
              <button
                key={`${stageLabel}-${exercise.id}`}
                type="button"
                onClick={() => onStartSingleExercise(exercise.id, dayPlan.day)}
                className="w-full text-left p-3.5 rounded-xl border border-studio-border bg-slate-50/60 hover:bg-white hover:border-teal-300 transition-all flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-studio-target shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 group-hover:text-studio-primary shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      {stageLabel}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {exercise.title}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium text-slate-500">
                    {Math.round(exercise.durationSec / 60 * 10) / 10}p
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-studio-primary" />
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => onStartDaySession(dayPlan.day, dayExerciseIds)}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {completedStepsForDay.length > 0 && completedStepsForDay.length < 3
                ? `Tiếp tục buổi học Ngày ${dayPlan.day} (${totalDayDurationMin} phút)`
                : `Bắt đầu luyện Ngày ${dayPlan.day} (${totalDayDurationMin} phút)`}
            </span>
          </Button>
        </div>
      </Card>

      {/* Baseline Assessment Card (always accessible on mobile & desktop) */}
      {shouldHighlightBaseline ? (
        <Card className="bg-gradient-to-r from-teal-700 to-teal-600 text-white border-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="text-base font-bold">
                  {baseline ? 'Đã đến lúc kiểm tra lại giọng nói!' : 'Test giọng đầu vào (90 giây)'}
                </h4>
                <p className="text-xs sm:text-sm text-teal-100 mt-0.5 leading-relaxed">
                  {baseline
                    ? 'Đã hơn 7 ngày từ lần test gần nhất. Hãy đo lại để so sánh tiến bộ với Ngày 1.'
                    : 'Đo sức bền hơi thở, cao độ và lưu Bản ghi Ngày 1 để đối chiếu sau 14 ngày.'}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="md"
              onClick={onStartBaseline}
              className="shrink-0 bg-white text-teal-800 border-0 hover:bg-teal-50"
            >
              Bắt đầu Test
            </Button>
          </div>
        </Card>
      ) : (
        baseline && (
          <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-studio-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Hồ sơ giọng Ngày 1</p>
                <p className="text-[11px] text-slate-500">
                  Hơi: {baseline.breathDurationSec}s · Tốc độ: {baseline.estimatedWpm} WPM
                  {baseline.avgPitchHz ? ` · ${baseline.avgPitchHz} Hz` : ''}
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={onStartBaseline}>
              Test lại (90s)
            </Button>
          </Card>
        )
      )}
    </div>
  );
};
