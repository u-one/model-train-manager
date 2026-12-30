import { describe, expect, it } from 'vitest'

import {
  buildOrderBy,
  buildUserWhereClause,
  parseOwnedVehicleQuery,
  sortOwnedVehicleRows
} from './owned-vehicles-query'

describe('owned-vehicles-query', () => {
  it('メーカー・検索・タグ条件をANDで組み合わせ、なしカテゴリに独立車両を含める', () => {
    const params = parseOwnedVehicleQuery(new URLSearchParams({
      brand: 'KATO',
      search: 'E233',
      tags: '1,2',
      tag_operator: 'AND',
      no_tags_categories: '通勤型'
    }))

    const where = buildUserWhereClause(7, params)

    expect(where.userId).toBe(7)
    expect(where.AND).toEqual(expect.arrayContaining([
      { OR: expect.arrayContaining([
        { product: { is: { brand: { contains: 'KATO', mode: 'insensitive' } } } },
        { independentVehicle: { is: { brand: { contains: 'KATO', mode: 'insensitive' } } } }
      ]) },
      { product: { is: { productTags: { some: { tagId: 1 } } } } },
      { product: { is: { productTags: { some: { tagId: 2 } } } } },
      { OR: [
        { productId: null },
        { product: { is: { productTags: { none: { tag: { category: '通勤型' } } } } } }
      ] }
    ]))
  })

  it('製品と独立車両をまとめた表示値で全件ソートしてからページを切れる', () => {
    const rows = [
      { id: 8, product: { name: '列車10', brand: 'KATO', productCode: '10-10', type: 'SINGLE' }, independentVehicle: null },
      { id: 3, product: null, independentVehicle: { name: '列車2', brand: 'KATO', productCode: '10-2', vehicleType: '電車' } },
      { id: 2, product: null, independentVehicle: { name: '列車2', brand: 'KATO', productCode: '10-2', vehicleType: '電車' } }
    ]

    const sorted = sortOwnedVehicleRows(rows, 'name', 'asc')

    expect(sorted.map(row => row.id)).toEqual([2, 3, 8])
    expect(sorted.slice(0, 2).map(row => row.id)).toEqual([2, 3])
    expect(sorted.slice(2, 4).map(row => row.id)).toEqual([8])
    expect(buildOrderBy('purchaseDate', 'desc')).toEqual([
      { purchaseDate: { sort: 'desc', nulls: 'last' } },
      { id: 'asc' }
    ])
  })

  it('ページ範囲とenum値を検証する', () => {
    expect(() => parseOwnedVehicleQuery(new URLSearchParams({ page: '0' }))).toThrow()
    expect(() => parseOwnedVehicleQuery(new URLSearchParams({ status: 'INVALID' }))).toThrow()
  })
})

it('品番と分類は降順でも同値のIDを昇順に保つ', () => {
  const rows = [3, 1, 2].map(id => ({
    id, product: null,
    independentVehicle: { name: '', brand: 'KATO', productCode: id === 3 ? '10' : '2', vehicleType: '電車' }
  }))
  for (const key of ['productCode', 'category'] as const) {
    expect(sortOwnedVehicleRows(rows, key, 'desc').map(row => row.id)).toEqual([3, 1, 2])
    expect(sortOwnedVehicleRows(rows, key, 'asc').map(row => row.id)).toEqual([1, 2, 3])
  }
})

it('タグの既定OR・除外・カテゴリなしを本人の検索に併用する', () => {
  const params = parseOwnedVehicleQuery(new URLSearchParams({
    tags: '1, 2', exclude_tags: '3,4', no_tags_categories: ' 路線, ,会社 '
  }))
  expect(buildUserWhereClause(7, params)).toEqual({
    userId: 7,
    AND: [
      { product: { is: { productTags: { some: { tagId: { in: [1, 2] } } } } } },
      { NOT: { product: { is: { productTags: { some: { tagId: { in: [3, 4] } } } } } } },
      ...['路線', '会社'].map(category => ({ OR: [
        { productId: null },
        { product: { is: { productTags: { none: { tag: { category } } } } } }
      ] }))
    ]
  })
})

it('空の検索では本人条件だけを残し、空要素を含むタグID列は拒否する', () => {
  const empty = parseOwnedVehicleQuery(new URLSearchParams('tags=&brand=+&search=+'))
  expect(buildUserWhereClause(2, empty)).toEqual({ userId: 2 })
  expect(() => parseOwnedVehicleQuery(new URLSearchParams('tags=1,,2'))).toThrow()
})

it('表示値がない行は空文字として比較し、DB順の行には手を加えない', () => {
  const rows = [
    { id: 1, product: { name: '列車', brand: 'KATO', productCode: '2', type: 'SINGLE' }, independentVehicle: null },
    { id: 2, product: null, independentVehicle: null }
  ]
  for (const key of ['name', 'productCode', 'category'] as const) {
    expect(sortOwnedVehicleRows(rows, key, 'asc').map(row => row.id)).toEqual([2, 1])
  }
  const sameBrand = [
    rows[0],
    { id: 2, product: null, independentVehicle: { name: '列車', brand: 'KATO', productCode: null, vehicleType: null } }
  ]
  expect(sortOwnedVehicleRows(sameBrand, 'productCode', 'asc').map(row => row.id)).toEqual([2, 1])
  expect(sortOwnedVehicleRows(rows, 'purchaseDate', 'asc')).toBe(rows)
  expect(buildOrderBy('purchaseDate', 'asc')).toEqual([
    { purchaseDate: { sort: 'asc', nulls: 'first' } }, { id: 'asc' }
  ])
})

it('表示値のDB並び順を組み立てる既存関数の戻り値を維持する', () => {
  for (const key of ['name', 'productCode'] as const) {
    expect(buildOrderBy(key, 'desc')).toEqual([
      { product: { [key]: 'desc' } }, { independentVehicle: { [key]: 'desc' } }, { id: 'asc' }
    ])
  }
  expect(buildOrderBy('category', 'asc')).toEqual([
    { product: { type: 'asc' } }, { independentVehicle: { name: 'asc' } }, { id: 'asc' }
  ])
})
