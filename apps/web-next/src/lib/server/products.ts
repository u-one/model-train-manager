// 従来のサーバー側の呼び出し元との互換性を維持する。
export {
  createProduct, createImportedProduct, updateProduct, linkProductToOwnedVehicle,
  convertIndependentVehiclesToProducts, type IndependentConversionResult, type IndependentConversionSkip
} from '@/features/products/server'
