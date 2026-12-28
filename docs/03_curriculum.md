# 03. Giáo Trình Lộ Trình 14 Ngày & Quy Tắc Chấm Điểm

Tài liệu đặc tả cấu trúc chương trình luyện giọng giao tiếp tiếng Việt 14 ngày (5–10 phút/ngày), kế thừa trực tiếp nguyên tắc **Giọng bụng 4 cấp độ** & **Nhấn nhá 3 kiểu** (Thalic Voice) và vòng lặp **Hơi – Âm – Miệng / Thu – Nghe – Sửa** (Trung Voice).

## 1. Bài Kiểm Tra Giọng Đầu Vào (Baseline Assessment – 90 Giây)

Chạy ngay lần đầu người dùng mở app (hoặc có thể làm lại bất kỳ lúc nào sau 7–14 ngày để đối chiếu).

### Bước 1: Kiểm tra Sức bền Hơi thở (30 giây)
- **Thao tác:** Lấy 1 hơi bụng sâu, cắn nhẹ 2 hàm răng và xì tiếng `"Sss"` đều, mảnh lâu nhất có thể.
- **Chỉ số ghi nhận:**
  - `breathDurationSec`: Tổng thời gian duy trì âm lượng ổn định trên ngưỡng tiếng ồn nền (`> -45 dBFS`).
  - `breathStabilityPct`: Độ ổn định biên độ âm thanh (0–100%), tính từ độ lệch chuẩn RMS.
- **Phân loại nhanh:**
  - `< 12 giây`: Hơi yếu / dễ hụt hơi (ưu tiên trụ cột Hơi thở).
  - `12 – 20 giây`: Trung bình (đủ giao tiếp cơ bản, cần tăng độ ổn định).
  - `> 20 giây`: Nền tảng hơi tốt.

### Bước 2: Đọc đoạn văn giao tiếp chuẩn (60 giây)
- **Đoạn văn mẫu (72 từ, chứa đủ 6 thanh điệu, cụm L/N và ngắt nghỉ):**
  > *"Xin chào mọi người, / hôm nay tôi rất vui được chia sẻ một điều đơn giản // nhưng có thể thay đổi cách chúng ta giao tiếp mỗi ngày. // Giọng nói không chỉ để truyền đạt thông tin, / mà còn là **cầu nối** tạo nên niềm tin và sự gần gũi. // Khi biết kiểm soát hơi thở, / mở rõ khẩu hình / và **ngắt nghỉ** đúng nhịp, // từng lời nói ra sẽ trở nên ấm áp, / rõ ràng / và đầy sức thuyết phục."*
- **Chỉ số ghi nhận:**
  - `avgPitchHz`: Cao độ trung bình (Hz).
  - `pitchRangeSemitones`: Biên độ trầm bổng (đo theo bán cung - semitones; `< 3 semitones` cảnh báo giọng đều đều / monotone).
  - `estimatedWpm`: Tốc độ đọc ước lượng (từ/phút; chuẩn giao tiếp: `130 – 160 WPM`).
  - `audioBlobId`: Lưu bản thu gốc trong IndexedDB với nhãn **"Ngày 1 – Bản ghi gốc"**.

## 2. Cấu Trúc Mỗi Buổi Luyện Hằng Ngày (5–10 Phút)

Mỗi ngày trong lộ trình 14 ngày gồm đúng **3 chặng liên tiếp** để đảm bảo an toàn dây thanh và tạo phản xạ giao tiếp tự nhiên:
1. **Chặng 1 – Khởi động (1–2 phút):** Thở bụng hoặc làm mềm cơ miệng (Cười – Chu / Ngân "Mmmm").
2. **Chặng 2 – Kỹ thuật lõi (3–4 phút):** Tập trung 1 kỹ năng chính của ngày (Xì hơi, Đếm số, Mở 5 nguyên âm, Trượt cao độ Trầm Bổng, Sửa L/N).
3. **Chặng 3 – Thực hành ứng dụng (3–4 phút):** Đọc Karaoke có vạch ngắt nghỉ `/`, `//`, nhấn nhá từ khóa, hoặc nói tự do 60 giây kèm ghi âm & nghe lại.

## 3. Lộ Trình Chi Tiết 14 Ngày (MVP)

