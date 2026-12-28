# IMPLEMENTATION_PLAN.md — Kế Hoạch Triển Khai ThanhÂm Studio

Tài liệu lập kế hoạch triển khai Web App Luyện Giọng Nói Giao Tiếp (**ThanhÂm Studio**) theo đúng kiến trúc feature-based trong `AGENTS.md` và bộ đặc tả trong `/docs` (`01_voice_methods.md`, `03_curriculum.md`, `03_exercises_seed.json`, `04_prd_and_ux.md`, `05_tech_architecture.md`).

---

## 1. Kiến Trúc Thư Mục & Quy Ước Kỹ Thuật

```text
src/
├── app/
│   ├── App.tsx                  # Root app, điều phối màn hình & Onboarding/Vocal Safety
│   ├── routes.tsx               # Bộ định tuyến nhẹ (hash/state) tương thích offline PWA
│   └── AppShell.tsx             # BottomNav 4 tab (mobile <768px) / Sidebar 240px (desktop)
├── features/
│   ├── home/                    # Lộ trình 14 ngày, Hero Card, Streak, dailyTip, Onboarding
│   ├── baseline/                # Bài Test giọng đầu vào 90 giây & lưu bản ghi Ngày 1
│   ├── practice/                # Phòng tập 5 trạng thái, 4 chế độ tương tác
│   │   ├── components/          # BreathingCircle, WaveformCanvas, PitchCurveCanvas, KaraokeReader, AudioPlayerCard, SessionSummary
│   │   ├── hooks/               # usePracticeSession.ts (state machine + rAF/useRef)
│   │   ├── PracticeRoomPage.tsx
│   │   └── scoring.ts           # Hàm chấm điểm thuần 0–100 & actionableTip
│   ├── library/                 # Thư viện 16 bài tập & bộ lọc 5 trụ cột
│   └── vault/                   # Kho ghi âm (so sánh Ngày 1 vs gần nhất) & Biểu đồ tiến bộ
├── core/
│   ├── audio/
│   │   ├── AudioEngine.ts       # Web Audio API: RMS->dBFS, VAD, Noise Gate, cleanup track
│   │   ├── pitchDetector.ts     # Normalized Autocorrelation (75–450Hz) + Median filter
│   │   └── recorder.ts          # MediaRecorder fallback MIME (opus -> mp4 -> webm)
│   ├── storage/
│   │   ├── audioVault.ts        # IndexedDB CRUD (idb) lưu Blob ghi âm & đo dung lượng
│   │   └── progressStore.ts     # Zustand + localStorage (streak, tiến độ 14 ngày, điểm cao nhất)
│   └── types/
│       └── voice.ts             # Toàn bộ TypeScript interfaces chuẩn (strict)
├── shared/                      # Button, Card, Modal, Badge, ProgressRing
├── data/
│   └── seed.json                # Copy nguyên bản từ docs/03_exercises_seed.json (Single Source of Truth)
└── main.tsx
tests/
├── pitchDetector.test.ts        # Unit test Vitest: sóng sin 120Hz/220Hz, im lặng, semitones
└── scoring.test.ts              # Unit test Vitest: biên 0–100 cho 4 loại bài & actionableTip
```

### Nguyên tắc bất di bất dịch
- **Tech Stack:** Vite + React 18 + TypeScript (strict) + Tailwind CSS + `lucide-react` + `zustand` + `idb` + `vitest` + `vite-plugin-pwa`.
- **Audio DSP 60fps:** Không giả lập dữ liệu âm thanh; tuyệt đối không đẩy waveform hoặc pitch từng frame vào React `useState` (dùng `useRef` + `requestAnimationFrame` vẽ trực tiếp lên `<canvas>`).
- **An toàn Micro & iOS Safari:** Chỉ gọi `audioContext.resume()` trong user click; `autoGainControl: false`; luôn gọi `track.stop()` khi rời Practice Room/unmount; tự chọn MIME `audio/webm;codecs=opus` → `audio/mp4` → `audio/webm`; luôn gọi `URL.revokeObjectURL(url)` khi unmount audio player.
- **State Machine `PracticeRoom`:** `idle` → `requesting_mic` (lỗi → `fallback_timer`) → `active` → `review` → `summary`.
- **Design System (Modern Vocal Studio):** Nền `#F8FAFC`, Card `#FFFFFF`, Viền `#E2E8F0`, Primary `#0F766E` (Teal 700), Recording `#E11D48` (Rose 600), Target `#10B981` (Emerald 500), Warning `#F59E0B` (Amber 500). Font `Be Vietnam Pro`, chữ Karaoke `20px–24px`, `line-height: 1.7`.

