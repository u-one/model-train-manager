import { useState } from 'react'
import { toggleTag } from '../domain/selection'

type EditMode = 'add' | 'replace' | 'remove'

export function useBulkTagEdit(selectedProductIds: number[], onComplete: () => void, onClose: () => void) {
  const [processing, setProcessing] = useState(false)
  const [mode, setMode] = useState<EditMode>('add')
  const [selectedTags, setSelectedTags] = useState<number[]>([])
  const handleTagToggle = (tagId: number) => setSelectedTags(previous => toggleTag(previous, tagId))

  const handleApply = async () => {
    if (processing) return
    if (selectedTags.length === 0) {
      alert('タグを選択してください')
      return
    }

    const confirmMessage =
      mode === 'add'
        ? `${selectedProductIds.length}件の製品に${selectedTags.length}個のタグを追加します。よろしいですか？`
        : mode === 'replace'
        ? `${selectedProductIds.length}件の製品のタグを${selectedTags.length}個のタグで上書きします。既存のタグは削除されます。よろしいですか？`
        : `${selectedProductIds.length}件の製品から${selectedTags.length}個のタグを削除します。よろしいですか？`

    if (!confirm(confirmMessage)) {
      return
    }

    setProcessing(true)
    try {
      const response = await fetch('/api/products/bulk-update-tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productIds: selectedProductIds,
          mode,
          tagIds: selectedTags
        })
      })

      const result = await response.json()

      if (response.ok) {
        const modeLabel = mode === 'add' ? '追加' : mode === 'replace' ? '上書き' : '削除'
        alert(`${result.updatedCount}件の製品のタグを${modeLabel}しました`)
        onComplete()
        onClose()
      } else {
        alert(`エラー: ${result.error}`)
      }
    } catch (error) {
      console.error('Bulk tag update error:', error)
      alert('タグ更新中にエラーが発生しました')
    } finally {
      setProcessing(false)
    }
  }

  return { processing, mode, setMode, selectedTags, setSelectedTags, handleTagToggle, handleApply }
}
