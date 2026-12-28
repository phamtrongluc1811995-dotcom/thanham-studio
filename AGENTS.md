# AGENTS.md — Quy Tắc Dự Án Web App Luyện Giọng Giao Tiếp (ThanhÂm Studio)

Đọc kỹ file này **trước mọi tác vụ tạo mới hoặc chỉnh sửa code**. Bộ tài liệu đặc tả gốc nằm trong thư mục `/docs` (Single Source of Truth).

## 1. Kiến trúc & Quy tắc đặt file (Feature-based)
```text
src/
├── app/                # App.tsx, routes.tsx, AppShell.tsx (Sidebar / BottomNav)
├── features/           # Chia theo tính năng độc lập
│   ├── home/           # Lộ trình 14 ngày, Streak, dailyTip
│   ├── baseline/       # Test giọng đầu vào 90 giây
│   ├── practice/       # Phòng tập 4 chế độ, components/, hooks/, scoring.ts
│   ├── library/        # Thư viện 16 bài tập & bộ lọc 5 trụ cột
│   └── vault/          # Kho ghi âm, so sánh Ngày 1 & biểu đồ tiến bộ
├── core/
│   ├── audio/          # AudioEngine.ts, pitchDetector.ts, recorder.ts
│   ├── storage/        # audioVault.ts (IndexedDB), progressStore.ts (Zustand + localStorage)
│   └── types/          # voice.ts (TypeScript interfaces chuẩn)
├── shared/             # UI component dùng lại (Button, Card, Modal, Badge)
├── data/               # seed.json (copy từ docs/03_exercises_seed.json)
└── main.tsx
tests/                  # Unit test Vitest cho scoring.ts và pitchDetector.ts
```

- **Tách biệt trách nhiệm:** Không đặt thuật toán âm thanh trong component React; không đặt hàm chấm điểm trong JSX. Mọi hàm chấm điểm thuần đặt tại `src/features/practice/scoring.ts`.
- **Single Source of Truth:** Không sửa cấu trúc JSON bài tập tùy tiện; mọi thay đổi nội dung bài tập phải bám sát `docs/03_exercises_seed.json`.

## 2. Quy tắc Audio DSP & Hiệu năng (Bắt buộc)
- **Không giả lập dữ liệu âm thanh:** Đo âm lượng (RMS → dBFS), cao độ (F0 Hz) và ghi âm phải dùng **Web Audio API** & **MediaRecorder** thật. Chỉ dùng `fallback_timer` khi thiết bị không có micro hoặc người dùng từ chối quyền.
- **Chống giật lag 60fps:** Tuyệt đối **không** đẩy dữ liệu waveform hoặc pitch từng frame vào React `useState`. Đọc dữ liệu qua `useRef` / `requestAnimationFrame` và vẽ trực tiếp lên `<canvas>`.
- **An toàn `MediaStream` & iOS Safari:**
  - Chỉ gọi `audioContext.resume()` bên trong sự kiện click của người dùng.
  - Tắt `autoGainControl: false` khi gọi `getUserMedia` để đo chính xác độ ổn định hơi và lực nhấn nhá.
  - Luôn gọi `track.stop()` khi thoát Practice Room hoặc unmount để tắt icon micro trên điện thoại.
  - Tự chọn MIME type ghi âm theo thứ tự: `audio/webm;codecs=opus` → `audio/mp4` → `audio/webm`.
- **Quản lý bộ nhớ âm thanh:** File ghi âm `Blob` lưu ở **IndexedDB** (`audioVault.ts`), không lưu vào `localStorage`. Luôn gọi `URL.revokeObjectURL(url)` khi unmount trình phát audio.

## 3. State Machine của Phòng Tập (`PracticeRoom`)
Mọi bài tập đi qua đúng 5 trạng thái cố định:
`idle` → `requesting_mic` (lỗi → `fallback_timer`) → `active` → `review` (tắt micro, hiện player nghe lại) → `summary` (chấm điểm + 1 gợi ý sửa + lưu DB).

## 4. UI / UX & Ngôn ngữ Tiếng Việt
- **Font chữ:** `Be Vietnam Pro` (đầy đủ dấu tiếng Việt sắc nét).
- **Độ dễ đọc:** Văn bản đoạn đọc Karaoke tối thiểu `20px–24px`, `line-height: 1.7`; hiển thị rõ ký hiệu `/` (ngắt ngắn), `//` (nghỉ lấy hơi) và từ khóa **in đậm** cần nhấn.
- **Mobile-first:** Hoạt động mượt ở khung `360px–430px` (Bottom Nav 4 tab) và desktop (Sidebar trái 240px).

## 5. Quality Gates & Quy trình Git
- Làm theo đúng 4 Milestone trong `IMPLEMENTATION_PLAN.md`; xong từng Milestone mới sang bước kế tiếp.
- Trước khi báo hoàn thành mỗi Milestone, **bắt buộc chạy**:
  1. `npx tsc --noEmit`
  2. `npm run build`
  3. `npm test` (từ Milestone 2 trở đi, sau khi có Vitest test cho `pitchDetector.ts` và `scoring.ts`)
- Tự sửa sạch toàn bộ lỗi TypeScript/build trước khi bàn giao.
