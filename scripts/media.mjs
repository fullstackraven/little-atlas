// Native players can probe just two bytes. Slice only a complete response.
// Ignore unsupported multi-range headers and return the full representation.
export async function audioResponse(response, range) {
  if (response.status !== 200) return response
  const bytes = await response.arrayBuffer()
  const size = bytes.byteLength
  const headers = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' }
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range || '')
  if (!match || (!match[1] && !match[2]))
    return new Response(bytes, {
      headers: { ...headers, 'Content-Length': String(size) },
    })
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]))
  const end =
    match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: {
        ...headers,
        'Content-Range': 'bytes */' + size,
        'Content-Length': '0',
      },
    })
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      ...headers,
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Length': String(end - start + 1),
    },
  })
}

export async function verified(response, asset) {
  if (response?.status !== 200 || response.headers.has('content-range'))
    return false
  const buffer = await response.arrayBuffer()
  if (buffer.byteLength !== asset.bytes) return false
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return btoa(String.fromCharCode(...new Uint8Array(digest))) === asset.digest
}
