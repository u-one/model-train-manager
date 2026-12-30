type ProductMatch<T> =
  | { status: 'not_found' }
  | { status: 'matched'; product: T }
  | { status: 'ambiguous' }

export function classifyProductMatch<T>(candidates: readonly T[]): ProductMatch<T> {
  if (candidates.length === 0) return { status: 'not_found' }
  if (candidates.length > 1) return { status: 'ambiguous' }
  return { status: 'matched', product: candidates[0] }
}

// メーカーと品番に区切り文字を含む場合も別の組み合わせと混同しない。
export function productMatchKey(brand: string, productCode: string) {
  return JSON.stringify([brand.toLowerCase(), productCode.toLowerCase()])
}
