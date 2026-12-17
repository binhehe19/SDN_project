import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row, Spinner, Table } from 'react-bootstrap';
import { useAuth } from '../commons/AuthContext';

const UsersMana = () => {
    const { currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [reload, setReload] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busyUser, setBusyUser] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const loadUsers = async () => {
            setLoading(true);
            setError('');

            try {
                const params = new URLSearchParams({ page: String(page), limit: '20' });
                if (search) params.set('q', search);
                if (status) params.set('status', status);

                const response = await fetch(`/api/admin/users?${params}`, {
                    credentials: 'include',
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || 'Không thể tải danh sách người dùng.');

                setUsers(data.users || []);
                setTotal(data.total || 0);
                setTotalPages(data.totalPages || 1);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        loadUsers();
    }, [page, search, status, reload]);

    const handleSearch = (event) => {
        event.preventDefault();
        setPage(1);
        setSearch(query.trim());
    };

    const updateUser = async (user, endpoint, body, successMessage) => {
        setBusyUser(user.id);
        setError('');
        setMessage('');

        try {
            const response = await fetch(`/api/admin/users/${user.id}/${endpoint}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(body),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Không thể cập nhật người dùng.');

            setMessage(successMessage);
            setReload((value) => value + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyUser('');
        }
    };

    return (
        <Container className="py-4 py-md-5">
            <div className="mb-4">
                <div className="text-primary small fw-bold text-uppercase">Quản trị hệ thống</div>
                <h1 className="h2 fw-bold mt-1">Quản lý người dùng</h1>
                <p className="text-secondary mb-0">Tìm kiếm tài khoản và cập nhật trạng thái, quyền truy cập.</p>
            </div>

            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {message && <Alert variant="success" dismissible onClose={() => setMessage('')}>{message}</Alert>}

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-3 p-md-4">
                    <Form onSubmit={handleSearch} className="mb-3">
                        <Row className="g-2">
                            <Col md={7} lg={8}>
                                <Form.Control
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Tìm theo tên hoặc email"
                                    aria-label="Tìm người dùng theo tên hoặc email"
                                />
                            </Col>
                            <Col md={3} lg={2}>
                                <Form.Select
                                    value={status}
                                    onChange={(event) => {
                                        setStatus(event.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Lọc trạng thái tài khoản"
                                >
                                    <option value="">Tất cả trạng thái</option>
                                    <option value="active">Đang hoạt động</option>
                                    <option value="locked">Đã khóa</option>
                                </Form.Select>
                            </Col>
                            <Col md={2}>
                                <Button type="submit" className="w-100">Tìm kiếm</Button>
                            </Col>
                        </Row>
                    </Form>

                    {loading ? (
                        <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải danh sách...</div>
                    ) : (
                        <>
                            <div className="text-secondary small mb-2">Tổng số: {total} người dùng</div>
                            <Table responsive hover className="align-middle mb-3">
                                <thead>
                                    <tr>
                                        <th>Người dùng</th>
                                        <th>Email</th>
                                        <th>Quyền</th>
                                        <th>Trạng thái</th>
                                        <th className="text-end">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user) => {
                                        const isSelf = String(user.id) === String(currentUser?.id);
                                        const isBusy = busyUser === user.id;

                                        return (
                                            <tr key={user.id}>
                                                <td>
                                                    <div className="fw-semibold">{user.username}</div>
                                                    <small className="text-secondary">{user.id}</small>
                                                </td>
                                                <td>{user.email}</td>
                                                <td>
                                                    <Form.Select
                                                        size="sm"
                                                        value={user.role}
                                                        disabled={isSelf || isBusy}
                                                        aria-label={`Quyền của ${user.username}`}
                                                        onChange={(event) => updateUser(
                                                            user,
                                                            'role',
                                                            { role: event.target.value },
                                                            `Đã cập nhật quyền cho ${user.username}.`
                                                        )}
                                                    >
                                                        <option value="user">User</option>
                                                        <option value="admin">Admin</option>
                                                    </Form.Select>
                                                </td>
                                                <td>{user.isActive ? 'Đang hoạt động' : 'Đã khóa'}</td>
                                                <td className="text-end">
                                                    <Button
                                                        size="sm"
                                                        variant={user.isActive ? 'outline-danger' : 'outline-success'}
                                                        disabled={isSelf || isBusy}
                                                        onClick={() => updateUser(
                                                            user,
                                                            'status',
                                                            { isActive: !user.isActive },
                                                            user.isActive
                                                                ? `Đã khóa tài khoản ${user.username}.`
                                                                : `Đã mở khóa tài khoản ${user.username}.`
                                                        )}
                                                    >
                                                        {isBusy ? 'Đang lưu...' : user.isActive ? 'Khóa' : 'Mở khóa'}
                                                    </Button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {!users.length && (
                                        <tr><td colSpan="5" className="text-center text-secondary py-4">Không tìm thấy người dùng.</td></tr>
                                    )}
                                </tbody>
                            </Table>

                            <div className="d-flex justify-content-between align-items-center">
                                <Button variant="outline-secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                                    Trang trước
                                </Button>
                                <span className="small text-secondary">Trang {page} / {totalPages}</span>
                                <Button variant="outline-secondary" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>
                                    Trang sau
                                </Button>
                            </div>
                        </>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default UsersMana;
