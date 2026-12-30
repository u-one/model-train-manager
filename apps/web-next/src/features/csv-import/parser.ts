import type { ParsedCSVResult, RowResult } from './contracts'
import { productRow } from './parsing/product'
import { ownedVehicleRow } from './parsing/vehicle'

export type { ParsedCSVResult, ProductCSVRow, OwnedVehicleCSVRow } from './contracts'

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

export function parseProductCSV(content: string) {
  // 製品CSVのみ、先頭に列番号の行がある。
  return parseRows(content, 1, 5, productRow)
}

export function parseOwnedVehicleCSV(content: string) {
  return parseRows(content, 0, 15, ownedVehicleRow)
}
