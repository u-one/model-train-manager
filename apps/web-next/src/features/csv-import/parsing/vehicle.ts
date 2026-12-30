import type { OwnedVehicleCSVRow, RowResult } from '../contracts'
import { convertHtmlBreaks, parseIntegerValue } from './cells'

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

export function ownedVehicleRow(row: string[]): RowResult<OwnedVehicleCSVRow> {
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
