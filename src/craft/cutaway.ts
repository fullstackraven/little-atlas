import { Plane, Vector3, type BufferGeometry } from 'three'
import { sea, type Terrain } from './terrain.ts'

// Use the same 720 ms linear sweep as Inside Our Earth, with Planetcraft's
// quarter-sphere opening. A direction change simply retraces the same arc.
export function advanceCut(
  progress: number,
  open: boolean,
  dt: number,
  reduced: boolean,
) {
  if (reduced) return Number(open)
  return Math.max(0, Math.min(1, progress + (open ? dt : -dt) / 0.72))
}

// Keep the existing section strips, including their precise final edges.
// During the sweep sample the displaced triangles along each moving plane.
export function sweep(
  terrain: Terrain,
  rock: BufferGeometry,
  water: BufferGeometry,
) {
  const index = terrain.mesh.index!
  const positions = terrain.mesh.attributes.position
  const strip = rock.attributes.position,
    wet = water.attributes.position
  const rows = strip.count / 4
  const mantleRadius = new Vector3().fromBufferAttribute(strip, 0).length()
  const samples = Array.from({ length: rows }, (_, i) =>
    new Vector3().fromBufferAttribute(strip, i * 2).normalize(),
  )
  const distances = new Float32Array(terrain.points.length)
  const a = new Vector3(),
    b = new Vector3(),
    p = new Vector3()
  const radius = new Float32Array(rows)
  function latitudeRow(v: Vector3) {
    return (Math.asin(v.y / v.length()) / Math.PI + 0.5) * (rows - 1)
  }
  function face(side: number, angle: number, plane: Plane) {
    const x = -Math.sin(angle),
      z = angle === Math.PI / 2 ? 0 : Math.cos(angle)
    plane.normal.set(z, 0, -x)
    if (!side) plane.normal.negate()
    // Intersect only the last quadrant. Each triangle contributes a short
    // segment spanning zero or more of the strip's latitude samples.
    for (let i = 0; i < distances.length; i++)
      distances[i] =
        positions.getX(i) * plane.normal.x + positions.getZ(i) * plane.normal.z
    for (let i = index.count * 0.75; i < index.count; i += 3) {
      let first = true
      for (let j = 0; j < 3; j++) {
        const u = index.getX(i + j),
          v = index.getX(i + ((j + 1) % 3))
        const du = distances[u],
          dv = distances[v]
        if ((du < 0 && dv < 0) || (du >= 0 && dv >= 0)) continue
        const q = first ? a : b
        q.fromBufferAttribute(positions, u).lerp(
          p.fromBufferAttribute(positions, v),
          du / (du - dv),
        )
        if (first) {
          first = false
          continue
        }
        const start = latitudeRow(a),
          end = latitudeRow(b)
        // Include endpoints that round onto the plane at full opening.
        for (
          let k = Math.ceil(Math.min(start, end) - 1e-6);
          k <= Math.max(start, end) + 1e-6;
          k++
        ) {
          const sample = samples[k]
          const r = Math.hypot(sample.x, sample.z)
          const da = a.y * r - (a.x * x + a.z * z) * sample.y
          const db = b.y * r - (b.x * x + b.z * z) * sample.y
          radius[k] = p
            .copy(a)
            .lerp(b, da === db ? 0 : Math.max(0, Math.min(1, da / (da - db))))
            .length()
        }
        break
      }
    }
    samples.forEach((sample, i) => {
      const h = Math.hypot(sample.x, sample.z)
      p.set(x * h, sample.y, z * h)
      const k = 2 * (side * rows + i),
        r = radius[i]
      strip.setXYZ(
        k,
        p.x * mantleRadius,
        p.y * mantleRadius,
        p.z * mantleRadius,
      )
      strip.setXYZ(k + 1, p.x * r, p.y * r, p.z * r)
      wet.setXYZ(k, p.x * r, p.y * r, p.z * r)
      const top = Math.max(r, 1 + sea)
      wet.setXYZ(k + 1, p.x * top, p.y * top, p.z * top)
    })
  }
  const planes = [new Plane(), new Plane()]
  return {
    planes,
    move(progress: number) {
      const half = Math.PI / 4
      face(0, half * (1 + progress), planes[0])
      face(1, half * (1 - progress), planes[1])
      strip.needsUpdate = wet.needsUpdate = true
      for (const g of [rock, water]) {
        g.computeVertexNormals()
        g.computeBoundingSphere()
      }
    },
  }
}
