import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

export function useDetailDelete(path: string, list: string, confirmation?: string) {
  const router = useRouter()
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState<string | null>(null)

  useEffect(() => () => {
    active.current?.abort()
    active.current = null
  }, [path])

  async function remove() {
    if (active.current || !confirmation || !confirm(confirmation)) return
    const controller = new AbortController()
    const { signal } = controller
    active.current = controller
    setPending(path)
    try {
      const response = await fetch('/api' + path, { method: 'DELETE', signal })
      if (signal.aborted) return
      if (response.ok) router.push(list)
      else alert('削除に失敗しました')
    } catch {
      if (!signal.aborted) alert('削除中にエラーが発生しました')
    } finally {
      if (!signal.aborted) {
        active.current = null
        setPending(null)
      }
    }
  }

  return { deleting: pending === path, remove }
}
