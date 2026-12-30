// 従来のサーバー側の呼び出し元との互換性を維持する。
export {
  linkProductToOwnedVehicle,
  convertIndependentVehiclesToProducts, type IndependentConversionResult, type IndependentConversionSkip
} from '@/features/owned-vehicles/links'
export { registerProduct as createProduct } from '@/features/owned-vehicles/register-product'
export { createImportedProduct, updateProduct } from '@/features/products/server'
