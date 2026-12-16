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
                        <span className="badge rounded-pill text-bg-primary mb-3">Ôn tập GPLX</span>
                        <div className="d-flex flex-wrap gap-2">
                            <a href={`${EJS_URL}/practice`} className="btn btn-primary btn-lg">Bắt đầu ôn luyện</a>
                            <a href={`${EJS_URL}/exams`} className="btn btn-outline-primary btn-lg">Thi thử 25 câu</a>
                        </div>
                    </div>
                </div>
            </section>

            <div className="d-flex justify-content-between align-items-end mb-3">
                {!currentUser && <Link to="/auth/register" className="btn btn-link text-decoration-none">Tạo tài khoản miễn phí</Link>}
            </div>
            {currentUser?.role === 'admin' && <div className="alert alert-primary d-flex justify-content-between align-items-center mt-4 mb-0"><span><strong>Khu vực quản trị</strong><br /><small>Xem số liệu hoạt động của hệ thống.</small></span><Link to="/admin/dashboard" className="btn btn-primary btn-sm">Mở dashboard</Link></div>}
        </div>
    );
};

export default Home;
