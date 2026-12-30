export function toggleTag(selected: number[], id: number) {
  return selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id]
}
