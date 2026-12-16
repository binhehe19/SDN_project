Phân chia task bản đầy đủ: mục 4 là mức tối thiểu, mở rộng thêm

Ba ý của đề mục 4 là phần bắt buộc. Mình giữ nguyên ba ý đó và thêm các tính năng mở rộng, chia đều để mỗi người có khối lượng tương đương. Stack vẫn là Express, MongoDB (Mongoose), EJS, JWT.

Ký hiệu: ⭐ là yêu cầu bắt buộc của đề, ➕ là phần mở rộng.

Models
User:     { username, email, password, role, avatar, isActive }
Category: { name, description }
Question: { content, image, answers[], correctIndex, explanation,
            category→Category, isCritical }
Exam:     { title, questions[]→Question, duration, passScore, type: fixed|random, isActive }
Result:   { user, exam, answers[{question, selectedIndex, isCorrect}],
            score, total, isPassed, failedByCritical, timeSpent }
Progress: { user, question, isCorrect, isBookmarked }   // dùng cho ôn luyện
👤 Người 1: Tài khoản, Phân quyền, Quản lý User, Dashboard
	Chức năng
⭐	Đăng ký, đăng nhập, đăng xuất bằng JWT lưu trong cookie, mã hóa mật khẩu bằng bcrypt
⭐	Middleware auth và isAdmin, phân quyền Admin/User
➕	Profile: sửa thông tin, upload avatar, đổi mật khẩu
➕	Quên mật khẩu: gửi mã qua email bằng nodemailer
➕	Admin quản lý user: danh sách, tìm kiếm, khóa/mở tài khoản, đổi role
➕	Admin Dashboard: số user, số câu hỏi, số lượt thi, tỉ lệ đậu, biểu đồ lượt thi theo ngày (Chart.js), top câu bị sai nhiều nhất (aggregate trên Result)
➕	Trang chủ giới thiệu, layout chung, trang 404 và trang báo lỗi
👤 Người 2: Ngân hàng câu hỏi và Ôn luyện
	Chức năng
⭐	Admin thêm, sửa, xóa câu hỏi
⭐	User ôn luyện: chọn đáp án và hiện ngay đúng/sai kèm giải thích
➕	Admin quản lý chủ đề: Khái niệm & quy tắc, Văn hóa giao thông, Kỹ thuật lái xe, Biển báo, Sa hình
➕	Upload ảnh câu hỏi bằng multer, đánh dấu câu điểm liệt
➕	Tìm kiếm, lọc theo chủ đề hoặc câu điểm liệt, phân trang
➕	Import và export câu hỏi bằng Excel (thư viện xlsx)
➕	Ôn theo chủ đề, ôn riêng 1 chủ đề câu điểm liệt
➕	Đánh dấu câu khó (bookmark) và xem lại các câu đã đánh dấu
➕	Thanh tiến độ ôn tập, ví dụ "Đã ôn 120/250, đúng 85%"
👤 Người 3: Thi thử, Kết quả, Lịch sử
	Chức năng
⭐	User tham gia thi: 25 câu, đếm ngược 19 phút, tự nộp khi hết giờ
⭐	Xem kết quả thi: điểm, ĐẠT/TRƯỢT, đáp án đúng của câu sai
⭐	Xem lịch sử thi của mình
➕	Admin quản lý đề thi cố định: tạo đề bằng cách chọn câu từ ngân hàng, bật/tắt đề
➕	Đề ngẫu nhiên đúng tỉ lệ từng chủ đề, bắt buộc có câu điểm liệt ($sample)
➕	Luật điểm liệt: sai 1 câu điểm liệt là trượt, dù tổng điểm đủ
➕	Lưới 25 ô câu hỏi để nhảy câu, đánh dấu câu đã làm, hỏi xác nhận trước khi nộp
➕	Ôn lại câu sai, tổng hợp từ tất cả các lần thi
➕	Bảng xếp hạng: điểm cao và thời gian làm bài nhanh
➕	Admin xem kết quả thi của tất cả user, lọc theo user, đề hoặc ngày
Phụ thuộc và thứ tự làm
Giai đoạn	Người 1	Người 2	Người 3
Tuần 1	Setup project, auth, middleware, layout	Models Category/Question, CRUD câu hỏi, seed khoảng 50 câu	Models Exam/Result, sinh đề ngẫu nhiên, trang làm bài
Tuần 2	Profile, quên mật khẩu, quản lý user	Ôn luyện, câu điểm liệt, upload ảnh	Chấm điểm, điểm liệt, kết quả, lịch sử
Tuần 3	Dashboard thống kê	Import/export Excel, bookmark, tiến độ	Đề cố định, ôn câu sai, bảng xếp hạng, admin xem kết quả
Cuối	Cả nhóm: ghép code, test chéo, README, slide demo		

Quy tắc làm việc nhóm:

Người 1 phải xong auth và isAdmin trước, vì hai người kia cần dùng.
Người 2 đẩy file seed câu hỏi sớm để Người 3 có dữ liệu thi.
Dashboard của Người 1 lấy dữ liệu từ Result của Người 3, nên làm sau cùng.
Mỗi người làm trên branch riêng (feature/auth, feature/question, feature/exam).
File models/ và app.js là file dùng chung, ai sửa phải báo nhóm trước.

Nếu cần, mình có thể dựng luôn khung project: setup, đủ 6 model, auth, middleware, layout EJS và file seed câu hỏi. Nhóm clone về là chia nhau code được ngay.