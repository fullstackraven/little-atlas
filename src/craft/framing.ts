import { MathUtils, type Vector3, type OrthographicCamera } from 'three'

// The guide is the space between the floating controls. Only its center
// and scale affect the camera. The projection still covers the full canvas.
export function frameStudio(
  camera: OrthographicCamera,
  width: number,
  height: number,
  guide: { left: number; top: number; width: number; height: number },
) {
  const x = guide.left + guide.width / 2
  const y = guide.top + guide.height / 2
  const span = Math.max(1, Math.min(guide.width, guide.height))
  const unit = span * 0.435
  camera.left = -(camera.right = width / (2 * unit))
  camera.bottom = -(camera.top = height / (2 * unit))
  camera.setViewOffset(
    width,
    height,
    width / 2 - x,
    height / 2 - y,
    width,
    height,
  )
  return { x, y, span }
}

// System coordinates are CSS pixels about screen center with positive Y up.
// Reuse the studio frustum so the endpoint is exact even after a manual zoom.
export function frameFlight(
  camera: OrthographicCamera,
  layout: ReturnType<typeof frameStudio>,
  zoom: number,
  position: Vector3,
  radius: number,
  focus: number,
) {
  const { fullWidth: w, fullHeight: h } = camera.view!
  const x = MathUtils.lerp(w / 2 + position.x, layout.x, focus)
  const y = MathUtils.lerp(h / 2 - position.y, layout.y, focus)
  camera.zoom = MathUtils.lerp(
    (radius * (camera.right - camera.left)) / w,
    zoom,
    focus,
  )
  camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h)
}