---

## 2. Lộ Trình 4 Milestone

### Milestone 1 — Khung dự án & Dữ liệu
- **Nhánh Git:** Khởi tạo git repo (commit tài liệu gốc trên `main`), tạo nhánh `feat/m1-shell`.
- **Công việc chi tiết:**
  1. Khởi tạo dự án Vite + React 18 + TypeScript (strict mode) + Tailwind CSS + `lucide-react` + `zustand` + `idb` + `vitest`.
  2. Copy `docs/03_exercises_seed.json` vào `src/data/seed.json` (giữ nguyên cấu trúc Single Source of Truth).
  3. Tạo `src/core/types/voice.ts` định nghĩa đầy đủ interfaces cho 5 trụ cột, 4 loại cấu hình bài tập, lộ trình 14 ngày, `AudioFrameMetrics`, `SessionMetrics`, `SavedRecording`, `PracticeRoomState`, và trạng thái tiến độ người dùng.
  4. Tạo `src/core/storage/progressStore.ts` (Zustand + `localStorage`): lưu mục tiêu onboarding, ngày hiện tại (1–14), danh sách bài/ngày đã hoàn thành, chuỗi Streak, tổng phút luyện & phút luyện trong ngày (phục vụ nhắc nghỉ sau 20 phút), điểm cao nhất từng bài, chỉ số Baseline và `basePitchHz`.
  5. Xây dựng các UI component dùng chung trong `src/shared/` (`Button`, `Card`, `Modal`, `Badge`, `ProgressRing`).
  6. Dựng `src/app/AppShell.tsx` (Bottom Navigation 4 tab trên mobile `360–430px`: *Hôm nay, Thư viện, Kho thu âm, Tiến bộ*; Sidebar 240px bên trái trên desktop kèm nút *Test lại giọng*), `src/app/routes.tsx`, và `src/app/App.tsx`.
  7. Xây dựng `src/features/home/`:
     - Màn hình Chào mừng / Chọn mục tiêu nhanh cho lần đầu truy cập.
     - Header lời chào theo khung giờ, huy hiệu Streak, tổng phút luyện.
     - Hero Card *Lộ trình Ngày X / 14* (`theme`, `dailyTip`, 3 chặng Khởi động → Kỹ thuật → Thực hành với trạng thái hoàn thành, nút CTA bắt đầu).
     - Dải tiến độ 14 ngày cuộn ngang + lối tắt *Test giọng đầu vào*.
  8. Xây dựng `src/features/library/`: Bộ lọc chip ngang theo 5 trụ cột + *Tất cả*, lưới 16 bài tập (1 cột mobile, 2–3 cột desktop) hiển thị trụ cột, độ khó (1–3 chấm), thời lượng, nguồn cảm hứng (`Thalic Voice` / `Trung Voice`), điểm cao nhất và modal xem nhanh hướng dẫn.
  9. Tạo `README.md` mô tả cách cài đặt, chạy dev/test/build và **lưu ý bắt buộc chạy qua HTTPS** khi test micro trên điện thoại thật (iOS Safari chặn `getUserMedia` trên `http://`).
- **Quality Gates:**
  - `npx tsc --noEmit` (0 lỗi)
  - `npm run build` (thành công)

---

