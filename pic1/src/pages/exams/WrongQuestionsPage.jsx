import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner } from 'react-bootstrap';
import { fetchWrongQuestions } from '../../services/examApi';
import { resolveMediaUrl } from '../../utils/examHelpers';

const WrongQuestionsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || '';

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [checkedMap, setCheckedMap] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setCheckedMap({});

    fetchWrongQuestions(selectedCategory, controller.signal)
      .then((res) => setData(res))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [selectedCategory]);

  const items = data?.items || [];
  const categories = data?.categories || [];

  const handleChoose = (questionId, chosenIndex) => {
    setCheckedMap((prev) => ({
      ...prev,
      [String(questionId)]: { chosenIndex },
    }));
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 className="mb-0">Ôn lại câu sai</h3>
          <small className="text-muted">
            Tổng hợp tất cả câu hỏi bạn từng làm sai hoặc bỏ trống trong các lần thi
            {!loading && ` • Hiện có ${items.length} câu`}
          </small>
        </div>
        <Link to="/exams" className="btn btn-outline-primary">
          Quay lại Thi thử
        </Link>
      </div>

      <Row className="g-2 mb-4">
        <Col md={5}>
          <Form.Select
            value={selectedCategory}
            onChange={(e) => {
              const value = e.target.value;
              setSearchParams(value ? { category: value } : {});
            }}
            aria-label="Lọc theo chủ đề"
          >
            <option value="">-- Tất cả chủ đề --</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </Form.Select>
        </Col>
        {selectedCategory && (
          <Col xs="auto">
            <Button variant="outline-secondary" onClick={() => setSearchParams({})}>
              Xóa lọc
            </Button>
          </Col>
        )}
      </Row>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> Đang tổng hợp câu sai...
        </div>
      ) : items.length === 0 ? (
        <Card>
          <Card.Body className="text-center py-5">
            <p className="text-muted mb-0">
              {selectedCategory
                ? 'Không có câu sai nào thuộc chủ đề này.'
                : 'Chưa có câu nào bị làm sai trong các lần thi của bạn.'}
            </p>
          </Card.Body>
        </Card>
      ) : (
        items.map((item, idx) => {
          const q = item.question;
          const qId = String(q._id);
          const state = checkedMap[qId];

          return (
            <Card key={qId} className="mb-3">
              <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex flex-wrap align-items-center gap-1">
                  <strong>Câu {idx + 1}:</strong>
                  <Badge bg="danger">Sai {item.wrongCount} lần</Badge>
                  {q.isCritical && (
                    <Badge bg="warning" text="dark">
                      Điểm liệt
                    </Badge>
                  )}
                  {item.category?.name && (
                    <Badge bg="light" text="dark" className="border">
                      {item.category.name}
                    </Badge>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => handleChoose(qId, null)}
                >
                  Xem đáp án
                </Button>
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

                <div className="d-flex flex-column gap-1">
                  {(q.answers || []).map((ans, aIdx) => {
                    let variant = 'outline-secondary';
                    let extraClass = '';

                    if (state) {
                      if (aIdx === q.correctIndex) {
                        variant = 'success';
                        extraClass = 'text-white';
                      } else if (state.chosenIndex === aIdx) {
                        variant = 'danger';
                        extraClass = 'text-white';
                      }
                    }

                    return (
                      <Button
                        key={aIdx}
                        type="button"
                        variant={variant}
                        className={`text-start ${extraClass}`}
                        onClick={() => handleChoose(qId, aIdx)}
                      >
                        {aIdx + 1}. {ans}
                      </Button>
                    );
                  })}
                </div>

                {state && (
                  <Alert
                    variant={
                      state.chosenIndex === null || state.chosenIndex === q.correctIndex
                        ? 'success'
                        : 'danger'
                    }
                    className="mt-2 mb-0 py-2"
                  >
                    <strong>
                      {state.chosenIndex === null
                        ? `Đáp án đúng là câu ${q.correctIndex + 1}.`
                        : state.chosenIndex === q.correctIndex
                          ? 'Chính xác!'
                          : `Chưa đúng! Đáp án đúng là câu ${q.correctIndex + 1}.`}
                    </strong>
                    {q.explanation && <div className="small mt-1">{q.explanation}</div>}
                  </Alert>
                )}
              </Card.Body>
            </Card>
          );
        })
      )}
    </Container>
  );
};

export default WrongQuestionsPage;
