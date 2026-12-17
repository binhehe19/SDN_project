import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Container, Modal, Row, Spinner } from 'react-bootstrap';
import QuestionGrid from '../../components/exam/QuestionGrid';
import { startFixedExam, startRandomExam, submitExamAttempt } from '../../services/examApi';
import { formatDuration, resolveMediaUrl } from '../../utils/examHelpers';

const TakeExamPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [examData, setExamData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flaggedIds, setFlaggedIds] = useState(() => new Set());
  const [remainingSeconds, setRemainingSeconds] = useState(19 * 60);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timeExpiredNotice, setTimeExpiredNotice] = useState(false);

  const submittedRef = useRef(false);
  const latestAnswersRef = useRef(answers);
  const examTokenRef = useRef('');

  useEffect(() => {
    latestAnswersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const controller = new AbortController();
    submittedRef.current = false;
    setLoading(true);
    setLoadError('');
    setSubmitError('');
    setCurrentIndex(0);
    setAnswers({});
    setFlaggedIds(new Set());
    setShowConfirm(false);
    setSubmitting(false);
    setTimeExpiredNotice(false);

    const loader = id ? startFixedExam(id, controller.signal) : startRandomExam(controller.signal);

    loader
      .then((res) => {
        examTokenRef.current = res.examToken;
        setExamData(res);
        setRemainingSeconds(Math.max(1, Number(res.duration || 19) * 60));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setLoadError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id, location.key]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (submittedRef.current || !examTokenRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setSubmitError('');
      setShowConfirm(false);
      if (isAuto) {
        setTimeExpiredNotice(true);
      }

      try {
        const res = await submitExamAttempt({
          examToken: examTokenRef.current,
          answers: latestAnswersRef.current,
        });
        navigate(`/exams/results/${res.resultId}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        setTimeExpiredNotice(false);
        setSubmitError(err.message);
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (!examData || loading || loadError) return undefined;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (submittedRef.current) return prev;
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examData, loading, loadError, handleSubmit]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" size="sm" /> Đang chuẩn bị đề thi...
      </Container>
    );
  }

  if (loadError) {
    return (
      <Container className="py-5">
        <Alert variant="danger">
          <div className="fw-semibold mb-2">Không thể bắt đầu bài thi</div>
          <div className="mb-3">{loadError}</div>
          <Link to="/exams" className="btn btn-outline-danger btn-sm">
            Quay lại trang Thi thử
          </Link>
        </Alert>
      </Container>
    );
  }

  const questions = examData?.questions || [];
  if (!questions.length) {
    return (
      <Container className="py-5">
        <Alert variant="warning">Đề thi hiện không có câu hỏi.</Alert>
        <Link to="/exams" className="btn btn-primary">
          Quay lại
        </Link>
      </Container>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentQId = String(currentQuestion._id);
  const answeredCount = questions.filter((q) => {
    const val = answers[String(q._id)];
    return val !== undefined && val !== null;
  }).length;
  const unansweredCount = questions.length - answeredCount;
  const isFlagged = flaggedIds.has(currentQId);

  const toggleFlag = () => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentQId)) next.delete(currentQId);
      else next.add(currentQId);
      return next;
    });
  };

  const selectAnswer = (qId, aIdx) => {
    setAnswers((prev) => ({ ...prev, [String(qId)]: aIdx }));
  };

  let timerClass = 'display-6 fw-bold text-primary';
  if (remainingSeconds <= 60) {
    timerClass = 'display-6 fw-bold text-danger timer-critical';
  } else if (remainingSeconds <= 180) {
    timerClass = 'display-6 fw-bold text-warning';
  }

  return (
    <Container className="py-4">
      <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h4 className="mb-0">{examData.examTitle}</h4>
          <small className="text-muted">{examData.examSubtitle}</small>
        </div>
        <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-2">
          Luật điểm liệt: Sai 1 câu điểm liệt là TRƯỢT
        </span>
      </div>

      {timeExpiredNotice && (
        <Alert variant="warning">Hết giờ làm bài! Hệ thống đang tự động nộp bài...</Alert>
      )}
      {submitError && <Alert variant="danger">{submitError}</Alert>}

      <Row className="g-4">
        <Col lg={8}>
          <Card>
            <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="fw-semibold">
                Câu {currentIndex + 1} / {questions.length}
              </span>
              <div className="d-flex flex-wrap align-items-center gap-2">
                {currentQuestion.category?.name && (
                  <Badge bg="light" text="dark" className="border">
                    {currentQuestion.category.name}
                  </Badge>
                )}
                {currentQuestion.isCritical && <Badge bg="danger">Câu điểm liệt</Badge>}
                <Button
                  type="button"
                  size="sm"
                  variant={isFlagged ? 'warning' : 'outline-warning'}
                  onClick={toggleFlag}
                >
                  {isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
                </Button>
              </div>
            </Card.Header>

            <Card.Body>
              <h5 className="mb-3">{currentQuestion.content}</h5>
              {currentQuestion.image && (
                <div className="mb-3">
                  <img
                    src={resolveMediaUrl(currentQuestion.image)}
                    alt={`Hình minh họa câu ${currentIndex + 1}`}
                    className="img-fluid rounded border"
                    style={{ maxHeight: 260 }}
                  />
                </div>
              )}

              <div className="d-flex flex-column gap-2">
                {currentQuestion.answers.map((ans, aIdx) => {
                  const isChecked = answers[currentQId] === aIdx;
                  return (
                    <label
                      key={aIdx}
                      className={`exam-option d-flex align-items-start gap-2 ${
                        isChecked ? 'is-selected' : ''
                      }`}
                    >
                      <input
                        className="form-check-input mt-1 flex-shrink-0"
                        type="radio"
                        name={`answer-${currentQId}`}
                        checked={isChecked}
                        onChange={() => selectAnswer(currentQId, aIdx)}
                        disabled={submitting}
                      />
                      <span>
                        <strong>{aIdx + 1}.</strong> {ans}
                      </span>
                    </label>
                  );
                })}
              </div>
            </Card.Body>
          </Card>

          <div className="d-flex justify-content-between mt-3">
            <Button
              type="button"
              variant="outline-secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              &larr; Câu trước
            </Button>
            <Button
              type="button"
              variant="outline-primary"
              disabled={currentIndex === questions.length - 1}
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              Câu tiếp &rarr;
            </Button>
          </div>
        </Col>

        <Col lg={4}>
          <Card className="sticky-top" style={{ top: 16 }}>
            <Card.Body>
              <div className="text-center border-bottom pb-3 mb-3">
                <div className="text-muted small">Thời gian còn lại</div>
                <div className={timerClass}>{formatDuration(remainingSeconds)}</div>
                <div className="small text-muted">Tự động nộp bài khi hết giờ</div>
              </div>

              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold">Bảng câu hỏi</span>
                <span className="small text-muted">
                  Đã làm: <strong>{answeredCount} / {questions.length}</strong>
                </span>
              </div>

              <QuestionGrid
                questions={questions}
                answers={answers}
                flaggedIds={flaggedIds}
                currentIndex={currentIndex}
                onSelect={setCurrentIndex}
              />

              <Button
                type="button"
                variant="danger"
                className="w-100 fw-semibold"
                disabled={submitting}
                onClick={() => setShowConfirm(true)}
              >
                {submitting ? 'Đang nộp bài...' : 'Nộp bài'}
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Modal show={showConfirm} onHide={() => setShowConfirm(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Xác nhận nộp bài</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {unansweredCount > 0 ? (
            <p className="mb-0">
              Bạn đã làm <strong>{answeredCount}/{questions.length}</strong> câu (còn{' '}
              <strong className="text-danger">{unansweredCount} câu chưa làm</strong>
              {flaggedIds.size > 0 ? (
                <>
                  {' '}
                  và <strong className="text-warning">{flaggedIds.size} câu đánh dấu xem lại</strong>
                </>
              ) : null}
              ). Bạn có chắc chắn muốn nộp bài không?
            </p>
          ) : (
            <p className="mb-0">
              Bạn đã hoàn thành đủ <strong>{answeredCount}/{questions.length}</strong> câu
              {flaggedIds.size > 0 ? (
                <>
                  {' '}
                  (còn <strong className="text-warning">{flaggedIds.size} câu đang đánh dấu xem lại</strong>)
                </>
              ) : null}
              . Bạn có chắc chắn muốn nộp bài ngay bây giờ không?
            </p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowConfirm(false)} disabled={submitting}>
            Làm tiếp
          </Button>
          <Button variant="danger" onClick={() => handleSubmit(false)} disabled={submitting}>
            {submitting ? 'Đang chấm điểm...' : 'Xác nhận nộp'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default TakeExamPage;
