import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Container, Row, Spinner, Table } from 'react-bootstrap';

const AdminDashboard = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/admin/dashboard', { credentials: 'include' })
            .then(async (response) => {
                const result = await response.json();
                if (!response.ok) throw new Error(result.message || 'Không thể tải dashboard.');
                setData(result);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải thống kê…</div>;

    return (
        <Container className="py-4 py-md-5">
            <div className="mb-4"><div className="text-primary small fw-bold text-uppercase">Quản trị hệ thống</div><h1 className="h2 fw-bold mt-1">Dashboard</h1><p className="text-secondary mb-0">Tổng quan hoạt động và kết quả thi thử.</p></div>
            {error && <Alert variant="danger">{error}</Alert>}
            {data && 
            <>
                <Row className="g-3 mb-4">
                    <Metric title="Người dùng" value={data.userCount} note="Tài khoản đã đăng ký" />
                    <Metric title="Câu hỏi" value={data.questionCount} note="Trong ngân hàng câu hỏi" />
                    <Metric title="Lượt thi" value={data.examCount} note="Bài thi đã hoàn thành" />
                    <Metric title="Tỷ lệ đậu" value={`${data.passRate}%`} note="Trên tổng lượt thi" />
                </Row>
                <Row className="g-4">
                    <Col lg={7}><Card className="border-0 shadow-sm h-100">
                        <Card.Body className="p-4">
                            <h2 className="h5 fw-bold">Lượt thi theo ngày</h2>
                            <p className="small text-secondary">14 ngày gần nhất</p>
                            <div className="dashboard-chart" role="img" aria-label="Biểu đồ lượt thi theo ngày">
                                {data.dailyExams.map((item) =>
                                    <div className="dashboard-bar-column" key={item.date}>
                                        <div className="dashboard-bar" style={{ height: `${Math.max(5, (item.count / Math.max(...data.dailyExams.map((day) => day.count), 1)) * 100)}%` }} title={`${item.count} lượt`} />
                                        <small>{item.label}</small>
                                    </div>)}
                            </div>
                        </Card.Body>
                    </Card>
                    </Col>
                    <Col lg={5}>
                        <Card className="border-0 shadow-sm h-100">
                            <Card.Body className="p-4">
                                <h2 className="h5 fw-bold">Câu bị trả lời sai nhiều</h2>
                                <p className="small text-secondary">Top câu hỏi cần ôn tập thêm.</p>
                                {data.topWrongQuestions.length ?
                                    <Table responsive hover className="align-middle small">
                                        <thead>
                                            <tr>
                                                <th>Câu hỏi</th>
                                                <th className="text-end">Sai</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.topWrongQuestions.map((item) =>
                                                <tr key={item.id}>
                                                    <td>{item.content}</td>
                                                    <td className="text-end">
                                                        <Badge bg="danger-subtle" text="danger">{item.wrongCount}</Badge>
                                                    </td>
                                                </tr>)}
                                        </tbody>
                                    </Table> :
                                    <div className="text-secondary small py-4">Chưa có dữ liệu thi.</div>}
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </>
            }
        </Container>
    );
};

const Metric = ({ title, value, note }) => <Col sm={6} xl={3}>
    <Card className="border-0 shadow-sm h-100">
        <Card.Body className="p-4">
            <div className="small text-secondary">{title}</div>
            <div className="display-6 fw-bold my-2">{value ?? 0}</div>
            <div className="small text-secondary">{note}</div>
        </Card.Body>
    </Card>
</Col>;

export default AdminDashboard;
