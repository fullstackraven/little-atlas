import { advanceCut, sweep } from './cutaway'
import { frameFlight, frameStudio } from './framing'
import { brushOutline } from './brush'
import { rotation } from './rotation'
import { gestures } from './gestures'
import { Terrain, sea, section } from './terrain'
import {
  type Quaternion,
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
// Only the orbital clock advances a flight. The studio supplies its actual
// full-detail planet and measured destination, including manual zoom on exit.
export type Flight = {
  id: string
  inward: boolean
  finish: () => void
  project?: (
    focus: number,
    position: Vector3,
    radius: number,
    orientation: Quaternion,
  ) => void
}

export function studio(
  canvas: HTMLCanvasElement,
  guide: HTMLDivElement,
  heights: Float32Array,
  changed: (undo: boolean) => void,
  collapse: () => void,
  label: HTMLSpanElement,
  announce: (index: number) => void,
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
  const walls = [false, true].map(
    (wet) =>
      new Mesh(
        section(terrain, wet),
        new MeshStandardMaterial({ side: DoubleSide }),
      ),
  )
  planet.add(...walls)
  const cut = sweep(terrain, walls[0].geometry, walls[1].geometry)
  planet.rotation.y = 0.68
  const facing = planet.quaternion.clone()
  const exterior = facing.clone()
  let inside = false,
    progress = 0
  // Reversing midway interpolates from the current orientation. Manual
  // navigation takes over without interrupting the opening itself.
  let turn = 0,
    cutTime = 0
  const startOrientation = planet.quaternion.clone()
  let selected: Vector3 | undefined
  const paints = [
    [walls[0].material, land.material],
    [layers[1].material],
    [layers[0].material],
    [core.material],
  ]
  function emphasize(index: number) {
    paints.forEach((materials, i) =>
      materials.forEach((m) => m.emissive.setHex(i === index ? 0x51472b : 0)),
    )
  }
  function reveal(open: boolean) {
    if (open === inside) return
    inside = open
    cutTime = performance.now()
    if (open && progress === 0) exterior.copy(planet.quaternion)
    startOrientation.copy(planet.quaternion)
    turn = open ? 1 - progress : progress
    if (!open) {
      selected = undefined
      label.hidden = true
      label.textContent = ''
      emphasize(-1)
    }
    syncRotation()
    draw()
  }
  function unfold(dt: number) {
    const next = advanceCut(progress, inside, dt, reduced || stage !== 6)
    if (next !== progress) {
      progress = next
      if (turn)
        planet.quaternion.slerpQuaternions(
          startOrientation,
          inside ? facing : exterior,
          1 - Math.abs(Number(inside) - progress) / turn,
        )
      const moving = progress > 0 && progress < 1
      for (const mesh of [land, water]) {
        mesh.geometry.setDrawRange(
          0,
          progress === 1 ? terrain.mesh.index!.count * 0.75 : Infinity,
        )
        mesh.material.clippingPlanes = moving ? cut.planes : null
        mesh.material.clipIntersection = true
      }
      renderer.localClippingEnabled = moving
      if (progress > 0) cut.move(progress)
      if (moving)
        cut.planes.forEach((plane) =>
          plane.normal.applyQuaternion(planet.quaternion),
        )
      for (const wall of walls) wall.visible = progress > 0
      const offset = (Math.PI / 4) * (1 - progress)
      for (const { group } of layers) {
        group.children[1].rotation.y = -Math.PI / 2 - offset
        group.children[2].rotation.y = Math.PI + offset
      }
      syncRotation()
      draw()
    }
  }
  walls.forEach((w) => (w.visible = false))
  const crust = core.material.color.clone()
  planet.add(water)
  planet.add(core, ...layers.map((l) => l.group), land)
  let frame = 0,
    zoom = 1,
    stage = -1,
    growth = 0,
    previous = 0
  const spin = rotation(draw)
  let lost = false
  let travelling = false
  function syncRotation() {
    spin.enable(
      stage === 6 &&
        !travelling &&
        !inside &&
        !progress &&
        !reduced &&
        !document.hidden &&
        !lost,
    )
  }
  function visibility() {
    cutTime = performance.now()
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
    if (!travelling && !frame && !document.hidden && !lost)
      frame = requestAnimationFrame(render)
  }
  const ray = new Raycaster()
  const ocean = new Sphere(new Vector3(), 1 + sea)
  const point = new Vector3()
  function aim(p: Vector2) {
    // A new pointer can arrive before a pending resize/rotation frame.
    resize()
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (inside) planet.updateWorldMatrix(true, true)
    else land.updateWorldMatrix(true, false)
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    ray.setFromCamera(
      new Vector2(
        ((p.x - rect.left) * 2) / rect.width - 1,
        1 - ((p.y - rect.top) * 2) / rect.height,
      ),
      camera,
    )
    return true
  }
  function hit(p: Vector2) {
    if (!aim(p)) return
    const first = ray.intersectObject(land, false)[0]
    const wet = ray.ray.intersectSphere(ocean, point)
    if (wet && (!first || wet.z > first.point.z))
      return planet.worldToLocal(wet.clone()).normalize()
    if (first) return planet.worldToLocal(first.point).normalize()
  }
  const targets = [
    walls[0],
    land,
    water,
    walls[1],
    layers[1].group,
    layers[0].group,
    core,
  ]
  function select(p: Vector2) {
    if (!inside || progress !== 1 || !aim(p)) return
    const match = ray.intersectObjects(targets, true)[0]
    if (!match) return
    const obj = match.object
    const index =
      obj === core
        ? 3
        : obj.parent === layers[0].group
          ? 2
          : obj.parent === layers[1].group
            ? 1
            : 0
    selected = planet.worldToLocal(match.point)
    emphasize(index)
    collapse()
    announce(index)
    draw()
  }
  function positionLabel(anchor: Vector3) {
    const world = planet.localToWorld(anchor.clone())
    const projected = world.clone().project(camera)
    ray.setFromCamera(new Vector2(projected.x, projected.y), camera)
    const front = ray.intersectObjects(targets, true)[0]
    label.hidden =
      !front ||
      front.point.distanceTo(world) > 0.003 ||
      Math.max(Math.abs(projected.x), Math.abs(projected.y)) > 1
    const x = (projected.x * canvas.clientWidth) / 2
    const limit = Math.max(0, canvas.clientWidth / 2 - 64)
    const center = MathUtils.clamp(x, -limit, limit)
    label.style.setProperty('--dot', x - center + 'px')
    label.style.transform =
      'translate(' +
      center +
      'px,' +
      (-projected.y * canvas.clientHeight) / 2 +
      'px)'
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
      turn = 0
      if (stage === 6) collapse()
    },
    brushOutline(draw, land.material, water.material),
    () => layout,
    select,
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
  function travel(flight: Flight) {
    function begin() {
      travelling = true
      syncRotation()
      cancelAnimationFrame(frame)
      frame = 0
      const end = planet.quaternion.clone()
      terrain.flush()
      land.visible = water.visible = true
      closing.group.visible = false
      layers.forEach((l) => (l.group.visible = false))
      flight.project = (focus, position, radius, orientation) => {
        frameFlight(camera, layout, zoom, position, radius, focus)
        planet.quaternion.slerpQuaternions(orientation, end, focus)
        renderer.render(scene, camera)
        canvas.style.visibility = 'visible'
      }
    }
    if (progress) afterClose = begin
    else begin()
    return () => {
      afterClose = undefined
      flight.project = undefined
      if (!flight.inward || disposed) return
      travelling = false
      canvas.style.removeProperty('visibility')
      syncRotation()
      reframe()
    }
  }
  let afterClose: (() => void) | undefined
  function render(now: number) {
    frame = 0
    const angle = spin.step(now)
    if (angle !== undefined) planet.rotateY(angle)
    input.tick()
    terrain.flush()
    const dt = Math.min(0.06, (now - previous) / 1000)
    previous = now
    // The construction animation caps long frames. Use actual foreground
    // time for the cut so slower devices can still select layers after 720 ms.
    if (progress !== Number(inside)) {
      unfold(Math.max(0, now - cutTime) / 1000)
      cutTime = now
    }
    growth = reduced ? 1 : Math.min(1, growth + dt * 2.4)
    const ease = 1 - (1 - growth) ** 3
    core.scale.setScalar(stage === 0 ? ease : 1)
    layers.forEach(({ group }, i) => {
      group.visible = stage > i && (stage < 3 || growth < 1 || progress > 0)
      group.scale.setScalar(stage === i + 1 ? ease : 1)
    })
    closing.group.visible = stage === 3 && growth < 1
    if (closing.group.visible) closing.close(growth * growth * (3 - 2 * growth))
    land.visible = stage >= 3 && !closing.group.visible
    water.visible = land.visible

    camera.zoom = zoom
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (!progress && afterClose) {
      afterClose()
      afterClose = undefined
    }
    if (selected) positionLabel(selected)
    if (growth < 1 || angle !== undefined) draw()
  }
  function update(next: number, colors: string[], motionReduced: boolean) {
    reduced = motionReduced
    if (next !== stage)
      growth = next > stage && next <= 3 && (stage >= 0 || next === 0) ? 0 : 1
    stage = next
    // Keep shaping must be able to hit the entire surface even before
    // the next display frame.
    if (stage !== 6 && progress) unfold(0)
    syncRotation()
    core.material.color.set(colors[0])
    layers.forEach((l, i) => l.material.color.set(colors[i + 1]))
    crust.set(colors[3])
    closing.material.color.copy(crust)
    water.material.color.set(colors[4])
    walls[0].material.color.copy(crust)
    walls[1].material.color.copy(water.material.color)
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
  let disposed = false
  function dispose() {
    disposed = true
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
  return { update, dispose, input, preview, reveal, reframe, travel }
}
