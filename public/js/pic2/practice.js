// Chọn đáp án: gửi lên server rồi hiện đúng/sai và giải thích
document.querySelectorAll('.question').forEach((card) => {
  const buttons = card.querySelectorAll('.answer');
  const box = card.querySelector('.explanation');

  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (card.dataset.done) return;
      card.dataset.done = '1';
      buttons.forEach((b) => (b.disabled = true));

      try {
        const res = await fetch('/practice/check/' + card.dataset.id, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ selectedIndex: Number(btn.dataset.index) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Có lỗi xảy ra');

        buttons[data.correctIndex].classList.replace('btn-outline-secondary', 'btn-success');
        if (!data.isCorrect) btn.classList.replace('btn-outline-secondary', 'btn-danger');

        const alert = document.createElement('div');
        alert.className = 'alert ' + (data.isCorrect ? 'alert-success' : 'alert-danger');
        alert.textContent = (data.isCorrect ? 'Chính xác! ' : 'Sai rồi! ') + (data.explanation || '');
        box.replaceChildren(alert);
      } catch (err) {
        delete card.dataset.done;
        buttons.forEach((b) => (b.disabled = false));
        box.innerHTML = '';
        const alert = document.createElement('div');
        alert.className = 'alert alert-warning';
        alert.textContent = err.message;
        box.appendChild(alert);
      }
    });
  });
});

// Bật/tắt đánh dấu câu khó
document.querySelectorAll('.question .bookmark').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const card = btn.closest('.question');
    btn.disabled = true;
    try {
      const res = await fetch('/practice/bookmark/' + card.dataset.id, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Có lỗi xảy ra');
      btn.classList.toggle('btn-warning', data.isBookmarked);
      btn.classList.toggle('btn-outline-warning', !data.isBookmarked);
      btn.textContent = data.isBookmarked ? '★ Đã đánh dấu' : '☆ Đánh dấu';
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
    }
  });
});
