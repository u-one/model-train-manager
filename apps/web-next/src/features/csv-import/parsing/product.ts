import type { ProductCSVRow, RowResult } from '../contracts'
import { convertHtmlBreaks, parseIntegerValue } from './cells'

const typeAliases = new Map([
  ['single', '単品'], ['set', 'セット'], ['setsingle', 'セット単品'], ['set単品', 'セット単品']
])

function productType(raw: string) {
  if (!raw) return '単品'
  if (['単品', 'セット', 'セット単品'].includes(raw)) return raw
  return typeAliases.get(raw.replace(/\s+/g, '').toLowerCase())
}

function releaseYear(value: string) {
  const year = Number(value?.match(/\d{4}/)?.[0])
  return year >= 1900 && year <= 2030 ? year : null
}

function productPrice(value: string) {
  const price = parseIntegerValue(value)
  return price !== null && price >= 0 ? price : null
}

export function productRow(row: string[]): RowResult<ProductCSVRow> {
  const [brand, code, parent, rawType, name, excluding, including, release, url, description, tags] = row
  if (!brand) return { error: 'ブランドが空です' }
  const type = productType(rawType)
  return {
    warning: type ? undefined : `不明な種別「${rawType}」を単品に変換しました`,
    value: {
      brand, productCode: code || null, parentCode: parent || null,
      name: name || '<不明>', type: type ?? '単品', releaseYear: releaseYear(release),
      priceExcludingTax: productPrice(excluding), priceIncludingTax: productPrice(including),
      description: convertHtmlBreaks(description), imageUrl: url || null,
      vehicleType: null, company: null, manufacturingYear: null, operationLine: null,
      notes: convertHtmlBreaks(tags)
    }
  }
}
