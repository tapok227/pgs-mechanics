export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Убирает -0 и численный шум порядка 1e-12 */
export function roundClean(v: number, digits = 4): number {
  if (!Number.isFinite(v)) return v;
  const eps = 1e-11;
  if (Math.abs(v) < eps) return 0;
  const factor = Math.pow(10, digits);
  const rounded = Math.round(v * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function norm(a: Vec3): number {
  return Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
}

export function normalize(a: Vec3): Vec3 {
  const n = norm(a);
  if (n < 1e-12) return { x: 0, y: 0, z: 0 };
  return { x: a.x / n, y: a.y / n, z: a.z / n };
}

export function angleDeg(a: Vec3, b: Vec3): number {
  const denom = norm(a) * norm(b);
  if (denom < 1e-12) return 0;
  const cosVal = Math.max(-1, Math.min(1, dot(a, b) / denom));
  return roundClean(radToDeg(Math.acos(cosVal)), 3);
}

export interface DirectionCosines {
  cosAlpha: number;
  cosBeta: number;
  cosGamma: number;
  alphaDeg: number;
  betaDeg: number;
  gammaDeg: number;
}

export function directionCosines(v: Vec3): DirectionCosines {
  const r = norm(v);
  if (r < 1e-12) {
    return {
      cosAlpha: 0,
      cosBeta: 0,
      cosGamma: 0,
      alphaDeg: 0,
      betaDeg: 0,
      gammaDeg: 0,
    };
  }
  const cosAlpha = Math.max(-1, Math.min(1, v.x / r));
  const cosBeta = Math.max(-1, Math.min(1, v.y / r));
  const cosGamma = Math.max(-1, Math.min(1, v.z / r));
  return {
    cosAlpha: roundClean(cosAlpha, 4),
    cosBeta: roundClean(cosBeta, 4),
    cosGamma: roundClean(cosGamma, 4),
    alphaDeg: roundClean(radToDeg(Math.acos(cosAlpha)), 2),
    betaDeg: roundClean(radToDeg(Math.acos(cosBeta)), 2),
    gammaDeg: roundClean(radToDeg(Math.acos(cosGamma)), 2),
  };
}
