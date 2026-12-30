import { useRef, useState } from 'react'
import { isCSVFile } from '../parser'
import { uploadCSV, uploadVehicleChunks, type Progress, type UploadResponse } from '../upload'

export interface CSVImportProps {
  title: string
  endpoint: string
  onSuccess?: () => void
  enableChunkedUpload?: boolean  // チャンクアップロード有効化フラグ
  chunkSize?: number             // チャンクサイズ（デフォルト30）
}

export function useCSVImport({ endpoint, onSuccess, enableChunkedUpload, chunkSize = 30 }: CSVImportProps) {
  const [selection, setSelection] = useState<{ file: File; content: string }>()
  const [response, setResponse] = useState<UploadResponse>()
  const [importing, setImporting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<Progress | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    setSelection(undefined)
    setResponse(undefined)
    if (!file) return
    if (!isCSVFile(file)) {
      setResponse({ error: 'CSVファイルを選択してください' })
      return
    }
    const isCurrent = () => input.current?.files?.[0] === file
    try {
      const content = await file.text()
      if (isCurrent()) setSelection({ file, content })
    } catch {
      if (isCurrent()) setResponse({ error: 'ファイルの読み込みに失敗しました' })
    }
  }

  const handleImport = async () => {
    if (!selection) return
    setImporting(true)
    setResponse(undefined)
    try {
      const result = enableChunkedUpload
        ? await uploadVehicleChunks(endpoint, selection.content, chunkSize, setUploadProgress)
        : await uploadCSV(endpoint, selection.file)
      setResponse(result)
      if ('results' in result && result.results.successCount > 0) onSuccess?.()
    } catch {
      setResponse({ error: '通信に失敗しました。再実行前に登録済みのデータを確認してください。' })
    } finally {
      setUploadProgress(null)
      setImporting(false)
    }
  }

  const handleReset = () => {
    setSelection(undefined)
    setResponse(undefined)
    if (input.current) input.current.value = ''
  }

  return { selection, response, importing, uploadProgress, input, handleImport, handleReset, handleFileSelect }
}
