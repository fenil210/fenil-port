// Integrate once in model space. Dragging only changes the projection.
function orbit() {
  let x = 1, y = 1, z = 1;
  const points: number[] = [];
  const dt = 0.006;
  for (let i = -2000; i < 40000; i++) {
    const a = x + dt * 5 * (y - x);
    const b = y + dt / 2 * (x * (28 - z) - y);
    const c = z + dt / 2 * (x * y - 8 * z / 3);
    x += dt * 10 * (b - a);
    y += dt * (a * (28 - c) - b);
    z += dt * (a * b - 8 * c / 3);
    if (i >= 0) points.push(x, y, z - 25);
  }
  return points;
}

export function initAttractor() {
  const canvas = document.querySelector<HTMLCanvasElement>('.attractor canvas')!;
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let points: number[] | undefined;
  const readout = document.querySelector<HTMLElement>('.rotation')!;
  let angle = 0;
  let velocity = 0;
  let frame = 0;
  let last = 0;

  function draw(time: number) {
    frame = 0;
    if (!canvas.clientWidth) return;
    points ??= orbit();
    const dt = Math.min(48, time - last);
    last = time;
    if (!reduced.matches && Math.abs(velocity) > 0.00004) {
      angle += velocity * dt;
      velocity *= Math.exp(-dt / 210);
      frame = requestAnimationFrame(draw);
    }
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    const degrees = Math.round(angle * 180 / Math.PI);
    canvas.setAttribute('aria-valuenow', String(degrees));
    readout.textContent = degrees + '°';
    const {width, height} = canvas;
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width * 0.52, height * 0.544);
    ctx.rotate(-0.32);
    const scale = width / 66;
    ctx.scale(scale, scale);
    const sin = Math.sin(angle + 0.85);
    const cos = Math.cos(angle + 0.85);
    ctx.lineWidth = 0.061;
    ctx.lineJoin = 'round';
    const ink = ctx.createLinearGradient(-19, -10, 21, 14);
    ink.addColorStop(0, '#131316');
    ink.addColorStop(0.4, '#201d22');
    ink.addColorStop(0.55, '#fc3a0a');
    ink.addColorStop(1, '#ff4400');
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    const stride = frame ? 6 : 3;
    for (let i = 0; i < points.length; i += stride) {
      const x = points[i], y = points[i+1], z = points[i+2];
      const u = x * cos + y * sin;
      const v = -z * 0.85 + (x * sin - y * cos) * 0.36;
      ctx.lineTo(u, v);
      if (i && i % 6000 === 0) {
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(u, v);
      }
    }
    ctx.stroke();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * density;
    canvas.height = canvas.clientHeight * density;
    requestDraw();
  }).observe(canvas);

  let start = 0;
  let previous = 0;
  let speed = 0;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start = e.clientX;
    speed = 0;
    previous = e.timeStamp;
    velocity = 0;
  });
  canvas.addEventListener('pointermove', e => {
    readout.style.transform = `translate(${e.offsetX + 15}px, ${e.offsetY - 32}px)`;
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    const delta = (e.clientX - start) * 5 / canvas.clientWidth;
    angle += delta;
    start = e.clientX;
    velocity = 0;
    requestDraw();
    speed = delta / Math.max(8, e.timeStamp - previous);
    previous = e.timeStamp;
  });
  canvas.addEventListener('pointerup', e => {
    if (e.timeStamp - previous < 80) velocity = Math.max(-0.007, Math.min(0.007, speed));
    requestDraw();
  });
  canvas.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    velocity = 0;
    if (e.key === 'Home') angle = -Math.PI;
    else if (e.key === 'End') angle = Math.PI;
    else angle += (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1) * Math.PI / 18;
    requestDraw();
  });
  canvas.addEventListener('dblclick', () => {
    angle = velocity = 0;
    requestDraw();
  });
  for (const button of document.querySelectorAll<HTMLButtonElement>('.switch-plot')) {
    button.addEventListener('click', () => {
      const race = button.getAttribute('aria-controls') === 'fig-1';
      document.querySelector('.hero-grid')!.classList.toggle('show-race', race);
      document.querySelector<HTMLButtonElement>(race ? '.race .switch-plot' : '.attractor .switch-plot')!.focus({preventScroll:true});
    });
  }
}
