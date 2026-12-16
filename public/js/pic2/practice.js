// PIC 2 - Gửi đáp án lên server, hiện đúng/sai + giải thích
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
        // cho chọn lại nếu lỗi mạng / server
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
