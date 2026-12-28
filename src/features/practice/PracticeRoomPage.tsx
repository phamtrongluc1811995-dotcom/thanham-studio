import React, { useState } from 'react';
import {
  X,
  HelpCircle,
  Mic,
  Square,
  Play,
  AlertTriangle,
  Loader2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../shared/Button';
import { Modal } from '../../shared/Modal';
import { Badge } from '../../shared/Badge';
import { getExerciseById, getPillarById } from '../../data/seedData';
import { useProgressStore } from '../../core/storage/progressStore';
import type {
  BreathingConfig,
  PitchGlideConfig,
  ReadingKaraokeConfig,
  SustainedSoundConfig,
} from '../../core/types/voice';
import { usePracticeSession } from './hooks/usePracticeSession';
import { BreathingCircle } from './components/BreathingCircle';
import { WaveformCanvas } from './components/WaveformCanvas';
import { PitchCurveCanvas } from './components/PitchCurveCanvas';
import { KaraokeReader } from './components/KaraokeReader';
import { AudioPlayerCard } from './components/AudioPlayerCard';
import { SessionSummary } from './components/SessionSummary';

interface PracticeRoomPageProps {
  exerciseIds: string[];
  currentIndex: number;
  dayNumber?: number;
  onNextExercise: () => void;
  onExit: () => void;
}

export const PracticeRoomPage: React.FC<PracticeRoomPageProps> = ({
  exerciseIds,
  currentIndex,
  dayNumber,
  onNextExercise,
  onExit,
}) => {
  const [showGuide, setShowGuide] = useState(false);
  const exercise = getExerciseById(exerciseIds[currentIndex] ?? '');
  const pillar = exercise ? getPillarById(exercise.pillar) : undefined;
  const basePitchHz = useProgressStore((s) => s.basePitchHz);

  const {
    roomState,
    micError,
    usedFallbackTimer,
    recording,
    metrics,
    fillerCount,
    setFillerCount,
    selfCheck,
    setSelfCheck,
    audioEngineRef,
    accRef,
    startSession,
    startFallbackTimer,
    finishActivePhase,
    confirmReviewAndSave,
    retryExercise,
    stopAudioHard,
  } = usePracticeSession(exercise, dayNumber);

  if (!exercise) {
    return (
      <div className="min-h-screen bg-studio-bg flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <p className="text-slate-700 font-semibold">Không tìm thấy bài tập.</p>
          <Button variant="primary" onClick={onExit}>
            Quay lại
          </Button>
        </div>
      </div>
    );
  }

  const handleExit = () => {
    stopAudioHard();
    onExit();
  };

  const hasNextExercise = currentIndex + 1 < exerciseIds.length;
  const isRunning = roomState === 'active';

  return (
    <div className="min-h-screen bg-studio-bg flex flex-col">
      {/* Zone 1: Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-studio-border px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExit}
            className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Thoát phòng tập"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="flex items-center justify-center gap-2">
              {exerciseIds.length > 1 && (
                <span className="text-[11px] font-bold text-studio-primary">
                  Bài {currentIndex + 1}/{exerciseIds.length}
                </span>
              )}
              {pillar && <Badge color={pillar.color}>{pillar.name}</Badge>}
            </div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
              {exercise.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="p-2 -mr-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-studio-primary transition-colors"
            aria-label="Xem hướng dẫn bài tập"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Zone 2: Interactive Stage */}
      <main className="flex-1 px-4 py-5 sm:py-8">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Mic Requesting State */}
          {roomState === 'requesting_mic' && (
            <div className="bg-white border border-studio-border rounded-2xl p-8 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-studio-primary animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                Đang xin quyền truy cập Micro...
              </p>
              <p className="text-xs text-slate-500">
                Âm thanh chỉ phân tích ngay trên máy bạn, không gửi đi đâu.
              </p>
            </div>
          )}

          {/* Friendly Mic Error & Fallback Timer Banner */}
          {roomState === 'fallback_timer' && micError && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-amber-950">{micError.title}</h2>
                  <p className="text-xs sm:text-sm text-amber-900 mt-1 leading-relaxed">
                    {micError.message}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button variant="primary" size="md" onClick={startFallbackTimer}>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Tập không cần Micro (Timer)</span>
                </Button>
                <Button variant="outline" size="md" onClick={startSession}>
                  <Mic className="w-4 h-4" />
                  <span>Thử kết nối lại Micro</span>
                </Button>
              </div>
            </div>
          )}

          {/* Review State */}
          {roomState === 'review' && (
            <AudioPlayerCard
              blob={recording?.blob ?? null}
              durationSec={recording?.durationSec}
              showSelfCheck={exercise.type === 'reading_karaoke'}
              selfCheck={selfCheck}
              onChangeSelfCheck={setSelfCheck}
              onRetry={retryExercise}
              onSave={confirmReviewAndSave}
            />
          )}

          {/* Summary State */}
          {roomState === 'summary' && metrics && (
            <SessionSummary
              exerciseTitle={exercise.title}
              metrics={metrics}
              hasNextExercise={hasNextExercise}
              onNext={onNextExercise}
              onRetry={retryExercise}
              onExit={handleExit}
            />
          )}

          {/* Idle / Active Stage by ExerciseType */}
          {(roomState === 'idle' || roomState === 'active') && (
            <div className="bg-white border border-studio-border rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              {roomState === 'idle' && (
                <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
                  <strong className="text-slate-900">Mục tiêu: </strong>
                  {exercise.goal}
                </p>
              )}

              {exercise.type === 'breathing_timer' && (
                <BreathingCircle
                  config={exercise.config as BreathingConfig}
                  isRunning={isRunning}
                  accRef={accRef}
                  onComplete={finishActivePhase}
                />
              )}

              {exercise.type === 'sustained_sound' && (
                <WaveformCanvas
                  config={exercise.config as SustainedSoundConfig}
                  isRunning={isRunning}
                  isFallback={usedFallbackTimer}
                  audioEngineRef={audioEngineRef}
                  accRef={accRef}
                />
              )}

              {exercise.type === 'pitch_glide' && (
                <PitchCurveCanvas
                  config={exercise.config as PitchGlideConfig}
                  basePitchHz={basePitchHz}
                  isRunning={isRunning}
                  isFallback={usedFallbackTimer}
                  audioEngineRef={audioEngineRef}
                  accRef={accRef}
                />
              )}

              {exercise.type === 'reading_karaoke' && (
                <KaraokeReader
                  config={exercise.config as ReadingKaraokeConfig}
                  isRunning={isRunning}
                  isFallback={usedFallbackTimer}
                  fillerCount={fillerCount}
                  onChangeFillerCount={setFillerCount}
                  audioEngineRef={audioEngineRef}
                  accRef={accRef}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Zone 3: Bottom Controls (visible during idle & active) */}
      {(roomState === 'idle' || roomState === 'active') && (
        <footer className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border-t border-studio-border px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="max-w-3xl mx-auto flex flex-col items-center gap-2">
            {roomState === 'idle' ? (
              <button
                type="button"
                onClick={startSession}
                className="w-16 h-16 rounded-full bg-studio-primary hover:bg-studio-primary-hover text-white shadow-lg shadow-teal-700/25 flex items-center justify-center transition-transform active:scale-95"
                aria-label="Bắt đầu luyện tập"
              >
                {exercise.type === 'breathing_timer' ? (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                ) : (
                  <Mic className="w-7 h-7" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={finishActivePhase}
                className="relative w-16 h-16 rounded-full bg-studio-recording hover:bg-rose-700 text-white shadow-lg shadow-rose-600/30 flex items-center justify-center transition-transform active:scale-95"
                aria-label="Dừng và chấm điểm"
              >
                <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-ping" />
                <Square className="w-6 h-6 fill-current relative z-10" />
              </button>
            )}
            <span className="text-xs font-semibold text-slate-600">
              {roomState === 'idle'
                ? 'Bấm để bắt đầu'
                : 'Đang luyện tập · Bấm để dừng & xem kết quả'}
            </span>
          </div>
        </footer>
      )}

      {/* Exercise Instructions Drawer/Modal */}
      <Modal isOpen={showGuide} onClose={() => setShowGuide(false)} title="Hướng dẫn bài tập">
        <div className="space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">{exercise.goal}</p>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-studio-primary" />
              Các bước thực hiện
            </h4>
            <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
              {exercise.steps.map((s, i) => (
                <li key={i} className="leading-relaxed">
                  {s}
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Lỗi sai phổ biến
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-600 list-disc list-inside">
              {exercise.commonMistakes.map((m, i) => (
                <li key={i} className="leading-relaxed">
                  {m}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>
    </div>
  );
};
