import { useLayoutEffect } from 'react'
export function fadeOpacity(scroll: number) {
  const t = Math.max(0, Math.min(1, (scroll - 14) / 66))
  return t * t * (3 - 2 * t)
}
export function useViewport(space: boolean, route: string) {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.page = space ? 'space' : 'paper'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', getComputedStyle(root).backgroundColor)
    if (space) return
    let frame = 0
    const update = () => {
      frame = 0
      root.style.setProperty('--fade', String(fadeOpacity(scrollY)))
    }
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scroll)
      root.style.removeProperty('--fade')
    }
  }, [space, route])
}
