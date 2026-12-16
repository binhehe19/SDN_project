import { Link, useLocation } from 'react-router-dom';
import { Button, Container } from 'react-bootstrap';

const ErrorPage = () => {
    const { state } = useLocation();
    return (
        <Container className="py-5 text-center error-page">
            <div className="error-symbol">!</div>
            <div className="text-danger small fw-bold text-uppercase mb-2">Đã có lỗi xảy ra</div>
            <h1 className="h2 fw-bold">Không thể hoàn thành yêu cầu.</h1>
            <p className="text-secondary mb-4">{state?.message || 'Vui lòng thử lại sau.'}</p>
            <Button as={Link} to="/">Về trang chủ</Button>
        </Container>
    );
};

export default ErrorPage;
