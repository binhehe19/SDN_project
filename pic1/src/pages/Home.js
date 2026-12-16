import react from "react";
import Header from '../commons/Header';
import Footer from '../commons/Footer';

const Home = () => {
    return (
        <>
            <Header />
            <div className="p-5 bg-light rounded-3 text-center">
                <h1>Hệ thống ôn thi bằng lái xe</h1>

                <p className="lead">
                    Ôn luyện theo chủ đề, thi thử 25 câu / 19 phút,
                    chú ý câu điểm liệt.
                </p>

                <a href="/practice" className="btn btn-primary">
                    Bắt đầu ôn luyện
                </a>

                <a href="/exams" className="btn btn-success">
                    Thi thử 25 câu
                </a>

                {currentUser && currentUser.role === 'admin' && (
                    <a
                        href="/admin/dashboard"
                        className="btn btn-outline-primary"
                    >
                        Dashboard quản trị
                    </a>
                )}
            </div>
            <Footer />
        </>
    );
};

export default Home;