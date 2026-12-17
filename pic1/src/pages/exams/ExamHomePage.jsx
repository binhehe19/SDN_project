import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Badge, Card, Col, Container, ListGroup, Row, Spinner } from 'react-bootstrap';
import { useAuth } from '../../commons/AuthContext';
import { fetchExamHome } from '../../services/examApi';

const ExamHomePage = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState(location.state?.error || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetchExamHome(controller.signal)
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" size="sm" /> Đang tải dữ liệu thi thử...
      </Container>
    );
  }

  const fixedExams = data?.fixedExams || [];
  const stats = data?.stats || {
    totalQuestions: 0,
    totalCritical: 0,
    historyCount: 0,
    passedCount: 0,
    wrongQuestionCount: 0,
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="mb-1">Thi thử sát hạch GPLX</h3>
          <p className="text-muted mb-0">
            25 câu hỏi • 19 phút • Đạt từ 21/25 câu và không sai câu điểm liệt
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/exams/history" className="btn btn-outline-secondary">
            Lịch sử thi ({stats.historyCount})
          </Link>
          <Link to="/exams/wrong-questions" className="btn btn-outline-danger">
            Ôn lại câu sai ({stats.wrongQuestionCount})
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="h-100 border-primary">
            <Card.Body className="d-flex flex-column">
              <Badge bg="primary" className="align-self-start mb-2">
                Đề ngẫu nhiên ($sample)
              </Badge>
              <Card.Title as="h5">Đề thi ngẫu nhiên chuẩn cấu trúc</Card.Title>
              <Card.Text className="text-muted small flex-grow-1">
                Hệ thống tự bốc 25 câu theo đúng tỉ lệ từng chủ đề (Khái niệm, Văn hóa, Kỹ thuật,
                Biển báo, Sa hình) và bắt buộc có câu điểm liệt.
              </Card.Text>
              <div className="small text-muted mb-3">
                Ngân hàng hiện có: <strong>{stats.totalQuestions}</strong> câu (
                <strong>{stats.totalCritical}</strong> câu điểm liệt)
              </div>
              <Link to="/exams/random" className="btn btn-primary w-100">
                Bắt đầu thi ngay
              </Link>
            </Card.Body>
          </Card>
        </Col>

        <Col md={8}>
          <Card className="h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <strong>Đề thi cố định ({fixedExams.length} đề đang mở)</strong>
              {currentUser?.role === 'admin' && (
                <Link to="/admin/exams" className="btn btn-sm btn-outline-primary">
                  Quản lý đề thi
                </Link>
              )}
            </Card.Header>
            <Card.Body>
              {fixedExams.length === 0 ? (
                <p className="text-muted mb-0">
                  Chưa có đề thi cố định nào đang mở. Bạn có thể thi bằng{' '}
                  <strong>Đề thi ngẫu nhiên</strong> ở bên trái.
                </p>
              ) : (
                <ListGroup variant="flush">
                  {fixedExams.map((exam) => (
                    <ListGroup.Item
                      key={exam._id}
                      className="px-0 d-flex flex-wrap justify-content-between align-items-center gap-2"
                    >
                      <div>
                        <div className="fw-semibold">{exam.title}</div>
                        <small className="text-muted">
                          {exam.questionCount} câu • {exam.duration} phút • Đạt từ {exam.passScore}/
                          {exam.questionCount} câu
                        </small>
                      </div>
                      <Link to={`/exams/${exam._id}/take`} className="btn btn-sm btn-success">
                        Vào thi
                      </Link>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col md={4}>
          <Card>
            <Card.Body>
              <div className="text-muted small">Số lần đã thi</div>
              <div className="fs-4 fw-semibold">{stats.historyCount}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Body>
              <div className="text-muted small">Số lần đạt</div>
              <div className="fs-4 fw-semibold text-success">{stats.passedCount}</div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card>
            <Card.Body>
              <div className="text-muted small">Câu từng làm sai cần ôn</div>
              <div className="fs-4 fw-semibold text-danger">{stats.wrongQuestionCount}</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ExamHomePage;
