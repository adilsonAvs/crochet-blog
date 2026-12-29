(() => {
  'use strict';

  const number = (form, name) => {
    const raw = String(form.elements.namedItem(name)?.value ?? '').trim();
    return raw === '' ? null : Number(raw);
  };
  const validPositive = value => Number.isFinite(value) && value > 0;
  const fmt = (value, digits = 2) => new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);
  const show = (form, message, error = false) => {
    const out = form.querySelector('[data-result]');
    out.textContent = message;
    out.dataset.state = error ? 'error' : 'success';
  };
  const unitLabel = unit => unit === 'cm' ? 'cm' : 'in';

  function optionalRepeat(form, rawCount) {
    const multRaw = String(form.elements.namedItem('multiple')?.value ?? '').trim();
    const edgeRaw = String(form.elements.namedItem('edges')?.value ?? '').trim();
    if (!multRaw && !edgeRaw) return { count: Math.ceil(Number(rawCount.toFixed(6))), note: '' };
    if (!multRaw || !edgeRaw) throw new Error('For pattern adjustments, enter both the repeat multiple and edge-stitch count. Enter 0 edge stitches if your pattern has none.');
    const multiple = Number(multRaw), edges = Number(edgeRaw);
    if (!Number.isInteger(multiple) || multiple < 1 || !Number.isInteger(edges) || edges < 0) {
      throw new Error('Repeat multiple must be a whole number of at least 1, and edge stitches must be a whole number of 0 or more.');
    }
    if (edges > rawCount) throw new Error('Edge stitches exceed the estimated stitch count. Check the inputs or pattern repeat.');
    const count = multiple * Math.ceil((rawCount - edges) / multiple) + edges;
    return { count, note: `Adjusted to a multiple of ${multiple}, plus ${edges} edge stitch${edges === 1 ? '' : 'es'}.` };
  }

  function calculateGauge(form) {
    const stitches = number(form, 'stitches'), sample = number(form, 'sampleWidth'), target = number(form, 'targetWidth');
    if (![stitches, sample, target].every(validPositive)) throw new Error('Enter the stitches you counted, the swatch width and the width you want.');
    if (!Number.isInteger(stitches)) throw new Error('Stitch count must be a whole number.');
    const unit = unitLabel(form.elements.namedItem('unit').value);
    const gauge = stitches / sample, raw = gauge * target;
    const adjusted = optionalRepeat(form, raw);
    const width = adjusted.count / gauge;
    show(form, `Use ${adjusted.count} stitches.\nThat comes to about ${fmt(width)} ${unit} wide at ${fmt(gauge)} stitches per ${unit}.${adjusted.note ? `\n${adjusted.note}` : ''}`);
  }

  function calculateYarn(form) {
    const required = number(form, 'required'), perSkein = number(form, 'perSkein');
    if (!validPositive(required) || !validPositive(perSkein)) throw new Error('Enter the yarn your pattern needs and the length of one skein.');
    const marginRaw = String(form.elements.namedItem('margin').value ?? '').trim();
    const margin = marginRaw === '' ? 0 : Number(marginRaw);
    if (!Number.isFinite(margin) || margin < 0) throw new Error('Extra margin must be a non-negative number. Leave it blank for no added margin.');
    const unit = form.elements.namedItem('unit').value;
    const needed = required * (1 + margin / 100), skeins = Math.ceil(Number((needed / perSkein).toFixed(6)));
    if (!Number.isFinite(needed) || !Number.isFinite(skeins)) throw new Error('These values are too large to calculate. Check the yardage and margin.');
    show(form, `Buy ${skeins} skein${skeins === 1 ? '' : 's'}.\nYou need ${fmt(needed)} ${unit}${margin ? `, including ${fmt(margin)}% extra` : ''}.`);
  }

  function calculateBlanket(form) {
    const width = number(form, 'targetWidth'), length = number(form, 'targetLength');
    const stitches = number(form, 'stitches'), stitchSpan = number(form, 'sampleWidth');
    const rows = number(form, 'rows'), rowSpan = number(form, 'sampleHeight');
    if (![width, length, stitches, stitchSpan, rows, rowSpan].every(validPositive)) throw new Error('Enter the blanket size and your swatch counts and measurements.');
    if (!Number.isInteger(stitches) || !Number.isInteger(rows)) throw new Error('Swatch stitch and row counts must be whole numbers.');
    const unit = unitLabel(form.elements.namedItem('unit').value);
    const stitchGauge = stitches / stitchSpan, rowGauge = rows / rowSpan;
    const rawStitches = stitchGauge * width, adjusted = optionalRepeat(form, rawStitches);
    const estimatedRows = Math.ceil(Number((rowGauge * length).toFixed(6)));
    const calculatedWidth = adjusted.count / stitchGauge, calculatedLength = estimatedRows / rowGauge;
    show(form, `Work ${adjusted.count} stitches and ${estimatedRows} rows.\nThat comes to about ${fmt(calculatedWidth)} × ${fmt(calculatedLength)} ${unit}, before any border.${adjusted.note ? `\n${adjusted.note}` : ''}`);
  }

  function calculateWeight(form) {
    const v = ['swatchWidth', 'swatchHeight', 'swatchGrams', 'projectWidth', 'projectLength', 'skeinGrams'].map(name => number(form, name));
    if (!v.every(validPositive)) throw new Error('Fill in the swatch size and weight, the project size and the weight of one skein.');
    const margin = number(form, 'margin') ?? 0;
    if (!Number.isFinite(margin) || margin < 0) throw new Error('The extra margin must be 0 or more.');
    const [sw, sh, sg, pw, pl, kg] = v;
    const base = pw * pl / (sw * sh) * sg, total = base * (1 + margin / 100);
    const skeins = Math.ceil(Number((total / kg).toFixed(6)));
    show(form, `Buy ${skeins} skein${skeins === 1 ? '' : 's'}.\nThe project should use about ${fmt(base, 0)} g, or ${fmt(total, 0)} g with ${fmt(margin)}% extra.`);
  }

  const calculators = { gauge: calculateGauge, yarn: calculateYarn, weight: calculateWeight, blanket: calculateBlanket };
  document.querySelectorAll('form[data-tool]').forEach(form => {
    const calculate = () => {
      try { calculators[form.dataset.tool](form); }
      catch (error) { show(form, error.message, true); }
    };
    form.addEventListener('input', calculate);
    form.addEventListener('change', calculate);
    form.addEventListener('submit', event => { event.preventDefault(); calculate(); });
    calculate();
  });
})();
