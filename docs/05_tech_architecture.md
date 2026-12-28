# 05. Kiến Trúc Kỹ Thuật & Audio DSP Engine (Web / PWA)

Tài liệu thiết kế kiến trúc mã nguồn, thuật toán xử lý âm thanh thời gian thực (Web Audio API) và lộ trình build 4 Milestone dành riêng cho **Antigravity**.

## 1. Tech Stack Chuẩn Hóa (Tối ưu tốc độ build & độ ổn định)

* **Framework:** React 18 + Vite + TypeScript (Strict mode).

* **Styling & Icons:** Tailwind CSS + `lucide-react`.

* **State & Storage:** Zustand (quản lý trạng thái phiên tập nhẹ, dễ debug) + `localStorage` (tiến độ, streak, điểm số) + `idb` (wrapper nhỏ gọn cho IndexedDB lưu file ghi âm `Blob`).

* **Audio & Visualization:** Web Audio API thuần (`AudioContext`, `AnalyserNode`, `MediaRecorder`) + HTML5 `<canvas>` 60fps (không phụ thuộc thư viện nặng dễ xung đột).

* **Biểu đồ tiến bộ:** SVG chart tự vẽ nhẹ hoặc `recharts`.

* **PWA:** `vite-plugin-pwa` để cài lên màn hình chính điện thoại (iOS/Android) và dùng offline.

## 2. Thiết Kế Audio DSP Engine (`src/audio/AudioEngine.ts`)

Toàn bộ phân tích giọng nói chạy **100% trên trình duyệt** với độ trễ `< 30ms`.

### 2.1. Quản lý Micro & Tương thích iOS Safari / Android Chrome

* Chỉ khởi tạo hoặc gọi `audioContext.resume()` **bên trong sự kiện click của người dùng** (user gesture) để tránh bị Safari chặn autoplay/audio context.

* Cấu hình `getUserMedia`:

  ```
  navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: false // Tắt AGC để đo độ ổn định âm lượng (dB) và nhấn nhá chính xác
    }
  });
  
  ```

* Đóng sạch mọi `MediaStreamTrack` (`track.stop()`) khi thoát khỏi Practice Room để tắt biểu tượng micro trên thanh trạng thái điện thoại.

### 2.2. Đo Âm Lượng (RMS → dBFS) & Phát Hiện Giọng Nói (VAD)

* Dùng `AnalyserNode` với `fftSize = 2048` và `getFloatTimeDomainData(buffer)`.

* Tính RMS và đổi sang dBFS:

  ```
  const rms = Math.sqrt(buffer.reduce((sum, x) => sum + x * x, 0) / buffer.length);
  const db = rms > 1e-6 ? 20 * Math.log10(rms) : -100;
  
  ```

* **Noise Gate / VAD:** Giọng nói hoặc tiếng xì `"Sss"` được tính là đang hoạt động khi `db > minDbThreshold` (mặc định `-45 dBFS`, có thể tự hiệu chuẩn theo độ ồn phòng trong 1 giây đầu).

* **Đo Độ Ổn Định Hơi (`stabilityPct`):** Thu thập mảng mẫu `db` trong các khung hình đang phát âm; tính độ lệch chuẩn `stdDevDb`. Quy đổi: `stabilityPct = clamp(100 - stdDevDb * 8, 0, 100)`.

### 2.3. Phát Hiện Cao Độ Cơ Bản F0 (Pitch Detection – Autocorrelation)

* Dùng thuật toán **Normalized Autocorrelation** (hoặc YIN giản lược) chạy trực tiếp trên `Float32Array` (2048 mẫu ở 44.1kHz/48kHz), giới hạn dải tìm kiếm cho giọng nói người: **75 Hz – 450 Hz**.

* **Làm mượt (Smoothing):** Áp dụng bộ lọc trung vị (Median filter 3–5 frame) để loại bỏ các điểm nhảy octave đột ngột (octave jumps) khi vẽ đường Pitch trên Canvas.

* **Chuyển sang Bán cung (Semitones)** tương đối so với giọng gốc `basePitchHz` của người dùng:

  ```
  const semitonesFromBase = 12 * Math.log2(currentHz / basePitchHz);
  
  ```

  Việc dùng `semitones` giúp cả giọng nam trầm (110 Hz) lẫn giọng nữ cao (220 Hz) đều chơi trò chơi **Trầm Bổng** công bằng trên cùng một đường cong chuẩn.

### 2.4. Ghi Âm & Lưu Trữ Cục Bộ (`MediaRecorder` + IndexedDB)

* Tự động chọn MIME type trình duyệt hỗ trợ theo thứ tự ưu tiên: `audio/webm;codecs=opus` → `audio/mp4` (Safari/iOS) → `audio/webm`.

* Khi dừng ghi âm, gom các chunk thành `Blob`, lưu vào IndexedDB store `recordings` kèm metadata (`id`, `exerciseId`, `createdAt`, `durationSec`, `isBaseline`, `metrics`).

* Luôn gọi `URL.revokeObjectURL(url)` khi unmount trình phát audio để tránh rò rỉ bộ nhớ.

## 3. Cấu Trúc Thư Mục Dự Án

