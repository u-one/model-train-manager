import { useState, useCallback } from 'react'

interface ImageUploaderProps {
  /** エンティティタイプ */
  entityType: 'owned-vehicle' | 'product'
  /** エンティティID */
  entityId: string
  /** 既存画像URL配列 */
  currentImages?: string[]
  /** 複数選択可否 */
  multiple?: boolean
  /** 最大ファイル数 */
  maxFiles?: number
  /** アップロード完了コールバック */
  onUploadComplete?: (urls: string[]) => void | Promise<void>
  /** 削除コールバック */
  onDelete?: (url: string) => void | Promise<void>
}

export type { ImageUploaderProps }

export function useImageChanges({
  entityType, entityId, currentImages = [], multiple = true, maxFiles = 10, onUploadComplete, onDelete
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploadFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return

    setError(null)
    setUploading(true)

    try {
      const filesToUpload = Array.from(files).slice(0, multiple ? maxFiles - currentImages.length : 1)
      const uploadedUrls: string[] = []

      for (const file of filesToUpload) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('entityType', entityType)
        formData.append('entityId', entityId)

        const response = await fetch('/api/images/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'アップロードに失敗しました')
        }

        const result = await response.json()
        uploadedUrls.push(result.url)
      }

      if (onUploadComplete) {
        await onUploadComplete(uploadedUrls)
      }
    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'アップロードに失敗しました')
    } finally {
      setUploading(false)
    }
  }, [entityType, entityId, multiple, maxFiles, currentImages.length, onUploadComplete])

  const handleDelete = async (url: string) => {
    if (!confirm('この画像を削除しますか？編集をキャンセルしても元に戻りません。')) return

    setError(null)
    try {
      const query = new URLSearchParams({ entityType, entityId })
      const response = await fetch(`/api/images/${encodeURIComponent(url)}?${query.toString()}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('削除に失敗しました')
      }

      if (onDelete) {
        await onDelete(url)
      }
      const result = await response.json()
      if (result.warning) setError(result.warning)
    } catch (err) {
      console.error('Delete error:', err)
      setError(err instanceof Error ? err.message : '削除に失敗しました')
    }
  }

  return { uploading, error, setError, uploadFiles, handleDelete }
}
