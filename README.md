# ThanhÂm Studio — Web App Luyện Giọng Nói Giao Tiếp Tiếng Việt

Ứng dụng web PWA luyện giọng nói giao tiếp tiếng Việt chạy **100% trên trình duyệt** (Client-side), kết hợp giáo trình 14 ngày (5 trụ cột: Hơi thở, Khẩu hình, Cộng hưởng, Trầm bổng, Tốc độ & Nhấn nhá) với phân tích âm thanh thời gian thực bằng **Web Audio API**.

## Tính năng nổi bật
- **Lộ trình 14 ngày (5–10 phút/ngày):** 3 chặng mỗi ngày (*Khởi động → Kỹ thuật lõi → Thực hành ứng dụng*), theo dõi Streak và nhắc bảo vệ dây thanh sau 20 phút luyện.
- **Bài Test giọng đầu vào 90 giây (Baseline):** Đo sức bền hơi thở `"Sss"` và đọc đoạn văn chuẩn, lưu làm bản ghi gốc Ngày 1.
- **Phòng luyện tập 5 trạng thái (`PracticeRoom`):** Hỗ trợ 4 chế độ tương tác (`breathing_timer`, `sustained_sound`, `pitch_glide`, `reading_karaoke`), vẽ sóng âm & đường cao độ 60fps trên `<canvas>`, có chế độ `fallback_timer` khi không có micro.
- **Thư viện 16 bài tập:** Lọc theo 5 trụ cột, hiển thị độ khó, nguồn cảm hứng (`Thalic Voice`, `Trung Voice`) và điểm cao nhất.
- **Kho thu âm cục bộ (IndexedDB) & Biểu đồ tiến bộ:** So sánh trực tiếp **Ngày 1 vs Bản ghi gần nhất** ngay trên thiết bị, hoàn toàn riêng tư (không gửi âm thanh lên server).

## Cài đặt & Chạy local

```bash
npm install
npm run dev
```

## Kiểm tra chất lượng (Quality Gates)

```bash
npx tsc --noEmit   # Kiểm tra TypeScript strict
npm run build      # Build production + PWA
npm test           # Chạy Unit Test Vitest cho pitchDetector & scoring
```

## Lưu ý quan trọng khi test Micro trên điện thoại thật (HTTPS bắt buộc)

> **Quan trọng:** Khi kiểm thử tính năng thu âm / phân tích giọng nói trên điện thoại thật (đặc biệt là **iOS Safari** và Android Chrome), trình duyệt sẽ **chặn `navigator.mediaDevices.getUserMedia`** nếu trang web chạy qua `http://` (ngoại trừ `localhost` trên máy tính).
>
> Để test micro trên điện thoại thật, bạn **bắt buộc phải chạy qua HTTPS** bằng một trong các cách sau:
> 1. **Deploy preview miễn phí:** Đẩy mã nguồn lên **Vercel** hoặc **Cloudflare Pages** (tự động cấp chứng chỉ HTTPS).
> 2. **Tunnel HTTPS từ máy local:** Dùng Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:5173`) hoặc ngrok (`ngrok http 5173`).
>
> Nếu thiết bị không có micro hoặc chưa cấp quyền, ứng dụng tự động cung cấp **"Chế độ tập không cần Micro (`fallback_timer`)"** để bạn vẫn luyện được nhịp thở và đọc Karaoke.
