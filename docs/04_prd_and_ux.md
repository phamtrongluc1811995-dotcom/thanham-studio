# 04. Đặc Tả Sản Phẩm (PRD) & Thiết Kế Trải Nghiệm (UI/UX)

Tài liệu định nghĩa phạm vi MVP, luồng người dùng, đặc tả từng màn hình và hệ thống thiết kế cho **Web App Luyện Giọng Giao Tiếp Tiếng Việt** (tên mã đề xuất: **ThanhÂm Studio** / **VoiceGym VN**).

## 1. Phạm Vi MVP (In-Scope & Out-of-Scope)

### Trong phạm vi v1 (Must-have — Chạy 100% Client-side / PWA)
- Không yêu cầu đăng ký/đăng nhập phức tạp; lưu toàn bộ tiến độ vào `localStorage` và file ghi âm vào `IndexedDB`.
- Bài Test giọng đầu vào (90 giây) + lưu bản ghi Ngày 1.
- Lộ trình 14 ngày (3 chặng/ngày: Khởi động → Kỹ thuật lõi → Thực hành).
- Thư viện 16 bài tập lọc theo 5 trụ cột (Hơi thở, Khẩu hình, Cộng hưởng, Trầm bổng, Tốc độ & Nhấn nhá).
- Phòng luyện tập tương tác real-time cho 4 dạng bài: `breathing_timer`, `sustained_sound`, `pitch_glide`, `reading_karaoke`.
- Kho ghi âm cục bộ (Audio Vault) hỗ trợ nghe lại và so sánh trực tiếp Ngày 1 vs Hiện tại.
- Biểu đồ tiến bộ & chuỗi ngày luyện tập (Streak).

### Ngoài phạm vi v1 (Để dành v2)
- Tài khoản cloud / đồng bộ đa thiết bị / thanh toán thuê bao.
- AI Roleplay hội thoại 2 chiều hoặc chấm lỗi ngữ âm chuyên sâu bằng model STT server-side.
- Cộng đồng / Bảng xếp hạng công khai.

## 2. Sơ Đồ Luồng Người Dùng (User Flow)

1. **Lần đầu truy cập:** Màn hình Chào mừng (1 màn hình gọn) → Chọn mục tiêu nhanh (*Nói rõ chữ / Giọng khỏe có lực / Bớt đều đều / Giảm à-ờ*) → Xin quyền Micro (có giải thích rõ: *"Âm thanh chỉ xử lý ngay trên máy bạn, không gửi đi đâu"*) → Làm **Test đầu vào 90s** (có nút *"Bỏ qua, làm sau"*).
2. **Hằng ngày:** Mở app → **Home (Lộ trình hôm nay)** → Bấm *"Bắt đầu buổi học Ngày X"* → Vào **Practice Room** chạy nối tiếp 3 bài tập → Xem **Màn hình Tổng kết** (Điểm số + 1 gợi ý sửa + Nghe lại bản thu) → Cập nhật Streak & Biểu đồ tiến bộ.
3. **Luyện tự do:** Vào tab **Thư viện** → Lọc theo trụ cột → Chọn bất kỳ bài tập nào để luyện ngay.

## 3. Đặc Tả Chi Tiết Từng Màn Hình

### 3.1. Thanh Điều Hướng (Navigation)
- **Mobile (`< 768px`):** Bottom Navigation Bar cố định gồm 4 tab: **Hôm nay** (Home), **Thư viện** (Library), **Kho thu âm** (Vault), **Tiến bộ** (Progress).
- **Desktop (`>= 768px`):** Sidebar bên trái gọn (240px) với cùng 4 mục + nút truy cập nhanh **Test lại giọng**.

### 3.2. Màn hình 1: Hôm nay (Home / Dashboard)
- **Header:** Lời chào theo khung giờ + huy hiệu **Streak** (số ngày liên tiếp) + tổng số phút đã luyện.
- **Thẻ Lộ trình Hôm nay (Hero Card):** Hiển thị *Ngày X / 14 – Chủ đề*, lời khuyên trong ngày (`dailyTip`), danh sách 3 bước (Khởi động · Kỹ thuật · Thực hành) có trạng thái tích xanh, và nút CTA chính **"Bắt đầu luyện (7 phút)"**.
- **Thanh tiến độ 14 ngày:** Dải 14 chấm/nút tròn cuộn ngang cho phép xem lại hoặc mở khóa ngày tiếp theo.
- **Lối tắt nhanh:** Thẻ nhỏ *"Test giọng đầu vào / Kiểm tra lại"* (nếu chưa làm hoặc đã quá 7 ngày).

