(() => {
  'use strict';
  const form = document.getElementById('circle-form');
  const list = document.getElementById('circle-rounds');
  const summary = document.getElementById('circle-summary');
  if (!form || !list || !summary) return;
  const defaults = { sc: [6, 0.25], hdc: [8, 0.4], dc: [12, 0.57] };
  const f = name => form.elements.namedItem(name);
  const text = (n, base, st, spread) => {
    const plain = n - 2, total = base * n;
    if (n === 1) return `${base} ${st} in a magic ring`;
    if (plain === 0) return `inc in every st`;
    if (spread && n >= 4 && plain % 2 === 0) {
      const half = plain / 2;
      return `${half} ${st}, inc, (${plain} ${st}, inc) ${base - 1} times, ${half} ${st}`;
    }
    return `(${plain} ${st}, inc) ${base} times`;
  };
  const chart = document.getElementById('circle-chart');
  const NS = 'http://www.w3.org/2000/svg';
  // One array per round: 's' is a plain stitch, 'i' is an increase (two stitches).
  const sequence = (n, base, spread) => {
    if (n === 1) return Array(base).fill('s');
    const plain = n - 2;
    const run = count => Array(count).fill('s');
    if (spread && n >= 4 && plain % 2 === 0) {
      return Array.from({ length: base }, () => [...run(plain / 2), 'i', ...run(plain / 2)]).flat();
    }
    return Array.from({ length: base }, () => [...run(plain), 'i']).flat();
  };
  const drawChart = (st, rounds, base, spread) => {
    chart.replaceChildren();
    if (rounds > 12) { chart.toggleAttribute('hidden', true); return; }
    chart.toggleAttribute('hidden', false);
    const add = (tag, attrs, content) => {
      const el = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      if (content !== undefined) el.textContent = content;
      chart.append(el);
    };
    const step = 270 / rounds, stem = st === 'sc' ? 0 : step * 0.72;
    const width = Math.min(6, step * 0.24) * (st === 'dc' ? 0.8 : 1);
    const p = (radius, a) => [300 + radius * Math.cos(a), 300 + radius * Math.sin(a)];
    const f1 = pair => pair.map(v => v.toFixed(1)).join(' ');
    add('title', {}, `Chart of a flat circle with ${rounds} rounds`);
    add('circle', { cx: 300, cy: 300, r: Math.min(8, step * 0.3), fill: 'none', stroke: '#313b34', 'stroke-width': 2 });
    for (let n = 1; n <= rounds; n++) {
      const total = base * n, outer = 14 + n * step - step * 0.12, colour = n % 2 ? '#2f6354' : '#a5562f';
      const angle = j => -Math.PI / 2 - (j + 0.5) * 2 * Math.PI / total;
      const stitch = (top, foot) => {
        const [x, y] = p(outer, top);
        if (st === 'sc') return `M${f1([x - width, y - width])}L${f1([x + width, y + width])}M${f1([x + width, y - width])}L${f1([x - width, y + width])}`;
        const da = width / outer;
        let d = `M${f1(p(outer - stem, foot))}L${f1([x, y])}M${f1(p(outer, top - da))}L${f1(p(outer, top + da))}`;
        if (st === 'dc') d += `M${f1(p(outer - stem * 0.55, (top + foot) / 2 - da))}L${f1(p(outer - stem * 0.35, (top + foot) / 2 + da))}`;
        return d;
      };
      let j = 0, plain = '', inc = '';
      sequence(n, base, spread).forEach(kind => {
        if (kind === 's') { plain += stitch(angle(j), angle(j)); j += 1; return; }
        const mid = (angle(j) + angle(j + 1)) / 2;
        if (st === 'sc') inc += `M${f1(p(outer, angle(j)))}L${f1(p(outer - step * 0.5, mid))}L${f1(p(outer, angle(j + 1)))}`;
        inc += stitch(angle(j), mid) + stitch(angle(j + 1), mid); j += 2;
      });
      add('path', { d: plain || 'M0 0', stroke: colour, 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' });
      if (inc) add('path', { d: inc, stroke: '#b5533f', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' });
      if (step > 21) {
        const [x, y] = p(outer, -Math.PI / 2);
        add('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#313b34', stroke: '#fdfbf5', 'stroke-width': 5, 'paint-order': 'stroke' }, n);
      }
    }
  };
  const draw = () => {
    const st = f('stitch').value, rounds = Number(f('rounds').value), base = Number(f('base').value), height = Number(f('height').value);
    if (!Number.isInteger(rounds) || rounds < 2 || rounds > 40 || !Number.isInteger(base) || base < 4 || base > 20 || !(height > 0)) {
      summary.textContent = 'Use 2 to 40 rounds, 4 to 20 starting stitches and a round height above 0.';
      list.replaceChildren();
      if (chart) chart.toggleAttribute('hidden', true);
      return;
    }
    list.replaceChildren(...Array.from({ length: rounds }, (_, i) => {
      const li = document.createElement('li');
      li.textContent = `${text(i + 1, base, st, f('spread').checked)}. (${base * (i + 1)} sts)`;
      return li;
    }));
    if (chart) drawChart(st, rounds, base, f('spread').checked);
    summary.textContent = `${rounds} rounds, ${base * rounds} stitches in the last one, about ${(2 * rounds * height).toFixed(1).replace('.0', '')} inches across.`;
  };
  f('stitch').addEventListener('change', () => { [f('base').value, f('height').value] = defaults[f('stitch').value]; draw(); });
  form.addEventListener('input', draw);
  form.addEventListener('submit', event => { event.preventDefault(); draw(); });
  document.getElementById('circle-print')?.addEventListener('click', () => window.print());
  draw();
})();
