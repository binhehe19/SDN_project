(() => {
  const form = document.getElementById('examForm');
  if (!form) return;

  const slides = Array.from(document.querySelectorAll('.question-slide'));
  const gridButtons = Array.from(document.querySelectorAll('.exam-grid-btn'));
  const timerEl = document.getElementById('examTimer');
  const answeredCountEl = document.getElementById('answeredCount');
  const prevBtn = document.getElementById('prevQuestionBtn');
  const nextBtn = document.getElementById('nextQuestionBtn');
  const openConfirmBtn = document.getElementById('openConfirmBtn');
  const confirmModalEl = document.getElementById('confirmSubmitModal');
  const confirmSummaryEl = document.getElementById('confirmSubmitSummary');
  const confirmSubmitBtn = document.getElementById('confirmSubmitBtn');

  let currentIndex = 0;
  let remainingSeconds = Math.max(1, Number(form.dataset.duration || 19) * 60);
  let submitted = false;
  const totalQuestions = slides.length;

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function showQuestion(index) {
    if (index < 0 || index >= totalQuestions) return;
    currentIndex = index;

    slides.forEach((slide, i) => {
      slide.classList.toggle('d-none', i !== currentIndex);
    });
    gridButtons.forEach((btn, i) => {
      btn.classList.toggle('current', i === currentIndex);
    });

    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === totalQuestions - 1;
  }

  function refreshProgress() {
    let answered = 0;
    slides.forEach((slide, i) => {
      const checked = slide.querySelector('input[type="radio"]:checked');
      const isAnswered = Boolean(checked);
      if (isAnswered) answered++;
      if (gridButtons[i]) {
        gridButtons[i].classList.toggle('answered', isAnswered);
      }
    });
    if (answeredCountEl) {
      answeredCountEl.textContent = `${answered} / ${totalQuestions}`;
    }
    return answered;
  }

  function submitExam() {
    if (submitted) return;
    submitted = true;
    if (openConfirmBtn) openConfirmBtn.disabled = true;
    if (confirmSubmitBtn) confirmSubmitBtn.disabled = true;
    form.submit();
  }

  gridButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      showQuestion(Number(btn.dataset.index));
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => showQuestion(currentIndex - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => showQuestion(currentIndex + 1));
  }

  slides.forEach((slide) => {
    slide.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener('change', refreshProgress);
    });
  });

  if (openConfirmBtn) {
    let confirmModal = null;
    openConfirmBtn.addEventListener('click', () => {
      const answered = refreshProgress();
      const unanswered = totalQuestions - answered;
      const plainSummary = unanswered > 0
        ? `Bạn đã làm ${answered}/${totalQuestions} câu (còn ${unanswered} câu chưa làm). Bạn có chắc chắn muốn nộp bài không?`
        : `Bạn đã hoàn thành đủ ${answered}/${totalQuestions} câu. Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`;

      if (confirmModalEl && window.bootstrap && window.bootstrap.Modal) {
        if (!confirmModal) confirmModal = new window.bootstrap.Modal(confirmModalEl);
        if (confirmSummaryEl) {
          confirmSummaryEl.innerHTML = unanswered > 0
            ? `Bạn đã làm <strong>${answered}/${totalQuestions}</strong> câu (còn <strong class="text-danger">${unanswered} câu chưa làm</strong>). Bạn có chắc chắn muốn nộp bài không?`
            : `Bạn đã hoàn thành đủ <strong>${answered}/${totalQuestions}</strong> câu. Bạn có chắc chắn muốn nộp bài ngay bây giờ không?`;
        }
        confirmModal.show();
      } else if (window.confirm(plainSummary)) {
        submitExam();
      }
    });

    if (confirmSubmitBtn) {
      confirmSubmitBtn.addEventListener('click', submitExam);
    }
  }

  // Đếm ngược thời gian và tự động nộp khi hết giờ
  if (timerEl) {
    timerEl.textContent = formatTime(remainingSeconds);
    const interval = setInterval(() => {
      if (submitted) {
        clearInterval(interval);
        return;
      }
      remainingSeconds -= 1;
      timerEl.textContent = formatTime(Math.max(0, remainingSeconds));

      if (remainingSeconds <= 60) {
        timerEl.classList.remove('text-primary', 'text-warning');
        timerEl.classList.add('text-danger', 'timer-critical');
      } else if (remainingSeconds <= 180) {
        timerEl.classList.remove('text-primary');
        timerEl.classList.add('text-warning');
      }

      if (remainingSeconds <= 0) {
        clearInterval(interval);
        submitExam();
      }
    }, 1000);
  }

  showQuestion(0);
  refreshProgress();
})();
