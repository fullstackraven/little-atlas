import { frameStudio } from './framing'
import { brushOutline } from './brush'
import { rotation } from './rotation'
import { gestures } from './gestures'
import { Terrain, sea, section } from './terrain'
import {
  Sphere,
  Vector3,
  MathUtils,
  Vector2,
  Raycaster,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
  DoubleSide,
  RingGeometry,
  SphereGeometry,
} from 'three'

// A missing quarter exposes two radial faces, like the Earth section.
function shell(inner: number, outer: number) {
  const group = new Group()
  const material = new MeshStandardMaterial({
    roughness: 0.86,
    side: DoubleSide,
  })
  const surface = new Mesh(
    new SphereGeometry(outer, 128, 64, Math.PI / 2, Math.PI * 1.5),
    material,
  )
  const wall = new Mesh(
    new RingGeometry(inner, outer, 128, 1, -Math.PI / 2, Math.PI),
    material,
  )
  const other = wall.clone()
  other.rotation.y = Math.PI
  wall.rotation.y = -Math.PI / 2
  group.add(surface, wall, other)
  // Sweep the crust across the opening. The moving radial face stays
  // tangent to the final meridian of the growing shell.
  function close(t: number) {
    const pos = surface.geometry.attributes.position
    const normal = surface.geometry.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      const angle = Math.PI / 2 + ((1.5 + 0.5 * t) * Math.PI * (i % 129)) / 128
      const y = pos.getY(i),
        r = Math.sqrt(Math.max(0, outer * outer - y * y))
      const x = -Math.cos(angle) * r,
        z = Math.sin(angle) * r
      pos.setXYZ(i, x, y, z)
      normal.setXYZ(i, x / outer, y / outer, z / outer)
    }
    pos.needsUpdate = normal.needsUpdate = true
    other.rotation.y = Math.PI + (t * Math.PI) / 2
  }
  return { group, material, close }
}
export function studio(
  canvas: HTMLCanvasElement,
  guide: HTMLDivElement,
  heights: Float32Array,
  changed: (undo: boolean) => void,
  collapse: () => void,
) {
  let reduced = false
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
  camera.position.z = 8
  const scene = new Scene(),
    planet = new Group()
  const sun = new DirectionalLight(0xfff6e2, 2.15),
    rim = new DirectionalLight(0xb0e9ff, 3)
  sun.position.set(-3, 5, 4)
  rim.position.set(2, 2, -4)
  scene.add(planet, sun, rim, new HemisphereLight(0xfffcfa, 0xc8d5ff, 1.28))
  const core = new Mesh(
    new SphereGeometry(0.24, 80, 48),
    new MeshStandardMaterial(),
  )
  const layers = [shell(0.24, 0.51), shell(0.51, 0.89)]
  const closing = shell(0.89, 1)
  planet.add(closing.group)
  const terrain = new Terrain(heights)
  const land = new Mesh(
    terrain.mesh,
    new MeshStandardMaterial({ vertexColors: true }),
  )
  const water = new Mesh(
    terrain.mesh.clone(),
    new MeshStandardMaterial({ roughness: 0.38 }),
  )
  terrain.points.forEach((p, i) =>
    water.geometry.attributes.position.setXYZ(i, p.x, p.y, p.z),
  )
  water.scale.setScalar(1 + sea)
  water.geometry.computeVertexNormals()
  const walls = new Group()
  planet.add(walls)
  const exterior = planet.quaternion.clone()
  let exteriorZoom = 1
  let inside = false
  function reveal(open: boolean) {
    if (inside === open) return
    inside = open
    syncRotation()
    for (const mesh of [land, water])
      mesh.geometry.setDrawRange(
        0,
        open ? terrain.mesh.index!.count * 0.75 : Infinity,
      )
    walls.visible = open
    if (open) {
      exterior.copy(planet.quaternion)
      exteriorZoom = zoom
      planet.rotation.set(0, 0.68, 0)
      zoom = 1
      walls.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      walls.clear()
      for (const wet of [false, true])
        walls.add(
          new Mesh(
            section(terrain, wet),
            new MeshStandardMaterial({
              side: DoubleSide,
              color: wet ? water.material.color : crust,
            }),
          ),
        )
    } else {
      planet.quaternion.copy(exterior)
      zoom = exteriorZoom
    }
    draw()
  }
  const crust = core.material.color.clone()
  planet.add(water)
  planet.add(core, ...layers.map((l) => l.group), land)
  planet.rotation.y = 0.68
  let frame = 0,
    zoom = 1,
    stage = -1,
    growth = 0,
    previous = 0
  const spin = rotation(draw)
  let lost = false
  function syncRotation() {
    spin.enable(stage === 6 && !inside && !reduced && !document.hidden && !lost)
  }
  function visibility() {
    syncRotation()
    if (lost || document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
    } else draw()
  }
  function pause() {
    lost = true
    visibility()
  }
  function restore() {
    lost = false
    visibility()
  }
  function draw() {
    if (!frame && !document.hidden && !lost)
      frame = requestAnimationFrame(render)
  }
  const ray = new Raycaster()
  const ocean = new Sphere(new Vector3(), 1 + sea)
  const point = new Vector3()
  function hit(p: Vector2) {
    // A new pointer can arrive before a pending resize/rotation frame.
    resize()
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    land.updateWorldMatrix(true, false)
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    ray.setFromCamera(
      new Vector2(
        ((p.x - rect.left) * 2) / rect.width - 1,
        1 - ((p.y - rect.top) * 2) / rect.height,
      ),
      camera,
    )
    const first = ray.intersectObject(land, false)[0]
    const wet = ray.ray.intersectSphere(ocean, point)
    if (wet && (!first || wet.z > first.point.z))
      return planet.worldToLocal(wet.clone()).normalize()
    if (first) return planet.worldToLocal(first.point).normalize()
  }
  const input = gestures(
    canvas,
    planet,
    terrain,
    hit,
    (ratio) => {
      zoom = MathUtils.clamp(zoom * ratio, 0.72, 3.6)
      draw()
    },
    draw,
    changed,
    spin.interact,
    () => {
      if (stage === 6 && !inside) collapse()
    },
    brushOutline(draw, land.material, water.material),
    () => layout,
  )
  const viewport = canvas.parentElement!
  let layout = { x: 0, y: 0, span: 1 }
  function resize() {
    const w = viewport.clientWidth,
      h = viewport.clientHeight
    if (!w || !h) return
    const ratio = Math.min(2, devicePixelRatio)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    )
      renderer.setSize(w, h, false)
    layout = frameStudio(camera, w, h, {
      left: guide.offsetLeft,
      top: guide.offsetTop,
      width: guide.offsetWidth,
      height: guide.offsetHeight,
    })
  }
  function reframe() {
    resize()
    draw()
  }
  function render(now: number) {
    frame = 0
    const angle = spin.step(now)
    if (angle !== undefined) planet.rotateY(angle)
    input.tick()
    terrain.flush()
    const dt = Math.min(0.06, (now - previous) / 1000)
    previous = now
    growth = reduced ? 1 : Math.min(1, growth + dt * 2.4)
    const ease = 1 - (1 - growth) ** 3
    core.scale.setScalar(stage === 0 ? ease : 1)
    layers.forEach(({ group }, i) => {
      group.visible = stage > i && (stage < 3 || growth < 1 || inside)
      group.scale.setScalar(stage === i + 1 ? ease : 1)
    })
    closing.group.visible = stage === 3 && growth < 1
    if (closing.group.visible) closing.close(growth * growth * (3 - 2 * growth))
    land.visible = stage >= 3 && !closing.group.visible
    water.visible = land.visible

    camera.zoom = zoom
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (growth < 1 || angle !== undefined) draw()
  }
  function update(next: number, colors: string[], motionReduced: boolean) {
    reduced = motionReduced
    if (next !== stage)
      growth = next > stage && next <= 3 && (stage >= 0 || next === 0) ? 0 : 1
    stage = next
    syncRotation()
    core.material.color.set(colors[0])
    layers.forEach((l, i) => l.material.color.set(colors[i + 1]))
    crust.set(colors[3])
    closing.material.color.copy(crust)
    water.material.color.set(colors[4])
    terrain.colors(colors[3], colors[5])
    draw()
  }
  const observer = new ResizeObserver(reframe)
  observer.observe(viewport)
  observer.observe(guide)
  resize()
  window.addEventListener('resize', reframe)
  document.addEventListener('visibilitychange', visibility)
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', restore)
  function dispose() {
    input.dispose()
    window.removeEventListener('resize', reframe)
    observer.disconnect()
    spin.enable(false)
    document.removeEventListener('visibilitychange', visibility)
    canvas.removeEventListener('webglcontextlost', pause)
    canvas.removeEventListener('webglcontextrestored', restore)
    cancelAnimationFrame(frame)
    scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    renderer.dispose()
  }
  function preview() {
    const size = Math.min(canvas.width, canvas.height)
    const image = document.createElement('canvas')
    image.width = image.height = 256
    const thumbnail = camera.clone()
    try {
      thumbnail.clearViewOffset()
      thumbnail.zoom =
        Math.min(canvas.clientWidth, canvas.clientHeight) / layout.span
      thumbnail.updateProjectionMatrix()
      terrain.flush()
      renderer.render(scene, thumbnail)
      image
        .getContext('2d')!
        .drawImage(
          canvas,
          (canvas.width - size) / 2,
          (canvas.height - size) / 2,
          size,
          size,
          0,
          0,
          256,
          256,
        )
      return image.toDataURL('image/webp', 0.82)
    } catch {
      return undefined
    } finally {
      draw()
    }
  }
  return { update, dispose, input, preview, reveal }
}
