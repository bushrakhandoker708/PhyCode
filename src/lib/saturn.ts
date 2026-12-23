// One satellite around Saturn, as a point mass. Distances are in Saturn radii unless the name says km.
export const RADIUS_KM = 60268;
export const GM = 37931206; // km³/s²
export const CIRCLE_SPEED = 15.6; // km/s
/** The distance where that speed gives a circle: 2.59 radii, just outside the bright rings, which end at 2.27. */
export const LAUNCH = GM / CIRCLE_SPEED ** 2 / RADIUS_KM;

/** The whole path after a sideways launch at LAUNCH with `speed` in km/s. */
export function launch(speed: number) {
  const k = (speed / CIRCLE_SPEED) ** 2;
  const axis = LAUNCH / (2 - k);
  const other = 2 * axis - LAUNCH; // the far end of the path from the launch point
  return {
    axis,
    other,
    eccentricity: Math.abs(1 - LAUNCH / axis),
    faster: speed >= CIRCLE_SPEED,
    hours: (2 * Math.PI * Math.sqrt((axis * RADIUS_KM) ** 3 / GM)) / 3600,
  };
}

/** Where the satellite is after `turn` of its path, counted from the launch. The launch point is at (0, -LAUNCH). */
export function stateAt(path: ReturnType<typeof launch>, turn: number) {
  const { axis, eccentricity: e, faster } = path;
  // A fast launch starts at the nearest point, a slow one at the farthest.
  const mean = 2 * Math.PI * ((turn + (faster ? 0 : 0.5)) % 1);
  let anomaly = mean;
  for (let i = 0; i < 8; i++) anomaly -= (anomaly - e * Math.sin(anomaly) - mean) / (1 - e * Math.cos(anomaly));
  const side = faster ? 1 : -1;
  const along = axis * (Math.cos(anomaly) - e);
  const across = axis * Math.sqrt(1 - e * e) * Math.sin(anomaly);
  const distance = axis * (1 - e * Math.cos(anomaly));
  return {
    x: side * across,
    y: -side * along,
    distance,
    speed: Math.sqrt((GM / RADIUS_KM) * (2 / distance - 1 / axis)),
  };
}
