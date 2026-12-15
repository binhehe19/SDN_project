(() => {
  const rows = Array.from(document.querySelectorAll('.bank-question-row'));
  if (!rows.length) return;

  const searchInput = document.getElementById('bankSearch');
  const categorySelect = document.getElementById('bankCategory');
  const criticalOnly = document.getElementById('bankCritical');
  const selectedCounter = document.getElementById('selectedCount');
  const criticalCounter = document.getElementById('selectedCriticalCount');
  const quickPickBtn = document.getElementById('quickPick25Btn');
  const clearAllBtn = document.getElementById('clearAllBtn');

  function updateCounters() {
    let total = 0;
    let critical = 0;
    rows.forEach((row) => {
      const cb = row.querySelector('input[type="checkbox"]');
      if (cb && cb.checked) {
        total++;
        if (row.dataset.critical === '1') critical++;
      }
    });
    if (selectedCounter) selectedCounter.textContent = total;
    if (criticalCounter) criticalCounter.textContent = critical;
  }

  function applyFilter() {
    const keyword = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const cat = categorySelect ? categorySelect.value : '';
    const onlyCrit = criticalOnly ? criticalOnly.checked : false;

    rows.forEach((row) => {
      const content = (row.dataset.content || '').toLowerCase();
      const rowCat = row.dataset.category || '';
      const isCrit = row.dataset.critical === '1';

      const matchKeyword = !keyword || content.includes(keyword);
      const matchCat = !cat || rowCat === cat;
      const matchCrit = !onlyCrit || isCrit;
      row.classList.toggle('d-none', !(matchKeyword && matchCat && matchCrit));
    });
  }

  rows.forEach((row) => {
    const cb = row.querySelector('input[type="checkbox"]');
    if (cb) cb.addEventListener('change', updateCounters);
  });

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (categorySelect) categorySelect.addEventListener('change', applyFilter);
  if (criticalOnly) criticalOnly.addEventListener('change', applyFilter);

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      rows.forEach((row) => {
        const cb = row.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = false;
      });
      updateCounters();
    });
  }

  if (quickPickBtn) {
    quickPickBtn.addEventListener('click', () => {
      rows.forEach((row) => {
        const cb = row.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = false;
      });
      const criticalRows = rows.filter((r) => r.dataset.critical === '1');
      const otherRows = rows.filter((r) => r.dataset.critical !== '1');
      const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

      const picked = [];
      const shuffledCrit = shuffle(criticalRows);
      if (shuffledCrit.length) picked.push(shuffledCrit[0]);
      const pool = shuffle([...shuffledCrit.slice(1), ...otherRows]);
      for (const r of pool) {
        if (picked.length >= 25) break;
        picked.push(r);
      }
      picked.forEach((row) => {
        const cb = row.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = true;
      });
      updateCounters();
    });
  }

  updateCounters();
})();
