# Master Prompt cho Antigravity — Web App Luyện Giọng Giao Tiếp (Kiến trúc Feature-based)

Sao chép toàn bộ nội dung trong khung bên dưới và dán vào **Antigravity** sau khi đã đặt `AGENTS.md` ở gốc dự án và 6 file đặc tả trong thư mục `/docs`.

```markdown
# NHIỆM VỤ
Bạn là Lead Full-stack & Audio Engineer. Hãy xây dựng Web App Luyện Giọng Nói Giao Tiếp (**ThanhÂm Studio**) tuân thủ tuyệt đối kiến trúc trong `AGENTS.md` và bộ tài liệu trong `/docs`.

# BƯỚC 1: ĐỌC NGỮ CẢNH & LẬP KẾ HOẠCH (BẮT BUỘC LÀM TRƯỚC)
1. Đọc theo thứ tự:
   - `AGENTS.md` (quy tắc kiến trúc, Audio DSP 60fps, State Machine & Quality Gates)
   - `docs/03_exercises_seed.json` (16 bài tập, 5 trụ cột, lộ trình 14 ngày & bài test đầu vào)
   - `docs/04_prd_and_ux.md` (phạm vi MVP, luồng người dùng, giao diện & Design System)
   - `docs/05_tech_architecture.md` (Web Audio API DSP, TypeScript interfaces & storage)
   - Tham khảo `docs/01_voice_methods.md` (Thalic Voice & Trung Voice) và `docs/03_curriculum.md` (công thức chấm điểm) khi cần chi tiết nghiệp vụ.
2. Tạo file `IMPLEMENTATION_PLAN.md` bám sát cấu trúc thư mục `src/app/`, `src/features/`, `src/core/`, `src/shared/`, `src/data/`, `tests/`, chia làm 4 Milestone rõ ràng:
   - **Milestone 1 — Khung dự án & Dữ liệu:** Khởi tạo Vite + React 18 + TypeScript + Tailwind CSS + `lucide-react` + `zustand` + `idb` + `vitest`. Copy `docs/03_exercises_seed.json` vào `src/data/seed.json`. Dựng `src/app/AppShell.tsx` (Bottom Nav mobile / Sidebar desktop), `src/core/types/voice.ts`, `src/core/storage/progressStore.ts`, `src/features/home/`, và `src/features/library/` (lọc 5 trụ cột).
   - **Milestone 2 — Lõi Audio DSP & Unit Test:** Xây dựng `src/core/audio/` (`AudioEngine.ts`, `pitchDetector.ts`, `recorder.ts`), `src/core/storage/audioVault.ts` (IndexedDB), và `src/features/practice/scoring.ts`. Viết unit test bằng Vitest trong `tests/` cho `pitchDetector.ts` (kiểm tra sóng sin 120Hz/220Hz) và `scoring.ts` (biên 0–100 điểm). Đảm bảo có xử lý lỗi micro thân thiện và chế độ `fallback_timer`.
   - **Milestone 3 — Phòng luyện tập 5 trạng thái:** Xây dựng `src/features/practice/` với state machine (`idle → requesting_mic → active → review → summary`), hỗ trợ đủ 4 chế độ (`breathing_timer`, `sustained_sound`, `pitch_glide`, `reading_karaoke`). Vẽ waveform và đường pitch 60fps bằng `useRef` + `<canvas>`, không đẩy frame vào React state. Tích hợp `KaraokeReader` (`/` ngắt ngắn, `//` lấy hơi, nhấn từ khóa) và `SessionSummary`.
   - **Milestone 4 — Baseline, Kho thu âm & Hoàn thiện PWA:** Xây dựng `src/features/baseline/` (test 90 giây lưu bản ghi Ngày 1), `src/features/vault/` (so sánh trực tiếp Ngày 1 vs bản ghi gần nhất + biểu đồ tiến bộ), cài font `Be Vietnam Pro`, cấu hình PWA (`manifest`, icons, service worker cơ bản), kiểm thử responsive mobile `375px` và desktop.

# QUY TẮC THỰC THI
- Không viết gộp cả app một lượt. Hãy đọc tài liệu và trình bày `IMPLEMENTATION_PLAN.md` trước; sau khi tôi xác nhận thì bắt đầu code từ **Milestone 1** trên nhánh git riêng (`feat/m1-shell`).
- Kết thúc mỗi Milestone, chạy bắt buộc `npx tsc --noEmit && npm run build` (kèm `npm test` từ Milestone 2) và sửa sạch mọi lỗi trước khi báo cáo.
- Trong `README.md`, ghi rõ lưu ý khi test micro trên điện thoại thật phải chạy qua **HTTPS** (deploy preview Vercel/Cloudflare Pages hoặc tunnel HTTPS), vì iOS Safari chặn `getUserMedia` trên `http://`.
```
