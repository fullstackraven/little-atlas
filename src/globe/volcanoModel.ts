import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Vector3,
  Raycaster,
  type Group,
} from 'three'
import { ease } from './journey.ts'
import { cameraDepth } from './zoom.ts'

export const arrival = 7.6,
  eruptionDuration = 10
export function stages(seconds: number) {
  return {
    open: ease((seconds - 1.45) / 1.15),
    approach: ease((seconds - 3.65) / 2.1),
    horizon: ease((seconds - 5.45) / 1.65),
    reveal: ease((seconds - 5.4) / (arrival - 5.4)),
  }
}
export function eruption(seconds: number) {
  return {
    rise: ease(seconds / 3),
    burst: ease((seconds - 2.7) / 0.75) * (1 - ease((seconds - 5) / 2)),
    cloud: ease((seconds - 3.1) / 2.7),
    flow: ease((seconds - 4.3) / 5.7),
  }
}

const { PI, sin, cos } = Math
const turn = 2 * PI
const edge = 0.54
const rim = 0.134
const base = -0.19
const bottom = -0.76
function polar(r: number, a: number, y: number) {
  return new Vector3(r * cos(a), y, r * sin(a))
}
// The same ridged profile meets both section walls and the flowing ribbon.
function height(r: number, a: number) {
  if (r < rim) return 0.405 + 0.115 * (r / rim) ** 2
  const t = (r - rim) / (1 - rim)
  const ridges =
    0.035 * sin(9 * a + 3 * t) +
    0.018 * sin(19 * a - 4 * t) +
    0.012 * cos(33 * a + 6 * t) +
    0.005 * sin(64 * a)
  return (
    base +
    0.71 * (1 - t) ** 1.62 +
    sin(PI * t) * (ridges + 0.013 * sin(r * 23 + 4 * a))
  )
}
function stream(t: number) {
  return PI - 0.37 + 0.088 * sin(t * 10) + 0.04 * sin(t * 22)
}
function branch(t: number) {
  const end = 0.49
  const p = polar(
    end * t,
    edge,
    -0.085 + (height(end, edge) + 0.085) * t + 0.021 * sin(t * turn),
  )
  p.z += 0.033
  return p
}
export function vent(t: number) {
  return new Vector3(
    0.022 * sin(t * 8) - 0.014,
    -0.45 + 0.906 * t,
    0.034 + 0.014 * sin(t * 6),
  )
}

