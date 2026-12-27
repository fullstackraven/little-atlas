import { Camera, Mesh, Raycaster, Vector2, Vector3 } from 'three'
export const rad = Math.PI / 180
export function position(lat: number, lon: number) {
  const r = Math.cos(lat * rad)
  return new Vector3(
    r * Math.sin(lon * rad),
    Math.sin(lat * rad),
    r * Math.cos(lon * rad),
  )
}
export function coordinates(p: Vector3) {
  return {
    lat: Math.atan2(p.y, Math.hypot(p.x, p.z)) / rad,
    lon: Math.atan2(p.x, p.z) / rad,
  }
}
export function pick(
  x: number,
  y: number,
  rect: DOMRect,
  camera: Camera,
  earth: Mesh,
) {
  const ray = new Raycaster()
  camera.updateMatrixWorld()
  earth.updateMatrixWorld()
  ray.setFromCamera(
    new Vector2(
      (2 * (x - rect.left)) / rect.width - 1,
      1 - (2 * (y - rect.top)) / rect.height,
    ),
    camera,
  )
  const hit = ray.intersectObject(earth, false)[0]
  return hit && earth.worldToLocal(hit.point)
}
export function visible(
  local: Vector3,
  mesh: Mesh,
  camera: Camera,
  margin = 0,
) {
  const world = mesh.localToWorld(local.clone())
  const normal = world
    .clone()
    .sub(mesh.getWorldPosition(new Vector3()))
    .normalize()
  const view =
    camera.type === 'OrthographicCamera'
      ? camera.getWorldDirection(new Vector3()).negate()
      : camera.getWorldPosition(new Vector3()).sub(world).normalize()
  return normal.dot(view) > margin
}
export const isTap = (distance: number, pinch: boolean, ms: number) =>
  !pinch && distance < 7 && ms < 320
