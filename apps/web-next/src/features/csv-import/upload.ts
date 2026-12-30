export interface ImportResult {
  totalRows: number
  successCount: number
  linkedCount?: number
  independentCount?: number
  errorCount: number
  errors: string[]
}

interface UploadError {
  error: string
  details?: { errors: string[]; skippedRows: number[] }
}

export type UploadResponse = { results: ImportResult } | UploadError
export type Progress = { current: number; total: number; percentage: number }

export async function uploadCSV(endpoint: string, file: File): Promise<UploadResponse> {
  const body = new FormData()
  body.append('file', file)
  const response = await fetch(endpoint, { method: 'POST', body })
  const data = await response.json()
  if (response.ok) return { results: data.results }
  return { error: data.error || 'インポートに失敗しました', details: data.details }
}

function addChunk(total: ImportResult, result: ImportResult, number: number) {
  total.totalRows += result.totalRows
  total.successCount += result.successCount
  total.errorCount += result.errorCount
  total.linkedCount = (total.linkedCount ?? 0) + (result.linkedCount ?? 0)
  total.independentCount = (total.independentCount ?? 0) + (result.independentCount ?? 0)
  total.errors.push(...result.errors.map(message => `[チャンク${number}] ${message}`))
}

// 保有車両CSVはヘッダー1行を各リクエストに付ける。行番号はチャンク内の番号。
export async function uploadVehicleChunks(
  endpoint: string, content: string, size: number, progress: (value: Progress) => void
): Promise<UploadResponse> {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError('分割件数が不正です')
  const [header, ...rows] = content.split('\n').filter(line => line.trim())
  if (!rows.length) return { error: 'CSVのデータ行がありません' }

  const total = Math.ceil(rows.length / size)
  const results: ImportResult = { totalRows: 0, successCount: 0, errorCount: 0, errors: [] }
  for (let i = 0; i < total; i++) {
    const current = i + 1
    progress({ current, total, percentage: Math.round(current / total * 100) })
    const chunk = rows.slice(i * size, current * size)
    const file = new File([[header, ...chunk].join('\n')], `chunk_${current}.csv`, { type: 'text/csv' })
    const response = await uploadCSV(endpoint, file)
    if ('results' in response) {
      addChunk(results, response.results, current)
    } else {
      // 解析で拒否されたチャンクは全行が未登録。最終チャンクの実際の行数を使う。
      addChunk(results, {
        totalRows: chunk.length, successCount: 0, errorCount: chunk.length,
        errors: response.details?.errors ?? [response.error]
      }, current)
    }
  }
  return { results }
}
