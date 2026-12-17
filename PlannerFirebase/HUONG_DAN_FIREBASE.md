# Planner — React Native (JavaScript) + Firebase Firestore

Ứng dụng quản lý công việc (Hôm nay / Lịch / Pomodoro / Hồ sơ), chuyển từ Android Java + SQLite sang
**JavaScript (React Native + Expo)** và dữ liệu lưu trên **Firebase Cloud Firestore**.

---------------------------------------------------------------------

## PHẦN A. Thiết lập Firebase (làm 1 lần, ~10 phút)

### Bước 1 — Tạo project
1. Vào https://console.firebase.google.com và đăng nhập bằng tài khoản Google.
2. Bấm **Create a project** (Tạo dự án) → đặt tên, ví dụ `planner-nhom` → Continue.
3. Google Analytics: có thể **tắt** (không cần) → **Create project**.

### Bước 2 — Đăng ký app Web để lấy cấu hình
> Dù chạy trên điện thoại, ta dùng Firebase JS SDK nên đăng ký loại **Web app**.
1. Trang chủ project → bấm biểu tượng **`</>`** (Web).
2. Đặt nickname, ví dụ `planner-app` → **Register app** (KHÔNG cần tick Firebase Hosting).
3. Màn hình hiện đoạn `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`.
4. Mở file **`src/firebase/config.js`** trong dự án và dán các giá trị đó vào (thay các chuỗi `YOUR_...`).

### Bước 3 — Tạo cơ sở dữ liệu Firestore
1. Menu trái: **Build → Firestore Database → Create database**.
2. **Edition: Standard** → **Database ID**: để `(default)` → chọn vị trí gần VN, ví dụ **`asia-southeast1` (Singapore)** → Next.
3. Chọn **Start in test mode** (cho phép đọc/ghi trong 30 ngày) → **Create**.

### Bước 4 — Dán Security Rules (quan trọng — làm ngay, kẻo test mode hết hạn sau 30 ngày)
1. Firestore Database → tab **Rules**.
2. Xóa nội dung cũ, dán toàn bộ nội dung file **`firestore.rules`** trong dự án → **Publish**.

> Vì app nhận diện người dùng chỉ bằng *tên* (đúng như bản gốc, không có mật khẩu) nên rules phải cho phép
> đọc/ghi dưới `users/...`. Đủ cho bài tập; xem phần "Hạn chế" bên dưới.

---------------------------------------------------------------------

## PHẦN B. Chạy ứng dụng

