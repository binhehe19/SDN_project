import { Link } from 'react-router-dom';
import { Button, Container } from 'react-bootstrap';

const NotFound = () => (
    <Container className="py-5 text-center error-page">
        <div className="error-code">404</div>
        <div className="text-primary small fw-bold text-uppercase mb-2">Không tìm thấy trang</div>
        <h1 className="h2 fw-bold">Có vẻ bạn đã đi lạc.</h1>
        <p className="text-secondary mb-4">Trang bạn đang tìm có thể đã được di chuyển hoặc không còn tồn tại.</p>
        <Button as={Link} to="/">Về trang chủ</Button>
    </Container>
);

export default NotFound;
