import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Badge, Button, Card, Col, Container, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  createAdminExam,
  fetchAdminExamBank,
  fetchAdminExamDetail,
  updateAdminExam,
} from '../../../services/examApi';
import { pickQuick25QuestionIds } from '../../../utils/examHelpers';

const AdminExamFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('19');
  const [passScore, setPassScore] = useState('21');
  const [isActive, setIsActive] = useState(true);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const [questions, setQuestions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [criticalOnly, setCriticalOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setErrors([]);

    const loader = isEdit
      ? fetchAdminExamDetail(id, controller.signal)
      : fetchAdminExamBank(controller.signal);

    loader
      .then((res) => {
        setQuestions(res.questions || []);
        setCategories(res.categories || []);
        if (isEdit && res.exam) {
          setTitle(res.exam.title || '');
          setDuration(String(res.exam.duration || 19));
          setPassScore(String(res.exam.passScore || 21));
          setIsActive(Boolean(res.exam.isActive));
          setSelectedIds(new Set((res.exam.questions || []).map(String)));
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id, isEdit]);

  const filteredQuestions = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return questions.filter((q) => {
      const matchKeyword = !keyword || (q.content || '').toLowerCase().includes(keyword);
      const matchCategory = !categoryFilter || String(q.category?._id || q.category) === categoryFilter;
      const matchCritical = !criticalOnly || q.isCritical;
      return matchKeyword && matchCategory && matchCritical;
    });
  }, [questions, searchText, categoryFilter, criticalOnly]);

  const selectedCriticalCount = useMemo(
    () =>
      questions.reduce(
        (acc, q) => (selectedIds.has(String(q._id)) && q.isCritical ? acc + 1 : acc),
        0
      ),
    [questions, selectedIds]
  );

  const toggleQuestion = (qId) => {
    const key = String(qId);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleQuickPick25 = () => {
    setSelectedIds(new Set(pickQuick25QuestionIds(questions)));
  };

  const handleClearAll = () => {
    setSelectedIds(new Set());
  };

  const validateClient = () => {
    const list = [];
    const trimmedTitle = title.trim();
    const parsedDuration = Number(duration);
    const parsedPassScore = Number(passScore);
    const count = selectedIds.size;

    if (!trimmedTitle) {
      list.push('Vui lòng nhập tên đề thi.');
    }
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1) {
      list.push('Thời gian làm bài phải là số nguyên lớn hơn hoặc bằng 1 phút.');
    }
    if (count === 0) {
      list.push('Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng.');
    }
    if (!Number.isInteger(parsedPassScore) || parsedPassScore < 1) {
      list.push('Điểm đạt phải là số nguyên lớn hơn hoặc bằng 1.');
    } else if (count > 0 && parsedPassScore > count) {
      list.push(`Điểm đạt (${parsedPassScore}) không được vượt quá số câu đã chọn (${count}).`);
    }

    return list;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateClient();
    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setErrors([]);
    const payload = {
      title: title.trim(),
      duration: Number(duration),
      passScore: Number(passScore),
      isActive,
      questions: Array.from(selectedIds),
    };

    try {
      const res = isEdit
        ? await updateAdminExam(id, payload)
        : await createAdminExam(payload);
      navigate('/admin/exams', { state: { message: res.message } });
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message]);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" size="sm" /> Đang tải dữ liệu đề thi...
      </Container>
    );
  }

  if (loadError) {
    return (
      <Container className="py-5">
        <Alert variant="danger">
          <div className="mb-2">{loadError}</div>
          <Link to="/admin/exams" className="btn btn-sm btn-outline-danger">
            Quay lại danh sách đề
          </Link>
        </Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">{isEdit ? 'Sửa đề thi cố định' : 'Tạo đề thi cố định'}</h3>
        <Link to="/admin/exams" className="btn btn-outline-secondary">
          Quay lại
        </Link>
      </div>

      {errors.length > 0 && (
        <Alert variant="danger">
          <div className="fw-semibold mb-1">Vui lòng kiểm tra lại thông tin:</div>
          <ul className="mb-0 ps-3">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </Alert>
      )}

      {selectedIds.size > 0 && (selectedIds.size !== 25 || selectedCriticalCount === 0) && (
        <Alert variant="warning">
          {selectedIds.size !== 25 && (
            <div>
              Đề chuẩn GPLX thường có <strong>25 câu</strong> (hiện đang chọn{' '}
              <strong>{selectedIds.size}</strong> câu).
            </div>
          )}
          {selectedCriticalCount === 0 && (
            <div>Đề hiện chưa có câu điểm liệt nào.</div>
          )}
        </Alert>
      )}

      <Form noValidate onSubmit={handleSubmit}>
        <Card className="mb-3">
          <Card.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label className="fw-semibold">Tên đề thi</Form.Label>
                <Form.Control
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Đề thi thử số 1"
                />
              </Col>
              <Col md={2}>
                <Form.Label className="fw-semibold">Thời gian (phút)</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </Col>
              <Col md={2}>
                <Form.Label className="fw-semibold">Điểm đạt</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={passScore}
                  onChange={(e) => setPassScore(e.target.value)}
                />
              </Col>
              <Col md={2} className="d-flex align-items-end">
                <Form.Check
                  type="checkbox"
                  id="isActiveCheck"
                  className="mb-2 fw-semibold"
                  label="Bật đề thi"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Card className="mb-3">
          <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <strong>Chọn câu hỏi từ ngân hàng</strong>
              <Badge bg="primary">Đã chọn: {selectedIds.size} / 25 câu</Badge>
              <Badge bg="danger">Điểm liệt: {selectedCriticalCount}</Badge>
            </div>
            <div className="d-flex gap-2">
              <Button type="button" size="sm" variant="outline-primary" onClick={handleQuickPick25}>
                Chọn nhanh 25 câu
              </Button>
              <Button type="button" size="sm" variant="outline-secondary" onClick={handleClearAll}>
                Bỏ chọn hết
              </Button>
            </div>
          </Card.Header>

          <Card.Body>
            <Row className="g-2 mb-3">
              <Col md={6}>
                <Form.Control
                  size="sm"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm nhanh nội dung câu hỏi..."
                />
              </Col>
              <Col md={4}>
                <Form.Select
                  size="sm"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="">-- Tất cả chủ đề --</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={2} className="d-flex align-items-center">
                <Form.Check
                  type="checkbox"
                  id="bankCritical"
                  className="small"
                  label="Chỉ điểm liệt"
                  checked={criticalOnly}
                  onChange={(e) => setCriticalOnly(e.target.checked)}
                />
              </Col>
            </Row>

            <div className="table-responsive" style={{ maxHeight: 460, overflowY: 'auto' }}>
              <Table size="sm" hover className="align-middle mb-0">
                <thead className="table-light sticky-top">
                  <tr>
                    <th style={{ width: 44 }}>Chọn</th>
                    <th>Nội dung câu hỏi</th>
                    <th style={{ width: 190 }}>Chủ đề</th>
                    <th style={{ width: 100 }}>Điểm liệt</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        Không tìm thấy câu hỏi phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredQuestions.map((q) => {
                      const qId = String(q._id);
                      const checked = selectedIds.has(qId);
                      return (
                        <tr
                          key={qId}
                          onClick={() => toggleQuestion(qId)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td className="text-center" onClick={(e) => e.stopPropagation()}>
                            <Form.Check
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleQuestion(qId)}
                              aria-label={`Chọn câu hỏi ${q.content}`}
                            />
                          </td>
                          <td>{q.content}</td>
                          <td className="small text-muted">{q.category?.name || ''}</td>
                          <td>
                            {q.isCritical && <Badge bg="danger">Điểm liệt</Badge>}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </Card>

        <div className="d-flex justify-content-end gap-2">
          <Link to="/admin/exams" className="btn btn-outline-secondary">
            Hủy
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Đang lưu...' : 'Lưu đề thi'}
          </Button>
        </div>
      </Form>
    </Container>
  );
};

export default AdminExamFormPage;
