/// One-line, depth-1 preview of a slice value. It must never throw: values
/// can be proxies, have throwing getters, or be cyclic.

export interface Preview {
  tag: string
  text: string
}

const MAX_TEXT = 48

const clip = (text: string, max = MAX_TEXT) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn()
  } catch {
    return fallback
  }
}

const ctorName = (value: object): string =>
  safe(() => {
    const proto = Object.getPrototypeOf(value) as {
      constructor?: { name?: unknown }
    } | null
    if (proto === null) return 'Object'
    const name = proto.constructor?.name
    return typeof name === 'string' && name ? name : 'Object'
  }, 'Object')

/// The type tag alone, for nested values.
export function typeTag(value: unknown): string {
  if (value === null) return 'null'
  const type = typeof value
  if (type === 'function') return 'function'
  if (type !== 'object') return type
  if (safe(() => Array.isArray(value), false))
    return `Array(${safe(() => (value as unknown[]).length, 0)})`
  const name = ctorName(value as object)
  if (value instanceof Map || value instanceof Set)
    return `${name}(${safe(() => (value as Map<unknown, unknown>).size, 0)})`
  return name
}

const short = (value: unknown): string => {
  if (typeof value === 'string') return JSON.stringify(clip(value, 16))
  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint' ||
    value === null ||
    value === undefined
  )
    return String(value)
  if (typeof value === 'function')
    return `ƒ ${safe(() => (value as { name: string }).name, '') || 'anonymous'}`
  return typeTag(value)
}

export function preview(value: unknown): Preview {
  return safe(
    () => {
      if (value === undefined) return { tag: 'undefined', text: 'undefined' }
      if (value === null) return { tag: 'null', text: 'null' }
      switch (typeof value) {
        case 'string':
          return { tag: 'string', text: JSON.stringify(clip(value, 40)) }
        case 'number':
        case 'boolean':
        case 'bigint':
          return { tag: typeof value, text: String(value) }
        case 'symbol':
          return { tag: 'symbol', text: clip(String(value)) }
        case 'function':
          return { tag: 'function', text: short(value) }
      }
      const tag = typeTag(value)
      if (Array.isArray(value)) {
        const items = safe(() => value.slice(0, 3).map(short), [] as string[])
        const more = value.length > 3 ? ', …' : ''
        return { tag, text: clip(`[${items.join(', ')}${more}]`) }
      }
      if (value instanceof Map || value instanceof Set)
        return { tag, text: tag }
      const keys = safe(() => Object.keys(value as object), [] as string[])
      if (!keys.length) return { tag, text: tag === 'Object' ? '{}' : tag }
      const shown: string[] = []
      for (const key of keys) {
        if (`{ ${[...shown, key].join(', ')}, … }`.length > MAX_TEXT) break
        shown.push(key)
      }
      const more = shown.length < keys.length ? ', …' : ''
      const prefix = tag === 'Object' ? '' : `${tag} `
      return { tag, text: clip(`${prefix}{ ${shown.join(', ')}${more} }`, 64) }
    },
    { tag: 'unknown', text: '‹unreadable›' }
  )
}
