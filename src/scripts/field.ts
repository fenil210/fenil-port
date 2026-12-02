// Dots in the empty margin of the sticky figure. A mouse crosshair snaps to that grid.

type Metrics = { stepX: number; line: number };

export function initStageField(reduced: boolean) {
  const systems = document.querySelector<HTMLElement>('.systems');
  const stage = systems?.querySelector<HTMLElement>('.stage-inner');
  if (!systems || !stage) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'stage-field';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const dots = document.createElement('canvas');
  const dctx = dots.getContext('2d');
  if (!ctx || !dctx) return;

  const still = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointer: { x: number; y: number } | null = null;
  let metrics: Metrics | null = null;
  let frame = 0;

  const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function shown() {
    return systems!.classList.contains('has-stage') && stage!.getBoundingClientRect().width > 8;
  }

  // the legend sits on the same dark field; leave its strip clear
  function captionBand(height: number) {
    const cap = stage!.querySelector('.stage-fig.on figcaption')?.getBoundingClientRect();
    const s = stage!.getBoundingClientRect();
    if (!cap || cap.height < 1) return null;
    const y = cap.top - s.top - 12;
    const h = cap.height + 24;
    if (y > height || y + h < 0) return null;
    return { y, h };
  }

  function drawDots(w: number, h: number) {
    dctx!.setTransform(1, 0, 0, 1, 0, 0);
    dctx!.clearRect(0, 0, dots.width, dots.height);
    metrics = null;
    if (!shown()) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    dctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const font = css('--mono') || 'IBM Plex Mono, monospace';
    const line = 22;
    dctx!.font = `500 13px ${font}`;
    dctx!.textBaseline = 'top';
    const cell = dctx!.measureText('0').width || 7.8;
    const stepX = cell * 3;
    const band = captionBand(h);
    dctx!.fillStyle = css('--faint') || '#64645e';
    dctx!.globalAlpha = 0.4;
    for (let y = 8; y < h - 4; y += line) {
      if (band && y + 13 > band.y && y < band.y + band.h) continue;
      for (let x = 8; x < w - 4; x += stepX) dctx!.fillText('·', x, y);
    }
    dctx!.globalAlpha = 1;
    metrics = { stepX, line };
  }

  function blit() {
    const r = stage!.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, r.width, r.height);
    if (dots.width < 2) return;
    ctx!.drawImage(dots, 0, 0, dots.width, dots.height, 0, 0, r.width, r.height);
    if (still || !pointer || !metrics) return;
    const { stepX, line } = metrics;
    const cx = 8 + Math.round((pointer.x - 8) / stepX) * stepX;
    const cy = 8 + Math.round((pointer.y - 8) / line) * line;
    const band = captionBand(r.height);
    if (band && cy + 13 > band.y && cy < band.y + band.h) return;
    if (cx < 4 || cy < 4 || cx > r.width - 12 || cy > r.height - 12) return;
    ctx!.font = dctx!.font;
    ctx!.textBaseline = 'top';
    ctx!.fillStyle = css('--ink') || '#ecebe6';
    const arm: [number, number, string][] = [
      [0, -1, '│'],
      [0, 1, '│'],
      [-1, 0, '─'],
      [1, 0, '─'],
    ];
    for (const [dx, dy, ch] of arm) {
      const x = cx + dx * stepX;
      const y = cy + dy * line;
      if (x < 4 || y < 4 || x > r.width - 12 || y > r.height - 12) continue;
      if (band && y + 13 > band.y && y < band.y + band.h) continue;
      ctx!.fillText(ch, x, y);
    }
    ctx!.fillStyle = css('--accent') || '#8e98ff';
    ctx!.fillText('+', cx, cy);
  }

  function fit() {
    const r = stage!.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    dots.width = canvas.width;
    dots.height = canvas.height;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    drawDots(w, h);
    blit();
  }

  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      blit();
    });
  };

  stage.addEventListener('pointermove', (e) => {
    if (still || e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    schedule();
  });
  const clear = () => {
    if (!pointer) return;
    pointer = null;
    blit();
  };
  stage.addEventListener('pointerleave', clear);
  stage.addEventListener('pointercancel', clear);

  let on = '';
  const retarget = () => {
    const next = stage.querySelector('.stage-fig.on .fig-no')?.textContent ?? '';
    if (next === on) return;
    on = next;
    fit();
  };

  new ResizeObserver(() => fit()).observe(stage);
  new MutationObserver(() => fit()).observe(systems, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => fit()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  // which figure is showing changes the caption strip; highlight classes do not
  new MutationObserver(retarget).observe(stage, { attributes: true, attributeFilter: ['class'], subtree: true });

  document.fonts.ready.then(() => fit());
}
