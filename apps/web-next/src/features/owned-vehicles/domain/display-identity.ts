interface DisplayVehicle {
  product?: { name: string; brand: string; productCode: string | null } | null
  independentVehicle?: { name: string; brand: string | null } | null
}

export function vehicleIdentity({ product, independentVehicle }: DisplayVehicle, fallbackBrand = '不明', fallbackName = '名称未設定') {
  const { name, brand, productCode } = product ?? {}
  return {
    vehicleName: name || independentVehicle?.name || fallbackName,
    brand: brand || independentVehicle?.brand || fallbackBrand,
    productCode
  }
}
