import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Col, Container, Form, Pagination, Row, Spinner, Table } from 'react-bootstrap';
import ExamStatusBadge from '../../../components/exam/ExamStatusBadge';
import { fetchAdminResults } from '../../../services/examApi';
import { formatDateTime, formatDuration } from '../../../utils/examHelpers';

const AdminResultListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = searchParams.get('user') || '';
  const exam = searchParams.get('exam') || '';
  const date = searchParams.get('date') || '';
  const status = searchParams.get('status') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchAdminResults({ user, exam, date, status, page }, controller.signal)
      .then((res) => setData(res))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user, exam, date, status, page]);

  const updateFilter = (patch) => {
    const next = { user, exam, date, status, ...patch };
    const params = {};
    if (next.user) params.user = next.user;
    if (next.exam) params.exam = next.exam;
    if (next.date) params.date = next.date;
    if (next.status) params.status = next.status;
    if (next.page && next.page > 1) params.page = String(next.page);
    setSearchParams(params);
  };

  const results = data?.results || [];
  const total = data?.total || 0;
  const users = data?.users || [];
  const exams = data?.exams || [];
  const totalPages = data?.totalPages || 1;
  const limit = data?.limit || 15;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 className="mb-0">Kết quả thi của tất cả người dùng</h3>
          <small className="text-muted">Tìm thấy {total} lượt thi</small>
        </div>
      </div>

      <Row className="g-2 mb-3">
        <Col md={3}>
          <Form.Select
            value={user}
            onChange={(e) => updateFilter({ user: e.target.value, page: 1 })}
            aria-label="Lọc theo người dùng"
          >
            <option value="">-- Tất cả người dùng --</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.username} ({u.email})
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Select
            value={exam}
            onChange={(e) => updateFilter({ exam: e.target.value, page: 1 })}
            aria-label="Lọc theo đề thi"
          >
            <option value="">-- Tất cả đề thi --</option>
            <option value="random">Đề thi ngẫu nhiên</option>
            {exams.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.title}
              </option>
            ))}
          </Form.Select>
        </Col>
        <Col md={2}>
          <Form.Control
            type="date"
            value={date}
            onChange={(e) => updateFilter({ date: e.target.value, page: 1 })}
            aria-label="Lọc theo ngày"
          />
        </Col>
        <Col md={2}>
          <Form.Select
            value={status}
            onChange={(e) => updateFilter({ status: e.target.value, page: 1 })}
            aria-label="Lọc theo trạng thái"
          >
            <option value="">-- Kết quả --</option>
            <option value="passed">ĐẠT</option>
            <option value="failed">TRƯỢT</option>
          </Form.Select>
        </Col>
        <Col md={2} className="d-flex">
          <Button
            type="button"
            variant="outline-secondary"
            className="w-100"
            onClick={() => setSearchParams({})}
          >
            Xóa lọc
          </Button>
        </Col>
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> Đang tải danh sách kết quả...
        </div>
      ) : (
        <>
          <Table responsive bordered hover className="align-middle bg-white">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Người dùng</th>
                <th>Đề thi</th>
                <th>Điểm</th>
                <th>Thời gian</th>
                <th>Kết quả</th>
                <th>Ngày thi</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {results.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    Không có kết quả thi phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                results.map((r, idx) => (
                  <tr key={r._id}>
                    <td>{(page - 1) * limit + idx + 1}</td>
                    <td>
                      <div className="fw-semibold">{r.user ? r.user.username : 'Đã xóa'}</div>
                      <small className="text-muted">{r.user ? r.user.email : ''}</small>
                    </td>
                    <td>{r.examTitle || 'Đề thi ngẫu nhiên'}</td>
                    <td>
                      <strong>
                        {r.score} / {r.total}
                      </strong>
                    </td>
                    <td>{formatDuration(r.timeSpent)}</td>
                    <td>
                      <ExamStatusBadge isPassed={r.isPassed} failedByCritical={r.failedByCritical} />
                    </td>
                    <td className="small">{formatDateTime(r.createdAt)}</td>
                    <td className="text-end">
                      <Link
                        to={`/exams/results/${r._id}`}
                        className="btn btn-sm btn-outline-primary"
                      >
                        Chi tiết
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>

          {totalPages > 1 && (
            <Pagination>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <Pagination.Item
                  key={p}
                  active={p === page}
                  onClick={() => updateFilter({ page: p })}
                >
                  {p}
                </Pagination.Item>
              ))}
            </Pagination>
          )}
        </>
      )}
    </Container>
  );
};

export default AdminResultListPage;
