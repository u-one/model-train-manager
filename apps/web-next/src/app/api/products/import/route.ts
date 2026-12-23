import { parseProductCSV } from '@/lib/csv-parser'
import { csvImportHandler } from '@/lib/server/csv-import'
import { importProducts } from '@/lib/server/import-products'

export const maxDuration = 60
export const POST = csvImportHandler('製品', parseProductCSV, importProducts)
