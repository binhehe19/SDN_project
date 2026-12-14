document.querySelectorAll('.question').forEach((card) => {
  card.querySelectorAll('.answer').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (card.dataset.done) return;
      card.dataset.done = '1';
      const res = await fetch('/practice/check/' + card.dataset.id, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedIndex: btn.dataset.index }),
      });
      const data = await res.json();
      const buttons = card.querySelectorAll('.answer');
      buttons[data.correctIndex].className += ' btn-success text-white';
      if (!data.isCorrect) btn.className += ' btn-danger text-white';
      card.querySelector('.explanation').innerHTML =
        `<div class="alert ${data.isCorrect ? 'alert-success' : 'alert-danger'}">
          ${data.isCorrect ? 'Chính xác!' : 'Sai rồi!'} ${data.explanation || ''}</div>`;
    });
  });
});
