type Connection = EventTarget & {
  saveData?: boolean
  type?: string
  effectiveType?: string
}
const connection = (navigator as Navigator & { connection?: Connection })
  .connection

// Never open or upgrade the planet database to decide whether to introduce
// the atlas. Existing runtime caches also identify an earlier installation.
export async function returning() {
  const [databases, names] = await Promise.all([
    window.indexedDB?.databases?.().catch(() => []),
    window.caches?.keys().catch(() => []),
  ])
  return (
    databases?.some((d) => d.name === 'little-atlas-planetcraft') ||
    names?.some(
      (n) =>
        n === 'little-atlas-narration-v1' ||
        n === 'little-atlas-field-photos-v1' ||
        n === 'little-atlas-library-v1-' + new URL('./', location.href).href,
    )
  )
}

export function maintain(
  update: (progress: number | undefined, ready: boolean) => void,
) {
  const worker = navigator.serviceWorker
  let timer: number | undefined
  let attempts = 0
  function request() {
    clearTimeout(timer)
    if (document.hidden) return
    if (
      !navigator.onLine ||
      connection?.saveData ||
      connection?.type === 'cellular' ||
      /2g/.test(connection?.effectiveType ?? '')
    ) {
      worker?.controller?.postMessage({ type: 'atlas-defer' })
      update(undefined, false)
      return
    }
    if (!worker) return update(undefined, false)
    if (!worker.controller) return // controllerchange starts the initial check
    worker.controller.postMessage({
      type: 'atlas-prepare',
      script: import.meta.url,
    })
  }
  function resume() {
    attempts = 0
    request()
  }
  function message({ data, source }: MessageEvent) {
    if (source !== worker.controller || data?.type !== 'atlas-progress') return
    clearTimeout(timer)
    if (data.state === 'later') {
      update(undefined, false)
      if (attempts < 3)
        timer = window.setTimeout(request, [15000, 60000, 240000][attempts++])
    } else update(data.progress, data.state === 'ready')
  }
  worker?.addEventListener('message', message)
  worker?.addEventListener('controllerchange', resume)
  connection?.addEventListener('change', resume)
  window.addEventListener('online', resume)
  window.addEventListener('offline', request)
  document.addEventListener('visibilitychange', resume)
  request()
  return () => {
    clearTimeout(timer)
    worker?.removeEventListener('message', message)
    worker?.removeEventListener('controllerchange', resume)
    connection?.removeEventListener('change', resume)
    window.removeEventListener('online', resume)
    window.removeEventListener('offline', request)
    document.removeEventListener('visibilitychange', resume)
  }
}
