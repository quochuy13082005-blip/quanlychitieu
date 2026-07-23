# Quản Lý Chi Tiêu Cá Nhân (NQH)

Website quản lý thu chi cá nhân: đăng nhập, dashboard biểu đồ thu/chi, nhập khoản thu/chi,
tab lưu trữ & thống kê, tab lịch sử dữ liệu (tìm kiếm, lọc theo tháng, xuất CSV).
Giao diện responsive, dùng tốt trên cả điện thoại và laptop.

## 1. Công nghệ dùng

- Backend: Node.js + Express, xác thực bằng JWT, mật khẩu mã hoá bcrypt.
- Lưu dữ liệu: file JSON (`data/db.json`) — không cần cài database rời.
- Frontend: HTML/CSS/JS thuần (không framework), biểu đồ dùng Chart.js (CDN).

## 2. Chạy thử ở máy local

```bash
npm install
npm start
```

Mở trình duyệt: `http://localhost:3000`

## 3. Đưa code lên GitHub

```bash
git init
git add .
git commit -m "Website quan ly chi tieu ca nhan"
git branch -M main
git remote add origin https://github.com/<ten-tai-khoan>/<ten-repo>.git
git push -u origin main
```

> File `data/db.json` đã được thêm vào `.gitignore` nên sẽ không đẩy dữ liệu người dùng lên GitHub.

## 4. Deploy lên Render

**Cách 1 — dùng file `render.yaml` có sẵn (khuyên dùng):**

1. Đăng nhập [render.com](https://render.com), chọn **New +** → **Blueprint**.
2. Chọn repo GitHub vừa đẩy code lên.
3. Render sẽ tự đọc `render.yaml` và tạo Web Service (Node, free plan).
4. Bấm **Apply** → chờ build xong là có link dạng `https://ten-app.onrender.com`.

**Cách 2 — tạo thủ công:**

1. **New +** → **Web Service** → chọn repo.
2. Cấu hình:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variable:** thêm `JWT_SECRET` = một chuỗi bí mật bất kỳ (bảo mật token đăng nhập).
3. Bấm **Create Web Service**.

> ⚠️ Lưu ý: Render free tier dùng ổ đĩa tạm thời (ephemeral) — mỗi lần deploy lại / server restart do sleep,
> file `data/db.json` sẽ bị xoá. Phù hợp để demo/đồ án. Nếu cần lưu dữ liệu vĩnh viễn, có thể nâng cấp sang
> Render Postgres (free) và đổi lớp lưu trữ trong `db.js`.

## 5. Cấu trúc thư mục

```
expense-tracker/
├── server.js          # API backend (auth, transactions, stats)
├── db.js              # Lớp đọc/ghi file JSON
├── data/db.json        # Dữ liệu (tự tạo khi chạy, không commit)
├── public/
│   ├── index.html      # Toàn bộ giao diện (SPA)
│   ├── css/style.css   # Giao diện trắng - xanh dương, responsive
│   ├── js/
│   │   ├── api.js       # Gọi API backend
│   │   ├── app.js       # Toàn bộ logic ứng dụng
│   │   └── icons.js     # Icon SVG cho thanh điều hướng
│   └── assets/logo.png  # Logo NQH
└── render.yaml          # Cấu hình deploy nhanh trên Render
```

## 6. Ghi chú tính năng

- **Màn hình chào**: cuộn chuột (laptop) hoặc vuốt lên (điện thoại) để vào giao diện chính.
- **Số tiền nhập**: đơn vị nghìn đồng — nhập `50` nghĩa là `50.000đ`.
- **Trang chủ**: biểu đồ tròn tỷ lệ thu/chi + tổng thu, tổng chi, số dư trong tháng đang chọn.
- **Khoản thu / Khoản chi**: form nhập nhanh + danh sách gần đây, xoá được từng dòng.
- **Lưu trữ & Thống kê**: danh sách đầy đủ khoản thu, khoản chi, thống kê theo ngày và theo tháng.
- **Lịch sử dữ liệu**: xem toàn bộ giao dịch, lọc theo tháng, tìm theo tên khoản, xuất file CSV.
