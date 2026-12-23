// The physics of the Escape from Earth mission. Plain JavaScript, so the page and the Python worker use the same file.
// lab/build.cjs copies it into public/mission-worker.js and removes the word "export".
// Units: kilometres, seconds, km/s. mu is G times the planet's mass, in km³/s².

export const PLANETS = {
  earth: { id: "earth", name: "Earth", mu: 398600.4418, radius: 6371, colour: "#5E8FA8" },
  moon: { id: "moon", name: "the Moon", mu: 4902.8, radius: 1737.4, colour: "#B8B2A2" },
  mars: { id: "mars", name: "Mars", mu: 42828.37, radius: 3389.5, colour: "#C47A52" },
  jupiter: { id: "jupiter", name: "Jupiter", mu: 126686534, radius: 69911, colour: "#C9A27A" },
  // A made-up planet with air. Its air slows the rocket, so no short formula gives its escape speed.
  vela: { id: "vela", name: "Vela", mu: 320000, radius: 5000, colour: "#8FA06A", air: { drag: 0.004, height: 60 } },
};

/** The escape speed from the surface of a planet without air: the speed at which the total energy is exactly zero. */
export function escapeSpeed(planet) {
  return Math.sqrt((2 * planet.mu) / planet.radius);
}

/** Energy per kilogram just after launch, in km²/s². Zero or more means the rocket never comes back. */
export function energy(planet, v) {
  // The square root in escapeSpeed is rounded, and its square can land a hair below the threshold. Exactly that speed is zero energy.
  if (Math.abs(v) === escapeSpeed(planet)) return 0;
  return (v * v) / 2 - planet.mu / planet.radius;
}

/**
 * Launch straight up through the air of a planet and follow the rocket in small steps of time.
 * Returns whether it escapes and the heights it passed through.
 */
export function climb(planet, v) {
  const { mu, radius, air } = planet;
  let r = radius;
  let speed = v;
  const dt = 0.05;
  const heights = [0];
  const accel = (r1, s1) => -mu / (r1 * r1) - (air ? air.drag * Math.exp(-(r1 - radius) / air.height) * s1 * Math.abs(s1) : 0);
  for (let i = 0; i < 400000; i++) {
    // Runge–Kutta, fourth order.
    const k1r = speed, k1v = accel(r, speed);
    const k2r = speed + (dt / 2) * k1v, k2v = accel(r + (dt / 2) * k1r, speed + (dt / 2) * k1v);
    const k3r = speed + (dt / 2) * k2v, k3v = accel(r + (dt / 2) * k2r, speed + (dt / 2) * k2v);
    const k4r = speed + dt * k3v, k4v = accel(r + dt * k3r, speed + dt * k3v);
    r += (dt / 6) * (k1r + 2 * k2r + 2 * k3r + k4r);
    speed += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    if (i % 20 === 0) heights.push(r - radius);
    if (speed <= 0) return { escapes: false, heights, top: r - radius };
    // High above the air only gravity is left, so the energy decides the rest.
    if (!air || r - radius > 20 * air.height) {
      const left = (speed * speed) / 2 - mu / r;
      return { escapes: left >= 0, heights, top: left >= 0 ? Infinity : -mu / left - radius };
    }
  }
  return { escapes: false, heights, top: r - radius };
}

/** The question every search asks: does a rocket launched at v km/s escape? */
export function escapes(planet, v) {
  if (!(v >= 0) || !Number.isFinite(v)) return false;
  return planet.air ? climb(planet, v).escapes : energy(planet, v) >= 0;
}

/**
 * The path of a launch at an angle above the ground, for the drawing. Positions are in planet radii,
 * with the planet's centre at (0, 0) and the launch site at (0, 1).
 * The outcome comes from the energy, not from how far the drawing goes.
 * `times` gives the real time in seconds at each point, so a replay can move at the true pace (sped up).
 */
export function flight(planet, v, degrees = 45, far = 7) {
  const unit = Math.sqrt(planet.mu / planet.radius);
  const angle = (degrees * Math.PI) / 180;
  let x = 0, y = 1;
  let vx = (v / unit) * Math.cos(angle), vy = (v / unit) * Math.sin(angle);
  const points = [[x, y]];
  const seconds = planet.radius / unit;
  const times = [0];
  const bound = energy(planet, v) < 0;
  let t = 0;
  for (let i = 0; i < 60000; i++) {
    const r = Math.hypot(x, y);
    const px = x, py = y, pt = t;
    const dt = 0.002 * Math.pow(r, 1.5);
    // Velocity Verlet: half a kick, a drift, half a kick.
    const ax = -x / (r * r * r), ay = -y / (r * r * r);
    vx += (dt / 2) * ax; vy += (dt / 2) * ay;
    x += dt * vx; y += dt * vy;
    const r2 = Math.hypot(x, y);
    vx += (dt / 2) * (-x / (r2 * r2 * r2)); vy += (dt / 2) * (-y / (r2 * r2 * r2));
    t += dt;
    if (r2 < 1 && t > 0.01) {
      // The step went through the ground. Find where it crossed the surface, and when, and end the path there.
      const s = (r - 1) / (r - r2);
      const cx = px + (x - px) * s, cy = py + (y - py) * s, cr = Math.hypot(cx, cy);
      const ct = pt + dt * s;
      if (ct * seconds > times[times.length - 1]) (points.push([cx / cr, cy / cr]), times.push(ct * seconds));
      return { points, times, outcome: "falls", bound, hours: (ct * planet.radius) / unit / 3600 };
    }
    if (r2 > far || i % 4 === 0) (points.push([x, y]), times.push(t * seconds));
    if (r2 > far) return { points, times, outcome: bound ? "returns" : "escapes", bound, hours: (t * planet.radius) / unit / 3600 };
  }
  return { points, times, outcome: bound ? "returns" : "escapes", bound, hours: (t * planet.radius) / unit / 3600 };
}

/** How many tests a search that halves the gap needs to make the gap no wider than epsilon. */
export function halvings(low, high, epsilon) {
  return Math.max(0, Math.ceil(Math.log2((high - low) / epsilon)));
}
