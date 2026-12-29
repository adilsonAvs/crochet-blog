(() => {
  'use strict';
  document.querySelectorAll('[data-tracker]').forEach(box => {
    const key = `cct-rows-${box.dataset.tracker}`;
    const unit = box.dataset.unit;
    const perInch = Number(box.dataset.perInch) || 0;
    const size = box.querySelector('select');
    const out = box.querySelector('[data-count]');
    const note = box.querySelector('[data-note]');
    const bar = box.querySelector('progress');
    let row = 0;
    const total = () => Number(size ? size.value : box.dataset.total);
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && Number.isInteger(saved.row) && saved.row >= 0) row = saved.row;
      if (saved && size && [...size.options].some(o => o.value === saved.size)) size.value = saved.size;
    } catch (_) { /* Counting still works without storage. */ }
    const draw = () => {
      const max = total();
      row = Math.min(Math.max(row, 0), max);
      out.textContent = `${unit} ${row} of ${max}`;
      bar.max = max; bar.value = row;
      const length = perInch && row ? ` That's about ${(row / perInch).toFixed(1).replace('.0', '')} inches.` : '';
      note.textContent = row === max ? `Last ${unit.toLowerCase()} done. Time to finish off.` : row ? `${max - row} to go.${length}` : `Tap + each time you finish a ${unit.toLowerCase()}.`;
      try { localStorage.setItem(key, JSON.stringify({ row, size: size ? size.value : '' })); } catch (_) { /* Ignore. */ }
    };
    box.addEventListener('click', event => {
      const step = event.target.closest('[data-step]');
      if (step) { row += Number(step.dataset.step); draw(); }
      if (event.target.closest('[data-reset]') && window.confirm('Set the counter back to 0?')) { row = 0; draw(); }
      if (event.target.closest('[data-print]')) window.print();
    });
    size?.addEventListener('change', draw);
    box.hidden = false;
    draw();
  });
})();
