'use client'

import { useId, useRef, useState } from 'react'
import { isCSVFile } from '@/lib/csv-parser'
import CSVPreview from './CSVPreview'
import { uploadCSV, uploadVehicleChunks, type ImportResult, type Progress, type UploadResponse } from '@/lib/csv-upload'

interface CSVImportProps {
  title: string
  endpoint: string
  onSuccess?: () => void
  enableChunkedUpload?: boolean  // チャンクアップロード有効化フラグ
  chunkSize?: number             // チャンクサイズ（デフォルト30）
}

function useCSVImport({ endpoint, onSuccess, enableChunkedUpload, chunkSize = 30 }: CSVImportProps) {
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

export default function CSVImport(props: CSVImportProps) {
  const inputId = useId()
  const { selection, response, importing, uploadProgress, input, handleImport, handleReset, handleFileSelect } =
    useCSVImport(props)
  const details = response && 'error' in response ? response.details : undefined
  const preview = details ?? { errors: [], skippedRows: [] }

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">{props.title}</h2>

      <div className="space-y-4">
        <div>
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            CSVファイルを選択
          </label>
          <input
            id={inputId}
            ref={input}
            disabled={importing}
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          {selection && (
            <div className="mt-1">
              <p className="text-sm text-gray-600">
                選択されたファイル: {selection.file.name} ({(selection.file.size / 1024).toFixed(1)} KB)
              </p>
              {selection.content && (
                <div className="mt-2">
                  <CSVPreview csvContent={selection.content} {...preview} />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handleImport}
            disabled={!selection || importing}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {importing ? 'インポート中...' : 'インポート実行'}
          </button>
          <button
            onClick={handleReset}
            disabled={importing}
            className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            リセット
          </button>
        </div>

        {/* 進捗バー */}
        <ImportFeedback response={response} uploadProgress={uploadProgress} />
      </div>
    </div>
  )
}

function ImportFeedback({ response, uploadProgress }: {
  response?: UploadResponse
  uploadProgress: Progress | null
}) {
  return (
    <>
      {uploadProgress && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-900">
              アップロード中: {uploadProgress.current} / {uploadProgress.total} チャンク
            </span>
            <span className="text-sm font-medium text-blue-900">
              {uploadProgress.percentage}%
            </span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2.5">
            <div
              className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress.percentage}%` }}
            ></div>
          </div>
          <p className="mt-2 text-xs text-blue-700">
            ※ 各チャンクを順次アップロードしています。しばらくお待ちください。
          </p>
        </div>
      )}

      {response && 'error' in response && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 w-full">
              <h3 className="text-sm font-medium text-red-800">エラー</h3>
              <p className="mt-1 text-sm text-red-700">{response.error}</p>
              {response.details?.errors?.map((message, i) => <p key={i}>{message}</p>)}
            </div>
          </div>
        </div>
      )}

      {response && 'results' in response && <ImportSummary result={response.results} />}
    </>
  )
}

function ImportSummary({ result }: { result: ImportResult }) {
  const { linkedCount = 0, independentCount = 0 } = result
  return (
    <div className={result.errorCount ? "bg-amber-50 border border-amber-200 rounded-md p-4" : "bg-green-50 border border-green-200 rounded-md p-4"}>
      <div className="flex">
        <div>
          <h3 className="text-sm font-medium text-gray-900">{result.errorCount ? 'インポート結果（エラーあり）' : 'インポート完了'}</h3>
          <div className="mt-2 text-sm text-gray-700">
            <p>総行数: {result.totalRows}行</p>
            <p className="font-medium">✅ 成功: {result.successCount}行</p>
            <div className="ml-4 mt-1 space-y-1">
              {linkedCount > 0 && <p className="text-xs">📦 製品リンク: {linkedCount}件</p>}
              {independentCount > 0 && <p className="text-xs">📝 独立車両: {independentCount}件</p>}
            </div>
            {result.errorCount > 0 && (
              <>
                <p className="mt-2 font-medium">❌ エラー: {result.errorCount}行</p>
                <div className="mt-2">
                  <details className="cursor-pointer">
                    <summary className="font-medium">エラー詳細</summary>
                    <ul className="mt-1 list-disc list-inside">
                      {result.errors.map((error, index) => (
                        <li key={index} className="text-xs">{error}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              </>
            )}
            {independentCount > 0 && (
              <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-xs text-yellow-800">
                  ⚠️ 注意: {result.independentCount}件が独立車両として登録されました。<br />
                  保有車両一覧から製品情報を作成できます。
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
