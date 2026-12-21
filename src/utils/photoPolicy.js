// Shared limits in decimal bytes. The service's smaller cap always wins.
export function photoPolicy(label = '', kb = 500) {
  const signature = /\bsignature\b|हस्ताक्षर/i.test(label) && !/photo|फोटो|document/i.test(label);
  const portrait =
    /passport[- ]?(size[d]?[- ]?)?(photo|image)|^(recent |applicant |candidate )?(photo(graph)?|फोटो)$|पासपोर्ट.*फोटो/i.test(
      label,
    );
  const kind = signature ? 'signature' : portrait ? 'portrait' : 'document';
  const cap = Math.min(500000, Math.max(10000, Math.floor(Number(kb) || 500) * 1000));
  return {
    kind,
    cap,
    maxInput: signature ? 5000000 : 10000000,
    target: Math.min(cap, signature ? 100000 : portrait ? 200000 : 500000),
    minEdge: signature ? 480 : portrait ? 640 : 1440,
    start: signature ? 1400 : portrait ? 2000 : 3000,
  };
}

export function sizes(longSide, policy) {
  const first = Math.min(policy.start, longSide);
  const floor = Math.min(policy.minEdge, first);
  return [
    ...new Set([
      first,
      Math.max(floor, Math.round(first * 0.8)),
      Math.max(floor, Math.round(first * 0.62)),
      floor,
    ]),
  ];
}

// Analyse a small grayscale preview. Never trim dark borders, stamps or page corners.
// Deskew only on a strong multi-line text signal. Rotate on an expanded white canvas.
export function analyse(gray, w, h, kind) {
  let edges = 0,
    energy = 0,
    lo = 255,
    hi = 0,
    left = w,
    right = -1,
    top = h,
    bottom = -1;
  const ink = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        v = gray[i];
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
      if (v < 246) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      if (x && y && x < w - 1 && y < h - 1) {
        const lap = 4 * v - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
        energy += lap * lap;
        if (Math.abs(lap) > 38) edges++;
        if (v < 130) ink.push(i);
      }
    }
  const blank = hi - lo < 18;
  const blurry = blank || (energy / (w * h) < 16 && edges < Math.max(8, w * h * 0.0003));
  let angle = 0;
  if (kind === 'document' && ink.length > 500 && ink.length < w * h * 0.19) {
    let baseline = 0,
      best = 0;
    for (let a = -4; a <= 4; a += 0.5) {
      const rows = new Uint16Array(h + Math.ceil(w * 0.16) + 4);
      const slope = Math.tan((a * Math.PI) / 180);
      for (const i of ink)
        rows[Math.round(Math.floor(i / w) + ((i % w) - w / 2) * slope + w * 0.08)]++;
      let score = 0,
        lines = 0;
      for (const n of rows) {
        score += n * n;
        if (n > w * 0.07) lines++;
      }
      if (a === 0) baseline = score;
      if (lines >= 12 && score > best) {
        best = score;
        angle = a;
      }
    }
    if (best < baseline * 1.35 || Math.abs(angle) === 4) angle = 0;
  }
  const trim = (n, span) => Math.max(0, Math.min(0.06, n / span - 0.035));
  const crop =
    kind === 'document' && !blank && !angle && ink.length > 500 && ink.length < w * h * 0.19
      ? [trim(left, w), trim(top, h), trim(w - right - 1, w), trim(h - bottom - 1, h)]
      : [0, 0, 0, 0];
  return { blurry, angle, crop };
}
export function box(width, height, crop) {
  const [x, y, r, b] = crop.map((v, i) => Math.floor(v * (i % 2 ? height : width)));
  return { left: x, top: y, width: width - x - r, height: height - y - b };
}
