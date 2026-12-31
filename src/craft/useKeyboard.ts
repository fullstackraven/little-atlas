import { useLayoutEffect, type RefObject } from 'react'

// Keep the fixed scene on the layout viewport. Only inset the controls
// into the visible region when Safari pans or resizes it for text entry.
export function useKeyboard(
  target: RefObject<HTMLElement | null>,
  active: boolean,
  scene?: RefObject<{ reframe(): void } | null>,
) {
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    const el = target.current
    if (!active || !viewport || !el) return
    let frame = 0
    let previousTop = 0
    const fit = () => {
      frame = 0
      if (viewport.scale !== 1) return
      const top = Math.max(0, viewport.offsetTop)
      const bottom = Math.max(
        0,
        document.documentElement.clientHeight - viewport.height - top,
      )
      el.toggleAttribute('data-inset', Math.round(top + bottom) > 0)
      el.style.setProperty('--view-top', top + 'px')
      el.style.setProperty('--view-bottom', bottom + 'px')
      // A pan alone moves the framing guide without firing ResizeObserver.
      if (top !== previousTop) scene?.current?.reframe()
      previousTop = top
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit)
    }
    fit()
    viewport.addEventListener('resize', schedule)
    viewport.addEventListener('scroll', schedule)
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', schedule)
      viewport.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      el.removeAttribute('data-inset')
      el.style.removeProperty('--view-top')
      el.style.removeProperty('--view-bottom')
    }
  }, [active, target, scene])
}
