// HTMLエスケープされた改行を実際の改行に変換
export function convertHtmlBreaks(text: string | null): string | null {
  if (!text) return null
  return text.replace(/<BR\s*\/?>/gi, '\n')
}

export function parseIntegerValue(value: string | null): number | null {
  if (!value) return null
  const normalized = value.replace(/[\s,¥￥円]/g, '')
  if (!/^-?\d+$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isSafeInteger(parsed) ? parsed : null
}
