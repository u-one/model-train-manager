import 'server-only'
import { parseProductCSV } from './parser'
import { csvImportHandler } from './handler'
import { importProducts } from './application/import-products'

export const importProductsHandler = csvImportHandler('製品', parseProductCSV, importProducts)
