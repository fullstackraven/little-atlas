import { BufferAttribute, BufferGeometry } from 'three'
import { Terrain, count, sea } from './terrain.ts'
import type { World } from './storage.ts'

// Each octa-6 triangle subdivision emits the three corners in order, then
// the center. Rejoin two levels for distant bodies. The editor still supplies
// the exact radius and snow/land tint for each retained vertex.
export function orbitMeshes() {
  const terrain = new Terrain(new Float32Array(count))
  const faces = terrain.mesh.index!
  const samples = new Map<number, number>()
  const indices: number[] = []
  for (let i = 0; i < faces.count; i += 16 * 3) {
    for (let corner = 0; corner < 3; corner++) {
      const id = faces.getX(i + corner * (4 * 3 + 3 + 1))
      if (!samples.has(id)) samples.set(id, samples.size)
      indices.push(samples.get(id)!)
    }
  }
  function build(ocean: boolean) {
    const mesh = new BufferGeometry()
    const positions = new BufferAttribute(new Float32Array(samples.size * 3), 3)
    const tint = new BufferAttribute(new Float32Array(samples.size * 3), 3)
    samples.forEach((i, id) => {
      if (ocean) {
        const p = terrain.points[id]
        const r = 1 + sea
        positions.setXYZ(i, p.x * r, p.y * r, p.z * r)
      } else {
        positions.copyAt(
          i,
          terrain.mesh.getAttribute('position') as BufferAttribute,
          id,
        )
        tint.copyAt(
          i,
          terrain.mesh.getAttribute('color') as BufferAttribute,
          id,
        )
      }
    })
    mesh.setIndex(indices)
    mesh.setAttribute('position', positions)
    if (!ocean) mesh.setAttribute('color', tint)
    mesh.computeVertexNormals()
    return mesh
  }
  let ocean: BufferGeometry | undefined
  return {
    water: build(true),
    closeWater() {
      if (!ocean) {
        ocean = terrain.mesh.clone()
        terrain.points.forEach((p, i) =>
          ocean!.attributes.position.setXYZ(
            i,
            p.x * (1 + sea),
            p.y * (1 + sea),
            p.z * (1 + sea),
          ),
        )
        ocean.computeVertexNormals()
      }
      return ocean
    },
    dispose() {
      this.water.dispose()
      ocean?.dispose()
      terrain.mesh.dispose()
    },
    land(world: World, detailed = false) {
      terrain.heights.set(world.heights)
      terrain.colors(world.colors[3], world.colors[5])
      if (!detailed) return build(false)
      terrain.flush()
      return terrain.mesh.clone()
    },
  }
}
