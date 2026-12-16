import { Link } from 'react-router-dom';
import { useAuth } from '../commons/AuthContext';

const EJS_URL = 'http://localhost:3001';

const Home = () => {
    const { currentUser } = useAuth();

    return (
        <div className="container py-4 py-lg-5">
            <section className="home-hero rounded-4 p-4 p-md-5 mb-4">
                <div className="row align-items-center g-4">
                    <div className="col-lg-7">
                        <span className="badge rounded-pill text-bg-primary mb-3">Ôn tập GPLX dễ dàng hơn</span>
                        <h1 className="display-5 fw-bold mb-3">Vững kiến thức.<br />Chắc tay lái.</h1>
                        <p className="lead text-secondary mb-4">
                            Ôn theo chủ đề, luyện câu điểm liệt và chuẩn bị tự tin cho kỳ thi giấy phép lái xe.
                        </p>
                        <div className="d-flex flex-wrap gap-2">
                            <a href={`${EJS_URL}/practice`} className="btn btn-primary btn-lg">Bắt đầu ôn luyện</a>
                            <a href={`${EJS_URL}/exams`} className="btn btn-outline-primary btn-lg">Thi thử 25 câu</a>
                        </div>
                    </div>
                    <div className="col-lg-5">
                        <div className="home-summary card border-0 shadow-sm p-4">
                            <div className="d-flex align-items-center gap-3 mb-4">
                                <div className="home-summary-icon">✓</div>
                                <div><div className="fw-semibold">Lộ trình rõ ràng</div><div className="text-secondary small">Học từng bước theo tiến độ của bạn</div></div>
                            </div>
                            <div className="row text-center g-3">
                                <div className="col-4"><div className="home-stat">250+</div><div className="small text-secondary">câu hỏi</div></div>
                                <div className="col-4"><div className="home-stat">5</div><div className="small text-secondary">chủ đề</div></div>
                                <div className="col-4"><div className="home-stat">19′</div><div className="small text-secondary">mỗi bài thi</div></div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <div className="d-flex justify-content-between align-items-end mb-3">
                <div><div className="text-primary small fw-bold text-uppercase">Bắt đầu từ đâu?</div><h2 className="h4 fw-bold mb-0">Học đúng cách, thi tự tin</h2></div>
                {!currentUser && <Link to="/auth/register" className="btn btn-link text-decoration-none">Tạo tài khoản miễn phí →</Link>}
            </div>
            <div className="row g-3">
                <div className="col-md-4"><article className="card h-100 border-0 shadow-sm p-3"><div className="feature-icon bg-primary-subtle text-primary">01</div><h3 className="h6 fw-bold mt-3">Ôn theo chủ đề</h3><p className="text-secondary small mb-0">Chia kiến thức thành các phần nhỏ, tập trung và dễ nhớ.</p></article></div>
                <div className="col-md-4"><article className="card h-100 border-0 shadow-sm p-3"><div className="feature-icon bg-success-subtle text-success">02</div><h3 className="h6 fw-bold mt-3">Hiểu đáp án</h3><p className="text-secondary small mb-0">Xem kết quả và giải thích ngay sau mỗi câu trả lời.</p></article></div>
                <div className="col-md-4"><article className="card h-100 border-0 shadow-sm p-3"><div className="feature-icon bg-warning-subtle text-warning-emphasis">03</div><h3 className="h6 fw-bold mt-3">Theo dõi tiến độ</h3><p className="text-secondary small mb-0">Duy trì việc học và biết phần nào cần ôn tập thêm.</p></article></div>
            </div>
            {currentUser?.role === 'admin' && <div className="alert alert-primary d-flex justify-content-between align-items-center mt-4 mb-0"><span><strong>Khu vực quản trị</strong><br /><small>Xem số liệu hoạt động của hệ thống.</small></span><Link to="/admin/dashboard" className="btn btn-primary btn-sm">Mở dashboard</Link></div>}
        </div>
    );
};

export default Home;
