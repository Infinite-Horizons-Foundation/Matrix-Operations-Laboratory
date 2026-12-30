export async function load(bytes) {
  const x = (await WebAssembly.instantiate(bytes)).instance.exports;
  const view = (p, n) => new Float64Array(x.memory.buffer, p, n);
  return (op, a, r, c, b = [], r2 = 0, c2 = 0, s = 0) => {
    view(x.pa(), 100).set(a); view(x.pb(), 100).set(b);
    const code = x.run(op, r, c, r2, c2, s);
    if (code) throw new Error(['', 'These dimensions do not fit this operation.', 'This matrix is singular, so it has no inverse.',
      'The result is too large to represent.', 'Check your values. The power must be a whole number from 0 to 10.'][code]);
    const R = x.rows(), C = x.cols(), n = x.count(), steps = [];
    let at = x.pt() / 8;
    const all = new Float64Array(x.memory.buffer);
    const info = view(x.pi(), n * 5);
    for (let t = 0; t < n; t++) {
      const [kind, i, j, k, v] = info.slice(t * 5, t * 5 + 5);
      // inverse: the last record holds only the n×n right half
      const width = op === 6 && t < n - 1 ? 2 * C : C;
      steps.push({ kind, i, j, k, v, cols: width, m: Array.from(all.slice(at, at += R * width)) });
    }
    return { R, C, steps, answer: x.result(), matrix: steps[n - 1].m };
  };
}
