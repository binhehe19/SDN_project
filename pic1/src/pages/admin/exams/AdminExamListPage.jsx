import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Col, Container, Form, Modal, Row, Spinner, Table } from 'react-bootstrap';
import { deleteAdminExam, fetchAdminExams, toggleAdminExam } from '../../../services/examApi';

const AdminExamListPage = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const statusParam = searchParams.get('status') || '';

  const [keyword, setKeyword] = useState(qParam);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.message || '');
  const [busyId, setBusyId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    setKeyword(qParam);
  }, [qParam]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchAdminExams({ q: qParam, status: statusParam }, controller.signal)
      .then((res) => setExams(res.exams || []))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [qParam, statusParam]);

  const applySearch = (e) => {
    e.preventDefault();
    const params = {};
    if (keyword.trim()) params.q = keyword.trim();
    if (statusParam) params.status = statusParam;
    setSearchParams(params);
  };

  const handleStatusChange = (nextStatus) => {
    const params = {};
    if (qParam) params.q = qParam;
    if (nextStatus) params.status = nextStatus;
    setSearchParams(params);
  };

  const handleToggle = async (exam) => {
    setBusyId(exam._id);
    setError('');
    try {
      const res = await toggleAdminExam(exam._id);
      setExams((prev) =>
        prev.map((item) =>
          item._id === exam._id ? { ...item, isActive: res.exam.isActive } : item
        )
      );
      setNotice(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    setError('');
    try {
      const res = await deleteAdminExam(deleteTarget._id);
      setExams((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setNotice(res.message);
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h3 className="mb-0">Quản lý đề thi cố định</h3>
        <Link to="/admin/exams/create" className="btn btn-success">
          + Tạo đề thi cố định
        </Link>
      </div>

      {notice && (
        <Alert variant="success" dismissible onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Form onSubmit={applySearch} className="mb-3">
        <Row className="g-2">
          <Col md={6}>
            <Form.Control
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên đề thi..."
            />
          </Col>
          <Col md={4}>
            <Form.Select
              value={statusParam}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              <option value="">-- Tất cả trạng thái --</option>
              <option value="active">Đang bật</option>
              <option value="inactive">Đã tắt</option>
            </Form.Select>
          </Col>
          <Col md={2} className="d-flex gap-1">
            <Button type="submit" className="flex-grow-1">
              Lọc
            </Button>
            {(qParam || statusParam) && (
              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => {
                  setKeyword('');
                  setSearchParams({});
                }}
              >
                Xóa
              </Button>
            )}
          </Col>
        </Row>
      </Form>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> Đang tải danh sách đề thi...
        </div>
      ) : (
        <Table responsive bordered className="align-middle bg-white">
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Tên đề thi</th>
              <th>Số câu</th>
              <th>Thời gian</th>
              <th>Điểm đạt</th>
              <th>Lượt thi</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {exams.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center text-muted py-4">
                  Chưa có đề thi cố định nào.
                </td>
              </tr>
            ) : (
              exams.map((exam, idx) => (
                <tr key={exam._id}>
                  <td>{idx + 1}</td>
                  <td className="fw-semibold">{exam.title}</td>
                  <td>{exam.questionCount} câu</td>
                  <td>{exam.duration} phút</td>
                  <td>
                    {exam.passScore} / {exam.questionCount}
                  </td>
                  <td>{exam.attemptCount || 0}</td>
                  <td>
                    <Badge bg={exam.isActive ? 'success' : 'secondary'}>
                      {exam.isActive ? 'Đang bật' : 'Đã tắt'}
                    </Badge>
                  </td>
                  <td className="text-nowrap">
                    <div className="d-inline-flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={exam.isActive ? 'outline-secondary' : 'outline-success'}
                        disabled={busyId === exam._id}
                        onClick={() => handleToggle(exam)}
                      >
                        {exam.isActive ? 'Tắt đề' : 'Bật đề'}
                      </Button>
                      <Link to={`/admin/exams/${exam._id}/edit`} className="btn btn-sm btn-warning">
                        Sửa
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={busyId === exam._id}
                        onClick={() => setDeleteTarget(exam)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      )}

      <Modal show={Boolean(deleteTarget)} onHide={() => setDeleteTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Xác nhận xóa đề thi</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Bạn có chắc chắn muốn xóa đề thi <strong>{deleteTarget?.title}</strong>? Các lượt thi cũ
          sẽ được giữ lại trong lịch sử.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Hủy
          </Button>
          <Button
            variant="danger"
            disabled={busyId === deleteTarget?._id}
            onClick={handleConfirmDelete}
          >
            Xóa đề thi
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default AdminExamListPage;