### Milestone 2 — Lõi Audio DSP & Unit Test
- **Nhánh Git:** `feat/m2-audio-dsp` (tách từ kết quả M1).
- **Công việc chi tiết:**
  1. `src/core/audio/pitchDetector.ts`:
     - Cài đặt **Normalized Autocorrelation** trên `Float32Array` (2048 mẫu), giới hạn dải giọng nói người **75 Hz – 450 Hz**.
     - Bộ lọc trung vị (**Median filter 3–5 frames**) khử nhiễu nhảy octave.
     - Hàm `hzToSemitones(currentHz, basePitchHz)` và bộ sinh đường cong mục tiêu cho 3 mẫu (`hill`, `wave`, `steps_6_tones`).
  2. `src/core/audio/AudioEngine.ts`:
     - Khởi tạo/resume `AudioContext` an toàn theo user gesture.
     - Cấu hình `getUserMedia` tắt `autoGainControl: false`, bật `echoCancellation: true`, `noiseSuppression: true`.
     - Tính RMS → dBFS, VAD / Noise Gate (hỗ trợ hiệu chuẩn độ ồn nền 1 giây đầu), tính `stabilityPct = clamp(100 - stdDevDb * 8, 0, 100)`.
     - Chuẩn hóa lỗi micro thân thiện (từ chối quyền, không có thiết bị, trình duyệt không hỗ trợ / HTTP không bảo mật) để UI chuyển mượt sang `fallback_timer`.
     - Hàm `stop()` đóng toàn bộ `MediaStreamTrack` và giải phóng `AudioContext`.
  3. `src/core/audio/recorder.ts`:
     - Wrapper `MediaRecorder` chọn MIME ưu tiên `audio/webm;codecs=opus` → `audio/mp4` → `audio/webm`, xuất `Blob`, `mimeType`, `durationSec`.
  4. `src/core/storage/audioVault.ts`:
     - Sử dụng `idb` tạo DB `thanham-studio-vault`, object store `recordings` (lưu `SavedRecording` gồm `Blob` và metadata), hỗ trợ `saveRecording`, `listRecordings`, `getBaselineRecording`, `getLatestRecording`, `deleteRecording`, `getStorageUsageBytes`.
  5. `src/features/practice/scoring.ts`:
     - Các hàm thuần chấm điểm 0–100 và sinh đúng **1 `actionableTip`** bám sát `docs/03_curriculum.md`:
       - `breathing_timer`: 100 điểm khi hoàn thành đủ chu kỳ.
       - `sustained_sound`: 60% thời lượng + 40% độ ổn định.
       - `pitch_glide`: % khung hình bám trong sai số `±2.5 semitones`.
       - `reading_karaoke`: 40 điểm tốc độ (125–165 WPM) + 30 điểm tỷ lệ nghỉ (10–25%) + 30 điểm độ nhấn nhá (`dynamicRangeDb >= 8 dB`).
  6. Viết Unit Test bằng Vitest:
     - `tests/pitchDetector.test.ts`: Kiểm chứng nhận diện chính xác sóng sin 120 Hz và 220 Hz, tín hiệu im lặng trả về `null`, kiểm tra `hzToSemitones` và bộ lọc trung vị.
     - `tests/scoring.test.ts`: Kiểm chứng biên 0–100 điểm cho cả 4 loại bài, các trường hợp biên (0 giây, vượt ngưỡng, monotone, nói quá nhanh/chậm) và nội dung `actionableTip`.
- **Quality Gates:**
  - `npx tsc --noEmit`
  - `npm run build`
  - `npm test` (toàn bộ test pass)

---

### Milestone 3 — Phòng luyện tập 5 trạng thái
- **Nhánh Git:** `feat/m3-practice-room` (tách từ kết quả M2).
- **Công việc chi tiết:**
  1. `src/features/practice/hooks/usePracticeSession.ts`:
     - Quản lý state machine 5 trạng thái cố định: `idle` → `requesting_mic` (lỗi → `fallback_timer`) → `active` → `review` → `summary`.
     - Đọc dữ liệu audio theo `requestAnimationFrame` vào `useRef`, truyền trực tiếp xuống `<canvas>` ở 60fps (không cập nhật React state theo frame).
     - Đảm bảo `track.stop()` tự động khi sang `review`, thoát phòng tập hoặc unmount.
  2. Xây dựng 4 chế độ tương tác trong `src/features/practice/components/`:
     - `BreathingCircle.tsx` (`breathing_timer`): Vòng tròn co giãn mượt theo nhịp Hít – Giữ – Thở và hỗ trợ `customLabels` (Cười – Chu), bộ đếm giây & chu kỳ.
     - `WaveformCanvas.tsx` (`sustained_sound`): Đồng hồ giữ hơi `00.0s`, thanh dB real-time có vùng xanh mục tiêu, sóng âm 60fps trên `<canvas>`, hỗ trợ `fallback_timer`.
     - `PitchCurveCanvas.tsx` (`pitch_glide`): Đường cong mục tiêu nét đứt (`hill`, `wave`, `steps_6_tones`) + vệt sáng cao độ giọng thật đổi màu xanh khi bám chuẩn `±2.5 semitones`, kèm hiệu chuẩn `basePitchHz`.
     - `KaraokeReader.tsx` (`reading_karaoke`): Chữ lớn `20px–24px`, `line-height: 1.7`, tô sáng theo tốc độ WPM + nút chỉnh `0.8x / 1.0x / 1.2x`, hiển thị nổi bật `/` (ngắt ngắn), `//` (icon lấy hơi), **từ khóa nhấn** in đậm, `pauseHint`, và chế độ nói tự do 60s (`isImpromptu`).
  3. `AudioPlayerCard.tsx` (trạng thái `review`): Phát lại bản thu (tự `URL.revokeObjectURL` khi unmount) + checklist 3 tiêu chí tự chấm (*Rõ chữ – Đúng nhịp nghỉ – Có cảm xúc*) + nút *Tập lại* / *Lưu & Tiếp tục*.
  4. `SessionSummary.tsx` (trạng thái `summary`): Vòng tròn điểm 0–100, 2–3 chỉ số cụ thể của bài, hộp **1 Gợi ý cải thiện**, lưu tiến độ vào `progressStore` & bản ghi vào `audioVault`, chuyển bài tiếp theo trong buổi học 3 chặng hoặc quay về Home.
  5. `PracticeRoomPage.tsx`: Bố cục 3 vùng dọc tập trung (ẩn thanh điều hướng chính), có nút đóng `X`, Drawer/Modal xem `steps` & `commonMistakes`, thanh tiến độ lượt, banner lỗi micro thân thiện kèm nút chuyển `fallback_timer`.
