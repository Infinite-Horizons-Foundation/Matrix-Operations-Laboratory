import { load } from './engine.js';
const $ = id => document.getElementById(id);
const OPS = ['Addition','Subtraction','Multiplication','Scalar multiplication','Transpose','Inverse','Determinant','Rank','Identity matrix','Zero matrix','Diagonal matrix','Trace','Secondary diagonal sum','Upper triangular','Lower triangular','Symmetric check','Skew-symmetric check','Matrix power','Row echelon form','Reduced row echelon form'];
const square = op => op === 6 || op === 7 || (op >= 12 && op <= 18);
const fmt = v => String(Number(v.toPrecision(10)) || 0);
let run, out, k = 0, timer = 0;
const vals = { A: [], B: [] };
const size = () => {
  const op = +$('op').value, r = +$('r').value, c = +$('c').value;
  return { op, r, c, r2: op === 3 ? c : r, c2: op === 3 ? +$('c2').value : c };
};
function stop() { clearInterval(timer); timer = 0; $('play').textContent = 'Play'; }
function stale() { stop(); out = null; $('view').hidden = true; }
function build() {
  stale();
  const { op } = size();
  if (square(op) || op === 9) $('c').value = $('r').value;
  if (op === 11) $('r').value = 1;
  $('c').disabled = square(op) || op === 9;
  $('r').disabled = op === 11;
  const { r, c, r2, c2 } = size();
  $('bc').hidden = op !== 3;
  $('sl').hidden = op !== 4 && op !== 18;
  $('sl').firstChild.textContent = op === 18 ? 'Power' : 'Scalar';
  $('pa').hidden = op === 9 || op === 10;
  $('pb').hidden = op > 3;
  for (const [name, rows, cols] of [['A', r, c], ['B', r2, c2]]) {
    $(name).style.setProperty('--cols', cols);
    $(name).replaceChildren(...Array.from({ length: rows * cols }, (_, n) => {
      const el = document.createElement('input');
      el.value = vals[name][n] ??= '0';
      el.inputMode = 'text';
      el.setAttribute('aria-label', `Matrix ${name}, row ${Math.floor(n / cols) + 1}, column ${n % cols + 1}`);
      el.oninput = () => { vals[name][n] = el.value; el.classList.remove('bad'); stale(); };
      return el;
    }));
  }
}
const number = el => {
  const v = Number(el.value);
  if (el.value.trim() === '' || !Number.isFinite(v)) {
    el.classList.add('bad'); el.focus();
    throw new Error(`${el.getAttribute('aria-label') || 'Scalar or power'}: enter a number.`);
  }
  return v;
};
function show(t) {
  const { steps, R } = out, { op, c } = size();
  k = Math.max(0, Math.min(t, steps.length - 1));
  const s = steps[k], done = k === steps.length - 1, i = s.i + 1, j = s.j + 1, x = fmt(s.v);
  const w = $('w');
  w.style.setProperty('--cols', s.cols);
  while (w.children.length > s.m.length) w.lastChild.remove();
  while (w.children.length < s.m.length) w.append(document.createElement('span'));
  s.m.forEach((v, n) => {
    const row = Math.floor(n / s.cols), col = n % s.cols, el = w.children[n], next = fmt(v);
    const on = s.kind === 1 ? row === s.i && col === s.j : s.kind > 1 && row === s.i;
    const cls = on ? 'on' : (s.kind === 2 || s.kind === 4) && row === s.k ? 'src' : '';
    if (el.textContent !== next) el.textContent = next;
    if (el.className !== cls) el.className = cls;
  });
  $('stage').textContent = done ? 'Final result' : `Step ${k + 1} of ${steps.length}`;
  let text = '';
  if (s.kind === 2) text = `Swap R${i} and R${s.k + 1}`;
  else if (s.kind === 3) text = `R${i} ← R${i} ÷ ${x}`;
  else if (s.kind === 4) text = `R${i} ← R${i} − (${x}) × R${s.k + 1}`;
  else if (s.kind === 1) {
    if (op === 3) text = `Add A[${i},${s.k + 1}] × B[${s.k + 1},${j}]: running total ${x}`;
    else if (op === 12 || op === 13) text = `Add element (${i},${j}): running sum ${x}`;
    else if (op === 16 || op === 17) text = `Compare (${i},${j}) with (${j},${i}): ${s.v ? 'passes' : 'fails'}`;
    else if (op === 18) text = `A^${s.k}, element (${i},${j}) = ${x}`;
    else text = `Element (${i},${j}) = ${x}`;
  }
  if (done) {
    if (op === 7) text = `Determinant = ${fmt(out.answer)}`;
    if (op === 8 || op >= 19) text = `Rank = ${out.answer}`;
    if (op === 12 || op === 13) text = `Sum = ${fmt(out.answer)}`;
    if (op === 16 || op === 17) text = `${out.answer ? 'Yes' : 'No'}, the matrix is ${out.answer ? '' : 'not '}${op === 16 ? '' : 'skew-'}symmetric`;
    stop();
  }
  $('equation').textContent = text;
}
function play() {
  if (timer) return stop();
  if (k === out.steps.length - 1) show(0);
  if (out.steps.length < 2) return;
  timer = setInterval(() => { if (!document.hidden) show(k + 1); },
    Math.min(900, Math.max(80, 9000 / out.steps.length)) / $('speed').value);
  $('play').textContent = 'Pause';
}
function execute() {
  stale();
  try {
    const { op, r, c, r2, c2 } = size();
    const read = id => op === 9 || op === 10 || (id === 'B' && op > 3) ? [] : [...$(id).children].map(number);
    out = run(op, read('A'), r, c, read('B'), r2, c2, op === 4 || op === 18 ? number($('s')) : 0);
    $('view').hidden = false;
    $('status').textContent = 'Computed by C in WebAssembly.';
    $('status').className = '';
    show(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) show(out.steps.length - 1); else play();
  } catch (e) { $('status').textContent = e.message; $('status').className = 'bad'; }
}
const text = sep => {
  if ([7, 8, 12, 13, 16, 17].includes(size().op)) return fmt(out.answer);
  return Array.from({ length: out.R }, (_, i) => out.matrix.slice(i * out.C, (i + 1) * out.C).map(fmt).join(sep)).join('\n');
};
function save(ext, sep) {
  const url = URL.createObjectURL(new Blob([text(sep) + '\n']));
  Object.assign(document.createElement('a'), { href: url, download: `matrix-result.${ext}` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function fill(make) { for (const n of ['A', 'B']) vals[n] = Array.from({ length: 100 }, (_, i) => make(i, n)); build(); }
$('op').replaceChildren(...OPS.map((n, i) => new Option(`${i + 1}. ${n}`, i + 1)));
for (const id of ['r', 'c', 'c2']) { $(id).replaceChildren(...Array.from({ length: 10 }, (_, i) => new Option(i + 1))); $(id).value = 3; }
for (const id of ['op', 'r', 'c', 'c2']) $(id).onchange = build;
$('s').oninput = stale;
$('random').onclick = () => fill(() => String(Math.floor(Math.random() * 19) - 9));
$('example').onclick = () => { $('r').value = $('c').value = $('c2').value = 3; fill((i, n) => String((n === 'A' ? [2,1,1,4,-6,0,-2,7,2] : [1,0,2,0,1,0,3,0,1])[i] ?? 0)); };
$('clear').onclick = () => fill(() => '');
$('execute').onclick = execute;
$('play').onclick = play;
$('back').onclick = () => { stop(); show(k - 1); };
$('next').onclick = () => { stop(); show(k + 1); };
$('restart').onclick = () => { stop(); show(0); play(); };
$('speed').onchange = () => { if (timer) { stop(); play(); } };
$('copy').onclick = () => navigator.clipboard.writeText(text('\t')).then(() => $('status').textContent = 'Result copied.', () => $('status').textContent = 'Copy was blocked. Use a download instead.');
$('txt').onclick = () => save('txt', ' ');
$('csv').onclick = () => save('csv', ',');
build();
try {
  run = await load(await (await fetch(new URL('../wasm/matrix.wasm', import.meta.url))).arrayBuffer());
  $('status').textContent = 'Engine ready.';
} catch { $('status').textContent = 'The engine failed to load. Reload the page.'; }
