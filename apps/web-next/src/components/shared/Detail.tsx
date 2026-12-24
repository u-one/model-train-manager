'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import ImageGallery from '@/components/ImageGallery'

type DetailProps<T> = {
  path: string
  list: string
  load: (response: Response, signal: AbortSignal) => Promise<T>
  children: (data: T) => ReactNode
}

export function Detail<T>({ path, list, load, children }: DetailProps<T>) {
  const router = useRouter()
  const [data, setData] = useState<T>()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function read() {
      try {
        const response = await fetch('/api' + path, { signal })
        if (signal.aborted) return
        if (!response.ok) {
          router.push(response.status === 401 ? '/auth/signin' : list)
          return
        }
        const result = await load(response, signal)
        if (!signal.aborted) setData(result)
      } catch {
        if (!signal.aborted) router.push(list)
      }
    }
    void read()
    return () => controller.abort()
  }, [path, list, load, router])

  if (!data) return <DetailLoading />
  return <div className="container mx-auto px-4 py-8">{children(data)}</div>
}

export function DetailLoading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto" />
    </div>
  )
}

type ActionsProps = {
  path: string
  list: string
  confirmation?: string
  children?: ReactNode
}

export function DetailActions({ path, list, confirmation, children }: ActionsProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState(false)

  async function remove() {
    if (!confirm(confirmation)) return
    setDeleting(true)
    try {
      const response = await fetch('/api' + path, { method: 'DELETE' })
      if (response.ok) router.push(list)
      else alert('削除に失敗しました')
    } catch {
      alert('削除中にエラーが発生しました')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex space-x-2">
      {children}
      <button onClick={() => router.push(path + '/edit')}
        className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
        編集
      </button>
      {confirmation && (
        <button onClick={remove} disabled={deleting}
          className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed">
          {deleting ? '削除中...' : '削除'}
        </button>
      )}
    </div>
  )
}

export function DetailImages({ images }: { images: string[] }) {
  return images.length ? <ImageGallery images={images} /> : (
    <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
      <span className="text-gray-400">画像なし</span>
    </div>
  )
}

export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">{title}</h2>
      {children}
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  if (children == null || children === '') return null
  return (
    <div>
      <span className="text-gray-600">{label}:</span>
      <span className="ml-2 font-medium">{children}</span>
    </div>
  )
}
