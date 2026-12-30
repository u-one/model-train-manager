// 認可と保存先で同じ区切りを使い、後段での再デコードを不要にする。
export function decodeStorageKey(value: string): string | null {
  try {
    const parts = value.split('/').map(decodeURIComponent)
    if (parts.some(invalidSegment)) return null
    return parts.join('/')
  } catch {
    return null
  }
}

function invalidSegment(part: string) {
  return !part || /[/\\:%?#]/.test(part) || /[. ]$/.test(part) ||
    Array.from(part).some(char => char.charCodeAt(0) < 32)
}
