import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Badge, Button, ButtonGroup, Card, Container, ListGroup, Spinner } from 'react-bootstrap';
import ExamStatusBadge from '../../components/exam/ExamStatusBadge';
import { fetchExamResult } from '../../services/examApi';
import { formatDuration, resolveMediaUrl } from '../../utils/examHelpers';

const ExamResultPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('all');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setFilterMode('all');

    fetchExamResult(id, controller.signal)
      .then((res) => setData(res))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" size="sm" /> Đang tải kết quả bài thi...
      </Container>
    );
  }

  if (error || !data?.result) {
    return (
      <Container className="py-5">
        <Alert variant="danger">
          <div className="fw-semibold mb-2">Không thể hiển thị kết quả</div>
          <div className="mb-3">{error || 'Không tìm thấy kết quả thi.'}</div>
          <Link to="/exams" className="btn btn-outline-danger btn-sm">
            Về trang Thi thử
          </Link>
        </Alert>
      </Container>
    );
  }

  const { result, correctCount, wrongCount, wrongAnsweredCount, skippedCount, isAdminView } = data;
  const answers = result.answers || [];
  const filteredAnswers =
    filterMode === 'wrong' ? answers.filter((item) => !item.isCorrect) : answers;

  let retakePath = null;
  if (result.examType === 'random') {
    retakePath = '/exams/random';
  } else if (result.exam?._id && result.exam?.isActive !== false) {
    retakePath = `/exams/${result.exam._id}/take`;
  }

  return (
    <Container className="py-4">
      <Card className={`mb-4 border-${result.isPassed ? 'success' : 'danger'}`}>
        <Card.Body>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="text-muted small">
                {result.examTitle || 'Đề thi ngẫu nhiên'}
                {isAdminView && result.user && (
                  <>
                    {' '}
                    • Thí sinh: <strong>{result.user.username}</strong> ({result.user.email})
                  </>
                )}
              </div>
              <h2 className="mb-2 d-flex align-items-center gap-2">
                <span>Kết quả:</span>
                <ExamStatusBadge isPassed={result.isPassed} />
              </h2>
              <div className="text-muted">
                Điểm: <strong className="text-dark">{result.score} / {result.total}</strong>
                {' • '}Đúng: <strong className="text-success">{correctCount}</strong>
                {' • '}Sai: <strong className="text-danger">{wrongAnsweredCount}</strong>
                {' • '}Bỏ trống: <strong className="text-secondary">{skippedCount}</strong>
                {' • '}Thời gian: <strong className="text-dark">{formatDuration(result.timeSpent)}</strong>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2">
              {isAdminView ? (
                <Link to="/admin/results" className="btn btn-outline-secondary">
                  Quay lại kết quả Admin
                </Link>
              ) : (
                <>
                  {retakePath && (
                    <Link to={retakePath} className="btn btn-success">
                      Thi lại đề này
                    </Link>
                  )}
                  <Link to="/exams" className="btn btn-primary">
                    Thi đề khác
                  </Link>
                  <Link to="/exams/history" className="btn btn-outline-secondary">
                    Lịch sử thi
                  </Link>
                  {wrongCount > 0 && (
                    <Link to="/exams/wrong-questions" className="btn btn-outline-danger">
                      Ôn lại câu sai
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>

          {result.failedByCritical && (
            <Alert variant="danger" className="mt-3 mb-0">
              <strong>Trượt do luật điểm liệt:</strong> Bài thi có ít nhất 1 câu điểm liệt bị trả lời
              sai hoặc bỏ trống nên kết quả bị đánh <strong>TRƯỢT</strong>, dù tổng điểm có thể đủ.
            </Alert>
          )}
        </Card.Body>
      </Card>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h4 className="mb-0">Chi tiết bài làm</h4>
        <ButtonGroup size="sm">
          <Button
            variant={filterMode === 'all' ? 'primary' : 'outline-primary'}
            onClick={() => setFilterMode('all')}
          >
            Tất cả ({answers.length})
          </Button>
          <Button
            variant={filterMode === 'wrong' ? 'danger' : 'outline-danger'}
            onClick={() => setFilterMode('wrong')}
          >
            Chỉ câu sai ({wrongCount})
          </Button>
        </ButtonGroup>
      </div>

      {filteredAnswers.length === 0 ? (
        <Card>
          <Card.Body className="text-center py-4 text-success fw-semibold">
            Chúc mừng! Bạn đã trả lời đúng tất cả câu hỏi trong bài thi này.
          </Card.Body>
        </Card>
      ) : (
        answers.map((item, idx) => {
          if (filterMode === 'wrong' && item.isCorrect) return null;
          const q = item.question;

          if (!q) {
            return (
              <Card key={idx} className="mb-3 border-secondary-subtle">
                <Card.Body className="text-muted">
                  <strong>Câu {idx + 1}:</strong> Câu hỏi này đã bị xóa khỏi ngân hàng câu hỏi.
                </Card.Body>
              </Card>
            );
          }

          return (
            <Card
              key={q._id || idx}
              className={`mb-3 ${item.isCorrect ? 'border-success-subtle' : 'border-danger'}`}
            >
              <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex flex-wrap align-items-center gap-1">
                  <strong>Câu {idx + 1}:</strong>
                  <Badge bg={item.isCorrect ? 'success' : 'danger'}>
                    {item.isCorrect ? 'Đúng' : item.selectedIndex === -1 ? 'Chưa làm' : 'Sai'}
                  </Badge>
                  {q.isCritical && (
                    <Badge bg="warning" text="dark">
                      Điểm liệt
                    </Badge>
                  )}
                </div>
                {q.category?.name && <span className="small text-muted">{q.category.name}</span>}
              </Card.Header>

              <Card.Body>
                <p className="fw-semibold mb-2">{q.content}</p>
                {q.image && (
                  <div className="mb-2">
                    <img
                      src={resolveMediaUrl(q.image)}
                      alt={`Hình minh họa câu ${idx + 1}`}
                      className="img-fluid rounded border"
                      style={{ maxHeight: 200 }}
                    />
                  </div>
                )}

                <ListGroup className="mb-2">
                  {(q.answers || []).map((ans, aIdx) => {
                    const isChosen = item.selectedIndex === aIdx;
                    const isRight = q.correctIndex === aIdx;
                    let variant;
                    if (isRight) variant = 'success';
                    else if (isChosen && !item.isCorrect) variant = 'danger';

                    return (
                      <ListGroup.Item
                        key={aIdx}
                        variant={variant}
                        className="d-flex justify-content-between align-items-center gap-2"
                      >
                        <span>
                          <strong>{aIdx + 1}.</strong> {ans}
                        </span>
                        <span className="small fw-semibold text-nowrap">
                          {isRight && 'Đáp án đúng'}
                          {isChosen && isRight && ' • Bạn chọn'}
                          {isChosen && !isRight && 'Bạn chọn (Sai)'}
                        </span>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>

                {!item.isCorrect ? (
                  <Alert variant="light" className="border mb-0 py-2">
                    <strong>Đáp án đúng:</strong> {q.correctIndex + 1}.{' '}
                    {q.answers?.[q.correctIndex]}
                    {q.explanation && (
                      <div className="small text-muted mt-1">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    )}
                  </Alert>
                ) : (
                  q.explanation && (
                    <div className="small text-muted">
                      <strong>Giải thích:</strong> {q.explanation}
                    </div>
                  )
                )}
              </Card.Body>
            </Card>
          );
        })
      )}
    </Container>
  );
};

export default ExamResultPage;
