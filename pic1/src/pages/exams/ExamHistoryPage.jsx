import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Card, Col, Container, Form, Pagination, Row, Spinner, Table } from 'react-bootstrap';
import ExamStatusBadge from '../../components/exam/ExamStatusBadge';
import { fetchExamHistory } from '../../services/examApi';
import { formatDateTime, formatDuration } from '../../utils/examHelpers';

const ExamHistoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const status = searchParams.get('status') || '';

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchExamHistory({ page, status }, controller.signal)
      .then((res) => setData(res))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, status]);

  const updateQuery = (nextPage, nextStatus) => {
    const params = {};
    if (nextStatus) params.status = nextStatus;
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params);
  };

  const results = data?.results || [];
  const totalAll = data?.totalAll || 0;
  const passedTotal = data?.passedTotal || 0;
  const passRate = totalAll ? Math.round((passedTotal / totalAll) * 100) : 0;
  const totalPages = data?.totalPages || 1;
  const limit = data?.limit || 10;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 className="mb-0">Lịch sử thi của tôi</h3>
          <small className="text-muted">
            Tổng: {totalAll} lượt thi • Đạt: {passedTotal} lượt ({passRate}%)
          </small>
        </div>
        <div className="d-flex gap-2">
          <Link to="/exams" className="btn btn-primary">
            Thi thử mới
          </Link>
          <Link to="/exams/wrong-questions" className="btn btn-outline-danger">
            Ôn lại câu sai
          </Link>
        </div>
      </div>

      <Row className="g-2 mb-3">
        <Col sm={4} md={3}>
          <Form.Select
            value={status}
            onChange={(e) => updateQuery(1, e.target.value)}
            aria-label="Lọc theo kết quả"
          >
            <option value="">-- Tất cả kết quả --</option>
            <option value="passed">Chỉ lượt ĐẠT</option>
            <option value="failed">Chỉ lượt TRƯỢT</option>
          </Form.Select>
        </Col>
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> Đang tải lịch sử thi...
        </div>
      ) : results.length === 0 ? (
        <Card>
          <Card.Body className="text-center py-5">
            <p className="text-muted mb-3">
              {status ? 'Không có lượt thi nào phù hợp bộ lọc.' : 'Bạn chưa có lần thi thử nào.'}
            </p>
            {status ? (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => updateQuery(1, '')}
              >
                Xem tất cả lượt thi
              </button>
            ) : (
              <Link to="/exams/random" className="btn btn-primary">
                Thi đề ngẫu nhiên ngay
              </Link>
            )}
          </Card.Body>
        </Card>
      ) : (
        <>
          <Table responsive bordered hover className="align-middle bg-white">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Ngày thi</th>
                <th>Đề thi</th>
                <th>Điểm</th>
                <th>Thời gian</th>
                <th>Kết quả</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={r._id}>
                  <td>{(page - 1) * limit + i + 1}</td>
                  <td>{formatDateTime(r.createdAt)}</td>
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
                  <td className="text-end">
                    <Link
                      to={`/exams/results/${r._id}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      Xem chi tiết
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          {totalPages > 1 && (
            <Pagination>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <Pagination.Item
                  key={p}
                  active={p === page}
                  onClick={() => updateQuery(p, status)}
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

export default ExamHistoryPage;
