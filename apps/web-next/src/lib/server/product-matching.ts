import 'server-only'
import { ApiError } from './api-errors'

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

// 照合APIと通常登録はいずれも一意の製品が必須。エラーの文言は入口ごとに維持する。
export function requireProductMatch<T>(candidates: readonly T[], errors: {
  missing: string
  ambiguous: string
  suggestion?: string
}): T {
  const match = classifyProductMatch(candidates)
  if (match.status === 'not_found') {
    const details = errors.suggestion ? { suggestion: errors.suggestion } : undefined
    throw new ApiError(errors.missing, 404, 'NOT_FOUND', details)
  }
  if (match.status === 'ambiguous') throw new ApiError(errors.ambiguous, 409, 'CONFLICT')
  return match.product
}
