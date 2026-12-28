import {
  RepeatWrapping,
  BufferGeometry,
  Float32BufferAttribute,
  BufferAttribute,
  Mesh,
  Raycaster,
  RGFormat,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
  Vector3,
} from 'three'
import { resolveStyle, styleFor, type Style, type StyleId } from './styles'
import { coordinates } from './math'

type Surface = { style: Style; geometry: BufferGeometry; map: Texture | null }
type EarthMesh = Mesh<BufferGeometry, ShaderMaterial>
const root = import.meta.env.BASE_URL + 'styles/'

async function sculpt(shape: Style['shape']) {
  const faceted = shape === 'facets'
  const response = await fetch(root + (faceted ? 'facets.bin' : 'heights.bin'))
  const data = await response.arrayBuffer()
  if (
    !response.ok ||
    (faceted
      ? !data.byteLength || data.byteLength % 18
      : data.byteLength !== 720 * 360)
  )
    throw Error('Elevation unavailable')
  const heights = new Uint8Array(data)
  const geometry = faceted
    ? new BufferGeometry()
    : new SphereGeometry(1, 384, 192).rotateY(-Math.PI / 2)
  if (faceted) {
    const xyz = Float32Array.from(new Int16Array(data), (v) => v / 28000)
    geometry.setAttribute('position', new BufferAttribute(xyz, 3))
    geometry.setAttribute(
      'uv',
      new BufferAttribute(new Float32Array((xyz.length / 3) * 2), 2),
    )
  }
  const { position, uv } = geometry.attributes
  const point = new Vector3()
  const sample = (x: number, y: number) =>
    heights[Math.min(359, Math.max(0, y)) * 720 + ((x + 720) % 720)] / 2000 -
    0.015
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const { lat, lon } = coordinates(point)
    if (faceted) {
      uv.setXY(i, (lon + 180) / 360, (lat + 90) / 180)
      continue
    }
    const x = (lon + 180) * 2 - 0.5,
      y = (90 - lat) * 2 - 0.5
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b
    const height =
      (1 - v) * ((1 - u) * sample(a, b) + u * sample(a + 1, b)) +
      v * ((1 - u) * sample(a, b + 1) + u * sample(a + 1, b + 1))
    point.multiplyScalar(1 + height)
    position.setXYZ(i, point.x, point.y, point.z)
  }
  if (faceted) {
    // Every face owns three vertices. Unwrap triangles straddling the date line.
    const centers = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i += 3) {
      const indices = [i, i + 1, i + 2]
      const values = indices.map((j) => uv.getX(j))
      if (Math.max(...values) - Math.min(...values) > 0.5)
        for (const j of indices)
          if (uv.getX(j) < 0.5) uv.setX(j, uv.getX(j) + 1)
      const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3
      const v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3
      for (const j of indices) {
        centers[j * 2] = u
        centers[j * 2 + 1] = v
      }
    }
    geometry.setAttribute('centerUV', new Float32BufferAttribute(centers, 2))
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

export let polygons: DataView | undefined
async function load(style: Style, sphere: BufferGeometry): Promise<Surface> {
  if (!style.texture) return { style, map: null, geometry: sphere }
  const map = await new TextureLoader().loadAsync(root + style.texture)
  map.wrapS = RepeatWrapping
  if (style.id === 'night') map.format = RGFormat
  try {
    if (style.id === 'countries' && !polygons) {
      const response = await fetch(root + 'polygons.bin')
      if (!response.ok) throw Error('Country boundaries unavailable')
      polygons = new DataView(await response.arrayBuffer())
    }
    const geometry =
      style.shape === 'sphere' ? sphere : await sculpt(style.shape)
    return { style, map, geometry }
  } catch (error) {
    map.dispose()
    throw error
  }
}

// Own only the extra resources for the displayed style and a brief crossfade.
export class Appearance {
  private version = 0
  private sphere: BufferGeometry
  private current: Surface
  private previous?: Surface
  private progress = 1
  private distances = new WeakMap<Vector3, number>()
  constructor(sphere: BufferGeometry) {
    this.sphere = sphere
    this.current = { style: styleFor('basic'), map: null, geometry: sphere }
  }
  get political() {
    return this.current.style.id === 'countries'
  }
  private release = (surface?: Surface) => {
    surface?.map?.dispose()
    if (surface && surface.geometry !== this.sphere) surface.geometry.dispose()
  }
  async switchTo(
    id: StyleId,
    redraw: () => void,
    failed: (id: StyleId) => void,
  ) {
    const version = ++this.version
    if (this.current.style.id === id) return
    const result = await resolveStyle(
      id,
      (style) => load(style, this.sphere),
      () => this.version === version,
      this.release,
    )
    if (result.status === 'failed') failed(this.current.style.id)
    if (result.status !== 'ready') return
    this.release(this.previous)
    this.previous = this.current
    this.current = result.asset
    this.progress = 0
    this.distances = new WeakMap()
    redraw()
  }
  update(mesh: EarthMesh, dt: number, reduced: boolean) {
    const u = mesh.material.uniforms
    mesh.geometry = this.current.geometry
    this.progress = reduced ? 1 : Math.min(1, this.progress + dt / 0.22)
    if (this.progress === 1 && this.previous) {
      this.release(this.previous)
      this.previous = undefined
    }
    u.kind.value = this.current.style.shader
    u.atlas.value = this.current.map ?? u.baseMap.value
    u.oldKind.value = this.previous?.style.shader ?? u.kind.value
    u.oldAtlas.value = this.previous?.map ?? u.baseMap.value
    u.blend.value = this.progress
    return this.progress < 1
  }
  // Project each anchor onto the displayed mesh once, not during every rotation.
  distance(point: Vector3, mesh: EarthMesh) {
    if (this.current.geometry === this.sphere) return 1
    const cached = this.distances.get(point)
    if (cached !== undefined) return cached
    const direction = point.clone().applyQuaternion(mesh.quaternion)
    const ray = new Raycaster(
      mesh.position.clone().addScaledVector(direction, 2 * mesh.scale.x),
      direction.negate(),
    )
    const hit = ray.intersectObject(mesh, false)[0]
    const radius = hit ? 2 - hit.distance / mesh.scale.x : 1
    this.distances.set(point, radius)
    return radius
  }
  dispose() {
    this.version++
    this.release(this.previous)
    this.release(this.current)
  }
}
