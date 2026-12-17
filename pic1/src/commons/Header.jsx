import { useState } from 'react';
import {
    NavLink,
    useInRouterContext
} from 'react-router-dom';
import { useAuth } from './AuthContext';

const REACT_URL = 'http://localhost:3000';
const EJS_URL = 'http://localhost:3001';

// Xử lý điều hướng giữa React và EJS
const HeaderLink = ({ embedded, to, children, ...props }) => {
    const inRouter = useInRouterContext();

    if (embedded || !inRouter) {
        return (
            <a href={`${REACT_URL}${to}`} {...props}>
                {children}
            </a>
        );
    }

    return (
        <NavLink to={to} {...props}>
            {children}
        </NavLink>
    );
};

const Header = ({ embedded = false, flash = null }) => {
    const [showFlash, setShowFlash] = useState(true);

    const { currentUser, loading, logout } = useAuth();

    if (loading) {
        return <div>Loading...</div>;
    }

    const handleLogout = async () => {
        try {
            await logout();

            window.location.href = embedded
                ? `${REACT_URL}/`
                : '/';

        } catch (error) {
            console.error(error);
        }
    };

    return (
        <>
            <nav className="navbar navbar-expand-lg navbar-dark bg-primary mb-4">
                <div className="container">

                    <HeaderLink
                        embedded={embedded}
                        className="navbar-brand"
                        to="/"
                    >
                        Ôn thi GPLX
                    </HeaderLink>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#mainNav"
                        aria-controls="mainNav"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div className="collapse navbar-collapse" id="mainNav">
                        <ul className="navbar-nav me-auto">
                            {currentUser && (
                                <>
                                    {currentUser.role !== 'admin' && (
                                        <>
                                            <li className="nav-item">
                                                <a className="nav-link" href={`${EJS_URL}/practice`}>
                                                    Ôn luyện
                                                </a>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/exams"
                                                >
                                                    Thi thử
                                                </HeaderLink>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/exams/history"
                                                >
                                                    Lịch sử
                                                </HeaderLink>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/exams/wrong-questions"
                                                >
                                                    Ôn câu sai
                                                </HeaderLink>
                                            </li>
                                        </>
                                    )}

                                    {currentUser.role === 'admin' && (
                                        <>
                                            <li className="nav-item">
                                                <a className="nav-link" href={`${EJS_URL}/admin/questions`}>
                                                    Câu hỏi
                                                </a>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/admin/exams"
                                                >
                                                    Đề thi
                                                </HeaderLink>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/admin/results"
                                                >
                                                    Kết quả
                                                </HeaderLink>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/admin/users"
                                                >
                                                    Người dùng
                                                </HeaderLink>
                                            </li>

                                            <li className="nav-item">
                                                <HeaderLink
                                                    embedded={embedded}
                                                    className="nav-link"
                                                    to="/admin/dashboard"
                                                >
                                                    Dashboard
                                                </HeaderLink>
                                            </li>
                                        </>
                                    )}

                                    <li className="nav-item">
                                        <HeaderLink
                                            embedded={embedded}
                                            className="nav-link"
                                            to="/profile"
                                        >
                                            Hồ sơ
                                        </HeaderLink>
                                    </li>
                                </>
                            )}
                        </ul>

                        <ul className="navbar-nav">
                            {currentUser ? (
                                <>
                                    <li className="nav-item">
                                        <span className="nav-link">
                                            <HeaderLink
                                                embedded={embedded}
                                                className="nav-link"
                                                to="/profile"
                                            >
                                                Xin chào, {currentUser.username}
                                            </HeaderLink>
                                        </span>
                                    </li>

                                    <li className="nav-item">
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                        >
                                            Đăng xuất
                                        </button>
                                    </li>
                                </>
                            ) : (
                                <>
                                    <li className="nav-item">
                                        <HeaderLink
                                            embedded={embedded}
                                            className="nav-link"
                                            to="/auth/login"
                                        >
                                            Đăng nhập
                                        </HeaderLink>
                                    </li>

                                    <li className="nav-item">
                                        <HeaderLink
                                            embedded={embedded}
                                            className="nav-link"
                                            to="/auth/register"
                                        >
                                            Đăng ký
                                        </HeaderLink>
                                    </li>
                                </>
                            )}
                        </ul>
                    </div>
                </div>
            </nav>

            {!embedded && (
                <main className="container">
                    {flash && showFlash && (
                        <div
                            className="alert alert-info alert-dismissible fade show"
                            role="alert"
                        >
                            {flash}

                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Close"
                                onClick={() => setShowFlash(false)}
                            ></button>
                        </div>
                    )}
                </main>
            )}
        </>
    );
};

export default Header;