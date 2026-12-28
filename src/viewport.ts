import { useLayoutEffect } from 'react'
export function useViewport(space: boolean) {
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
      root.style.setProperty(
        '--fade',
        String(Math.max(0, Math.min(1, (scrollY - 14) / 66))),
      )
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
  }, [space])
}
