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
