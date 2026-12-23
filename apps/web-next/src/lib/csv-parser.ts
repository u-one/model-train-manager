import type { StorageCondition, VehicleStatus } from "@prisma/client"

export interface ParsedCSVResult<T> {
  data: T[]
  errors: string[]
  skippedRows: number[]
  warnings?: string[]
}

export interface ProductCSVRow {
  brand: string
  productCode: string | null
  parentCode: string | null  // 親品番（セット単品用）
  name: string
  type: string // '単品' | 'セット' | 'セット単品'
  releaseYear: number | null
  priceExcludingTax: number | null
  priceIncludingTax: number | null
  description: string | null
  imageUrl: string | null
  vehicleType: string | null
  company: string | null
  manufacturingYear: string | null
  operationLine: string | null
  notes: string | null
}

export interface OwnedVehicleCSVRow {
  managementId: string
  productBrand: string | null
  productCode: string | null
  productName: string | null
  independentName: string | null
  independentBrand: string | null
  independentVehicleType: string | null
  currentStatus: VehicleStatus
  storageCondition: StorageCondition
  purchaseDate: string | null
  purchasePriceIncludingTax: number | null
  notes: string | null
}

// HTMLエスケープされた改行を実際の改行に変換
function convertHtmlBreaks(text: string | null): string | null {
  if (!text) return null
  return text.replace(/<BR\s*\/?>/gi, '\n')
}

function parseIntegerValue(value: string | null): number | null {
  if (!value) return null
  const normalized = value.replace(/[\s,¥￥円]/g, '')
  if (!/^-?\d+$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export function isCSVFile(file: File) {
  return file.type === 'text/csv' || file.name.toLowerCase().endsWith('.csv')
}

export function parseCSV(csvContent: string): string[][] {
  return csvContent.split('\n').filter(line => line.trim()).map(parseLine)
}

function parseLine(line: string): string[] {
  const row: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const nextChar = line[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      row.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  row.push(current.trim())
  return row
}

type RowResult<T> = { value: T; warning?: string } | { error: string }

function parseRows<T>(
  content: string, headerIndex: number, minColumns: number,
  convert: (cells: string[]) => RowResult<T>
): ParsedCSVResult<T> {
  const rows = parseCSV(content)
  const result: ParsedCSVResult<T> = { data: [], errors: [], skippedRows: [] }
  if (rows.length < 2) {
    result.errors.push(rows.length ? 'ヘッダー行が見つかりません' : 'CSVファイルが空です')
    return result
  }
  const columns = rows[headerIndex].length
  if (columns < minColumns) {
    result.errors.push(`最低限必要な列数が不足しています。期待値: ${minColumns}列以上, 実際: ${columns}列`)
    return result
  }

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i]
    if (!row.some(Boolean)) continue
    const parsed = row.length < minColumns ? { error: '必要な列数が不足しています' } : convert(row)
    if ('error' in parsed) {
      result.skippedRows.push(i + 1)
      result.errors.push(`行 ${i + 1}: ${parsed.error}`)
      continue
    }
    if (parsed.warning) {
      result.warnings ??= []
      result.warnings.push(`行 ${i + 1}: ${parsed.warning}`)
    }
    result.data.push(parsed.value)
  }
  return result
}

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

function productRow(row: string[]): RowResult<ProductCSVRow> {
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

function purchaseDate(value: string) {
  const match = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/)
  if (!match) return null
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date.toISOString().slice(0, 10)
}

function vehicleNotes(row: string[]) {
  const store = row[12] ? `入手場所: ${row[12]}` : null
  return convertHtmlBreaks([row[16], row[18], store].filter(Boolean).join(', '))
}

function ownedVehicleRow(row: string[]): RowResult<OwnedVehicleCSVRow> {
  const date = row[13] ? purchaseDate(row[13]) : null
  if (row[13] && !date) return { error: `購入日「${row[13]}」が有効な日付ではありません` }
  const name = `${row[1]} ${row[2]}`.trim() || '<不明>'
  return { value: {
    managementId: row[14],
    productBrand: row[7] || null, productCode: row[8] || null, productName: name,
    independentName: name, independentBrand: row[7] || '<不明>', independentVehicleType: row[6] || null,
    currentStatus: 'NORMAL',
    storageCondition: ['ケースなし', 'なし'].includes(row[17]) ? 'WITHOUT_CASE' : 'WITH_CASE',
    purchaseDate: date, purchasePriceIncludingTax: parseIntegerValue(row[11]),
    notes: vehicleNotes(row)
  } }
}

export function parseProductCSV(content: string) {
  // 製品CSVのみ、先頭に列番号の行がある。
  return parseRows(content, 1, 5, productRow)
}

export function parseOwnedVehicleCSV(content: string) {
  return parseRows(content, 0, 15, ownedVehicleRow)
}
