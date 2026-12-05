# GOAT Derby LIVE — Ronaldo vs Messi · Hướng dẫn

## Cập nhật 1.0 — bản đầu tiên (05/12/2026)
- Game kéo co quả bóng hai phe **Ronaldo (7)** và **Messi (10)** cho TikTok LIVE, khung hình 9:16.
- Menu **Tiếng Việt / English** ở đầu bảng điều khiển. Chọn ngôn ngữ nào thì toàn bộ chữ trên sân khấu, bảng điều khiển, thông báo lỗi và giọng bình luận viên đổi theo ngôn ngữ đó. Lựa chọn được lưu ở server, nên cửa sổ OBS cũng tự đổi theo.
- Nhân vật là chibi **tự vẽ** (áo số 7 đỏ–xanh lá, áo số 10 sọc xanh–trắng). Game không dùng ảnh thật, logo CLB hay nhãn hàng.
- Âm thanh tự tạo: nhạc nền sân vận động, tiếng khán đài to dần theo lực đẩy, còi, tiếng sút, lưới rung, tiếng hò reo, kèn chiến thắng, và giọng bình luận viên VI/EN (48 clip).

---

## 1. Mở chơi thử
1. Bấm đúp **MO-GAME.cmd**. Trình duyệt tự mở `http://127.0.0.1:8810/`.
2. Ở tab **Chơi thử**, game tự thêm fan ảo. Bạn cũng có thể bấm các nút **7**, **10**, **vào!**, **Thả 15 tim**, hoặc các nút quà 1 / 10 / 99 / 299 để thử.
3. Bấm **Bật âm thanh**, rồi **Nghe thử giọng**.

## 2. Phát TikTok LIVE thật
1. Đóng cửa sổ MO-GAME (nếu đang mở): hai cửa sổ không thể cùng dùng cổng 8810.
2. Bấm đúp **MO-GAME-CO-KEY.cmd**, rồi nhập `SIGN_API_KEY` (Euler Stream). Khi gõ, key được ẩn và chỉ nằm trong RAM của cửa sổ đó.
3. Trên trang game, chọn tab **TikTok LIVE**, nhập tên TikTok đang LIVE, rồi bấm **Kết nối**.
4. Trong OBS hoặc TikTok LIVE Studio, thêm **Browser Source** kích thước **720×1280**, URL `http://127.0.0.1:8810/?broadcast=1`.
5. Chỉ **bật âm thanh ở một tab** (tab còn lại tự tắt), và nhớ cho OBS thu âm của trình duyệt.
6. Ở chế độ LIVE, các nút giả lập và fan ảo bị khóa.

## 3. Luật chơi
| Pha | Thời gian | Diễn biến |
|---|---|---|
| Chọn phe | 20 giây | Gõ **7** / `cr7` / `ronaldo` / `siu` để vào phe Ronaldo; gõ **10** / `m10` / `messi` / `leo` để vào phe Messi |
| Giao bóng | 5,2 giây | Đếm 3-2-1 bằng giọng, xong thổi còi |
| Trận đấu | 120 giây (chỉnh được 60–300) | Bóng ở giữa sân, hai phe đẩy qua lại; bóng chạm lưới là có bàn, đồng hồ dừng 5 giây để ăn mừng |
| 30 giây cuối | | Lực đẩy ×1,5 |
| Hòa | | Đá luân lưu 5 lượt, mỗi lượt 3 giây: phe đẩy mạnh hơn trong 3 giây đó sút vào (nếu chênh dưới 20% thì cả hai cùng vào). Vẫn hòa thì phe **đông fan** hơn thắng, rồi đến phe **mạnh** hơn |
| Kết quả | 12 giây | Cúp, cầu thủ xuất sắc, top 3 fan mỗi phe, tỉ số cả buổi, sau đó sang trận mới |

| Tương tác | Tác dụng |
|---|---|
| Bình luận từ khóa phe | Vào phe. Mỗi trận được đổi phe 1 lần |
| Thả tim | Đẩy bóng; mỗi người tối đa 80 tim được tính trong mỗi 5 giây |
| Bình luận khác (đã có phe) | Cổ vũ nhỏ; các từ `vào`, `sút`, `go`… mạnh gấp đôi; tối đa 1 lần mỗi 2 giây |
| Chưa chọn phe mà thả tim hoặc tặng quà | Được xếp vào phe ít fan hơn; gõ 7/10 để đổi phe (lần đổi này không tính vào lượt đổi phe) |
| Quà 1–9 xu | **Sút xa**: bóng bật về phía đối phương |
| Quà 10–98 | **Đá phạt cong** |
| Quà 99–298 | **Siêu phẩm** |
| Quà 299+ | **Hiệp vàng**: lực ×2 trong 10 giây (cộng dồn tối đa 20 giây) |
| Follow | Toast và lời cảm ơn |

