const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' }

/**
 * An icon from icons.json as a file of its own. Payload Manager reads icons.json, but the store loads
 * each icon as a separate, lazy, cacheable image instead of one big file before any payload shows.
 */
export function iconFile(key: string, data: string): { name: string; bytes: Buffer } | undefined {
  const [, type, base64] = /^data:([\w/+.-]+);base64,(.+)$/s.exec(data) ?? []
  const ext = EXT[type]
  if (!ext || !/^[a-f0-9]+$/.test(key)) return
  return { name: `${key}.${ext}`, bytes: Buffer.from(base64, 'base64') }
}
