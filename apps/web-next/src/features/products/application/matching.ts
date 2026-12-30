import { ApiError } from '@/lib/server/api-errors'
import { classifyProductMatch } from '../domain/matching'
import { matchingProducts } from '../infrastructure/matching'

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


export async function findMatchingProduct(brand: string, productCode: string) {
  return requireProductMatch(await matchingProducts(brand, productCode), {
    missing: 'マッチする製品が見つかりません',
    suggestion: '新しい製品として登録するか、メーカー・品番を確認してください',
    ambiguous: '一致する製品が複数あります'
  })
}
