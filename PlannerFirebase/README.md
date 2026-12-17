# Planner Firebase
Xem **HUONG_DAN_FIREBASE.md** để cấu hình Firebase và chạy ứng dụng.

Tóm tắt: điền `src/firebase/config.js` → tạo Firestore + dán `firestore.rules` → `npm install` → `npx expo start`.

## Thống kê tiến độ (tab "Thống kê")

- Thống kê theo **tháng** (vòng tròn %, tiến độ theo từng chủ đề/danh sách) và theo **ngày** (heatmap, bấm một ngày để xem chi tiết).
- Chủ đề của nhiệm vụ chính là **danh sách** mà nhiệm vụ thuộc về (Học tập, Làm việc, Thể thao...).
- **Lưu trữ** (menu ⋮ → "Lưu trữ các việc đã hoàn thành"): ẩn việc đã xong khỏi danh sách nhưng **vẫn tính vào thống kê**; có thể "Bỏ lưu trữ" ở tab Thống kê.
- **Xóa** một nhiệm vụ thì nhiệm vụ đó không còn trong thống kê (dùng khi tạo nhầm).
- Mỗi lần hoàn thành ghi thêm `completedAt`; logic thống kê nằm ở `src/utils/stats.js` (có test trong `__tests__/stats.test.js`).
