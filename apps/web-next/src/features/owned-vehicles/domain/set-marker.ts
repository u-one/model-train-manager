// 旧データは親IDの代わりに構成車両の備考でセットを識別する。
export function setMarker(name: string, managementId: string) {
  return `セット「${name}」(管理ID: ${managementId})`
}
