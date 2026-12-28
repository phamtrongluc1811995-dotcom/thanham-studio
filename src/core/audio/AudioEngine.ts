import type { AudioFrameMetrics } from '../types/voice';
import { detectPitchHz, PitchMedianFilter } from './pitchDetector';

export type MicErrorCode =
  | 'permission_denied'
  | 'no_device'
  | 'insecure_context'
  | 'not_supported'
  | 'device_busy'
  | 'unknown';

export interface MicErrorInfo {
  code: MicErrorCode;
  title: string;
  message: string;
}

export function classifyMicError(err: unknown): MicErrorInfo {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      code: 'insecure_context',
      title: 'Cần kết nối HTTPS để dùng Micro',
      message:
        'Trình duyệt di động (đặc biệt iOS Safari) chặn Micro khi chạy qua HTTP. Hãy mở ứng dụng qua HTTPS hoặc dùng chế độ tập không cần Micro bên dưới.',
    };
  }

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      code: 'not_supported',
      title: 'Trình duyệt chưa hỗ trợ thu âm',
      message:
        'Trình duyệt hiện tại không hỗ trợ Web Audio / Micro. Bạn vẫn có thể luyện nhịp thở và đọc Karaoke bằng chế độ hẹn giờ.',
    };
  }

  const domErr = err as { name?: string } | null;
  const name = domErr?.name ?? '';

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      code: 'permission_denied',
      title: 'Chưa được cấp quyền Micro',
      message:
        'Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cho phép Micro, hoặc chọn "Tập không cần Micro" để tiếp tục ngay.',
    };
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      code: 'no_device',
      title: 'Không tìm thấy Micro',
      message:
        'Thiết bị chưa gắn micro hoặc tai nghe. Bạn có thể chuyển sang chế độ tập không cần Micro (Timer).',
    };
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      code: 'device_busy',
      title: 'Micro đang được ứng dụng khác sử dụng',
      message:
        'Hãy đóng các ứng dụng gọi điện/ghi âm khác rồi thử lại, hoặc dùng chế độ tập không cần Micro.',
    };
  }

  return {
    code: 'unknown',
    title: 'Không thể khởi động Micro',
    message:
      'Đã xảy ra sự cố khi kết nối Micro. Bạn có thể thử lại hoặc dùng chế độ tập không cần Micro.',
  };
}

/**
 * Compute RMS -> dBFS from time-domain buffer.
 */
export function computeDbFromBuffer(buffer: Float32Array): number {
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    const x = buffer[i];
    sumSq += x * x;
  }
  const rms = Math.sqrt(sumSq / buffer.length);
  return rms > 1e-6 ? 20 * Math.log10(rms) : -100;
}

/**
 * Compute breath/volume stability (0..100%) from standard deviation of active dB samples.
 * Formula from docs/05_tech_architecture.md: clamp(100 - stdDevDb * 8, 0, 100).
 */
export function computeStabilityPct(dbSamples: number[]): number {
  if (dbSamples.length < 2) return 0;
  const mean = dbSamples.reduce((acc, v) => acc + v, 0) / dbSamples.length;
  let variance = 0;
  for (const v of dbSamples) {
    const diff = v - mean;
    variance += diff * diff;
  }
  const stdDev = Math.sqrt(variance / dbSamples.length);
  return Math.max(0, Math.min(100, Math.round(100 - stdDev * 8)));
}

export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private buffer: Float32Array<ArrayBuffer> = new Float32Array(2048);
  private readonly pitchFilter = new PitchMedianFilter(5);
  private noiseFloorDb: number | null = null;

  /**
   * Must be invoked inside a user gesture (click/tap) for iOS Safari compatibility.
   */
  async start(): Promise<MediaStream> {
    this.stop();

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      throw new Error('INSECURE_CONTEXT');
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('MEDIA_DEVICES_UNSUPPORTED');
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('AUDIO_CONTEXT_UNSUPPORTED');
    }

    // Create/resume AudioContext immediately inside user click handler
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false, // Disabled to accurately measure volume stability & emphasis
        },
      });
    } catch (err) {
      await ctx.close().catch(() => undefined);
      throw err;
    }

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.2;

    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);

    this.audioContext = ctx;
    this.analyser = analyser;
    this.sourceNode = source;
    this.stream = stream;
    this.buffer = new Float32Array(analyser.fftSize);
    this.pitchFilter.reset();
    this.noiseFloorDb = null;

    return stream;
  }

  getStream(): MediaStream | null {
    return this.stream;
  }

  setNoiseFloorDb(db: number): void {
    this.noiseFloorDb = db;
  }

  /**
   * Read real-time audio metrics synchronously on requestAnimationFrame (60fps).
   */
  getFrameMetrics(minDbThreshold = -45): AudioFrameMetrics {
    if (!this.analyser || !this.audioContext) {
      return {
        db: -100,
        pitchHz: null,
        isVoiceActive: false,
        waveform: this.buffer,
      };
    }

    this.analyser.getFloatTimeDomainData(this.buffer);
    const db = computeDbFromBuffer(this.buffer);

    // Effective threshold respects optional calibrated ambient room noise floor
    const effectiveThreshold =
      this.noiseFloorDb !== null ? Math.max(minDbThreshold, this.noiseFloorDb + 6) : minDbThreshold;

    const isVoiceActive = db > effectiveThreshold;
    const rawPitch = isVoiceActive
      ? detectPitchHz(this.buffer, this.audioContext.sampleRate)
      : null;
    const pitchHz = this.pitchFilter.push(rawPitch);

    return {
      db,
      pitchHz,
      isVoiceActive,
      waveform: this.buffer,
    };
  }

  /**
   * Always stops all MediaStreamTracks to immediately turn off the OS microphone indicator.
   */
  stop(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      this.stream = null;
    }

    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }

    this.analyser = null;

    if (this.audioContext) {
      const ctx = this.audioContext;
      this.audioContext = null;
      ctx.close().catch(() => undefined);
    }

    this.pitchFilter.reset();
  }
}
