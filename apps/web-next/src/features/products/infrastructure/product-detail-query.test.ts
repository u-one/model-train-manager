import type { Session } from 'next-auth'
import { expect, it } from 'vitest'
import { buildProductDetailInclude, relatedProductInclude } from './product-detail-query'

function session(id: string): Session {
  return { user: { id, email: 'viewer@example.com' }, expires: '2030-01-01' }
}

it.each([
  [session('42'), { userId: 42 }],
  [null, { id: { in: [] } }],
  [session('42x'), { id: { in: [] } }],
  [session('0'), { id: { in: [] } }]
] as const)('製品の保有一覧と関連製品の保有数に同じ本人条件を指定する %#', (viewer, where) => {
  expect(buildProductDetailInclude(viewer).ownedVehicles).toEqual({ where })
  expect(relatedProductInclude(viewer)._count.select.ownedVehicles).toEqual({ where })
})
