import { curves } from './curves';

export function initAttractor() {
  const figure = document.querySelector<HTMLElement>('.attractor')!;
  const canvas = figure.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const previous = figure.querySelector<HTMLCanvasElement>('.previous')!;
  const name = figure.querySelector<HTMLElement>('.plot-name')!;
  const readout = figure.querySelector<HTMLElement>('.rotation')!;
  const playback = figure.querySelector<HTMLButtonElement>('.playback')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const samples = new Map<number, number[]>();
  let index = 0;
  let angle = 0;
  let velocity = 0;
  let frame = 0;
  let last = 0;
  let visible = false;
  let playing = !reduced.matches;
  let timer = 0;

  function draw(time: number) {
    frame = 0;
    if (!canvas.clientWidth) return;
    const dt = Math.min(48, time - last);
    last = time;
    if (!reduced.matches && Math.abs(velocity) > .00004) {
      angle += velocity * dt;
      velocity *= Math.exp(-dt / 210);
      requestDraw();
    }
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    const degrees = Math.round(angle * 180 / Math.PI);
    canvas.setAttribute('aria-valuenow', String(degrees));
    readout.textContent = degrees + '°';

    const curve = curves[index];
    if (!samples.has(index)) samples.set(index, curve.sample());
    const points = samples.get(index)!;
    const { width, height } = canvas;
    ctx.resetTransform();
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.rotate(curve.tilt);
    const scale = width / curve.span;
    ctx.scale(scale, scale);
    const sin = Math.sin(angle + curve.yaw);
    const cos = Math.cos(angle + curve.yaw);
    const rise = Math.cos(curve.pitch);
    const depth = Math.sin(curve.pitch);
    ctx.lineWidth = .00094 * curve.span;
    ctx.lineJoin = 'round';
    const r = curve.span * .3;
    const ink = ctx.createLinearGradient(-r, -r / 2, r, r / 2);
    ink.addColorStop(0, '#131316');
    ink.addColorStop(.4, '#201d22');
    ink.addColorStop(.55, '#fc3a0a');
    ink.addColorStop(1, '#ff4400');
    ctx.strokeStyle = ink;
    ctx.globalAlpha = .62;
    ctx.beginPath();
    // Half the samples in motion, full resolution on the settling frame.
    const stride = frame || dragging ? 6 : 3;
    for (let i = 0; i < points.length; i += stride) {
      const x = points[i], y = points[i + 1], z = points[i + 2];
      if (Number.isNaN(x) || (stride === 6 && Number.isNaN(points[i + 3]))) {
        ctx.stroke();
        ctx.beginPath();
        continue;
      }
      const u = x * cos + y * sin;
      const v = (curve.center - z) * rise + (x * sin - y * cos) * depth;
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

  function schedule() {
    clearTimeout(timer);
    if (playing && visible && !document.hidden) timer = window.setTimeout(() => change(1), 9000);
  }

  function play(on: boolean) {
    playing = on;
    playback.classList.toggle('paused', !on);
    playback.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
    name.setAttribute('aria-live', on ? 'off' : 'polite');
    schedule();
  }

  function change(direction: number, animate = true) {
    previous.getAnimations().forEach(animation => animation.cancel());
    const sweep = animate && !reduced.matches;
    if (sweep) {
      previous.width = canvas.width;
      previous.height = canvas.height;
      previous.getContext('2d')!.drawImage(canvas, 0, 0);
    }
    index = (index + direction + curves.length) % curves.length;
    name.textContent = curves[index].name;
    angle = velocity = 0;
    cancelAnimationFrame(frame);
    draw(performance.now());
    if (sweep) {
      previous.animate([
        { opacity: 1, transform: 'translateX(0)' },
        { opacity: 0, transform: 'translateX(' + (-direction * 5) + '%)' },
      ], { duration: 500, easing: 'cubic-bezier(.32,.72,0,1)' });
    }
    schedule();
  }

  figure.querySelectorAll<HTMLButtonElement>('.prev, .next').forEach(button => {
    button.addEventListener('click', e => {
      play(false);
      change(button.classList.contains('next') ? 1 : -1, e.detail !== 0);
    });
  });
  playback.addEventListener('click', () => play(!playing));
  reduced.addEventListener('change', () => play(false));
  document.addEventListener('visibilitychange', schedule);
  play(playing);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * density;
    canvas.height = canvas.clientHeight * density;
    requestDraw();
  }).observe(canvas);

  let dragging = false;
  let start = 0;
  let previousTime = 0;
  let speed = 0;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    play(false);
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    start = e.clientX;
    speed = velocity = 0;
    previousTime = e.timeStamp;
  });
  canvas.addEventListener('pointermove', e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    readout.style.transform = `translate(${e.offsetX + 15}px, ${e.offsetY - 32}px)`;
    const delta = (e.clientX - start) * 5 / canvas.clientWidth;
    angle += delta;
    start = e.clientX;
    speed = delta / Math.max(8, e.timeStamp - previousTime);
    previousTime = e.timeStamp;
    requestDraw();
  });
  canvas.addEventListener('pointerup', e => {
    if (e.timeStamp - previousTime < 80) velocity = Math.max(-.007, Math.min(.007, speed));
  });
  canvas.addEventListener('lostpointercapture', () => {
    dragging = false;
    requestDraw();
  });
  canvas.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    play(false);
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
}
