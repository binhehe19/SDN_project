import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { useAuth } from '../commons/AuthContext';

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await login(email.trim(), password);
            navigate('/', { replace: true });
        } catch (err) {
            setError(err.message || 'Không thể đăng nhập. Vui lòng thử lại.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Container className="auth-page py-4 py-md-5">
            <Row className="justify-content-center align-items-center">
                <Col md={8} lg={5} xl={4}>
                    <Card className="border-0 shadow-sm auth-card">
                        <Card.Body className="p-4 p-md-5">
                            <div className="text-primary small fw-bold text-uppercase mb-2">Chào mừng trở lại</div>
                            <h1 className="h3 fw-bold mb-2">Đăng nhập</h1>
                            <p className="text-secondary mb-4">Tiếp tục hành trình ôn thi của bạn.</p>
                            {error && <Alert variant="danger" className="py-2">{error}</Alert>}
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3" controlId="loginEmail">
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
                                </Form.Group>
                                <Form.Group className="mb-4" controlId="loginPassword">
                                    <Form.Label>Mật khẩu</Form.Label>
                                    <Form.Control type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
                                </Form.Group>
                                <Button type="submit" className="w-100 py-2" disabled={submitting}>
                                    {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
                                </Button>
                            </Form>
                            <div className="d-flex justify-content-between flex-wrap gap-2 mt-4 small">
                                <span className="text-secondary">Chưa có tài khoản? <Link to="/auth/register">Đăng ký</Link></span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default Login;
