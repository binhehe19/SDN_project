import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { useAuth } from '../commons/AuthContext';

const Register = () => {
    const navigate = useNavigate();
    const { register } = useAuth();
    const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        if (form.password !== form.confirmPassword) {
            setError('Mật khẩu xác nhận không khớp.');
            return;
        }
        setSubmitting(true);
        try {
            await register({ username: form.username, email: form.email, password: form.password });
            navigate('/', { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Container className="auth-page py-4 py-md-5">
            <Row className="justify-content-center">
                <Col md={8} lg={5} xl={4}>
                    <Card className="border-0 shadow-sm auth-card">
                        <Card.Body className="p-4 p-md-5">
                            <div className="text-primary small fw-bold text-uppercase mb-2">Bắt đầu hành trình</div>
                            <h1 className="h3 fw-bold mb-2">Tạo tài khoản</h1>
                            <p className="text-secondary mb-4">Đăng ký để lưu tiến độ ôn tập của bạn.</p>
                            {error && <Alert variant="danger" className="py-2">{error}</Alert>}
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3" controlId="registerUsername"><Form.Label>Tên người dùng</Form.Label><Form.Control name="username" value={form.username} onChange={update} autoComplete="username" minLength={2} required /></Form.Group>
                                <Form.Group className="mb-3" controlId="registerEmail"><Form.Label>Email</Form.Label><Form.Control name="email" type="email" value={form.email} onChange={update} autoComplete="email" required /></Form.Group>
                                <Form.Group className="mb-3" controlId="registerPassword"><Form.Label>Mật khẩu</Form.Label><Form.Control name="password" type="password" value={form.password} onChange={update} autoComplete="new-password" minLength={6} required /></Form.Group>
                                <Form.Group className="mb-4" controlId="registerConfirm"><Form.Label>Xác nhận mật khẩu</Form.Label><Form.Control name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} autoComplete="new-password" minLength={6} required /></Form.Group>
                                <Button type="submit" className="w-100 py-2" disabled={submitting}>{submitting ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</Button>
                            </Form>
                            <div className="text-center small text-secondary mt-4">Đã có tài khoản? <Link to="/auth/login">Đăng nhập</Link></div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default Register;