Cân bằng:
- Quà **không tự ghi bàn**: cú đẩy bằng quà không đưa bóng qua vạch 92/100, và mỗi phe chỉ được đẩy bằng quà tối đa 40 đơn vị mỗi 5 giây.
- Phe bị dẫn từ 2 bàn được tiếp sức +25%.
- Phe đông người đang hoạt động có thêm lực nền nhỏ.
- Thủ môn cản bớt lực khi bóng tới gần khung thành.
- Đường chơi miễn phí (tim, bình luận) luôn đủ để thắng.

> Quà chỉ có tác dụng trong game, không đổi ra tiền hay phần thưởng thật. Bạn nên tự kiểm tra quy định TikTok LIVE hiện hành ở khu vực của mình.

## 4. Dữ liệu và vận hành
- Ở chế độ LIVE, tỉ số cả buổi và bảng vàng fan được lưu ở `data/derby-live-v1.json` mỗi khi hết trận. Bản chơi thử lưu riêng trong trình duyệt.
- **Bảng vàng fan** (trên bảng điều khiển) có nút **Xóa tỉ số cả buổi**.
- Nếu mất kết nối TikTok, game tự tạm dừng. Hãy bấm **Ngắt LIVE**, rồi kết nối lại **đúng tài khoản cũ** để đá tiếp trận.
- Người chơi được nhận diện bằng ID TikTok; tên và avatar chỉ dùng để hiển thị.

## 5. Khi sửa game
| Sửa | Cần làm |
|---|---|
| `dist/*.html`, `*.css`, `render/kit/scenes/app/audio*.mjs`, `i18n.mjs` (phần chữ) | Tải lại trang (Ctrl+F5) |
| `dist/engine.mjs`, `teams.mjs`, `server.mjs`, `gifts.mjs` | Đóng cửa sổ server, mở lại launcher, kết nối lại LIVE |
| Câu bình luận trong `dist/i18n.mjs` (`VOICE`) | Chạy `python tools/build-audio.py` (cần mạng), rồi Ctrl+F5 |
| Thêm file `.mjs` mới | Đăng ký đường dẫn trong mục `files` ở `server.mjs` (nếu quên, game sẽ trắng màn hình) |

Kiểm tra: `npm test`.

## 6. Kiểm chứng và giới hạn (bản 1.0)
- **Đã kiểm chứng:**
  - 30/30 test tự động: luật chơi, chống trùng, combo quà, đổi phe, luân lưu, tạm dừng, giới hạn, avatar, âm thanh hai ngôn ngữ, route server.
  - Mọi module và 48 clip âm thanh trả HTTP 200 với đúng Content-Type.
  - Chrome không báo lỗi console.
  - Đã chụp và xem các pha: chọn phe, giao bóng, trận đấu, bàn thắng, quà, hiệp vàng, luân lưu, kết quả, cả tiếng Việt lẫn tiếng Anh.
- **Chưa kiểm chứng:**
  - Chưa chạy với phòng TikTok LIVE thật và quà thật.
  - **Chưa có ai nghe thử âm thanh**: độ to chỉ được đo bằng số (giọng −12, nhạc −17, khán đài −21 LUFS).
  - Chưa thử trên OBS hay máy phát thật.

## 7. Nguồn
- Hình vẽ bằng canvas, tự tạo. Font Google Fonts: Be Vietnam Pro, Barlow Condensed, Lilita One.
- Nhạc và hiệu ứng tạo bằng thuật toán (`tools/build-audio.py`).
- Giọng bình luận viên: Microsoft neural voice qua `edge-tts` (vi-VN-NamMinhNeural, en-GB-RyanNeural). Điều khoản dùng thương mại của edge-tts chưa rõ. Nếu cần, bạn có thể thay bằng giọng thu âm riêng, giữ nguyên tên file trong `dist/audio/`.
- Ronaldo và Messi chỉ được dùng làm **tên phe** để cổ vũ vui; game không dùng hình ảnh thật và không ngụ ý được hai cầu thủ hay đơn vị nào bảo trợ.
