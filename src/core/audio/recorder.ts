const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/webm',
] as const;

export function selectSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    return '';
  }
  for (const mime of PREFERRED_MIME_TYPES) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;
  private mimeType = '';

  start(stream: MediaStream): boolean {
    if (typeof MediaRecorder === 'undefined') {
      return false;
    }

    this.chunks = [];
    this.mimeType = selectSupportedMimeType();

    try {
      this.mediaRecorder = this.mimeType
        ? new MediaRecorder(stream, { mimeType: this.mimeType })
        : new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.startedAt = performance.now();
      this.mediaRecorder.start(250);
      return true;
    } catch {
      this.mediaRecorder = null;
      return false;
    }
  }

  stop(): Promise<RecordingResult | null> {
    return new Promise((resolve) => {
      const recorder = this.mediaRecorder;
      if (!recorder || recorder.state === 'inactive') {
        this.mediaRecorder = null;
        resolve(null);
        return;
      }

      const elapsedSec = Math.max(0.1, (performance.now() - this.startedAt) / 1000);
      const effectiveMime = recorder.mimeType || this.mimeType || 'audio/webm';

      recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: effectiveMime });
        this.chunks = [];
        this.mediaRecorder = null;
        resolve({
          blob,
          mimeType: effectiveMime,
          durationSec: Number(elapsedSec.toFixed(1)),
        });
      };

      recorder.onerror = () => {
        this.chunks = [];
        this.mediaRecorder = null;
        resolve(null);
      };

      try {
        recorder.stop();
      } catch {
        this.mediaRecorder = null;
        resolve(null);
      }
    });
  }

  cancel(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