- **Quality Gates:**
  - `npx tsc --noEmit`
  - `npm run build`
  - `npm test`

---

### Milestone 4 — Baseline, Kho thu âm & Hoàn thiện PWA
- **Nhánh Git:** `feat/m4-baseline-vault-pwa` (tách từ kết quả M3).
- **Công việc chi tiết:**
  1. `src/features/baseline/BaselineTestPage.tsx`:
     - Quy trình Test đầu vào 90 giây gồm 2 bước đo + 1 bước tổng hợp:
       - Bước 1 (30s): Xì hơi `"Sss"` đo `breathDurationSec` & `breathStabilityPct`, phân loại sức hơi (`<12s`, `12–20s`, `>20s`).
       - Bước 2 (60s): Đọc đoạn văn chuẩn 78 từ trong `seed.json`, ghi âm & đo `avgPitchHz`, `pitchRangeSemitones` (cảnh báo monotone nếu `<3 semitones`), `estimatedWpm`.
       - Lưu bản ghi vào IndexedDB với `isBaseline: true` (nhãn *"Ngày 1 – Bản ghi gốc"*), cập nhật `basePitchHz` mặc định cho trò chơi Trầm Bổng.
  2. `src/features/vault/`:
     - **Tab Kho thu âm (Vault):** Thẻ **So sánh Trước – Sau** đặt cạnh nhau 2 trình phát Audio (*Ngày 1 Baseline* vs *Bản ghi gần nhất*); danh sách lịch sử thu âm (nghe lại, xem điểm/chỉ số, xóa bản ghi, hiển thị dung lượng IndexedDB đang dùng).
     - **Tab Tiến bộ (Progress):** Biểu đồ đường SVG nhẹ theo thời gian cho **Sức bền hơi thở (giây)** và **Điểm luyện tập trung bình**, thống kê Streak, tổng phút luyện và tỷ lệ hoàn thành 5 trụ cột.
  3. Hoàn thiện Typography & PWA:
     - Tích hợp font `Be Vietnam Pro` (Google Fonts + Tailwind `font-sans`) hiển thị dấu tiếng Việt sắc nét.
     - Cấu hình `vite-plugin-pwa`: `manifest` (tên app, theme `#0F766E`, display `standalone`), bộ icon 192×192 & 512×512, service worker cache tài nguyên offline.
     - Nhắc an toàn dây thanh sau 20 phút luyện/ngày.
  4. Kiểm thử tổng thể:
     - Kiểm tra responsive trên khung mobile `375px` và desktop `1280px`.
     - Rà soát `README.md` (cách chạy, test, build và hướng dẫn deploy HTTPS cho iOS Safari).
- **Quality Gates:**
  - `npx tsc --noEmit`
  - `npm run build`
  - `npm test`

---

## 3. Quy Trình Bàn Giao Từng Milestone
1. Chỉ bắt đầu code **Milestone 1** sau khi người dùng xác nhận bản kế hoạch này.
2. Mỗi Milestone phát triển trên nhánh git riêng (`feat/m1-shell`, `feat/m2-audio-dsp`, `feat/m3-practice-room`, `feat/m4-baseline-vault-pwa`).
3. Cuối mỗi Milestone chạy đầy đủ Quality Gates, tự sửa sạch toàn bộ lỗi TypeScript / Build / Test trước khi báo cáo kết quả và chờ xác nhận chuyển sang Milestone kế tiếp.
