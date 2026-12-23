import { parseOwnedVehicleCSV } from '@/lib/csv-parser'
import { csvImportHandler } from '@/lib/server/csv-import'
import { importOwnedVehicles } from '@/lib/server/import-owned-vehicles'

export const maxDuration = 60
export const POST = csvImportHandler('保有車両', parseOwnedVehicleCSV, importOwnedVehicles)
