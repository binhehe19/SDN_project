import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from 'react-bootstrap';
import { useAuth } from '../commons/AuthContext';

const Profile = () => {
    const { currentUser, loading, updateCurrentUser } = useAuth();
    const [profile, setProfile] = useState({ username: '', email: '', avatar: '' });
    const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (currentUser) setProfile({ username: currentUser.username || '', email: currentUser.email || '', avatar: currentUser.avatar || '' });
    }, [currentUser]);

    const showError = (text) => { setError(text); setMessage(''); };
    const showMessage = (text) => { setMessage(text); setError(''); };

    const updateProfile = async (event) => {
        event.preventDefault(); setBusy(true); setError(''); setMessage('');
        try {
            const response = await fetch('/api/profile', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ username: profile.username, email: profile.email })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Không thể cập nhật hồ sơ.');
            updateCurrentUser(data.user);
            showMessage('Đã cập nhật thông tin hồ sơ.');
        } catch (err) { showError(err.message); } finally { setBusy(false); }
    };

    const uploadAvatar = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const body = new FormData(); body.append('avatar', file);
        setBusy(true); setError(''); setMessage('');
        try {
            const response = await fetch('/api/profile/avatar', { method: 'POST', credentials: 'include', body });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Không thể tải ảnh lên.');
            updateCurrentUser(data.user);
            setProfile((value) => ({ ...value, avatar: data.user.avatar }));
            showMessage('Đã cập nhật ảnh đại diện.');
        } catch (err) { showError(err.message); } finally { setBusy(false); event.target.value = ''; }
    };

    const changePassword = async (event) => {
        event.preventDefault(); setBusy(true); setError(''); setMessage('');
        if (password.newPassword !== password.confirmPassword) { showError('Mật khẩu xác nhận không khớp.'); setBusy(false); return; }
        try {
            const response = await fetch('/api/profile/password', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ currentPassword: password.currentPassword, newPassword: password.newPassword })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Không thể đổi mật khẩu.');
            setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
            showMessage('Đã đổi mật khẩu.');
        } catch (err) { showError(err.message); } finally { setBusy(false); }
    };

    if (loading) return <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải hồ sơ…</div>;

    return (
        <Container className="py-4 py-md-5">
            <div className="mb-4"><div className="text-primary small fw-bold text-uppercase">Tài khoản của bạn</div><h1 className="h2 fw-bold mt-1">Hồ sơ cá nhân</h1><p className="text-secondary mb-0">Quản lý thông tin và cài đặt bảo mật của bạn.</p></div>
            {error && <Alert variant="danger">{error}</Alert>}{message && <Alert variant="success">{message}</Alert>}
            <Row className="g-4">
                <Col lg={6}>
                    <Card className="border-0 shadow-sm h-100"><Card.Body className="p-4">
                        <h2 className="h5 fw-bold">Thông tin cá nhân</h2><p className="text-secondary small">Thông tin cơ bản trên tài khoản của bạn.</p>
                        <div className="d-flex align-items-center gap-3 py-3 mb-3 border-bottom">
                            {profile.avatar ? <img className="profile-avatar" width={300} src={profile.avatar.startsWith('http') ? profile.avatar : `http://localhost:3001${profile.avatar}`} alt="Ảnh đại diện" /> : <div className="profile-avatar profile-avatar-placeholder">{(profile.username || 'U').slice(0, 1).toUpperCase()}</div>}
                            <div><div className="fw-semibold">Ảnh đại diện</div><div className="text-secondary small mb-2">JPG, PNG hoặc WEBP · Tối đa 2 MB</div><Form.Label htmlFor="avatarFile" className="btn btn-sm btn-outline-primary mb-0">Tải ảnh mới</Form.Label><Form.Control id="avatarFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="d-none" onChange={uploadAvatar} disabled={busy} /></div>
                        </div>
                        <Form onSubmit={updateProfile}>
                            <Form.Group className="mb-3"><Form.Label>Tên người dùng</Form.Label><Form.Control value={profile.username} onChange={(event) => setProfile({ ...profile, username: event.target.value })} minLength={2} required /></Form.Group>
                            <Form.Group className="mb-3"><Form.Label>Email</Form.Label><Form.Control type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></Form.Group>
                            <div className="d-flex justify-content-between align-items-center py-2 mb-3"><span className="text-secondary">Vai trò</span><span className={`badge ${currentUser?.role === 'admin' ? 'text-bg-primary' : 'text-bg-secondary'}`}>{currentUser?.role === 'admin' ? 'Admin' : 'User'}</span></div>
                            <Button type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</Button>
                        </Form>
                    </Card.Body></Card>
                </Col>
                <Col lg={6}>
                    <Card className="border-0 shadow-sm h-100"><Card.Body className="p-4">
                        <h2 className="h5 fw-bold">Đổi mật khẩu</h2><p className="text-secondary small">Nhập mật khẩu hiện tại để xác nhận thay đổi.</p>
                        <Form onSubmit={changePassword} className="mt-4">
                            <Form.Group className="mb-3"><Form.Label>Mật khẩu hiện tại</Form.Label><Form.Control type="password" autoComplete="current-password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} required /></Form.Group>
                            <Form.Group className="mb-3"><Form.Label>Mật khẩu mới</Form.Label><Form.Control type="password" autoComplete="new-password" minLength={6} value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} required /></Form.Group>
                            <Form.Group className="mb-4"><Form.Label>Xác nhận mật khẩu mới</Form.Label><Form.Control type="password" autoComplete="new-password" minLength={6} value={password.confirmPassword} onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })} required /></Form.Group>
                            <Button variant="outline-primary" type="submit" disabled={busy}>{busy ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}</Button>
                        </Form>
                    </Card.Body></Card>
                </Col>
            </Row>
        </Container>
    );
};

export default Profile;
