import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Mic,
  Square,
  Play,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Wind,
  Sparkles,
  Loader2,
  Volume2,
} from 'lucide-react';
import { AudioEngine, classifyMicError, computeStabilityPct, type MicErrorInfo } from '../../core/audio/AudioEngine';
import { playHissDemo, stopDemoAudio } from '../../core/audio/demoSynth';
import { VoiceRecorder, type RecordingResult } from '../../core/audio/recorder';
import { saveRecording } from '../../core/storage/audioVault';
import { useProgressStore } from '../../core/storage/progressStore';
import { BASELINE_CONFIG, getPillarById } from '../../data/seedData';
import type { BaselineSummary, PillarId, SessionMetrics } from '../../core/types/voice';
import {
  computeDynamicRangeDb,
  computePitchRangeSemitones,
  scoreReadingKaraoke,
} from '../practice/scoring';
import { Button } from '../../shared/Button';
import { Card } from '../../shared/Card';
import { Badge } from '../../shared/Badge';
import { AudioPlayerCard } from '../practice/components/AudioPlayerCard';
import { ExerciseIllustration } from '../practice/components/ExerciseIllustration';

interface BaselineTestPageProps {
  onExit: () => void;
}

type BaselineStep = 'intro' | 'step1_breath' | 'step2_reading' | 'result';