Cần cài **Node.js LTS** (https://nodejs.org).

```bash
cd PlannerFirebase
npm install
npx expo start
```

- **Điện thoại thật:** cài app **Expo Go** (Play Store / App Store), cùng wifi với máy tính, quét mã QR hiện ra trong terminal.
- **Giả lập Android:** mở Android Studio Emulator rồi nhấn `a` trong terminal.
- Nếu Expo Go báo sai phiên bản SDK: cập nhật Expo Go lên bản mới nhất.
- Nếu wifi trường chặn kết nối: chạy `npx expo start --tunnel`.
- Sau khi sửa `config.js` mà app vẫn lỗi cũ: `npx expo start -c` (xóa cache).

Chạy test logic (Pomodoro, ngày lặp, lọc/sắp xếp, kiểm tra hồ sơ): `npm test`

---------------------------------------------------------------------

## PHẦN C. Dữ liệu nằm ở đâu trong Firebase?

Vào **Firestore Database → Data** sẽ thấy:

```
users (collection)
 └─ u_an (document; id = "u_" + tên chuẩn hóa chữ thường)      <- "An" và "an" dùng chung dữ liệu
     ├─ username, createdAt
     ├─ profile   { fullName, age, gender, hometown, email, phone, about }
     ├─ settings  { showCompleted, sortByTitle, hideTip }
     ├─ pomodoro  { phase, remaining, end, completed, minutes{...} }
     ├─ tasks (subcollection)
     │    └─ <autoId> { title, notes, date "yyyy-MM-dd", priority 0-2, repeat 0-2, done, listId, createdAt }
     └─ lists (subcollection)
          └─ inbox | work | personal | <autoId> { name, order, createdAt }
```

**Thử ngay để thấy realtime:** mở app, thêm 1 nhiệm vụ → trong Console xuất hiện document mới trong `users/<tên>/tasks`.
Sửa trực tiếp trường `title` trên Console → app tự cập nhật ngay, không cần tải lại.

### Đối chiếu bản cũ → bản mới (dùng khi báo cáo / vấn đáp)

| Bản Android cũ | Bản mới |
|---|---|
| `TaskStore` (SQLite, bảng `tasks`, `task_lists`) | `src/firebase/taskService.js` (Firestore) |
| `UserPreferences` / `SharedPreferences` (hồ sơ, tùy chọn) | `src/firebase/userService.js` (document `users/{id}`) |
| `AccountStorage` (tên + hậu tố DB theo người dùng) | `src/firebase/accountService.js` (id document theo tên) |
| `PomodoroTimer.java` + lưu SharedPreferences | `src/utils/pomodoro.js` + lưu trường `pomodoro` trên Firestore |
| `db.query(...)` rồi `render()` thủ công | `onSnapshot(...)` — Firestore tự đẩy dữ liệu mới (realtime) |
| `db.beginTransaction()` khi hoàn thành việc lặp | `runTransaction(...)` |
| Xóa danh sách + chuyển việc về Hộp thư đến (1 transaction) | `writeBatch(...)` (atomic) |

Các API Firestore được dùng: `addDoc`, `setDoc` (merge), `updateDoc`, `deleteDoc`, `getDoc/getDocs`, `query + where`,
`onSnapshot`, `writeBatch`, `runTransaction`.

---------------------------------------------------------------------

## PHẦN D. Cấu trúc mã nguồn

```
App.js                      điều hướng Welcome → Main → Profile
src/firebase/config.js      cấu hình Firebase (BẠN ĐIỀN)
src/firebase/*Service.js    toàn bộ thao tác với Firestore
src/hooks/useUserData.js    lắng nghe realtime user/tasks/lists
src/screens/                Welcome, Main (Hôm nay + Lịch), Pomodoro, Profile
src/components/             TaskCard, CalendarGrid, TaskEditor, Drawer, Settings, Search, ListSheets, ui
src/utils/                  dates, taskUtils, pomodoro, validators (logic thuần, có test)
__tests__/                  Jest
firestore.rules             rules để dán vào Console
```

---------------------------------------------------------------------

## PHẦN E. Lỗi thường gặp

| Thông báo | Cách xử lý |
|---|---|
| `Missing or insufficient permissions` | Chưa dán/Publish Rules (Bước 4) hoặc test mode đã hết hạn. |
| `Could not reach Cloud Firestore backend` / treo ở "Đang tải" | Không có Internet, hoặc chưa tạo Firestore Database (Bước 3). Thử `--tunnel`. |
| Welcome hiện "Chưa cấu hình Firebase" | Chưa điền `src/firebase/config.js`. |
| `Unable to resolve module ...` | `npm install` lại; hoặc `npx expo install <tên-thư-viện>`; rồi `npx expo start -c`. |
| Expo Go: "Project is incompatible with this version" | Cập nhật Expo Go, hoặc dùng development build. |

---------------------------------------------------------------------

## PHẦN F. Hạn chế hiện tại (nên nêu thật với giảng viên)

- **Chưa có mật khẩu/xác thực** (giống bản gốc, chỉ nhập tên). Ai biết tên người khác thì xem được dữ liệu đó, và Rules đang mở.
  Nâng cấp đúng cách: bật **Authentication → Email/Password**, dùng `createUserWithEmailAndPassword/signInWithEmailAndPassword`,
  rồi đổi rules thành `allow read, write: if request.auth != null && request.auth.uid == userId;` và dùng `uid` làm id document.
- **Cần Internet** để ghi dữ liệu (chưa bật cache offline bền vững cho React Native).
- Chưa có thông báo đẩy cho "Việc đến hạn" (giống bản gốc: chỉ là bộ lọc trong app).