// Batch the patches for each selectable material into one indexed mesh.
class Surface {
  points: number[] = []
  colors: number[] = []
  indices: number[] = []
  patch(
    n: number,
    m: number,
    sample: (u: number, v: number) => [Vector3, string, number?],
  ) {
    const start = this.points.length / 3
    const color = new Color()
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [p, paint, shade = 1] = sample(i / n, j / m)
        this.points.push(p.x, p.y, p.z)
        color.set(paint).multiplyScalar(shade)
        this.colors.push(color.r, color.g, color.b)
        if (i < n && j < m) {
          const k = start + i * (m + 1) + j
          this.indices.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1)
        }
      }
  }
  finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingBox()
    return g
  }
}
const stone = [
  '#774533',
  '#a36348',
  '#8d5945',
  '#c28557',
  '#623831',
  '#99583a',
  '#e09c61',
  '#884534',
  '#bd6845',
  '#693a31',
  '#de9462',
  '#743e36',
  '#b6724c',
  '#6e3e36',
]
function wall(r: number, a: number, i: number) {
  if (i < 5)
    return (
      bottom +
      ((base - bottom) * i) / 4 +
      sin((i * PI) / 4) * (0.029 * sin(6 * r + a) + 0.015 * sin(12 * r + i))
    )
  const u = (i - 4) / (stone.length - 4)
  return (
    base +
    (height(r, a) - base) *
      (u + sin(u * PI) * (0.055 * sin(7 * r + a) + 0.015 * sin(16 * r + i)))
  )
}
export function buildVolcano() {
  const parts = Array.from({ length: 8 }, () => new Surface())
  const [chamber, main, side, bowl, lava, ash, layers, crust] = parts
  const angle = (v: number) => PI - edge + (PI + 2 * edge) * v
  layers.patch(58, 132, (u, v) => {
    const a = angle(v),
      r = rim + u * (1 - rim),
      h = height(r, a)
    const line = h + 0.04 * sin(14 * a + 12 * u) + 0.025 * cos(31 * a)
    return [
      polar(r, a, h),
      line < -0.13
        ? '#73974c'
        : line < -0.064
          ? '#55794a'
          : line < 0.01
            ? '#89804f'
            : line < 0.2
              ? '#926048'
              : line < 0.39
                ? '#805043'
                : '#5a3733',
      0.95 + 0.08 * sin(125 * u + 22 * a),
    ]
  })
  bowl.patch(12, 72, (u, v) => {
    const a = angle(v),
      r = u * rim
    return [
      polar(r, a, height(r, a)),
      u < 0.52 ? '#fd5c1e' : u < 0.84 ? '#522c28' : '#c47547',
    ]
  })
  for (let i = 0; i < stone.length; i++) {
    for (const a of [edge, PI - edge]) {
      const part = i < 4 ? crust : layers
      part.patch(68, 3, (r, v) => {
        const y = wall(r, a, i) * (1 - v) + wall(r, a, i + 1) * v
        return [
          polar(r, a, y),
          stone[i],
          (0.77 + 0.24 * v) * (1 - 0.36 * Math.exp(-10 * r)),
        ]
      })
    }
    if (i < 4)
      crust.patch(100, 4, (u, v) => {
        const a = angle(u),
          y = wall(1, a, i) * (1 - v) + wall(1, a, i + 1) * v
        return [polar(1, a, y), stone[i], 0.7 + 0.2 * v]
      })
  }
  crust.patch(1, 100, (u, v) => [polar(u, angle(v), bottom), '#533631'])
  chamber.patch(30, 60, (u, v) => {
    const a = v * turn,
      b = PI * u,
      q = sin(b) * (1 + 0.1 * sin(4 * a + b) + 0.08 * cos(7 * a))
    const p = new Vector3(
      0.294 * q * cos(a) - 0.035,
      -0.49 + 0.14 * cos(b) + 0.03 * sin(6 * q * cos(a)),
      0.19 * q * sin(a) + 0.05,
    )
    return [
      p,
      cos(b) + 0.12 * sin(7 * a + b) > 0.24 ? '#ffb125' : '#ff5623',
      1 + 0.18 * cos(a * 6),
    ]
  })
  main.patch(44, 20, (t, v) => {
    const a = v * turn,
      r = 0.048 + 0.009 * sin(14 * t)
    return [
      vent(t).add(new Vector3(r * cos(a), 0, r * sin(a))),
      v < 0.31 && v > 0.19 ? '#ffb620' : '#fb491a',
    ]
  })
  side.patch(36, 16, (t, v) => {
    const p = branch(t),
      a = v * turn
    p.z += 0.027 * sin(a)
    p.y += 0.029 * cos(a)
    return [p, v < 0.32 && v > 0.2 ? '#ffcf45' : '#f85418']
  })
  // Cap the exposed outlet and the throat inside the crater.
  side.patch(1, 16, (u, v) => {
    const p = branch(1)
    p.z += u * 0.027 * sin(v * turn)
    p.y += u * 0.029 * cos(v * turn)
    return [p, '#ffad29']
  })
  main.patch(1, 20, (u, v) => {
    const radius = u * (0.048 + 0.009 * sin(14))
    return [
      vent(1).add(
        new Vector3(radius * cos(v * turn), 0, radius * sin(v * turn)),
      ),
      '#ffad29',
    ]
  })
  lava.patch(90, 10, (u, v) => {
    const r = 0.082 + 0.82 * u,
      a = stream(u) + ((v - 0.5) * (0.045 + 0.015 * cos(18 * u))) / r
    return [
      polar(r, a, height(r, a) + 0.009 + 0.009 * sin(v * PI)),
      v < 0.15 || v > 0.85 ? '#aa3324' : v < 0.4 ? '#ffb727' : '#fc5821',
    ]
  })
  // Billows are local to the vent so their whole volume can expand together.
  for (let i = 0; i < 14; i++) {
    const t = i / 13,
      a = 2.4 * i,
      r = 0.032 + 0.08 * t
    ash.patch(10, 16, (u, v) => {
      const b = PI * u,
        w = turn * v,
        q = sin(b) * (1 + 0.08 * sin(4 * w + 3 * b))
      return [
        new Vector3(
          0.24 * t * t + r * (0.87 * cos(a) + 1.28 * q * cos(w)),
          0.032 + 0.343 * t + r * cos(b),
          r * (sin(a) + q * sin(w)),
        ),
        i < 4 ? '#857c79' : i < 9 ? '#aea69f' : '#d6cdbf',
        0.82 + 0.16 * cos(b),
      ]
    })
  }
  return parts.map((p) => p.finish())
}

export const anchors = [
  new Vector3(-0.06, -0.49, 0.24),
  vent(0.62),
  branch(0.62),
  new Vector3(-0.082, 0.498, -0.089),
  polar(0.43, stream(0.42), height(0.43, stream(0.42))),
  new Vector3(0.135, 0.753, 0),
  polar(0.35, PI - edge, -0.02),
  polar(0.64, edge, -0.405),
]
// Every sample only sees the nearest triangle. Allow a near miss on a
// narrow vent to land on it instead of the supporting rock face.
export function probeVolcano(
  root: Group,
  x: number,
  y: number,
  tolerance = 10,
) {
  const ray = new Raycaster()
  const sample = (dx: number, dy: number, narrow = false) => {
    ray.set(new Vector3(x + dx, y + dy, cameraDepth), new Vector3(0, 0, -1))
    // Test the smaller anatomy first on near misses. Most offsets
    // can skip the high-detail mountain and crust altogether.
    const hit = ray.intersectObjects(
      narrow ? root.children.slice(0, 6) : root.children,
      false,
    )[0]
    if (narrow && hit) {
      const cover = ray.intersectObjects(root.children.slice(6), false)[0]
      if (cover && cover.distance < hit.distance) return
    }
    if (!hit) return
    return {
      index: hit.object.userData.part as number,
      point: root.worldToLocal(hit.point),
    }
  }
  const direct = sample(0, 0)
  if (!tolerance || (direct && direct.index < 6)) return direct
  for (const radius of [tolerance * 0.5, tolerance]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8
      const hit = sample(radius * cos(a), radius * sin(a), !!direct)
      if (hit && (!direct || hit.index < 6)) return hit
    }
  }
  return direct
}
