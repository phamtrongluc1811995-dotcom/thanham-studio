# 02. Phân Tích Đối Thủ & Định Vị Sản Phẩm Web App Luyện Giọng Giao Tiếp

Tài liệu phân tích 4 ứng dụng luyện giọng nói giao tiếp tiêu biểu trên thị trường quốc tế và Việt Nam (**App Lugi của Trung Voice**, **Vocal Image**, **Speeko**, **Orai**) để rút ra các tính năng cốt lõi và khoảng trống sản phẩm cho phiên bản **Web App MVP tiếng Việt**.

## 1. Bảng So Sánh Các Ứng Dụng Hàng Đầu

| Tiêu chí | App Lugi (Trung Voice – VN) | Vocal Image (Quốc tế) | Speeko (Quốc tế) | Orai (Quốc tế) |
| :--- | :--- | :--- | :--- | :--- |
| **Đối tượng chính** | Người Việt luyện giọng giao tiếp, bán hàng, nói trước camera ([Trung Voice](https://trungvoice.com/appluyengiong/)) | Người đi làm, lãnh đạo luyện giao tiếp, thuyết trình, tự tin ([Vocal Image](https://www.vocalimage.app/en/)) | Diễn giả, nhân viên văn phòng, phỏng vấn ([Speeko](https://www.speeko.co/)) | Người thuyết trình, sales, product manager ([Orai](https://orai.com/)) |
| **Nền tảng** | Mobile App (kèm gói học phí năm 499k VNĐ) | iOS, Android + Web cho các bài test nhanh | iOS, Android | iOS, Android + Web |
| **Bài test đầu vào** | Khám giọng bằng Lugi AI + thu bài tự soi | Bộ test 30 giây (Voice Test, Archetype, Clarity, Tongue Twister) | Phân tích giọng nói thực tế (Pace, Tone, Fillers) | Ghi âm 60s pitch chấm điểm tức thì |
| **Chỉ số đo từ Micro** | Chấm qua AI + người dùng tự nghe so với giọng mẫu Bắc/Nam | Pitch curve, Clarity, Pace, Filler words, Depth/Energy | Pace (WPM chuẩn ~145), Eloquence (từ đệm), Intonation, Talk Time | Filler words, Pace (WPM), Clarity (%), Energy |
| **Tính năng nổi bật nhất** | Đọc theo **Karaoke đánh dấu ngắt nghỉ**; 3 mini-game (*Trầm Bổng, Rõ Chữ, L-N*) | **Intonation Visualizer** kiểu "Guitar Hero cho giọng nói"; AI Roleplay; So sánh bản ghi sau 2 tuần | Phản hồi real-time khi nói; lộ trình siêu ngắn 2 phút/ngày | Scorecard tức thì kèm **1 gợi ý hành động cụ thể** cho lần nói kế tiếp |
| **Cơ chế giữ chân** | Nhiệm vụ mỗi ngày, **Hải Trình (Streak)**, xu, bảng vinh danh cộng đồng | Daily plan 3–10 phút, Streak, Leaderboard (Voice Arena) | Streak, biểu đồ tiến bộ theo kỹ năng | Streak 7 ngày, biểu đồ giảm từ đệm & tăng độ rõ |

## 2. Phân Tích Điểm Mạnh & Điểm Yếu Từ Trải Nghiệm Người Dùng

### Điểm mạnh đáng học hỏi
- **Vòng lặp "Thu – Nghe lại – So sánh ngày 1" (Trung Voice & Vocal Image):** Người dùng không nhận ra lỗi của mình cho đến khi nghe lại bản ghi. Cho phép so sánh bản thu Ngày 1 với Hiện tại là động lực lớn nhất giúp họ ở lại.
- **Trực quan hóa âm thanh như trò chơi (Vocal Image & Trung Voice):** Thay vì chỉ đưa lý thuyết khô khan, việc biến bài tập cao độ thành đường cong cần bám theo (Pitch Tracker) hoặc chữ chạy Karaoke có vạch ngắt nghỉ giúp người mới dễ làm theo ngay lập tức.
- **Phiên luyện ngắn 5–10 phút/ngày (Orai, Speeko, Trung Voice):** Chia nhỏ thành từng bước (Khởi động → Kỹ thuật → Đọc thực hành) giúp người bận rộn duy trì thói quen.
- **Phản hồi cụ thể 1 điểm sửa (Orai):** Sau khi thu âm, đưa ra 1–2 nhận xét rõ ràng (ví dụ: *"Hơi bị hụt ở giây thứ 12"* hoặc *"Tốc độ hơi nhanh, hãy nghỉ 0.5s ở dấu phẩy"*) hiệu quả hơn một bảng số liệu phức tạp.

### Điểm yếu & Khoảng trống thị trường (Cơ hội cho Web App mới)
1. **Rào cản ngôn ngữ & ngữ cảnh tiếng Việt:** Các app quốc tế (Speeko, Orai, Vocal Image) bị người dùng phản ánh là quá nặng văn hóa/giọng Mỹ ([Đánh giá Speeko trên Google Play](https://play.google.com/store/apps/details?id=co.speeko.app.android)), hoàn toàn không hỗ trợ luyện 6 thanh điệu tiếng Việt, sửa ngọng L/N, hay văn bản giao tiếp tiếng Việt tự nhiên.
2. **Thiếu công cụ Web mở nhanh, miễn phí/local-first:** Phần lớn app luyện giọng yêu cầu tải ứng dụng nặng, đăng nhập rườm rà và khóa tính năng đo âm thanh ngay sau paywall (thu phí thuê bao). Một **Web App (PWA)** mở trình duyệt là tập được ngay trên cả máy tính (luyện trước khi họp Zoom/Meet) và điện thoại là lợi thế tiếp cận cực lớn.
3. **Thiếu bộ đo DSP thời gian thực cho các bài tập nền tảng của Thalic Voice:** Các bài tập kinh điển như *Xì hơi "Sss" tăng dần 15s → 40s*, *Đếm số 1 hơi*, hay *Nhấn nhá 3 kiểu* hiện chủ yếu phải tự bấm đồng hồ bấm giờ thủ công chứ chưa có bộ đo thời gian thực (dB + độ ổn định hơi + nhịp đếm) tích hợp sẵn trên web.

## 3. Đề Xuất 7 Tính Năng Cốt Lõi (Must-Have) Cho Web App MVP

Để đảm bảo khả thi khi đưa vào **Antigravity** code hoàn chỉnh trong phiên bản đầu tiên (v1 chạy client-side, không cần backend phức tạp), sản phẩm nên tập trung đúng 7 tính năng sau:

1. **Test Giọng Đầu Vào (90 giây):** Đo nhanh Sức bền hơi thở (xì hơi "Sss") + Đọc đoạn văn mẫu 60 giây → Xuất thẻ hồ sơ giọng nói ban đầu và lưu làm mốc đối chiếu **Ngày 1**.
2. **Lộ Trình 14 Ngày Giao Tiếp (5–10 phút/ngày):** Mỗi ngày mở ra là có sẵn 3 bước nối tiếp: *Khởi động thở/cơ miệng (2 phút)* → *Luyện kỹ thuật Hơi/Âm/Miệng (3 phút)* → *Thực hành đọc Karaoke/Nói tự do (3 phút)*.
3. **Phòng Tập Hơi Thở & Sức Bền (Breath & Sustained Sound Lab):** Vòng tròn nhịp thở 4-2-6, chế độ đo bài tập **Xì hơi "Sss"** và **Đếm số 1 hơi** tự động tính thời gian giữ hơi liên tục (giây) và chỉ số ổn định âm lượng (%).
4. **Trò Chơi Trầm Bổng (Real-time Pitch Visualizer):** Hiển thị đường cong cao độ (Hz) theo thời gian thực qua Web Audio API để người dùng trượt giọng theo đường mẫu (chống nói đều đều / monotone).
5. **Chế Độ Đọc Karaoke Đánh Dấu Ngắt Nghỉ & Nhấn Nhá:** Kho đoạn văn giao tiếp, thuyết trình, giới thiệu bản thân và bài luyện L/N có đánh dấu `/` (ngắt ngắn), `//` (lấy hơi), **in đậm từ khóa nhấn** và tốc độ chữ chạy tùy chỉnh (chậm / vừa / nhanh).
6. **Ghi Âm & Đối Chiếu Cục Bộ (Local Audio Vault):** Thu âm trực tiếp từng bài luyện, lưu bằng **IndexedDB** trên trình duyệt để người dùng nghe lại ngay và so sánh tiến bộ giữa **Ngày 1** và **Hôm nay** (đảm bảo riêng tư tuyệt đối, không đẩy file ghi âm lên server).
7. **Bảng Tiến Bộ & Chuỗi Ngày (Progress & Streak):** Lưu lịch sử tập luyện, streak ngày liên tiếp, biểu đồ tăng trưởng thời gian giữ hơi (giây) và biên độ cao độ qua từng buổi.
