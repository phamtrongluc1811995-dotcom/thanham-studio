import React, { useEffect, useState } from 'react';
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
  Volume2,
  BookOpen,
} from 'lucide-react';
import { Button } from '../../shared/Button';
import { Modal } from '../../shared/Modal';
import { Badge } from '../../shared/Badge';
import { getExerciseById, getPillarById } from '../../data/seedData';
import { useProgressStore } from '../../core/storage/progressStore';
import {
  playHissDemo,
  playHumDemo,
  playPitchGlideDemo,
  stopDemoAudio,
} from '../../core/audio/demoSynth';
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
import {
  ExerciseIllustration,
  resolveIllustrationKind,
} from './components/ExerciseIllustration';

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
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const exercise = getExerciseById(exerciseIds[currentIndex] ?? '');
  const pillar = exercise ? getPillarById(exercise.pillar) : undefined;
  const basePitchHz = useProgressStore((s) => s.basePitchHz);

  useEffect(() => {
    stopDemoAudio();
    setIsPlayingDemo(false);
    return () => {
      stopDemoAudio();
    };
  }, [exercise?.id]);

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
    stopDemoAudio();
    stopAudioHard();
    onExit();
  };

  const canPlayAudioDemo =
    exercise.id === 'ex_hiss_15s' ||
    exercise.id === 'ex_hiss_25s' ||
    exercise.id === 'ex_humming_resonance' ||
    exercise.type === 'pitch_glide';

  const handleToggleDemo = () => {
    if (isPlayingDemo) {
      stopDemoAudio();
      setIsPlayingDemo(false);
      return;
    }
    setIsPlayingDemo(true);
    const onDone = () => setIsPlayingDemo(false);
    if (exercise.id === 'ex_hiss_15s' || exercise.id === 'ex_hiss_25s') {
      playHissDemo(4, onDone);
    } else if (exercise.id === 'ex_humming_resonance') {
      playHumDemo(basePitchHz, 3.5, onDone);
    } else if (exercise.type === 'pitch_glide') {
      const cfg = exercise.config as PitchGlideConfig;
      playPitchGlideDemo(cfg.pattern, basePitchHz, 4.5, onDone);
    } else {
      setIsPlayingDemo(false);
    }
  };

  const handleStartSession = () => {
    stopDemoAudio();
    setIsPlayingDemo(false);
    void startSession();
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
            <div className="bg-white border border-studio-border rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
              {/* Inline Step-by-Step Guide visible immediately in idle state */}
              {roomState === 'idle' && (
                <div className="rounded-2xl bg-teal-50/70 border border-teal-200/80 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-800">
                      <BookOpen className="w-4 h-4 text-studio-primary" />
                      <span>Hướng dẫn cách tập</span>
                    </div>
                    {canPlayAudioDemo && (
                      <button
                        type="button"
                        onClick={handleToggleDemo}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          isPlayingDemo
                            ? 'bg-studio-primary text-white border-studio-primary'
                            : 'bg-white text-studio-primary border-teal-300 hover:bg-teal-50'
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{isPlayingDemo ? 'Đang phát mẫu (Dừng)' : 'Nghe âm mẫu'}</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-teal-950 font-medium leading-relaxed">
                    {exercise.goal}
                  </p>

                  <ExerciseIllustration
                    kind={resolveIllustrationKind(exercise.id, exercise.type)}
                  />

                  <ol className="space-y-1.5 text-xs sm:text-sm text-slate-800">
                    {exercise.steps.map((stepText, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-studio-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>

                  {exercise.commonMistakes.length > 0 && (
                    <div className="pt-2 border-t border-teal-200/70 text-xs text-amber-800 flex items-start gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Lưu ý tránh:</strong> {exercise.commonMistakes[0]}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Compact reminder strip while actively recording/practicing */}
              {roomState === 'active' && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs text-slate-700">
                  <p className="leading-relaxed">
                    <strong className="text-studio-primary">Đang tập: </strong>
                    {exercise.steps[1] ?? exercise.steps[0]}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowGuide(true)}
                    className="shrink-0 font-semibold text-studio-primary underline"
                  >
                    Xem đủ
                  </button>
                </div>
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
                onClick={handleStartSession}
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
          <ExerciseIllustration
            kind={resolveIllustrationKind(exercise.id, exercise.type)}
          />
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
