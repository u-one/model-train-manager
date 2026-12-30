export function optionalText(value?: string) {
  return value?.trim() || null
}

export function optionalInteger(value?: number) {
  return Number.isInteger(value) ? value : null
}
