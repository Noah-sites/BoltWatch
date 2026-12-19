/* Shot coordinates are in feet, with the attacking goal on the right.
   Both zoom levels share this field. Cropping the SVG never rescales the data. */
window.BWShotDensity = (() => {
  'use strict';
  const width = 400, height = 170, pixelsPerFoot = width / 200;
  const stops = [
    [0, '#f5f9fc'], [.065, '#d7eaff'], [.20, '#6ab8fa'], [.36, '#2587dc'],
    [.51, '#12bfcb'], [.65, '#f9e672'], [.81, '#ff8733'], [1, '#cb192c']
  ];
  const gradient = 'linear-gradient(to right, ' + stops.map(([v, color]) => color + ' ' + v * 100 + '%').join(',') + ')';
  const colors = new Uint8ClampedArray(1024 * 4);
  for (let i = 1; i < stops.length; i++) {
    const [a, start] = stops[i - 1], [b, end] = stops[i];
    const lo = Math.round(a * 1023), hi = Math.round(b * 1023);
    for (let c = 0; c < 3; c++) {
      const channel = color => parseInt(color.slice(1 + 2 * c, 3 + 2 * c), 16);
      const from = channel(start), to = channel(end);
      for (let j = lo; j <= hi; j++) colors[j * 4 + c] = from + (to - from) * (j - lo) / (hi - lo);
    }
  }

  // Add a Gaussian per attempt. Its mass is proportional to one attempt or its xG.
  // Use separable weights and truncate at 3.5 standard deviations to keep dragging fast.
  function field(rows, weighted, feet) {
    const values = new Float32Array(width * height);
    const sigma = feet * pixelsPerFoot, radius = 3.5 * sigma;
    const weights = new Float32Array(width);
    let peak = 0;
    for (const row of rows) {
      const amount = weighted ? row[6] : 1;
      if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(row[4]) || !Number.isFinite(row[5])) continue;
      const x = width / 2 + row[4] * pixelsPerFoot - .5;
      const y = height / 2 - row[5] * pixelsPerFoot - .5;
      const left = Math.max(0, Math.ceil(x - radius)), right = Math.min(width - 1, Math.floor(x + radius));
      const top = Math.max(0, Math.ceil(y - radius)), bottom = Math.min(height - 1, Math.floor(y + radius));
      for (let i = left; i <= right; i++) weights[i] = Math.exp(-.5 * ((i - x) / sigma) ** 2);
      for (let j = top; j <= bottom; j++) {
        const weight = amount * Math.exp(-.5 * ((j - y) / sigma) ** 2);
        for (let i = left, k = j * width + left; i <= right; i++, k++) {
          values[k] += weight * weights[i];
          if (values[k] > peak) peak = values[k];
        }
      }
    }
    return {values, peak};
  }

  function paint(canvas, rows, weighted, feet) {
    const {values, peak} = field(rows, weighted, feet);
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    for (let i = 0; i < values.length; i++) {
      const index = peak ? Math.round(values[i] / peak * 1023) * 4 : 0;
      image.data[4 * i] = colors[index];
      image.data[4 * i + 1] = colors[index + 1];
      image.data[4 * i + 2] = colors[index + 2];
      image.data[4 * i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return peak > 0;
  }
  return {paint, gradient, field};
})();