```
src/
├── assets/
│   └── seed.json                  # Copy từ docs/03_exercises_seed.json
├── types/
│   └── voice.ts                   # Toàn bộ TypeScript interfaces
├── audio/
│   ├── AudioEngine.ts             # Quản lý AudioContext, dB, Pitch, VAD
│   ├── pitchDetector.ts           # Thuật toán Autocorrelation + Median smoothing
│   └── recorder.ts                # MediaRecorder đa trình duyệt
├── storage/
│   ├── progressStore.ts           # Zustand + localStorage (streak, completed days, metrics)
│   └── audioVault.ts              # IndexedDB CRUD cho bản ghi âm Blob
├── components/
│   ├── layout/
│   │   └── AppShell.tsx           # Sidebar (Desktop) + BottomNav (Mobile)
│   ├── visualizers/
│   │   ├── BreathingCircle.tsx    # Vòng tròn nhịp thở / Cười-Chu
│   │   ├── WaveformCanvas.tsx     # Sóng âm 60fps + Thanh dB mục tiêu
│   │   └── PitchCurveCanvas.tsx   # Trò chơi Trầm Bổng (đường mẫu vs giọng thật)
│   └── practice/
│       ├── KaraokeReader.tsx      # Chữ chạy Karaoke có /, // và từ khóa nhấn
│       ├── AudioPlayerCard.tsx    # Trình phát lại bản thu + nút so sánh
│       └── SessionSummary.tsx     # Chấm điểm & 1 gợi ý sửa
├── pages/
│   ├── HomePage.tsx               # Lộ trình 14 ngày + Streak
│   ├── BaselineTestPage.tsx       # Test đầu vào 90 giây
│   ├── PracticeRoomPage.tsx       # Phòng luyện tập thống nhất cho 4 loại bài
│   ├── LibraryPage.tsx            # Thư viện 16 bài tập + bộ lọc trụ cột
│   └── ProgressVaultPage.tsx      # Biểu đồ tiến bộ + So sánh Ngày 1 vs Hôm nay
├── App.tsx
└── main.tsx

```

## 4. Core TypeScript Interfaces (`src/types/voice.ts`)

```
export type PillarId =
  | 'hoi_tho'
  | 'khau_hinh'
  | 'cong_huong'
  | 'tram_bong'
  | 'toc_do_nhan_nha';

export type ExerciseType =
  | 'breathing_timer'
  | 'sustained_sound'
  | 'pitch_glide'
  | 'reading_karaoke';

export interface ScriptLine {
  text: string;
  emphasisWords?: string[];
  pauseHint?: string;
}

export interface Exercise {
  id: string;
  title: string;
  pillar: PillarId;
  type: ExerciseType;
  difficulty: 1 | 2 | 3;
  durationSec: number;
  sourceInspiration: string;
  goal: string;
  steps: string[];
  commonMistakes: string[];
  config: Record<string, unknown>;
}

export interface DayPlan {
  day: number;
  theme: string;
  focusPillar: PillarId;
  warmupId: string;
  coreId: string;
  practiceId: string;
  dailyTip: string;
}

export interface AudioFrameMetrics {
  db: number;                // -100 .. 0 dBFS
  pitchHz: number | null;    // 75 .. 450 Hz hoặc null nếu không có giọng
  isVoiceActive: boolean;
  waveform: Float32Array;    // Dữ liệu vẽ sóng âm
}

export interface SessionMetrics {
  score: number;             // 0 .. 100
  durationSec: number;
  stabilityPct?: number;
  avgPitchHz?: number;
  pitchMatchPct?: number;
  estimatedWpm?: number;
  pauseRatioPct?: number;
  dynamicRangeDb?: number;
  actionableTip: string;
}

export interface SavedRecording {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  createdAt: string;         // ISO string
  durationSec: number;
  mimeType: string;
  blob: Blob;
  isBaseline: boolean;
  metrics: SessionMetrics;
}

```

## 5. Kế Hoạch Triển Khai 4 Milestone (Cho Antigravity)

* **Milestone 1 (Khung ứng dụng & Dữ liệu):** Khởi tạo Vite + React + TypeScript + Tailwind, copy `docs/03_exercises_seed.json` vào `src/assets/seed.json`, dựng `AppShell`, `HomePage` (lộ trình 14 ngày), `LibraryPage` (lọc 5 trụ cột), và `progressStore`.

* **Milestone 2 (Audio DSP Engine & Audio Vault):** Cài đặt `AudioEngine.ts`, `pitchDetector.ts`, `recorder.ts`, `audioVault.ts` (IndexedDB). Đảm bảo đo được dB thật, Pitch Hz thật, vẽ sóng âm 60fps và có chế độ Fallback Timer khi không có micro.

* **Milestone 3 (Phòng Tập & 4 Chế Độ Tương Tác):** Xây dựng `PracticeRoomPage` kết hợp đủ 4 thành phần: `BreathingCircle`, `WaveformCanvas`, `PitchCurveCanvas`, `KaraokeReader` + `SessionSummary` tính điểm và đưa ra 1 gợi ý sửa cụ thể.

* **Milestone 4 (Test Đầu Vào, So Sánh Ngày 1 & Hoàn Thiện):** Dựng `BaselineTestPage` (90 giây), `ProgressVaultPage` (so sánh âm thanh Ngày 1 vs Hiện tại + biểu đồ tiến bộ), kiểm tra responsive mobile, chạy `tsc --noEmit` và `npm run build` không lỗi.