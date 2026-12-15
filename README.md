# SDN302 - Hệ thống ôn thi GPLX

Stack: Express, MongoDB (Mongoose), EJS, JWT (cookie), bcrypt, multer.

## Chạy project
```bash
npm install
cp .env.example .env   # sửa MONGO_URI nếu cần
npm run seed           # tạo admin@gmail.com / 123456, user@gmail.com / 123456
npm run dev
```

## Cấu trúc
```
config/        kết nối DB
models/        User, Category, Question, Exam, Result, Progress (file dùng chung)
middlewares/   auth (loadUser, auth, isAdmin), upload (multer)
controllers/   xử lý logic
routes/        định tuyến
views/         EJS (partials/header, footer)
public/        css, js, uploads
seeds/         dữ liệu mẫu
```

## Phân công
| Người | Branch | Phần |
|---|---|---|
| 1 | feature/auth | Auth, phân quyền, user, dashboard |
| 2 | feature/question | Câu hỏi, chủ đề, ôn luyện |
| 3 | feature/exam | Thi thử, kết quả, lịch sử |

`models/` và `app.js` là file dùng chung: báo nhóm trước khi sửa.

## Cấu hình email đặt lại mật khẩu

Sao chép các biến SMTP trong `.env.example` vào `.env` và điền thông tin SMTP của nhà cung cấp email. Đặt `APP_URL` thành URL gốc của ứng dụng khi triển khai. Liên kết đặt lại mật khẩu hết hạn sau 30 phút.

## PIC 1

Các trang bổ sung gồm `/profile`, `/admin/users` và `/admin/dashboard`. Tài khoản admin mẫu có thể truy cập các trang quản trị sau khi chạy seed.