| Ngày | Chủ đề buổi học | Chặng 1: Khởi động | Chặng 2: Kỹ thuật lõi | Chặng 3: Thực hành ứng dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Ngày 1** | Làm quen hơi bụng | Thở bụng 4-2-6 | Xì hơi "Sss" (Mục tiêu 15s) | Đọc Karaoke: Chào hỏi & Giới thiệu |
| **Ngày 2** | Mở khẩu hình cơ bản | Khởi động Cười – Chu | Mở khẩu hình 5 nguyên âm | Đọc Karaoke: Câu nói ngắn rõ chữ |
| **Ngày 3** | Kéo dài luồng hơi | Thở bụng 4-2-6 | Đếm số một hơi | Đọc Karaoke: Ngắt nghỉ theo cụm ý |
| **Ngày 4** | Tạo độ vang ấm | Ngân âm "Mmmm" | Thổi hơi gió làm mềm chữ | Đọc Karaoke: Lời cảm ơn chân thành |
| **Ngày 5** | Khởi động trầm bổng | Khởi động Cười – Chu | Trượt cao độ hình đồi (Pitch Glide) | Đọc Karaoke: Kể chuyện ngắn |
| **Ngày 6** | Sửa ngọng L / N | Mở khẩu hình 5 nguyên âm | Luyện cặp từ & câu líu lưỡi L/N | Đọc Karaoke: Đoạn văn mật độ L/N |
| **Ngày 7** | Tổng kết Tuần 1 | Thở bụng 4-2-6 | Xì hơi "Sss" (Mục tiêu 20s) | Nói tự do 60s không "À, Ờ" |
| **Ngày 8** | Chuẩn hóa 6 thanh điệu | Ngân âm "Mmmm" | Luyện 6 thanh điệu tiếng Việt | Đọc Karaoke: Hội thoại đời thường |
| **Ngày 9** | Kiểm soát tốc độ nói | Thở bụng 4-2-6 | Đếm số một hơi (Nâng cao) | Đọc Karaoke: Bản tin tốc độ chuẩn |
| **Ngày 10** | Nhấn nhá: Gieo nhịp & Dứt khoát | Khởi động Cười – Chu | Trượt cao độ dạng sóng (Wave) | Nhấn nhá 3 kiểu vào câu thông điệp |
| **Ngày 11** | Rõ chữ phụ âm Ch/Tr – S/X | Mở khẩu hình 5 nguyên âm | Luyện phụ âm Ch/Tr & S/X | Đọc Karaoke: Trình bày quan điểm |
| **Ngày 12** | Giọng nói thuyết phục | Ngân âm "Mmmm" | Thổi hơi gió + Ổn định âm lượng | Đọc Karaoke: Thuyết trình bán hàng |
| **Ngày 13** | Phản xạ không từ đệm | Thở bụng 4-2-6 | Xì hơi "Sss" (Mục tiêu 25s) | Nói tự do 60s: Chủ đề công việc |
| **Ngày 14** | Đánh giá sau 14 ngày | Khởi động Cười – Chu | Đếm số một hơi (Kiểm tra kỷ lục) | Đọc lại bài Baseline & So sánh Ngày 1 |

## 4. Logic Chấm Điểm & Phản Hồi Từng Loại Bài Tập

Để AI coding agent cài đặt chính xác, mỗi trong 4 loại bài tập tương tác (`ExerciseType`) sử dụng một công thức chấm điểm riêng (thang 0–100 điểm, đạt hoàn thành khi `>= 60` điểm hoặc hoàn tất đủ lượt):

### 4.1. `breathing_timer` (Nhịp thở & Cơ miệng)
- **Cơ chế:** Không yêu cầu micro. Chấm `100 điểm` khi người dùng hoàn thành đủ số chu kỳ (`cycles`) mà không thoát giữa chừng.
- **Phản hồi:** Ghi nhận hoàn thành khởi động và tự động mở khóa/chuyển sang bài tiếp theo.

### 4.2. `sustained_sound` (Xì hơi "Sss", Đếm số 1 hơi, Ngân "Mmmm", 5 Nguyên âm)
- **Điểm thời lượng (60%):** `min(1, actualDurationSec / targetDurationSec) * 60`
- **Điểm ổn định (40%):** Dựa trên độ lệch chuẩn mức âm lượng (dB) trong khoảng đang phát âm (`stabilityPct * 0.4`).
- **1 Gợi ý hành động (Actionable Tip):**
  - Nếu `actualDurationSec < targetDurationSec * 0.7`: *"Hơi hơi ngắn, thử thả lỏng vai và đẩy luồng hơi mảnh hơn ở 5 giây đầu."*
  - Nếu `stabilityPct < 70`: *"Âm lượng hơi dao động, hãy giữ lực ép cơ bụng đều tay hơn."*
  - Nếu đạt cả hai: *"Luồng hơi rất đều và chắc! Bạn sẵn sàng tăng thêm 5 giây ở buổi tới."*

### 4.3. `pitch_glide` (Trò chơi Trầm Bổng & 6 Thanh điệu)
- **Cơ chế:** Tự động hiệu chuẩn (calibrate) cao độ cơ bản `basePitchHz` của từng người dùng (nam ~100–150Hz, nữ ~180–240Hz) để không ép người giọng trầm phải nói cao quá sức.
- **Điểm bám đường cong (100%):** Tính tỷ lệ phần trăm số khung hình (frames) có giọng nói nằm trong dải sai số `±2.5 semitones` so với đường cong mục tiêu (`targetCurve`).
- **1 Gợi ý hành động:** Báo rõ người dùng đang bị phẳng (monotone) hay trượt chưa đủ biên độ lên/xuống.

### 4.4. `reading_karaoke` (Đọc Karaoke ngắt nghỉ, Sửa ngọng, Nhấn nhá, Nói tự do 60s)
- **Cơ chế:** Ghi âm toàn bộ lượt đọc, tính thời lượng đọc thực tế, tốc độ ước lượng (`WPM = totalWords / (durationSec / 60)`), tỷ lệ khoảng nghỉ (`pauseRatioPct`), và độ tương phản âm lượng (`dynamicRangeDb`).
- **Công thức điểm:**
  - Tốc độ nằm trong vùng chuẩn `125 – 165 WPM` (+40 điểm; lệch ngoài vùng trừ dần).
  - Tỷ lệ ngắt nghỉ hợp lý `10% – 25%` (+30 điểm).
  - Có độ nhấn nhá / biến thiên âm lượng `dynamicRangeDb >= 8 dB` (+30 điểm).
- **Bước bắt buộc sau khi thu (Vòng lặp Trung Voice):** Hiển thị nút **"Nghe lại bản thu của bạn"** kèm checklist tự chấm 3 tiêu chí nhanh (*Rõ chữ – Đúng nhịp nghỉ – Có cảm xúc*) trước khi bấm Lưu & Hoàn thành.
