// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import { uploadCSV, uploadVehicleChunks } from './csv-upload'

afterEach(() => vi.unstubAllGlobals())

function rejected() {
  return Response.json({
    error: 'CSVファイルの解析でエラーが発生しました',
    details: { errors: ['行 2: 日付が不正です'], skippedRows: [2] }
  }, { status: 400 })
}

it('通常取込は解析エラーとプレビュー用の行番号を返す', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(rejected()))
  const result = await uploadCSV('/import', new File(['csv'], 'product.csv'))
  expect(result).toMatchObject({ details: { errors: ['行 2: 日付が不正です'], skippedRows: [2] } })
})

it('解析エラー後も取込を続け、端数の失敗分を実際の行数で集計する', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(rejected())
    .mockResolvedValueOnce(Response.json({ results: {
      totalRows: 2, successCount: 2, errorCount: 0, linkedCount: 1, independentCount: 1, errors: []
    } }))
    .mockResolvedValueOnce(rejected())
  vi.stubGlobal('fetch', request)
  const progress = vi.fn()
  const result = await uploadVehicleChunks('/import', 'ID\nA\nB\nC\nD\nE\n', 2, progress)
  expect(request).toHaveBeenCalledTimes(3)
  expect(await request.mock.calls[1][1].body.get('file').text()).toBe('ID\nC\nD')
  expect(result).toEqual({ results: {
    totalRows: 5, successCount: 2, linkedCount: 1, independentCount: 1, errorCount: 3,
    errors: ['[チャンク1] 行 2: 日付が不正です', '[チャンク3] 行 2: 日付が不正です']
  } })
  expect(progress).toHaveBeenLastCalledWith({ current: 3, total: 3, percentage: 100 })
})

it('ヘッダーのみなら送信しない', async () => {
  const request = vi.fn()
  vi.stubGlobal('fetch', request)
  expect(await uploadVehicleChunks('/import', 'header\n', 10, vi.fn())).toHaveProperty('error')
  expect(request).not.toHaveBeenCalled()
})