### 3.3. Màn hình 2: Phòng Luyện Tập (Practice Room)
Bố cục tập trung tối đa (ẩn thanh điều hướng chính), chia 3 vùng dọc:
- **Vùng trên (Header):** Nút đóng (`X`), Tên bài tập, nút bật/tắt hướng dẫn chi tiết (Drawer/Modal hiển thị `steps` và `commonMistakes`), tiến độ lượt (`Lượt 1/3`).
- **Vùng giữa (Interactive Stage — đổi theo `type`):**
  - `breathing_timer`: Vòng tròn co giãn mượt theo nhịp (Hít vào – Giữ – Thở ra / Cười – Chu) kèm bộ đếm giây lớn ở tâm và nhãn hành động.
  - `sustained_sound`: Đồng hồ đếm thời gian giữ hơi lớn (`00.0s`), thanh đo âm lượng dB real-time có **vùng xanh mục tiêu**, và đường Waveform chạy ngang 60fps.
  - `pitch_glide`: Khung Canvas hiển thị **đường cong cao độ mục tiêu** (nét đứt) và **vệt sáng cao độ giọng nói thực tế** chạy theo thời gian thực (tự sáng màu xanh khi bám trúng đường cong).
  - `reading_karaoke`: Khung chữ lớn dễ đọc, tô sáng từng dòng/từ theo tốc độ `WPM` (có nút chỉnh tốc độ `0.8x / 1.0x / 1.2x`), đánh dấu rõ `/` (màu xám nhạt), `//` (icon lấy hơi màu xanh dương), và **từ khóa nhấn** (in đậm màu nổi bật). Kèm thanh sóng âm nhỏ phía dưới để biết micro đang thu tốt.
- **Vùng dưới (Controls):**
  - Nút tròn lớn ở giữa: **Bắt đầu / Dừng** (hiển thị vòng sóng pulse khi đang thu âm).
  - Sau khi dừng lượt đọc/thu: Hiện ngay **Audio Player thu gọn** để nghe lại bản vừa thu, 3 nút tự đánh giá nhanh (với bài đọc), nút *"Tập lại"* và nút **"Lưu & Tiếp tục"**.

### 3.4. Màn hình 3: Tổng Kết Bài Tập (Session Summary Modal/View)
- Vòng tròn điểm số (0–100) + 2–3 chỉ số cụ thể của bài (ví dụ: *Giữ hơi 18.4s · Ổn định 84%* hoặc *Tốc độ 142 WPM · Độ nhấn +11 dB*).
- Hộp **1 Gợi ý cải thiện** cụ thể (Actionable Tip).
- Nút chuyển thẳng sang bài tiếp theo trong buổi học hoặc quay về Home.

### 3.5. Màn hình 4: Thư Viện Bài Tập (Library)
- Bộ lọc dạng chip ngang theo 5 trụ cột (`Tất cả`, `Hơi thở`, `Khẩu hình`, `Cộng hưởng`, `Trầm bổng`, `Tốc độ & Nhấn nhá`).
- Lưới thẻ bài tập (1 cột mobile, 2–3 cột desktop) hiển thị: Tên bài, nhãn trụ cột, độ khó (1–3 chấm), thời lượng, nguồn cảm hứng (`Thalic Voice` / `Trung Voice`) và điểm cao nhất đã đạt.

### 3.6. Màn hình 5: Kho Thu Âm & Tiến Bộ (Vault & Progress)
- **Khu vực So sánh Trước – Sau (Before / After Card):** Đặt 2 trình phát Audio cạnh nhau: **Bản ghi Ngày 1 (Baseline)** và **Bản ghi gần nhất** để người dùng bấm nghe nối tiếp thấy rõ sự khác biệt.
- **Biểu đồ tiến bộ:** Biểu đồ đường đơn giản theo thời gian cho 2 chỉ số cốt lõi: **Sức bền hơi thở (giây)** và **Điểm luyện tập trung bình**.
- **Danh sách lịch sử thu âm:** Phát lại, xem ngày giờ/tên bài, nút xóa bản ghi (kèm hiển thị dung lượng IndexedDB đang dùng).

## 4. Hệ Thống Thiết Kế (Design System)

- **Phong cách:** *Modern Vocal Studio* — Giao diện tối giản, nền dịu mắt để tập trung đọc chữ và theo dõi sóng âm mà không bị rối.
- **Bảng màu (Dark-friendly hoặc Clean Light — Khuyến nghị Clean Studio Light mặc định + Dark Practice Room tùy chọn):**
  - Nền chính: `#F8FAFC` (Slate 50), Thẻ (Card): `#FFFFFF`, Viền: `#E2E8F0`.
  - Màu chủ đạo (Primary): `#0F766E` (Teal 700 — cảm giác chuyên nghiệp, bình tĩnh, đáng tin cậy).
  - Trạng thái thu âm (Recording): `#E11D48` (Rose 600).
  - Đạt chuẩn / Trong vùng mục tiêu: `#10B981` (Emerald 500).
  - Cảnh báo (Quá nhỏ / Quá nhanh / Lệch): `#F59E0B` (Amber 500).
- **Typography:** Font chữ hỗ trợ đầy đủ dấu tiếng Việt sắc nét (`Be Vietnam Pro` hoặc `Inter` từ Google Fonts). Cỡ chữ đoạn đọc Karaoke tối thiểu `20px–24px`, `line-height: 1.7` để mắt quét câu dễ dàng.
- **Xử lý trạng thái đặc biệt (Edge Cases UX):**
  - **Không cấp quyền Micro / Thiết bị không có Micro:** Hiển thị banner hướng dẫn cách mở quyền trên trình duyệt + nút **"Chế độ tập không cần Micro (Demo/Timer)"** để người dùng vẫn luyện được nhịp thở và đọc Karaoke.
  - **Nhắc an toàn dây thanh:** Sau 20 phút luyện liên tục trong ngày, hiện thông báo nhẹ nhắc uống nước ấm và nghỉ ngơi.