function renderBaselineText(text: string, emphasisWords: string[]): React.ReactNode {
  const tokens = text.split(/(\/\/|\/)/g);
  const escaped = emphasisWords
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  const lowerSet = emphasisWords.map((w) => w.toLowerCase());

  return tokens.map((token, idx) => {
    if (token === '//') {
      return (
        <span
          key={idx}
          className="inline-flex items-center gap-0.5 mx-1.5 px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-700 text-sm font-bold align-middle"
        >
          <Wind className="w-3.5 h-3.5" />
          //
        </span>
      );
    }
    if (token === '/') {
      return (
        <span key={idx} className="mx-1 text-slate-400 font-bold">
          /
        </span>
      );
    }
    if (escaped) {
      const parts = token.split(new RegExp(`(${escaped})`, 'gi'));
      return (
        <React.Fragment key={idx}>
          {parts.map((part, pIdx) =>
            lowerSet.includes(part.toLowerCase()) ? (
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
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export const BaselineTestPage: React.FC<BaselineTestPageProps> = ({ onExit }) => {
  const [step, setStep] = useState<BaselineStep>('intro');
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [micError, setMicError] = useState<MicErrorInfo | null>(null);
  const [isFallback, setIsFallback] = useState(false);

  // Step 1 results
  const [breathSec, setBreathSec] = useState<number>(0);
  const [breathStability, setBreathStability] = useState<number>(0);

  // Step 2 / Final results
  const [summary, setSummary] = useState<BaselineSummary | null>(null);
  const [savedBlob, setSavedBlob] = useState<Blob | null>(null);

  const audioEngineRef = useRef<AudioEngine | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerLabelRef = useRef<HTMLSpanElement | null>(null);

  // Live accumulation refs (never put audio frames in React state)
  const step1AccRef = useRef({ startedAt: 0, activeMs: 0, dbSamples: [] as number[] });
  const step2AccRef = useRef({
    startedAt: 0,
    activeMs: 0,
    totalMs: 0,
    dbSamples: [] as number[],
    pitchSamples: [] as number[],
  });

  const saveBaseline = useProgressStore((s) => s.saveBaseline);

  const stopAudioHard = useCallback(() => {
    stopDemoAudio();
    setIsPlayingDemo(false);
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
    }
    if (audioEngineRef.current) {
      audioEngineRef.current.stop();
      audioEngineRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAudioHard();
    };
  }, [stopAudioHard]);

  // 60fps canvas animation for Step 1 & Step 2
  useEffect(() => {
    if (!isRecording) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;

      const { width, height } = canvas;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      if (step === 'step1_breath') {
        const elapsed = (now - step1AccRef.current.startedAt) / 1000;
        if (!isFallback && audioEngineRef.current) {
          const frame = audioEngineRef.current.getFrameMetrics(-45);
          if (frame.isVoiceActive) {
            step1AccRef.current.activeMs += dt;
            step1AccRef.current.dbSamples.push(frame.db);
          }

          // Waveform
          ctx.strokeStyle = frame.isVoiceActive ? '#10B981' : '#38BDF8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const wf = frame.waveform;
          const stepIdx = Math.max(1, Math.floor(wf.length / width));
          let x = 0;
          for (let i = 0; i < wf.length; i += stepIdx) {
            const y = height / 2 + wf[i] * height * 0.85;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += width / (wf.length / stepIdx);
          }
          ctx.stroke();

          if (timerLabelRef.current) {
            timerLabelRef.current.textContent = `${(step1AccRef.current.activeMs / 1000).toFixed(1)}s`;
          }
        } else {
          step1AccRef.current.activeMs = elapsed * 1000;
          if (timerLabelRef.current) {
            timerLabelRef.current.textContent = `${elapsed.toFixed(1)}s`;
          }
          const prog = Math.min(1, elapsed / 20);
          ctx.fillStyle = '#10B981';
          ctx.fillRect(16, height / 2 - 10, (width - 32) * prog, 20);
        }
      } else if (step === 'step2_reading') {
        const elapsed = (now - step2AccRef.current.startedAt) / 1000;
        step2AccRef.current.totalMs += dt;

        if (!isFallback && audioEngineRef.current) {
          const frame = audioEngineRef.current.getFrameMetrics(-44);
          if (frame.isVoiceActive) {
            step2AccRef.current.activeMs += dt;
            step2AccRef.current.dbSamples.push(frame.db);
            if (frame.pitchHz !== null) {
              step2AccRef.current.pitchSamples.push(frame.pitchHz);
            }
          }

          ctx.strokeStyle = frame.isVoiceActive ? '#34D399' : '#64748B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const wf = frame.waveform;
          const stepIdx = Math.max(1, Math.floor(wf.length / width));
          let x = 0;
          for (let i = 0; i < wf.length; i += stepIdx) {
            const y = height / 2 + wf[i] * height * 0.8;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += width / (wf.length / stepIdx);
          }
          ctx.stroke();
        }

        if (timerLabelRef.current) {
          timerLabelRef.current.textContent = `${elapsed.toFixed(1)}s`;
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isRecording, isFallback, step]);

  const beginMicStep = async (targetStep: 'step1_breath' | 'step2_reading', recordBlob: boolean) => {
    setMicError(null);
    setIsRequestingMic(true);
    stopAudioHard();

    if (targetStep === 'step1_breath') {
      step1AccRef.current = { startedAt: performance.now(), activeMs: 0, dbSamples: [] };
    } else {
      step2AccRef.current = {
        startedAt: performance.now(),
        activeMs: 0,
        totalMs: 0,
        dbSamples: [],
        pitchSamples: [],
      };
    }

    try {
      const engine = new AudioEngine();
      const stream = await engine.start();
      audioEngineRef.current = engine;
      setIsFallback(false);

      if (recordBlob) {
        const rec = new VoiceRecorder();
        rec.start(stream);
        recorderRef.current = rec;
      }

      setIsRequestingMic(false);
      setIsRecording(true);
    } catch (err) {
      stopAudioHard();
      setIsRequestingMic(false);
      setMicError(classifyMicError(err));
    }
  };

  const startFallbackForCurrentStep = () => {
    setMicError(null);
    setIsFallback(true);
    if (step === 'step1_breath') {
      step1AccRef.current = { startedAt: performance.now(), activeMs: 0, dbSamples: [] };
    } else {
      step2AccRef.current = {
        startedAt: performance.now(),
        activeMs: 0,
        totalMs: 0,
        dbSamples: [],
        pitchSamples: [],
      };
    }
    setIsRecording(true);
  };

  const finishStep1 = () => {
    const acc = step1AccRef.current;
    const measuredSec = Number(Math.max(1, acc.activeMs / 1000).toFixed(1));
    const stability = isFallback ? 75 : computeStabilityPct(acc.dbSamples);
    stopAudioHard();
    setBreathSec(measuredSec);
    setBreathStability(stability);
    setStep('step2_reading');
  };

  const finishStep2 = async () => {
    const acc = step2AccRef.current;
    const elapsedSec = Math.max(5, (performance.now() - acc.startedAt) / 1000);

    let recResult: RecordingResult | null = null;
    if (recorderRef.current) {
      recResult = await recorderRef.current.stop();
      recorderRef.current = null;
    }
    stopAudioHard();

    const avgPitchHz =
      acc.pitchSamples.length > 0
        ? Math.round(acc.pitchSamples.reduce((a, b) => a + b, 0) / acc.pitchSamples.length)
        : null;
    const pitchRangeSemitones = computePitchRangeSemitones(acc.pitchSamples);
    const dynamicRangeDb = computeDynamicRangeDb(acc.dbSamples);
    const pauseRatioPct =
      acc.totalMs > 0 ? ((acc.totalMs - acc.activeMs) / acc.totalMs) * 100 : 15;
    const estimatedWpm = Math.round((BASELINE_CONFIG.wordCount / elapsedSec) * 60);

    // Recommend primary pillar based on baseline diagnostics
    let recommendedPillar: PillarId = 'toc_do_nhan_nha';
    if (breathSec < 12) {
      recommendedPillar = 'hoi_tho';
    } else if (!isFallback && pitchRangeSemitones > 0 && pitchRangeSemitones < 3) {
      recommendedPillar = 'tram_bong';
    } else if (estimatedWpm > 165 || estimatedWpm < 115) {
      recommendedPillar = 'toc_do_nhan_nha';
    } else {
      recommendedPillar = 'cong_huong';
    }

    const readingMetrics: SessionMetrics = scoreReadingKaraoke({
      totalWords: BASELINE_CONFIG.wordCount,
      durationSec: elapsedSec,
      pauseRatioPct,
      dynamicRangeDb,
      avgPitchHz: avgPitchHz ?? undefined,
      pitchRangeSemitones,
      usedFallbackTimer: isFallback,
    });

    const recordingId = `baseline_${Date.now()}`;
    if (recResult && recResult.blob.size > 0) {
      setSavedBlob(recResult.blob);
      try {
        await saveRecording({
          id: recordingId,
          exerciseId: 'baseline_reading',
          exerciseTitle: 'Ngày 1 – Bản ghi gốc (Baseline)',
          createdAt: new Date().toISOString(),
          durationSec: recResult.durationSec,
          mimeType: recResult.mimeType,
          blob: recResult.blob,
          isBaseline: true,
          metrics: readingMetrics,
        });
      } catch {
        // Non-fatal
      }
    }

    const baselineSummary: BaselineSummary = {
      completedAt: new Date().toISOString(),
      breathDurationSec: breathSec,
      breathStabilityPct: breathStability,
      avgPitchHz,
      pitchRangeSemitones,
      estimatedWpm,
      recommendedPillar,
      recordingId: recResult ? recordingId : undefined,
    };

    saveBaseline(baselineSummary);
    setSummary(baselineSummary);
    setStep('result');
  };

  const breathLevel =
    breathSec < 12
      ? { label: 'Hơi yếu (cần luyện hơi bụng)', color: '#F59E0B' }
      : breathSec <= 20
      ? { label: 'Trung bình (khá ổn)', color: '#0F766E' }
      : { label: 'Nền tảng hơi tốt', color: '#10B981' };

  const recPillarInfo = summary ? getPillarById(summary.recommendedPillar) : undefined;

  return (
    <div className="min-h-screen bg-studio-bg flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-studio-border px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              stopAudioHard();
              onExit();
            }}
            className="p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-studio-primary">
              Đánh giá đầu vào 90 giây
            </p>
            <h1 className="text-sm sm:text-base font-bold text-slate-900">
              {step === 'intro' && 'Chuẩn bị kiểm tra giọng nói'}
              {step === 'step1_breath' && 'Bước 1/2 · Đo sức bền hơi thở'}
              {step === 'step2_reading' && 'Bước 2/2 · Đọc đoạn văn chuẩn'}
              {step === 'result' && 'Hồ sơ giọng nói Ngày 1'}
            </h1>
          </div>
          <div className="w-9" />
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {micError && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-950">{micError.title}</p>
                  <p className="text-xs text-amber-900 mt-0.5">{micError.message}</p>
                </div>
              </div>
              <Button variant="primary" size="sm" onClick={startFallbackForCurrentStep}>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Tiếp tục không cần Micro (Timer)</span>
              </Button>
            </div>
          )}

          {step === 'intro' && (
            <Card padding="lg" className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-studio-primary flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Lưu mốc giọng nói Ngày 1</h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Chỉ mất 90 giây để đo sức hơi, cao độ, tốc độ nói và lưu bản thu gốc.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <Badge color="#0EA5E9">Bước 1 · 30 giây</Badge>
                  <p className="text-sm font-bold text-slate-900 pt-1">Xì hơi đều "Sss"</p>
                  <p className="text-xs text-slate-600">
                    Lấy 1 hơi bụng sâu và xì tiếng "Sss" đều lâu nhất có thể.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <Badge color="#10B981">Bước 2 · 60 giây</Badge>
                  <p className="text-sm font-bold text-slate-900 pt-1">Đọc đoạn văn 78 từ</p>
                  <p className="text-xs text-slate-600">
                    Đọc tự nhiên theo dấu ngắt nghỉ để đo tốc độ, trầm bổng và lưu bản ghi Ngày 1.
                  </p>
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => setStep('step1_breath')}
              >
                <span>Bắt đầu Bước 1</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Card>
          )}

          {step === 'step1_breath' && (
            <Card padding="lg" className="space-y-5 text-center">
              <div className="space-y-1">
                <Badge color="#0EA5E9">Bước 1 / 2 · Sức bền hơi thở</Badge>
                <h2 className="text-xl font-bold text-slate-900 pt-1">Xì hơi đều "Ssssss..."</h2>
              </div>

              {/* Clear step-by-step instructions + Hiss audio sample */}
              <div className="text-left rounded-2xl bg-teal-50/70 border border-teal-200/80 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-teal-800">
                    Cách làm đúng:
                  </span>
                  {!isRecording && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlayingDemo) {
                          stopDemoAudio();
                          setIsPlayingDemo(false);
                        } else {
                          setIsPlayingDemo(true);
                          playHissDemo(4, () => setIsPlayingDemo(false));
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border ${
                        isPlayingDemo
                          ? 'bg-studio-primary text-white border-studio-primary'
                          : 'bg-white text-studio-primary border-teal-300'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isPlayingDemo ? 'Đang phát mẫu (Dừng)' : 'Nghe mẫu tiếng "Sss"'}</span>
                    </button>
                  )}
                </div>
                <ExerciseIllustration kind="hiss_teeth" />
                <ol className="space-y-1.5 text-xs sm:text-sm text-slate-800">
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-studio-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>Bấm nút <strong>Bắt đầu đo hơi</strong> bên dưới, sau đó hít 1 hơi sâu xuống bụng (vai thả lỏng).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-studio-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>Cắn nhẹ hai hàm răng, ép bụng đẩy hơi mảnh qua khe răng tạo tiếng <strong>"Ssssss..."</strong> đều nhất có thể.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-studio-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>Khi cạn hơi thì bấm nút đỏ <strong>Hết hơi · Sang Bước 2</strong>.</span>
                  </li>
                </ol>
              </div>

              <div className="py-2">
                <span
                  ref={timerLabelRef}
                  className="text-5xl font-bold text-slate-900 tabular-nums"
                >
                  0.0s
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
                <canvas ref={canvasRef} width={600} height={140} className="w-full h-36 block" />
              </div>

              <div className="pt-2 flex justify-center">
                {isRequestingMic ? (
                  <Button variant="secondary" disabled>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang kết nối Micro...</span>
                  </Button>
                ) : !isRecording ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => beginMicStep('step1_breath', false)}
                  >
                    <Mic className="w-5 h-5" />
                    <span>Bắt đầu đo hơi</span>
                  </Button>
                ) : (
                  <Button variant="danger" size="lg" onClick={finishStep1}>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Hết hơi · Sang Bước 2</span>
                  </Button>
                )}
              </div>
            </Card>
          )}

          {step === 'step2_reading' && (
            <Card padding="lg" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge color="#10B981">Bước 2 / 2 · Đoạn văn chuẩn (78 từ)</Badge>
                <span
                  ref={timerLabelRef}
                  className="text-sm font-bold text-studio-primary tabular-nums"
                >
                  0.0s
                </span>
              </div>

              <div className="rounded-xl bg-teal-50/70 border border-teal-200/80 p-3.5 text-xs sm:text-sm text-teal-950 leading-relaxed space-y-3">
                <p>
                  <strong>Hướng dẫn:</strong> Bấm <strong>Bắt đầu đọc & thu âm</strong>, sau đó đọc tự nhiên đoạn văn bên dưới. Gặp dấu <strong>/</strong> nghỉ ngắn, gặp <strong>//</strong> lấy hơi nhẹ, và nhấn rõ vào các chữ <strong>in đậm</strong>. Đọc xong bấm nút đỏ để lưu.
                </p>
                <ExerciseIllustration kind="karaoke_pausing" />
              </div>

              <p className="text-[20px] sm:text-[22px] leading-[1.7] font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-2xl p-5">
                {renderBaselineText(BASELINE_CONFIG.readingText, BASELINE_CONFIG.emphasisWords)}
              </p>

              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                <canvas ref={canvasRef} width={600} height={80} className="w-full h-20 block" />
              </div>

              <div className="flex justify-center pt-1">
                {isRequestingMic ? (
                  <Button variant="secondary" disabled>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang kết nối Micro...</span>
                  </Button>
                ) : !isRecording ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => beginMicStep('step2_reading', true)}
                  >
                    <Mic className="w-5 h-5" />
                    <span>Bắt đầu đọc & thu âm</span>
                  </Button>
                ) : (
                  <Button variant="danger" size="lg" onClick={finishStep2}>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Đọc xong · Lưu Bản ghi Ngày 1</span>
                  </Button>
                )}
              </div>
            </Card>
          )}

          {step === 'result' && summary && (
            <div className="space-y-5">
              <Card padding="lg" className="space-y-5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 shrink-0" />
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Đã lưu Bản ghi gốc Ngày 1!
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Sau 7 và 14 ngày luyện tập, bạn có thể nghe lại bản thu này trong Kho thu âm để thấy rõ sự thay đổi.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Sức bền hơi</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {summary.breathDurationSec}s
                    </p>
                    <p className="text-[11px] font-semibold mt-0.5" style={{ color: breathLevel.color }}>
                      {breathLevel.label}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Độ ổn định hơi</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {summary.breathStabilityPct}%
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Tốc độ nói</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {summary.estimatedWpm} WPM
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Chuẩn: 130–160</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Cao độ & Biên độ</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {summary.avgPitchHz ? `${summary.avgPitchHz} Hz` : '--'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {summary.pitchRangeSemitones > 0
                        ? `${summary.pitchRangeSemitones} st${
                            summary.pitchRangeSemitones < 3 ? ' (hơi đều)' : ''
                          }`
                        : 'Đã hiệu chuẩn'}
                    </p>
                  </div>
                </div>

                {recPillarInfo && (
                  <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200">
                    <p className="text-xs font-bold uppercase text-teal-800">
                      Trụ cột ưu tiên cho bạn
                    </p>
                    <p className="text-sm font-semibold text-teal-950 mt-1">
                      {recPillarInfo.name} — Lộ trình 14 ngày sẽ giúp bạn cải thiện từng bước ngay từ hôm nay.
                    </p>
                  </div>
                )}

                <Button variant="primary" size="lg" fullWidth onClick={onExit}>
                  <span>Vào Lộ trình Ngày 1 ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Card>

              {savedBlob && (
                <AudioPlayerCard
                  blob={savedBlob}
                  title="Nghe lại Bản ghi gốc Ngày 1 của bạn"
                />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
