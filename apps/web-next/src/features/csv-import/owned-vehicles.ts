import 'server-only'
import { parseOwnedVehicleCSV } from './parser'
import { csvImportHandler } from './handler'
import { importOwnedVehicles } from './application/import-owned-vehicles'

export const importOwnedVehiclesHandler = csvImportHandler('保有車両', parseOwnedVehicleCSV, importOwnedVehicles)
