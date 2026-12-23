import 'server-only'

type ProductMatch<T> =
  | { status: 'not_found' }
  | { status: 'matched'; product: T }
  | { status: 'ambiguous' }

export function classifyProductMatch<T>(candidates: readonly T[]): ProductMatch<T> {
  if (candidates.length === 0) return { status: 'not_found' }
  if (candidates.length > 1) return { status: 'ambiguous' }
  return { status: 'matched', product: candidates[0] }
}

// 候補は2件あれば曖昧と判定できる。取得項目は呼び出し側で指定する。
export function productMatchQuery(brand: string, productCode: string) {
  return {
    where: {
      brand: { equals: brand, mode: 'insensitive' },
      productCode: { equals: productCode, mode: 'insensitive' }
    },
    take: 2
  } as const
}

// メーカーと品番に区切り文字を含む場合も別の組み合わせと混同しない。
export function productMatchKey(brand: string, productCode: string) {
  return JSON.stringify([brand.toLowerCase(), productCode.toLowerCase()])
}
