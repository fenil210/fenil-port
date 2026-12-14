// Each curve is sampled in 3D once. The renderer projects x and depth
// around the vertical axis when the reader turns the drawing.
type Point = [number, number, number];

function integrate(field: (x: number, y: number, z: number) => Point, dt: number, start: Point) {
  const points = [];
  let [x, y, z] = start;
  // Midpoint integration. Skip the transient path into the attractor.
  for (let i = -2000; i < 40000; i++) {
    const [dx, dy, dz] = field(x, y, z);
    const [a, b, c] = field(x + dx * dt / 2, y + dy * dt / 2, z + dz * dt / 2);
    x += a * dt;
    y += b * dt;
    z += c * dt;
    if (i >= 0) points.push(x, y, z);
  }
  return points;
}

function lorenz() {
  return integrate((x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - 8 * z / 3], .006, [1, 1, 1]);
}

function aizawa() {
  return integrate((x, y, z) => [
    (z - .7) * x - 3.5 * y,
    3.5 * x + (z - .7) * y,
    .6 + .95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + .25 * z) + .1 * z * x ** 3,
  ], .012, [.1, 0, 0]);
}

// Draw a family of adjacent closed curves, lifting the pen between them.
function ribbons(curve: (t: number, phase: number) => Point) {
  const points = [];
  for (let i = -36; i <= 36; i++) {
    for (let j = 0; j <= 384; j++) {
      points.push(...curve(Math.PI * 2 * j / 384, i / 36));
    }
    points.push(NaN, NaN, NaN);
  }
  return points;
}

const { cos, sin } = Math;
function trefoil() {
  return ribbons((t, p) => {
    const radius = 2 + .78 * cos(3 * t + p * .65) + .22 * p;
    return [radius * sin(2 * t), sin(3 * t + p * .65), radius * cos(2 * t)];
  });
}

function lissajous() {
  return ribbons((t, p) => [sin(3 * t + .5 * p), sin(5 * t), .8 * cos(2 * t + .25 * p)]);
}

export const curves = [
  { name: 'Lorenz attractor', sample: lorenz, yaw: .85, tilt: -.32, pitch: .4, center: 27.7, span: 69 },
  { name: 'Trefoil knot', sample: trefoil, yaw: .3, tilt: -.2, pitch: .35, center: 0, span: 8 },
  { name: 'Aizawa attractor', sample: aizawa, yaw: -.3, tilt: .35, pitch: .55, center: .68, span: 3.85 },
  { name: 'Lissajous curve', sample: lissajous, yaw: .31, tilt: -.13, pitch: .26, center: 0, span: 3.2 },
];
